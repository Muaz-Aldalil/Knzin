<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\ApiController;
use App\Models\UploadedMediaAsset;
use App\Services\Mp4FastStartService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class AdminMediaController extends ApiController
{
    /**
     * Upload an image from local device, verify binary magic bytes / MIME security, and return its URL.
     */
    public function uploadImage(Request $request): JsonResponse
    {
        $request->validate([
            'image' => [
                'required',
                'file',
                'max:10240', // 10MB
            ],
            'folder' => ['nullable', 'string', 'in:courses,draws,prizes,general,avatars'],
        ]);

        $file = $request->file('image');
        $realPath = $file ? $file->getRealPath() : false;
        if (!$file || !$realPath || !is_file($realPath)) {
            return $this->failResponse(
                'ERR_INVALID_IMAGE',
                'Invalid image upload payload.',
                ['image' => ['The uploaded file could not be read.']],
                422
            );
        }

        $clientOriginalName = strtolower((string) $file->getClientOriginalName());
        $clientExt = strtolower((string) $file->getClientOriginalExtension());
        $forbiddenExtensions = [
            'md', 'markdown', 'txt', 'csv', 'json', 'xml', 'yml', 'yaml',
            'php', 'phtml', 'phar', 'php3', 'php4', 'php5', 'php7', 'php8', 'inc',
            'exe', 'sh', 'bat', 'cmd', 'ps1', 'js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx',
            'html', 'htm', 'hta', 'jar', 'py', 'rb', 'pl', 'cgi', 'dll', 'so', 'msi',
            'vbs', 'scr', 'com', 'apk', 'zip', 'rar', '7z', 'tar', 'gz', 'pdf', 'doc', 'docx', 'xls', 'xlsx',
        ];
        $nameParts = array_values(array_filter(explode('.', $clientOriginalName)));
        if (in_array($clientExt, $forbiddenExtensions, true) || count($nameParts) > 1 && count(array_intersect(array_slice($nameParts, 1), $forbiddenExtensions)) > 0) {
            return $this->failResponse(
                'ERR_FORBIDDEN_EXTENSION',
                'Security check failed: Non-image document or executable extension is blocked.',
                ['image' => ['لا يُسمح برفع المستندات النصية (مثل .md) أو الملفات التنفيذية/البرمجية. يرجى رفع ملف صورة حقيقي فقط.']],
                422
            );
        }

        // Layer 1: Inspect raw binary header to block disguised executables, archives, PDFs, or scripts
        $handle = fopen($realPath, 'rb');
        $headBytes = $handle ? (string) fread($handle, 4096) : '';
        if ($handle) {
            fclose($handle);
        }

        if ($headBytes === '') {
            return $this->failResponse(
                'ERR_EMPTY_FILE',
                'The uploaded file is empty.',
                ['image' => ['The uploaded file is empty.']],
                422
            );
        }

        $forbiddenSignatures = [
            "MZ",           // Windows PE / EXE / DLL
            "\x7FELF",      // Linux ELF binary
            "%PDF-",        // PDF document
            "PK\x03\x04",   // ZIP / Office DOCX / XLSX / JAR / APK
            "Rar!\x1A\x07", // RAR archive
            "#!/",          // Shell script
        ];

        foreach ($forbiddenSignatures as $sig) {
            if (str_starts_with($headBytes, $sig)) {
                return $this->failResponse(
                    'ERR_DISGUISED_FILE',
                    'Security check failed: Non-image file disguised as an image.',
                    ['image' => ['لا يُسمح برفع ملفات غير الصور (تم اكتشاف ملف غير صالح).']],
                    422
                );
            }
        }

        $fullFileBytes = (string) file_get_contents($realPath);
        if (preg_match('/<\?php|<\?=|<!doctype\s+html|<html\b/i', $fullFileBytes)) {
            return $this->failResponse(
                'ERR_DISGUISED_SCRIPT',
                'Security check failed: Executable script content detected inside uploaded file.',
                ['image' => ['تم رفض الملف لأسباب أمنية: الملف يحتوي على شيفرة برمجية وليس صورة.']],
                422
            );
        }

        // Layer 2: Real binary MIME detection + extension mapping across all genuine image formats
        $detectedMime = strtolower((string) $file->getMimeType());
        $clientExt = strtolower((string) $file->getClientOriginalExtension());

        $mimeMap = [
            'image/jpeg' => 'jpg',
            'image/jpg' => 'jpg',
            'image/pjpeg' => 'jpg',
            'image/jfif' => 'jpg',
            'image/png' => 'png',
            'image/x-png' => 'png',
            'image/webp' => 'webp',
            'image/gif' => 'gif',
            'image/avif' => 'avif',
            'image/bmp' => 'bmp',
            'image/x-bmp' => 'bmp',
            'image/x-ms-bmp' => 'bmp',
            'image/svg+xml' => 'svg',
            'image/svg' => 'svg',
            'image/x-icon' => 'ico',
            'image/vnd.microsoft.icon' => 'ico',
            'image/ico' => 'ico',
            'image/icon' => 'ico',
            'image/tiff' => 'tiff',
            'image/x-tiff' => 'tiff',
            'image/heic' => 'heic',
            'image/heif' => 'heic',
            'image/heic-sequence' => 'heic',
            'image/heif-sequence' => 'heic',
        ];

        $isIsoBmffImage = strlen($headBytes) >= 12
            && substr($headBytes, 4, 4) === 'ftyp'
            && in_array(substr($headBytes, 8, 4), ['avif', 'avis', 'heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1'], true);

        $extension = $mimeMap[$detectedMime] ?? null;

        if ($extension === null && $isIsoBmffImage) {
            $brand = substr($headBytes, 8, 4);
            $extension = in_array($brand, ['avif', 'avis'], true) ? 'avif' : 'heic';
        }

        if ($extension === null && in_array($clientExt, ['svg'], true) && str_contains($headBytes, '<svg')) {
            $extension = 'svg';
        }

        if ($extension === null) {
            return $this->failResponse(
                'ERR_INVALID_IMAGE_TYPE',
                'The uploaded file is not a valid supported image.',
                ['image' => ['الملف المرفوع ليس صورة صالحة. يرجى اختيار ملف صورة حقيقي فقط.']],
                422
            );
        }

        // Layer 3: Format-specific structural & XSS/XXE/Polyglot verification
        if ($extension === 'svg') {
            $fullSvgContent = $fullFileBytes;
            $hasUtf16Or32Bom = str_starts_with($fullSvgContent, "\xFF\xFE")
                || str_starts_with($fullSvgContent, "\xFE\xFF")
                || str_starts_with($fullSvgContent, "\x00\x00\xFE\xFF");
            $decodedSvgContent = html_entity_decode($fullSvgContent, ENT_QUOTES | ENT_XML1, 'UTF-8');
            $unsafeSvgPattern = '/<script\b|<!entity\b|<!doctype\b|javascript:|vbscript:|data:text\/html|<iframe\b|<object\b|<embed\b|<foreignObject\b|<set\b|<animate\b|\bon[a-z]+\s*=/i';

            if (
                $hasUtf16Or32Bom ||
                !str_contains(strtolower($fullSvgContent), '<svg') ||
                preg_match($unsafeSvgPattern, $fullSvgContent) ||
                preg_match($unsafeSvgPattern, $decodedSvgContent)
            ) {
                return $this->failResponse(
                    'ERR_UNSAFE_SVG',
                    'Security check failed: SVG contains unsafe active content or scripts.',
                    ['image' => ['ملف SVG يحتوي على عناصر برمجية غير آمنة وتم حظره.']],
                    422
                );
            }
        } elseif (in_array($extension, ['jpg', 'png', 'webp', 'gif', 'bmp', 'ico', 'tiff'], true)) {
            if (preg_match('/<script\b/i', $fullFileBytes)) {
                return $this->failResponse(
                    'ERR_POLYGLOT_IMAGE',
                    'Security check failed: Embedded script tag detected inside raster image.',
                    ['image' => ['تم رفض الصورة لاحتوائها على بيانات نصية/برمجية مدمجة غير آمنة.']],
                    422
                );
            }
            $imgInfo = @getimagesize($realPath);
            if ($imgInfo === false || ($imgInfo[0] ?? 0) <= 0 || ($imgInfo[1] ?? 0) <= 0) {
                return $this->failResponse(
                    'ERR_CORRUPT_OR_FAKE_IMAGE',
                    'Security check failed: File binary structure is not a valid raster image.',
                    ['image' => ['الملف المرفوع تالف أو ليس صورة حقيقية.']],
                    422
                );
            }
        } elseif (in_array($extension, ['avif', 'heic'], true) && !$isIsoBmffImage) {
            return $this->failResponse(
                'ERR_INVALID_HEIC_AVIF',
                'Security check failed: File does not have a valid AVIF/HEIC binary header.',
                ['image' => ['ملف الصورة غير صالح أو تم تغيير امتداده يدوياً.']],
                422
            );
        }

        $folder = $request->input('folder', 'courses');
        $filename = Str::uuid()->toString() . '.' . $extension;
        $path = "{$folder}/{$filename}";

        Storage::disk('public')->putFileAs($folder, $file, $filename);
        UploadedMediaAsset::persistFromFile(
            $path,
            (string) $realPath,
            $detectedMime ?: 'image/' . $extension,
            $file->getClientOriginalName()
        );

        $relativeUrl = "/storage/{$path}";

        return $this->successResponse([
            'url' => $relativeUrl,
            'relative_url' => $relativeUrl,
            'full_url' => url("storage/{$path}"),
            'filename' => $filename,
        ]);
    }

    /**
     * Upload a PDF course document from local device and return its protected/storage URL.
     */
    public function uploadPdf(Request $request): JsonResponse
    {
        $request->validate([
            'pdf' => [
                'required',
                'file',
                'mimes:pdf',
                'max:25600', // 25MB
            ],
        ]);

        $file = $request->file('pdf');

        // Verify magic bytes (%PDF-) to prevent extension spoofing
        $handle = fopen($file->getRealPath(), 'rb');
        $header = fread($handle, 5);
        fclose($handle);

        if ($header !== '%PDF-') {
            return $this->failResponse(
                'ERR_INVALID_PDF',
                'The uploaded file is not a valid PDF document.',
                [],
                422
            );
        }

        $folder = 'course-materials';
        $filename = Str::uuid()->toString() . '.pdf';
        $path = "{$folder}/{$filename}";

        Storage::disk('public')->putFileAs($folder, $file, $filename);
        UploadedMediaAsset::persistFromFile(
            $path,
            (string) $file->getRealPath(),
            'application/pdf',
            $file->getClientOriginalName()
        );

        $relativeUrl = "/storage/{$path}";

        return $this->successResponse([
            'url' => $relativeUrl,
            'relative_url' => $relativeUrl,
            'full_url' => url("storage/{$path}"),
            'filename' => $filename,
            'original_name' => $file->getClientOriginalName(),
            'size_bytes' => $file->getSize(),
        ]);
    }

    /**
     * Upload an Audio lesson file from local device and return its protected/storage URL.
     */
    public function uploadAudio(Request $request): JsonResponse
    {
        $request->validate([
            'audio' => [
                'required',
                'file',
                'mimes:mp3,wav,ogg,m4a,aac,webm,mpga',
                'max:51200', // 50MB
            ],
        ]);

        $file = $request->file('audio');
        $realPath = $file->getRealPath();
        if ($realPath && is_readable($realPath)) {
            $handle = @fopen($realPath, 'rb');
            $headerBytes = $handle ? (string) @fread($handle, 512) : '';
            if ($handle) {
                @fclose($handle);
            }
            $lowerHeader = strtolower(ltrim($headerBytes));
            foreach (['<?php', '<?=', '<script', '<html', '<!doctype', '#!/'] as $forbiddenSig) {
                if (str_starts_with($lowerHeader, $forbiddenSig) || str_contains($lowerHeader, '<?php')) {
                    return $this->failResponse(
                        'ERR_INVALID_AUDIO_BINARY',
                        'Uploaded file contains executable or script content and is not a valid audio asset.',
                        ['audio' => ['The uploaded file is not a valid audio file.']],
                        422
                    );
                }
            }
            if (str_starts_with($headerBytes, "MZ\x90\x00") || str_starts_with($headerBytes, "\x7fELF")) {
                return $this->failResponse(
                    'ERR_INVALID_AUDIO_BINARY',
                    'Executable binaries cannot be uploaded as audio.',
                    ['audio' => ['The uploaded file is not a valid audio file.']],
                    422
                );
            }
        }

        $extension = strtolower($file->getClientOriginalExtension() ?: 'mp3');
        if (!in_array($extension, ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'webm'], true)) {
            $extension = 'mp3';
        }

        $folder = 'course-audio';
        $filename = Str::uuid()->toString() . '.' . $extension;
        $path = "{$folder}/{$filename}";

        Storage::disk('public')->putFileAs($folder, $file, $filename);
        $storedAbsPath = Storage::disk('public')->path($path);
        if (in_array($extension, ['m4a', 'mp4', 'm4v', 'mov'], true)) {
            app(Mp4FastStartService::class)->relocateMoovToFront($storedAbsPath);
        }
        UploadedMediaAsset::persistFromFile(
            $path,
            is_file($storedAbsPath) ? $storedAbsPath : (string) $realPath,
            (string) ($file->getMimeType() ?: 'audio/mpeg'),
            $file->getClientOriginalName()
        );

        $relativeUrl = "/storage/{$path}";

        return $this->successResponse([
            'url' => $relativeUrl,
            'relative_url' => $relativeUrl,
            'full_url' => url("storage/{$path}"),
            'filename' => $filename,
            'original_name' => $file->getClientOriginalName(),
            'size_bytes' => $file->getSize(),
        ]);
    }

    /**
     * Upload a Video lesson file from local device, verify binary magic bytes / MIME security, and return its protected/storage URL.
     */
    public function uploadVideo(Request $request): JsonResponse
    {
        $request->validate([
            'video' => [
                'required',
                'file',
                'max:65536', // 64MB
            ],
        ]);

        $file = $request->file('video');
        $realPath = $file ? $file->getRealPath() : false;
        if (!$file || !$realPath || !is_file($realPath)) {
            return $this->failResponse(
                'ERR_INVALID_VIDEO',
                'Invalid video upload payload.',
                ['video' => ['The uploaded video file could not be read.']],
                422
            );
        }

        // Layer 1: Inspect raw binary header to block disguised executables, archives, PDFs, or scripts
        $handle = @fopen($realPath, 'rb');
        $headBytes = $handle ? (string) @fread($handle, 4096) : '';
        if ($handle) {
            @fclose($handle);
        }

        if ($headBytes === '') {
            return $this->failResponse(
                'ERR_EMPTY_FILE',
                'The uploaded video file is empty.',
                ['video' => ['الملف المرفوع فارغ.']],
                422
            );
        }

        $forbiddenSignatures = [
            "MZ",           // Windows PE / EXE / DLL
            "\x7FELF",      // Linux ELF binary
            "%PDF-",        // PDF document
            "PK\x03\x04",   // ZIP / Office DOCX / XLSX / JAR / APK
            "Rar!\x1A\x07", // RAR archive
            "#!/",          // Shell script
            "\x89PNG\r\n\x1a\n", // PNG image
            "\xFF\xD8\xFF", // JPEG image
            "GIF87a",       // GIF image
            "GIF89a",       // GIF image
        ];

        foreach ($forbiddenSignatures as $sig) {
            if (str_starts_with($headBytes, $sig)) {
                return $this->failResponse(
                    'ERR_DISGUISED_FILE',
                    'Security check failed: Non-video file disguised as a video.',
                    ['video' => ['لا يُسمح برفع ملفات غير الفيديو (تم اكتشاف ملف غير صالح).']],
                    422
                );
            }
        }

        if (preg_match('/<\?php|<\?=|<!doctype\s+html|<html\b|<script\b|<svg\b/i', $headBytes)) {
            return $this->failResponse(
                'ERR_DISGUISED_SCRIPT',
                'Security check failed: Executable script or markup detected inside uploaded file.',
                ['video' => ['تم رفض الملف لأسباب أمنية: الملف يحتوي على شيفرة برمجية وليس ملف فيديو.']],
                422
            );
        }

        // Layer 2: Real binary MIME detection + extension mapping across all video formats
        $detectedMime = strtolower((string) $file->getMimeType());
        $clientExt = strtolower((string) $file->getClientOriginalExtension());

        $videoMimeMap = [
            'video/mp4' => 'mp4',
            'video/x-m4v' => 'm4v',
            'video/webm' => 'webm',
            'video/quicktime' => 'mov',
            'video/x-matroska' => 'mkv',
            'video/x-msvideo' => 'avi',
            'video/avi' => 'avi',
            'video/msvideo' => 'avi',
            'video/x-ms-wmv' => 'wmv',
            'video/x-flv' => 'flv',
            'video/ogg' => 'ogv',
            'video/3gpp' => '3gp',
            'video/3gpp2' => '3g2',
            'video/mpeg' => 'mpeg',
            'video/mp2t' => 'ts',
        ];

        $allowedVideoExtensions = [
            'mp4', 'm4v', 'webm', 'mov', 'mkv', 'avi', 'wmv', 'flv', 'ogv', 'ogg', '3gp', '3g2', 'mpeg', 'mpg', 'ts',
        ];

        // Check binary container headers (ftyp for MP4/MOV/M4V/3GP, EBML \x1A\x45\xDF\xA3 for WebM/MKV, RIFF...AVI, OggS, FLV)
        $isIsoBmffVideo = strlen($headBytes) >= 8 && substr($headBytes, 4, 4) === 'ftyp';
        $isEbmlVideo = str_starts_with($headBytes, "\x1A\x45\xDF\xA3");
        $isAviVideo = strlen($headBytes) >= 12 && str_starts_with($headBytes, 'RIFF') && substr($headBytes, 8, 4) === 'AVI ';
        $isOggVideo = str_starts_with($headBytes, 'OggS');
        $isFlvVideo = str_starts_with($headBytes, 'FLV');

        $extension = $videoMimeMap[$detectedMime] ?? null;

        if ($extension === null && str_starts_with($detectedMime, 'video/')) {
            $extension = in_array($clientExt, $allowedVideoExtensions, true) ? $clientExt : 'mp4';
        }

        if ($extension === null && in_array($clientExt, $allowedVideoExtensions, true)) {
            if ($isIsoBmffVideo || $isEbmlVideo || $isAviVideo || $isOggVideo || $isFlvVideo || $detectedMime === 'application/octet-stream') {
                $extension = $clientExt;
            }
        }

        if ($extension === null) {
            return $this->failResponse(
                'ERR_INVALID_VIDEO_TYPE',
                'The uploaded file is not a valid supported video format.',
                ['video' => ['الملف المرفوع ليس ملف فيديو صالحاً. يرجى اختيار ملف فيديو فقط.']],
                422
            );
        }

        $folder = 'course-videos';
        $filename = Str::uuid()->toString() . '.' . $extension;
        $path = "{$folder}/{$filename}";

        Storage::disk('public')->putFileAs($folder, $file, $filename);
        $storedAbsPath = Storage::disk('public')->path($path);
        if (in_array($extension, ['mp4', 'm4v', 'mov'], true)) {
            app(Mp4FastStartService::class)->relocateMoovToFront($storedAbsPath);
        }
        UploadedMediaAsset::persistFromFile(
            $path,
            is_file($storedAbsPath) ? $storedAbsPath : (string) $realPath,
            $detectedMime ?: 'video/' . $extension,
            $file->getClientOriginalName()
        );

        $relativeUrl = "/storage/{$path}";

        return $this->successResponse([
            'url' => $relativeUrl,
            'relative_url' => $relativeUrl,
            'full_url' => url("storage/{$path}"),
            'filename' => $filename,
            'original_name' => $file->getClientOriginalName(),
            'size_bytes' => $file->getSize(),
        ]);
    }
}

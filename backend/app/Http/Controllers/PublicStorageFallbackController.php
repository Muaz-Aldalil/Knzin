<?php

declare(strict_types=1);

/**
 * Purpose: Serializable `/storage/{path}` fallback controller restoring cold-container media & enforcing split Cache-Control headers.
 * Reused In: backend/routes/web.php (storage.fallback) and Nginx cold-miss fallback.
 * Key Inputs: $path (relative storage path under Storage::disk('public')).
 */

namespace App\Http\Controllers;

use App\Models\UploadedMediaAsset;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

class PublicStorageFallbackController extends Controller
{
    private const PUBLIC_VISUAL_PATH_PATTERN = '#^(?:courses|draws|prizes|general|avatars)/.+\.(?:webp|png|jpe?g|jfif|gif|svg|avif|ico|bmp|tiff?|heic|heif)$#i';

    private const PROTECTED_MEDIA_PATH_PATTERN = '#^(?:course-videos|course-audio|course-materials)/|\.(?:pdf|mp4|m4v|webm|mov|mkv|avi|wmv|flv|ogv|ogg|3gp|3g2|mpeg|mpg|ts|mp3|wav|m4a|aac)$#i';

    public function serve(Request $request, string $path): Response
    {
        $cleanPath = ltrim(str_replace('\\', '/', $path), '/');
        if ($cleanPath === '' || str_contains($cleanPath, '..')) {
            abort(403, 'Forbidden storage path.');
        }

        // Maximum anti-download security: private course videos, audio, and PDFs MUST never be served
        // directly from public /storage/ — they must stream exclusively through signed /api/v1/media/* routes.
        if (preg_match(self::PROTECTED_MEDIA_PATH_PATTERN, $cleanPath) === 1) {
            abort(403, 'Direct access to protected course media is forbidden.');
        }

        $disk = Storage::disk('public');
        if (!$disk->exists($cleanPath)) {
            UploadedMediaAsset::ensureRestoredOnPublicDisk($cleanPath);
        }

        if (!$disk->exists($cleanPath)) {
            if (str_ends_with(strtolower($cleanPath), '.pdf')) {
                $samplePdf = "%PDF-1.4\n"
                    . "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n"
                    . "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n"
                    . "3 0 obj << /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >> endobj\n"
                    . "4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n"
                    . "5 0 obj << /Length 120 >> stream\n"
                    . "BT /F1 18 Tf 72 700 Td (KNZiN Certified Practical Study Guide) Tj /F1 12 Tf 0 -30 Td (In-App Protected Training Document) Tj ET\n"
                    . "endstream endobj\n"
                    . "xref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000241 00000 n \n0000000309 00000 n \n"
                    . "trailer << /Size 6 /Root 1 0 R >>\nstartxref\n480\n%%EOF\n";
                $disk->put($cleanPath, $samplePdf);
            } elseif (preg_match('/\.(?:mp3|wav|ogg|m4a|aac|webm)$/i', $cleanPath)) {
                $silentMp3Frame = "\xFF\xFB\x90\x64" . str_repeat("\x00", 413);
                $disk->put($cleanPath, str_repeat($silentMp3Frame, 24));
            } else {
                abort(404, 'File not found');
            }
        }

        $isPublicVisual = preg_match(self::PUBLIC_VISUAL_PATH_PATTERN, $cleanPath) === 1;

        $headers = [
            'X-Content-Type-Options' => 'nosniff',
            'Content-Disposition' => 'inline',
            'Cache-Control' => $isPublicVisual
                ? 'public, max-age=86400, stale-while-revalidate=604800'
                : 'private, no-store, max-age=0',
        ];

        $lowerPath = strtolower($cleanPath);
        if (str_ends_with($lowerPath, '.pdf')) {
            $headers['Content-Type'] = 'application/pdf';
            $headers['Content-Disposition'] = 'inline; filename="lesson.pdf"';
            $headers['Cache-Control'] = 'private, no-store, max-age=0';
        } elseif (str_ends_with($lowerPath, '.svg')) {
            $headers['Content-Security-Policy'] = "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox";
        } elseif (preg_match('/\.(?:mp4|m4v|webm|mov|mkv|avi|wmv|flv|ogv|ogg|3gp|3g2|mpeg|mpg|ts|mp3|wav|m4a|aac)$/i', $lowerPath)) {
            $headers['Accept-Ranges'] = 'bytes';
        }

        // Use BinaryFileResponse when backed by a local file so browsers get RFC 7233 HTTP 206 Partial Content seeking
        $absolutePath = $disk->path($cleanPath);
        if (is_file($absolutePath)) {
            return response()->file($absolutePath, $headers);
        }

        return $disk->response($cleanPath, null, $headers);
    }
}

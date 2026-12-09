<?php

declare(strict_types=1);

/**
 * Purpose: Serializable protected lesson video, audio, and PDF inline streaming controller enforcing MASTER.md Law 6.
 * Reused In: backend/routes/api.php (api.media.stream, api.media.audio, api.media.pdf, api.media.download).
 * Key Inputs: $courseSlug, $partNumber, optional $resourceId, signed URL signature, Sec-Fetch-* & Sanctum session.
 */

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\CoursePart;
use App\Models\UploadedMediaAsset;
use App\Models\User;
use App\Services\EntitlementService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

class ProtectedMediaStreamController extends Controller
{
    private const BLOCKED_DOWNLOADER_UA_PATTERN = '/\b(?:curl|wget|yt-dlp|youtube-dl|ffmpeg|ffprobe|aria2|internet\s+download\s+manager|idm|fdm|free\s+download\s+manager|jdownloader|python-requests|python-urllib|aiohttp|httpx|httpie|go-http-client|libwww-perl|scrapy|httrack|postmanruntime|insomnia|vlc|mpv|streamlink|axel)\b/i';

    /**
     * @return array<string, string>
     */
    private function baseProtectedHeaders(string $contentType, string $disposition = 'inline'): array
    {
        return [
            'Content-Type' => $contentType,
            'Cache-Control' => 'private, no-store, max-age=0, no-cache, must-revalidate',
            'Pragma' => 'no-cache',
            'X-Content-Type-Options' => 'nosniff',
            'Content-Disposition' => $disposition,
            'X-Robots-Tag' => 'noindex, nofollow, noarchive',
            'Cross-Origin-Resource-Policy' => 'same-site',
        ];
    }

    public function streamVideo(string $courseSlug, string|int $partNumber, Request $request): Response
    {
        [, $part] = $this->authorizeProtectedMedia($courseSlug, $partNumber, 'video', $request);

        $headers = $this->baseProtectedHeaders('video/mp4', 'inline');

        $relPath = $this->extractStorageRelPath($part?->video_url);
        if ($relPath && Storage::disk('public')->exists($relPath)) {
            $ext = strtolower(pathinfo($relPath, PATHINFO_EXTENSION));
            $videoMimes = [
                'mp4' => 'video/mp4',
                'm4v' => 'video/mp4',
                'webm' => 'video/webm',
                'mov' => 'video/quicktime',
                'mkv' => 'video/x-matroska',
                'avi' => 'video/x-msvideo',
                'wmv' => 'video/x-ms-wmv',
                'flv' => 'video/x-flv',
                'ogv' => 'video/ogg',
                'ogg' => 'video/ogg',
                '3gp' => 'video/3gpp',
                '3g2' => 'video/3gpp2',
                'mpeg' => 'video/mpeg',
                'mpg' => 'video/mpeg',
                'ts' => 'video/mp2t',
            ];
            $headers['Content-Type'] = $videoMimes[$ext] ?? 'video/mp4';
            $headers['Accept-Ranges'] = 'bytes';
            $headers['X-Accel-Buffering'] = 'no';

            if ($accelResponse = $this->buildXAccelRedirectResponse($relPath, $headers)) {
                return $accelResponse;
            }

            $absolutePath = Storage::disk('public')->path($relPath);
            if (is_file($absolutePath)) {
                return response()->file($absolutePath, $headers);
            }

            return Storage::disk('public')->response($relPath, null, $headers);
        }

        $disk = Storage::disk('protected-media');
        $filePath = "videos/{$courseSlug}/part_{$partNumber}.mp4";

        if ($disk->exists($filePath)) {
            $headers['Accept-Ranges'] = 'bytes';
            $absolutePath = $disk->path($filePath);
            if (is_file($absolutePath)) {
                return response()->file($absolutePath, $headers);
            }

            return $disk->response($filePath, null, $headers);
        }

        if ($part && !empty($part->video_url) && !$relPath && (str_starts_with($part->video_url, 'http://') || str_starts_with($part->video_url, 'https://'))) {
            return redirect()->away($part->video_url);
        }

        if (!app()->environment('local', 'testing')) {
            abort(404, 'Protected video stream not found.');
        }

        return response('SIMULATED_STREAM_CHUNKS_FOR_' . strtoupper($courseSlug) . '_PART_' . $partNumber, 200, $headers);
    }

    public function streamAudio(string $courseSlug, string|int $partNumber, Request $request): Response
    {
        [, $part] = $this->authorizeProtectedMedia($courseSlug, $partNumber, 'audio', $request);

        $headers = $this->baseProtectedHeaders('audio/mpeg', 'inline');

        $relPath = $this->extractStorageRelPath($part?->audio_url);
        if ($relPath && Storage::disk('public')->exists($relPath)) {
            $ext = strtolower(pathinfo($relPath, PATHINFO_EXTENSION));
            $audioMimes = [
                'mp3' => 'audio/mpeg',
                'm4a' => 'audio/mp4',
                'wav' => 'audio/wav',
                'ogg' => 'audio/ogg',
                'aac' => 'audio/aac',
                'webm' => 'audio/webm',
            ];
            $headers['Content-Type'] = $audioMimes[$ext] ?? 'audio/mpeg';
            $headers['Accept-Ranges'] = 'bytes';
            $headers['X-Accel-Buffering'] = 'no';

            if ($accelResponse = $this->buildXAccelRedirectResponse($relPath, $headers)) {
                return $accelResponse;
            }

            $absolutePath = Storage::disk('public')->path($relPath);
            if (is_file($absolutePath)) {
                return response()->file($absolutePath, $headers);
            }

            return Storage::disk('public')->response($relPath, null, $headers);
        }

        $disk = Storage::disk('protected-media');
        $filePath = "audio/{$courseSlug}/part_{$partNumber}.mp3";
        if ($disk->exists($filePath)) {
            $headers['Accept-Ranges'] = 'bytes';
            $absolutePath = $disk->path($filePath);
            if (is_file($absolutePath)) {
                return response()->file($absolutePath, $headers);
            }

            return $disk->response($filePath, null, $headers);
        }

        if ($part && !empty($part->audio_url) && !$relPath && (str_starts_with($part->audio_url, 'http://') || str_starts_with($part->audio_url, 'https://'))) {
            return redirect()->away($part->audio_url);
        }

        if (!app()->environment('local', 'testing')) {
            abort(404, 'Protected audio stream not found.');
        }

        return response('SIMULATED_AUDIO_STREAM_FOR_' . strtoupper($courseSlug) . '_PART_' . $partNumber, 200, $headers);
    }

    public function streamPdf(string $courseSlug, string|int $partNumber, Request $request): Response
    {
        [, $part] = $this->authorizeProtectedMedia($courseSlug, $partNumber, 'pdf', $request);

        $headers = $this->baseProtectedHeaders('application/pdf', 'inline; filename="lesson.pdf"');

        $relPath = $this->extractStorageRelPath($part?->pdf_url);
        if ($relPath && Storage::disk('public')->exists($relPath)) {
            $headers['X-Accel-Buffering'] = 'no';
            if ($accelResponse = $this->buildXAccelRedirectResponse($relPath, $headers)) {
                return $accelResponse;
            }
            $absolutePath = Storage::disk('public')->path($relPath);
            if (is_file($absolutePath)) {
                return response()->file($absolutePath, $headers);
            }

            return Storage::disk('public')->response($relPath, 'lesson.pdf', $headers);
        }

        $disk = Storage::disk('protected-media');
        $filePath = "pdfs/{$courseSlug}/part_{$partNumber}.pdf";
        if ($disk->exists($filePath)) {
            return $disk->response($filePath, 'lesson.pdf', $headers);
        }

        if ($part && !empty($part->pdf_url) && !$relPath && (str_starts_with($part->pdf_url, 'http://') || str_starts_with($part->pdf_url, 'https://'))) {
            return redirect()->away($part->pdf_url);
        }

        if (!app()->environment('local', 'testing')) {
            abort(404, 'Protected PDF document not found.');
        }

        return response($this->buildSampleProtectedPdf("Part {$partNumber} In-App Protected Document"), 200, $headers);
    }

    public function streamResource(string $courseSlug, string|int $partNumber, string $resourceId, Request $request): Response
    {
        if (!$request->hasValidSignature() && !$request->hasValidSignature(false)) {
            abort(403, 'Invalid or expired download signature.');
        }

        [$course, $part] = $this->authorizeProtectedMedia($courseSlug, $partNumber, 'resource', $request);

        // Downloading attachments is prohibited; always serve inline inside the app (Law 6)
        $headers = $this->baseProtectedHeaders('application/pdf', 'inline; filename="lesson.pdf"');

        $customUrl = $this->resolveCustomResourceUrl($course, $part, $resourceId);
        if ($customUrl === null && $part) {
            $types = is_array($part->resource_types) ? $part->resource_types : ['video', 'pdf'];
            if (!in_array('pdf', $types, true)) {
                abort(403, 'Requested media modality is disabled for this lesson part.');
            }
        }

        if ($customUrl !== null) {
            $customRelPath = $this->extractStorageRelPath($customUrl);
            if ($customRelPath && Storage::disk('public')->exists($customRelPath)) {
                $ext = strtolower(pathinfo($customRelPath, PATHINFO_EXTENSION));
                $mimeMap = [
                    'pdf' => 'application/pdf',
                    'png' => 'image/png',
                    'jpg' => 'image/jpeg',
                    'jpeg' => 'image/jpeg',
                    'jfif' => 'image/jpeg',
                    'webp' => 'image/webp',
                    'gif' => 'image/gif',
                    'avif' => 'image/avif',
                    'bmp' => 'image/bmp',
                    'svg' => 'image/svg+xml',
                ];
                $headers['Content-Type'] = $mimeMap[$ext] ?? 'application/pdf';
                $safeFilename = preg_replace('/[^a-zA-Z0-9._-]/', '_', $resourceId) ?: 'attachment';
                $headers['Content-Disposition'] = 'inline; filename="' . $safeFilename . '.' . ($ext ?: 'pdf') . '"';
                if ($ext === 'svg') {
                    $headers['Content-Security-Policy'] = "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox";
                }
                $headers['X-Accel-Buffering'] = 'no';

                if ($accelResponse = $this->buildXAccelRedirectResponse($customRelPath, $headers)) {
                    return $accelResponse;
                }

                $absolutePath = Storage::disk('public')->path($customRelPath);
                if (is_file($absolutePath)) {
                    return response()->file($absolutePath, $headers);
                }

                return Storage::disk('public')->response($customRelPath, "{$safeFilename}." . ($ext ?: 'pdf'), $headers);
            }

            if (!$customRelPath && (str_starts_with($customUrl, 'http://') || str_starts_with($customUrl, 'https://'))) {
                return redirect()->away($customUrl);
            }
        }

        $relPath = $this->extractStorageRelPath($part?->pdf_url);
        if ($relPath && Storage::disk('public')->exists($relPath)) {
            $headers['X-Accel-Buffering'] = 'no';
            if ($accelResponse = $this->buildXAccelRedirectResponse($relPath, $headers)) {
                return $accelResponse;
            }

            $absolutePath = Storage::disk('public')->path($relPath);
            if (is_file($absolutePath)) {
                return response()->file($absolutePath, $headers);
            }

            return Storage::disk('public')->response($relPath, "{$resourceId}.pdf", $headers);
        }

        $disk = Storage::disk('protected-media');
        $filePath = "downloads/{$courseSlug}/part_{$partNumber}/{$resourceId}.pdf";

        if ($disk->exists($filePath)) {
            $absolutePath = $disk->path($filePath);
            if (is_file($absolutePath)) {
                return response()->file($absolutePath, $headers);
            }

            return $disk->response($filePath, "{$resourceId}.pdf", $headers);
        }

        if ($part && !empty($part->pdf_url) && !$relPath && (str_starts_with($part->pdf_url, 'http://') || str_starts_with($part->pdf_url, 'https://'))) {
            return redirect()->away($part->pdf_url);
        }

        if (!app()->environment('local', 'testing')) {
            abort(404, 'Protected resource file not found.');
        }

        return response($this->buildSampleProtectedPdf("Resource: {$resourceId}", 'KNZiN Resource Attachment'), 200, $headers);
    }

    /**
     * @return array{0: ?Course, 1: ?CoursePart, 2: bool}
     */
    private function authorizeProtectedMedia(string $courseSlug, string|int $partNumber, string $modality, Request $request): array
    {
        $course = Course::where('slug', $courseSlug)->first();
        $part = $course
            ? CoursePart::where('course_id', $course->id)->where('part_number', (int) $partNumber)->first()
            : null;

        if ($part) {
            if ($modality === 'resource') {
                $partSections = is_array($part->lesson_sections) ? $part->lesson_sections : [];
                $courseSettings = is_array($course?->section_settings) ? $course->section_settings : [];
                $resourcesEnabled = $partSections['resources_enabled']
                    ?? ($courseSettings['attached_files']['enabled'] ?? true);
                if ($resourcesEnabled === false) {
                    abort(403, 'Attached resources section is disabled for this lesson part.');
                }
            } else {
                $types = is_array($part->resource_types) ? $part->resource_types : ['video', 'pdf'];
                if (!in_array($modality, $types, true)) {
                    abort(403, 'Requested media modality is disabled for this lesson part.');
                }
            }
        }

        $isFree = $part ? (bool) ($part->is_free ?? ((int) $partNumber === 1)) : ((int) $partNumber === 1);

        // Enforce maximum anti-download / anti-hotlink / anti-ripper guards across ALL lesson parts (free & paid)
        $this->enforceAntiDownloadGuards($request, $modality, $isFree);

        if (!$isFree) {
            if (!$request->hasValidSignature() && !$request->hasValidSignature(false)) {
                abort(403, 'Invalid or expired media signature.');
            }

            $authUser = $request->user('sanctum') ?? auth('sanctum')->user();
            $signedUid = $request->query('uid');

            if ($authUser && $signedUid && (string) $authUser->id !== (string) $signedUid) {
                abort(403, 'Cross-account media token replay is forbidden.');
            }

            $allowedMediaDests = in_array($modality, ['pdf', 'resource'], true)
                ? ['video', 'audio', 'iframe', 'embed', 'object', 'image', 'empty']
                : ['video', 'audio', 'empty'];
            $fetchDest = strtolower((string) $request->header('Sec-Fetch-Dest', ''));
            if (!$authUser && $fetchDest !== '' && !in_array($fetchDest, $allowedMediaDests, true)) {
                abort(403, 'Unauthenticated or private-tab media access is forbidden.');
            }

            $targetUser = $authUser ?: ($signedUid ? User::find($signedUid) : null);
            if (!$targetUser || ($course && $part && !app(EntitlementService::class)->hasAccess($targetUser, $course, $part))) {
                abort(403, 'Active course entitlement is required to stream this resource.');
            }
        }

        return [$course, $part, $isFree];
    }

    /**
     * Multi-layer anti-download, anti-hotlink, and anti-CLI-downloader enforcement.
     */
    private function enforceAntiDownloadGuards(Request $request, string $modality, bool $isFree): void
    {
        // 1. Always block direct browser tab / Save-Link-As top-level document navigation
        $fetchMode = strtolower((string) $request->header('Sec-Fetch-Mode', ''));
        $fetchDest = strtolower((string) $request->header('Sec-Fetch-Dest', ''));
        if ($fetchMode === 'navigate' || $fetchDest === 'document') {
            abort(403, 'Direct browser navigation or saving protected media is forbidden.');
        }

        // 2. Block cross-site hotlinking and address-bar / detached bookmark requests (Sec-Fetch-Site: none or cross-site)
        $fetchSite = strtolower((string) $request->header('Sec-Fetch-Site', ''));
        if ($fetchSite !== '' && !in_array($fetchSite, ['same-origin', 'same-site'], true)) {
            abort(403, 'Cross-site or detached direct access to protected media is forbidden.');
        }

        // 3. Block known CLI & automated media downloaders (curl, wget, yt-dlp, ffmpeg, IDM, aria2, etc.)
        $userAgent = (string) $request->userAgent();
        if ($userAgent !== '' && preg_match(self::BLOCKED_DOWNLOADER_UA_PATTERN, $userAgent) === 1) {
            abort(403, 'Automated media download clients are blocked.');
        }

        // 4. Enforce strict Origin / Referer host allowlist whenever either header is sent
        $allowedHosts = $this->resolveAllowedMediaHosts($request);
        foreach (['Origin', 'Referer'] as $headerName) {
            $headerVal = trim((string) $request->header($headerName, ''));
            if ($headerVal === '' || strtolower($headerVal) === 'null') {
                continue;
            }
            $parsedHost = strtolower((string) parse_url($headerVal, PHP_URL_HOST));
            if ($parsedHost === '' || !in_array($parsedHost, $allowedHosts, true)) {
                abort(403, 'External hotlinking to KNZiN media is forbidden.');
            }
        }

        // 5. In production, require browser context (allowed Origin/Referer or same-origin/same-site Sec-Fetch-Site)
        //    and block bare detached fetches (e.g. copied links pasted into external players/downloaders).
        if (app()->isProduction()) {
            $hasBrowserOrigin = trim((string) $request->header('Origin', '')) !== ''
                || trim((string) $request->header('Referer', '')) !== ''
                || in_array($fetchSite, ['same-origin', 'same-site'], true);

            if (!$hasBrowserOrigin) {
                abort(403, 'Protected media must be played strictly inside the KNZiN platform.');
            }

            if ($isFree && $request->has('signature') && !$request->hasValidSignature() && !$request->hasValidSignature(false)) {
                abort(403, 'Invalid or expired media signature.');
            }

            if ($isFree && $modality !== 'resource') {
                // Free preview URLs generated by MediaProtectionService/CoursePartResource are signed;
                // block stale/unsigned scraping of /api/v1/media/* in production unless carrying a valid signature.
                if (!$request->hasValidSignature() && !$request->hasValidSignature(false)) {
                    abort(403, 'Signed in-app media session is required.');
                }
            }
        }
    }

    /**
     * @return array<int, string>
     */
    private function resolveAllowedMediaHosts(Request $request): array
    {
        $candidates = array_merge(
            [
                (string) $request->getHost(),
                (string) parse_url((string) config('app.url', ''), PHP_URL_HOST),
                (string) parse_url((string) config('app.frontend_url', env('FRONTEND_URL', '')), PHP_URL_HOST),
            ],
            array_map(
                static fn (string $origin): string => (string) parse_url(trim($origin), PHP_URL_HOST),
                (array) config('cors.allowed_origins', [])
            )
        );

        $hosts = [];
        foreach ($candidates as $host) {
            $clean = strtolower(trim($host));
            if ($clean !== '') {
                $hosts[] = $clean;
                if (str_starts_with($clean, 'www.')) {
                    $hosts[] = substr($clean, 4);
                } elseif (!in_array($clean, ['localhost', '127.0.0.1'], true) && !str_contains($clean, 'api.')) {
                    $hosts[] = 'www.' . $clean;
                }
            }
        }

        return array_values(array_unique($hosts));
    }

    /**
     * Delegates authorized public-disk media streaming directly to Nginx `sendfile()` via `X-Accel-Redirect`
     * when `MEDIA_X_ACCEL_PREFIX` (e.g., `/_protected_storage`) is configured on production servers.
     *
     * @param array<string, string> $headers
     */
    private function buildXAccelRedirectResponse(string $relPath, array $headers): ?Response
    {
        $prefix = trim((string) config('filesystems.media_x_accel_prefix', ''));
        if ($prefix === '') {
            return null;
        }

        $safeRelPath = ltrim(str_replace('\\', '/', $relPath), '/');
        if ($safeRelPath === '' || str_contains($safeRelPath, '..')) {
            return null;
        }

        $encodedPath = implode('/', array_map('rawurlencode', explode('/', $safeRelPath)));
        $headers['X-Accel-Redirect'] = rtrim($prefix, '/') . '/' . $encodedPath;
        $headers['X-Accel-Buffering'] = 'no';

        return response('', 200, $headers);
    }

    private function resolveCustomResourceUrl(?Course $course, ?CoursePart $part, string $resourceId): ?string
    {
        $partResources = is_array($part?->lesson_sections['resources'] ?? null)
            ? $part->lesson_sections['resources']
            : [];
        foreach ($partResources as $item) {
            if (is_array($item) && (string) ($item['id'] ?? '') === $resourceId && !empty($item['url'])) {
                return (string) $item['url'];
            }
        }

        $courseResources = is_array($course?->section_settings['attached_files']['items'] ?? null)
            ? $course->section_settings['attached_files']['items']
            : [];
        foreach ($courseResources as $item) {
            if (is_array($item) && (string) ($item['id'] ?? '') === $resourceId && !empty($item['url'])) {
                return (string) $item['url'];
            }
        }

        return null;
    }

    private function extractStorageRelPath(?string $url): ?string
    {
        if (!$url) {
            return null;
        }

        $path = str_starts_with($url, 'http://') || str_starts_with($url, 'https://')
            ? (string) parse_url($url, PHP_URL_PATH)
            : $url;

        if (str_starts_with($path, '/storage/')) {
            $rel = ltrim(substr($path, strlen('/storage/')), '/');
            UploadedMediaAsset::ensureRestoredOnPublicDisk($rel);

            return $rel;
        }

        return null;
    }

    private function buildSampleProtectedPdf(string $subtitle, string $title = 'KNZiN Certified Practical Study Guide'): string
    {
        return "%PDF-1.4\n"
            . "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n"
            . "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n"
            . "3 0 obj << /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >> endobj\n"
            . "4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n"
            . "5 0 obj << /Length 120 >> stream\n"
            . "BT /F1 18 Tf 72 700 Td ({$title}) Tj /F1 12 Tf 0 -30 Td ({$subtitle}) Tj ET\n"
            . "endstream endobj\n"
            . "xref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000241 00000 n \n0000000309 00000 n \n"
            . "trailer << /Size 6 /Root 1 0 R >>\nstartxref\n480\n%%EOF\n";
    }
}

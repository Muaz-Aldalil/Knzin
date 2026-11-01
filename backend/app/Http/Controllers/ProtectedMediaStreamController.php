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
    public function streamVideo(string $courseSlug, string|int $partNumber, Request $request): Response
    {
        [, $part] = $this->authorizeProtectedMedia($courseSlug, $partNumber, 'video', $request);

        $headers = [
            'Content-Type' => 'video/mp4',
            'Cache-Control' => 'private, no-store, max-age=0',
            'X-Content-Type-Options' => 'nosniff',
            'Content-Disposition' => 'inline',
        ];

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

            return Storage::disk('public')->response($relPath, null, $headers);
        }

        $disk = Storage::disk('protected-media');
        $filePath = "videos/{$courseSlug}/part_{$partNumber}.mp4";

        if ($disk->exists($filePath)) {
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

        $headers = [
            'Content-Type' => 'audio/mpeg',
            'Cache-Control' => 'private, no-store, max-age=0',
            'X-Content-Type-Options' => 'nosniff',
            'Content-Disposition' => 'inline',
        ];

        $relPath = $this->extractStorageRelPath($part?->audio_url);
        if ($relPath && Storage::disk('public')->exists($relPath)) {
            return Storage::disk('public')->response($relPath, null, $headers);
        }

        $disk = Storage::disk('protected-media');
        $filePath = "audio/{$courseSlug}/part_{$partNumber}.mp3";
        if ($disk->exists($filePath)) {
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

        $headers = [
            'Content-Type' => 'application/pdf',
            'Cache-Control' => 'private, no-store, max-age=0',
            'X-Content-Type-Options' => 'nosniff',
            'Content-Disposition' => 'inline; filename="lesson.pdf"',
        ];

        $relPath = $this->extractStorageRelPath($part?->pdf_url);
        if ($relPath && Storage::disk('public')->exists($relPath)) {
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

        [, $part] = $this->authorizeProtectedMedia($courseSlug, $partNumber, 'pdf', $request);

        // Downloading PDFs as attachments is prohibited; always serve inline inside the app (Law 6)
        $headers = [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="lesson.pdf"',
            'Cache-Control' => 'private, no-store, max-age=0',
            'X-Content-Type-Options' => 'nosniff',
        ];

        $relPath = $this->extractStorageRelPath($part?->pdf_url);
        if ($relPath && Storage::disk('public')->exists($relPath)) {
            return Storage::disk('public')->response($relPath, "{$resourceId}.pdf", $headers);
        }

        $disk = Storage::disk('protected-media');
        $filePath = "downloads/{$courseSlug}/part_{$partNumber}/{$resourceId}.pdf";

        if ($disk->exists($filePath)) {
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
            $types = is_array($part->resource_types) ? $part->resource_types : ['video', 'pdf'];
            if (!in_array($modality, $types, true)) {
                abort(403, 'Requested media modality is disabled for this lesson part.');
            }
        }

        $isFree = $part ? (bool) ($part->is_free ?? ((int) $partNumber === 1)) : ((int) $partNumber === 1);

        if (!$isFree) {
            if (!$request->hasValidSignature() && !$request->hasValidSignature(false)) {
                abort(403, 'Invalid or expired media signature.');
            }

            // Block direct address-bar / Incognito tab navigation
            $fetchMode = strtolower((string) $request->header('Sec-Fetch-Mode', ''));
            $fetchDest = strtolower((string) $request->header('Sec-Fetch-Dest', ''));
            if ($fetchMode === 'navigate' || $fetchDest === 'document') {
                abort(403, 'Direct browser navigation to protected media is forbidden.');
            }

            $authUser = $request->user('sanctum') ?? auth('sanctum')->user();
            $signedUid = $request->query('uid');

            if ($authUser && $signedUid && (string) $authUser->id !== (string) $signedUid) {
                abort(403, 'Cross-account media token replay is forbidden.');
            }

            $allowedMediaDests = $modality === 'pdf'
                ? ['video', 'audio', 'iframe', 'embed', 'object', 'empty']
                : ['video', 'audio'];
            if (!$authUser && !in_array($fetchDest, $allowedMediaDests, true)) {
                abort(403, 'Unauthenticated or private-tab media access is forbidden.');
            }

            $targetUser = $authUser ?: ($signedUid ? User::find($signedUid) : null);
            if (!$targetUser || ($course && $part && !app(EntitlementService::class)->hasAccess($targetUser, $course, $part))) {
                abort(403, 'Active course entitlement is required to stream this resource.');
            }
        }

        return [$course, $part, $isFree];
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

<?php

namespace App\Services;

use App\Models\Course;
use App\Models\CoursePart;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\URL;

class MediaProtectionService
{
    public const TOKEN_VALIDITY_SECONDS = 900; // 15 minutes max per Constitution

    public function __construct(protected EntitlementService $entitlementService)
    {
    }

    protected function isLocalStorageUrl(?string $url): bool
    {
        if (!$url) {
            return false;
        }
        $path = str_starts_with($url, 'http://') || str_starts_with($url, 'https://')
            ? (string) parse_url($url, PHP_URL_PATH)
            : $url;

        return str_starts_with($path, '/storage/');
    }

    protected function isExternalEmbedVideoUrl(?string $url): bool
    {
        if (!$url || $this->isLocalStorageUrl($url)) {
            return false;
        }

        return str_contains($url, 'youtube.com')
            || str_contains($url, 'youtu.be')
            || str_contains($url, 'vimeo.com');
    }

    /**
     * Generate signed playback authorization response according to playback-auth.contract.md.
     */
    public function generatePlaybackToken(?User $user, Course $course, CoursePart $part): array
    {
        $partNumber = (int) $part->part_number;
        $isFree = (bool) ($part->is_free ?? ($partNumber === 1));
        $types = is_array($part->resource_types) ? $part->resource_types : ['video', 'pdf'];

        $hasVideo = in_array('video', $types, true);
        $hasAudio = in_array('audio', $types, true);
        $hasPdf = in_array('pdf', $types, true);

        $expiresAt = Carbon::now('UTC')->addSeconds(self::TOKEN_VALIDITY_SECONDS);

        // Free preview part (part 1 by default, or any part configured as free by admin)
        if ($isFree) {
            $streamUrl = null;
            if ($hasVideo) {
                $streamUrl = (!empty($part->video_url) && !$this->isLocalStorageUrl($part->video_url))
                    ? $part->video_url
                    : url("/api/v1/media/stream/{$course->slug}/{$partNumber}");
            }

            $audioUrl = null;
            if ($hasAudio && !empty($part->audio_url)) {
                $audioUrl = $this->isLocalStorageUrl((string) $part->audio_url)
                    ? URL::temporarySignedRoute('api.media.audio', $expiresAt, [
                        'courseSlug' => $course->slug,
                        'partNumber' => $partNumber,
                    ])
                    : $part->audio_url;
            }

            $pdfUrl = null;
            if ($hasPdf && !empty($part->pdf_url)) {
                $pdfUrl = $this->isLocalStorageUrl((string) $part->pdf_url)
                    ? URL::temporarySignedRoute('api.media.pdf', $expiresAt, [
                        'courseSlug' => $course->slug,
                        'partNumber' => $partNumber,
                    ])
                    : $part->pdf_url;
            }

            return [
                'course_slug' => $course->slug,
                'part_number' => $partNumber,
                'part_title_ar' => $part->title_ar,
                'part_title_en' => $part->title_en,
                'preview_summary_ar' => $part->preview_summary_ar ?? $part->syllabus_ar,
                'preview_summary_en' => $part->preview_summary_en ?? $part->syllabus_en,
                'has_video' => $hasVideo,
                'has_audio' => $hasAudio,
                'has_pdf' => $hasPdf,
                'audio_url' => $audioUrl,
                'audio_title_ar' => $part->audio_title_ar ?? $part->title_ar,
                'audio_title_en' => $part->audio_title_en ?? $part->title_en,
                'pdf_url' => $pdfUrl,
                'pdf_title_ar' => $part->pdf_title_ar,
                'pdf_title_en' => $part->pdf_title_en,
                'stream' => [
                    'stream_url' => $streamUrl,
                    'format' => $hasVideo ? 'hls' : 'none',
                    'expires_at' => null,
                    'validity_seconds' => null,
                ],
                'watermark' => null,
            ];
        }

        $isAr = \App\Http\Middleware\SetApiLocale::isArabic(request());

        // Paid parts: Requires authenticated learner with verified entitlement
        if (!$user) {
            return [
                'error' => 'ERR_UNAUTHORIZED',
                'message' => $isAr
                    ? 'يرجى تسجيل الدخول أو إدخال بريدك للوصول إلى هذا المحتوى المدفوع.'
                    : 'Please sign in or enter your email to access this paid lesson.',
                'status_code' => 401,
            ];
        }

        if (!$this->entitlementService->hasAccess($user, $course, $part)) {
            return [
                'error' => 'ERR_PART_LOCKED',
                'message' => $isAr
                    ? 'يجب شراء هذا الجزء التدريبي أو باقة الدورة الكاملة للمشاهدة.'
                    : 'Please purchase this lesson part or the full course bundle to unlock access.',
                'status_code' => 403,
                'pricing' => [
                    'part_price_cents' => (int) $part->part_price_cents,
                    'part_promotional_tickets' => (int) $part->part_promotional_tickets,
                    'bundle_price_cents' => (int) $course->bundle_price_cents,
                    'bundle_promotional_tickets' => (int) $course->bundle_promotional_tickets,
                ],
            ];
        }

        $signedStreamUrl = null;
        if ($hasVideo) {
            if ($this->isExternalEmbedVideoUrl($part->video_url)) {
                $signedStreamUrl = $part->video_url;
            } else {
                $signedStreamUrl = URL::temporarySignedRoute(
                    'api.media.stream',
                    $expiresAt,
                    [
                        'courseSlug' => $course->slug,
                        'partNumber' => $partNumber,
                        'uid' => $user->id,
                    ]
                );
            }
        }

        $signedAudioUrl = null;
        if ($hasAudio && !empty($part->audio_url)) {
            $signedAudioUrl = URL::temporarySignedRoute(
                'api.media.audio',
                $expiresAt,
                [
                    'courseSlug' => $course->slug,
                    'partNumber' => $partNumber,
                    'uid' => $user->id,
                ]
            );
        }

        $signedPdfUrl = null;
        if ($hasPdf && !empty($part->pdf_url)) {
            $signedPdfUrl = URL::temporarySignedRoute(
                'api.media.pdf',
                $expiresAt,
                [
                    'courseSlug' => $course->slug,
                    'partNumber' => $partNumber,
                    'uid' => $user->id,
                ]
            );
        }

        return [
            'course_slug' => $course->slug,
            'part_number' => $partNumber,
            'part_title_ar' => $part->title_ar,
            'part_title_en' => $part->title_en,
            'preview_summary_ar' => $part->preview_summary_ar ?? $part->syllabus_ar,
            'preview_summary_en' => $part->preview_summary_en ?? $part->syllabus_en,
            'has_video' => $hasVideo,
            'has_audio' => $hasAudio,
            'has_pdf' => $hasPdf,
            'audio_url' => $signedAudioUrl,
            'audio_title_ar' => $part->audio_title_ar ?? $part->title_ar,
            'audio_title_en' => $part->audio_title_en ?? $part->title_en,
            'pdf_url' => $signedPdfUrl,
            'pdf_title_ar' => $part->pdf_title_ar,
            'pdf_title_en' => $part->pdf_title_en,
            'stream' => [
                'stream_url' => $signedStreamUrl,
                'format' => $hasVideo ? 'hls' : 'none',
                'expires_at' => $hasVideo ? $expiresAt->toIso8601String() : null,
                'validity_seconds' => $hasVideo ? self::TOKEN_VALIDITY_SECONDS : null,
            ],
            'watermark' => [
                'account_email' => $user->email,
                'learner_code' => $user->learner_code,
                'rendered_at' => Carbon::now('UTC')->format('d M Y H:i'),
            ],
        ];
    }

    /**
     * Generate signed download token response according to downloads.contract.md.
     */
    public function generateDownloadToken(User $user, Course $course, CoursePart $part, string $resourceId): array
    {
        $isAr = \App\Http\Middleware\SetApiLocale::isArabic(request());

        if (!preg_match('/^[a-zA-Z0-9_-]+$/', $resourceId)) {
            return [
                'error' => 'ERR_INVALID_RESOURCE_ID',
                'message' => $isAr ? 'معرف الملف غير صالح.' : 'The requested file reference is invalid.',
                'status_code' => 400,
            ];
        }

        $types = is_array($part->resource_types) ? $part->resource_types : ['video', 'pdf'];
        if (!in_array('pdf', $types, true)) {
            return [
                'error' => 'ERR_RESOURCE_DISABLED',
                'message' => $isAr
                    ? 'تم تعطيل الملف المرفق لهذا الجزء التدريبي.'
                    : 'The downloadable attachment is currently disabled for this lesson part.',
                'status_code' => 403,
            ];
        }

        $isFree = (bool) ($part->is_free ?? ($part->part_number === 1));

        if (!$isFree && !$this->entitlementService->hasAccess($user, $course, $part)) {
            return [
                'error' => 'ERR_RESOURCE_LOCKED',
                'message' => $isAr
                    ? 'الملفات المرفقة متاحة حصرياً للمتدربين المشتركين في هذا الجزء أو باقة الدورة.'
                    : 'Downloadable attachments are available exclusively to learners enrolled in this part or course bundle.',
                'status_code' => 403,
            ];
        }

        $expiresAt = Carbon::now('UTC')->addSeconds(self::TOKEN_VALIDITY_SECONDS);

        $downloadUrl = URL::temporarySignedRoute(
            'api.media.download',
            $expiresAt,
            [
                'courseSlug' => $course->slug,
                'partNumber' => (int) $part->part_number,
                'resourceId' => $resourceId,
                'uid' => $user->id,
            ]
        );

        return [
            'resource_id' => $resourceId,
            'filename' => "{$course->slug}_part_{$part->part_number}_{$resourceId}.pdf",
            'mime_type' => 'application/pdf',
            'size_bytes' => 1048576,
            'download_url' => $downloadUrl,
            'expires_at' => $expiresAt->toIso8601String(),
            'validity_seconds' => self::TOKEN_VALIDITY_SECONDS,
        ];
    }
}

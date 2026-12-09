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
     * Build a short-lived, user-bound (when paid) signed media URL for local storage assets,
     * keeping external embed URLs (YouTube/Vimeo) intact so raw /storage/ paths never leak to learners.
     */
    public function buildSignedMediaUrl(
        string $modality,
        Course $course,
        CoursePart $part,
        ?User $user = null,
        bool $isFree = false
    ): ?string {
        $rawUrl = match ($modality) {
            'video' => $part->video_url,
            'audio' => $part->audio_url,
            'pdf' => $part->pdf_url,
            default => null,
        };

        if (empty($rawUrl)) {
            return null;
        }

        if ($modality === 'video' && $this->isExternalEmbedVideoUrl($rawUrl)) {
            return $rawUrl;
        }

        if (!$this->isLocalStorageUrl((string) $rawUrl)) {
            return $rawUrl;
        }

        $routeName = match ($modality) {
            'video' => 'api.media.stream',
            'audio' => 'api.media.audio',
            'pdf' => 'api.media.pdf',
            default => null,
        };

        if ($routeName === null) {
            return null;
        }

        $params = [
            'courseSlug' => $course->slug,
            'partNumber' => (int) $part->part_number,
        ];

        if ($user && (!$isFree || $user->canExploreAllCourses())) {
            $params['uid'] = $user->id;
        }

        return URL::temporarySignedRoute(
            $routeName,
            Carbon::now('UTC')->addSeconds(self::TOKEN_VALIDITY_SECONDS),
            $params
        );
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
                    : URL::temporarySignedRoute('api.media.stream', $expiresAt, [
                        'courseSlug' => $course->slug,
                        'partNumber' => $partNumber,
                    ]);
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
                'video_orientation' => in_array($part->video_orientation, ['landscape', 'portrait'], true)
                    ? $part->video_orientation
                    : 'landscape',
                'video_poster_url' => $part->video_poster_url,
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
            'video_orientation' => in_array($part->video_orientation, ['landscape', 'portrait'], true)
                ? $part->video_orientation
                : 'landscape',
            'video_poster_url' => $part->video_poster_url,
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
     * Generate signed temporary inline view URL for lesson trade attachment (PDF or chart image).
     * Supports free preview parts for guests and strictly enforces entitlement on paid parts.
     */
    public function generateDownloadToken(?User $user, Course $course, CoursePart $part, string $resourceId): array
    {
        $isAr = \App\Http\Middleware\SetApiLocale::isArabic(request());

        if (!preg_match('/^[a-zA-Z0-9_-]+$/', $resourceId)) {
            return [
                'error' => 'ERR_INVALID_RESOURCE_ID',
                'message' => $isAr ? 'معرف الملف غير صالح.' : 'The requested file reference is invalid.',
                'status_code' => 400,
            ];
        }

        $partSections = is_array($part->lesson_sections) ? $part->lesson_sections : [];
        $courseSettings = is_array($course->section_settings) ? $course->section_settings : [];
        $resourcesSectionEnabled = $partSections['resources_enabled']
            ?? ($courseSettings['attached_files']['enabled'] ?? true);

        if ($resourcesSectionEnabled === false) {
            return [
                'error' => 'ERR_RESOURCE_DISABLED',
                'message' => $isAr
                    ? 'تم تعطيل قسم الملفات والمخططات لهذا الجزء التدريبي.'
                    : 'Attached files and charts are currently disabled for this lesson part.',
                'status_code' => 403,
            ];
        }

        $customItem = $this->findCustomResourceItem($course, $part, $resourceId);
        $types = is_array($part->resource_types) ? $part->resource_types : ['video', 'pdf'];
        if ($customItem === null && !in_array('pdf', $types, true)) {
            return [
                'error' => 'ERR_RESOURCE_DISABLED',
                'message' => $isAr
                    ? 'تم تعطيل الملف المرفق لهذا الجزء التدريبي.'
                    : 'The downloadable attachment is currently disabled for this lesson part.',
                'status_code' => 403,
            ];
        }

        $isFreeCourse = (int) $course->bundle_price_cents === 0;
        $isFree = (bool) ($part->is_free || ((int) $part->part_number === 1) || $isFreeCourse);

        if (!$isFree) {
            if (!$user) {
                return [
                    'error' => 'ERR_UNAUTHORIZED',
                    'message' => $isAr
                        ? 'يرجى تسجيل الدخول لفتح الملف المرفق.'
                        : 'Please sign in to view this lesson resource.',
                    'status_code' => 401,
                ];
            }

            if (!$this->entitlementService->hasAccess($user, $course, $part)) {
                return [
                    'error' => 'ERR_RESOURCE_LOCKED',
                    'message' => $isAr
                        ? 'الملفات المرفقة متاحة حصرياً للمتدربين المشتركين في هذا الجزء أو باقة الدورة.'
                        : 'Downloadable attachments are available exclusively to learners enrolled in this part or course bundle.',
                    'status_code' => 403,
                ];
            }
        }

        $expiresAt = Carbon::now('UTC')->addSeconds(self::TOKEN_VALIDITY_SECONDS);

        $routeParams = [
            'courseSlug' => $course->slug,
            'partNumber' => (int) $part->part_number,
            'resourceId' => $resourceId,
        ];
        if ($user) {
            $routeParams['uid'] = $user->id;
        }

        $downloadUrl = URL::temporarySignedRoute(
            'api.media.download',
            $expiresAt,
            $routeParams
        );

        $resourceType = (string) ($customItem['type'] ?? 'pdf');
        $customUrl = (string) ($customItem['url'] ?? '');
        $ext = strtolower(pathinfo((string) parse_url($customUrl, PHP_URL_PATH), PATHINFO_EXTENSION));
        $isImage = in_array($resourceType, ['image', 'chart'], true)
            || in_array($ext, ['png', 'jpg', 'jpeg', 'jfif', 'webp', 'gif', 'avif', 'bmp', 'svg'], true);
        $mimeType = match ($ext) {
            'png' => 'image/png',
            'jpg', 'jpeg', 'jfif' => 'image/jpeg',
            'webp' => 'image/webp',
            'gif' => 'image/gif',
            'svg' => 'image/svg+xml',
            default => $isImage ? 'image/png' : 'application/pdf',
        };

        return [
            'resource_id' => $resourceId,
            'filename' => "{$course->slug}_part_{$part->part_number}_{$resourceId}." . ($ext ?: 'pdf'),
            'mime_type' => $mimeType,
            'resource_type' => $isImage ? 'image' : 'pdf',
            'size_bytes' => 1048576,
            'download_url' => $downloadUrl,
            'expires_at' => $expiresAt->toIso8601String(),
            'validity_seconds' => self::TOKEN_VALIDITY_SECONDS,
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    protected function findCustomResourceItem(Course $course, CoursePart $part, string $resourceId): ?array
    {
        $partResources = is_array($part->lesson_sections['resources'] ?? null)
            ? $part->lesson_sections['resources']
            : [];
        foreach ($partResources as $item) {
            if (is_array($item) && (string) ($item['id'] ?? '') === $resourceId) {
                return $item;
            }
        }

        $courseResources = is_array($course->section_settings['attached_files']['items'] ?? null)
            ? $course->section_settings['attached_files']['items']
            : [];
        foreach ($courseResources as $item) {
            if (is_array($item) && (string) ($item['id'] ?? '') === $resourceId) {
                return $item;
            }
        }

        return null;
    }
}

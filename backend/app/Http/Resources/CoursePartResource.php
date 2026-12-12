<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CoursePartResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $user = $request->user('sanctum') ?? $request->user();
        $isAdminRoute = (bool) $request->is('api/v1/admin/*');
        $canExploreAll = (bool) ($user && method_exists($user, 'canExploreAllCourses') && $user->canExploreAllCourses());
        $courseModel = $this->relationLoaded('course') && $this->course
            ? $this->course
            : null;
        $isFreeCourse = $courseModel
            ? ((int) $courseModel->bundle_price_cents === 0)
            : false;
        $isFree = (bool) ($this->is_free || ((int) $this->part_number === 1) || $isFreeCourse);

        $hasEntitlement = false;
        if ($user && !$canExploreAll && !$isFree) {
            if ($courseModel && (string) $courseModel->getAttribute('_prefetched_entitlement_user_id') === (string) $user->id) {
                $hasBundle = (bool) $courseModel->getAttribute('_prefetched_entitlement_bundle');
                $partMap = $courseModel->getAttribute('_prefetched_entitlement_part_ids');
                $hasEntitlement = $hasBundle || (is_array($partMap) && isset($partMap[(string) $this->id]));
            } else {
                $hasEntitlement = \App\Models\CourseEntitlement::query()
                    ->effective($user->id, $this->course_id, $this->id)
                    ->exists();
            }
        }

        $isUnlocked = $isAdminRoute || $canExploreAll || $isFree || $hasEntitlement;
        $types = is_array($this->resource_types) ? $this->resource_types : ['video', 'pdf'];

        $hasVideo = in_array('video', $types, true);
        $hasAudio = in_array('audio', $types, true);
        $hasPdf = in_array('pdf', $types, true);

        $lessonSections = is_array($this->lesson_sections) ? $this->lesson_sections : null;
        if ($lessonSections !== null && !$isAdminRoute && isset($lessonSections['resources']) && is_array($lessonSections['resources'])) {
            $lessonSections['resources'] = array_values(array_map(
                static function ($item) {
                    if (!is_array($item)) {
                        return $item;
                    }
                    $item['url'] = null;
                    return $item;
                },
                $lessonSections['resources']
            ));
        }

        $courseModel = $courseModel
            ?? \App\Models\Course::query()->select(['id', 'slug', 'bundle_price_cents'])->find($this->course_id);

        $mediaService = app(\App\Services\MediaProtectionService::class);
        $resolvedVideoUrl = null;
        $resolvedAudioUrl = null;
        $resolvedPdfUrl = null;
        $adminVideoPreviewUrl = null;

        if ($isAdminRoute) {
            $resolvedVideoUrl = $this->video_url;
            $resolvedAudioUrl = $this->audio_url;
            $resolvedPdfUrl = $this->pdf_url;
            if ($courseModel && !empty($this->video_url)) {
                $adminVideoPreviewUrl = $mediaService->buildSignedMediaUrl('video', $courseModel, $this->resource, $user, $isFree);
            }
        } elseif ($isUnlocked && $courseModel) {
            $resolvedVideoUrl = $hasVideo
                ? $mediaService->buildSignedMediaUrl('video', $courseModel, $this->resource, $user, $isFree)
                : null;
            $resolvedAudioUrl = $hasAudio
                ? $mediaService->buildSignedMediaUrl('audio', $courseModel, $this->resource, $user, $isFree)
                : null;
            $resolvedPdfUrl = $hasPdf
                ? $mediaService->buildSignedMediaUrl('pdf', $courseModel, $this->resource, $user, $isFree)
                : null;
        }

        return [
            'id' => $this->id,
            'course_id' => $this->course_id,
            'part_number' => (int) $this->part_number,
            'title_ar' => $this->title_ar,
            'title_en' => $this->title_en,
            'preview_summary_ar' => $this->preview_summary_ar ?? $this->syllabus_ar,
            'preview_summary_en' => $this->preview_summary_en ?? $this->syllabus_en,
            'syllabus_ar' => $this->syllabus_ar,
            'syllabus_en' => $this->syllabus_en,
            'part_price_cents' => (int) $this->part_price_cents,
            'part_promotional_tickets' => (int) $this->part_promotional_tickets,
            'display_price_label' => $this->display_price_label,
            'resource_types' => $types,
            'has_video' => $hasVideo,
            'has_audio' => $hasAudio,
            'has_pdf' => $hasPdf,
            'is_free' => $isFree,
            'is_unlocked' => $isUnlocked,
            'is_active' => (bool) $this->is_active,
            'video_url' => $resolvedVideoUrl,
            'video_preview_url' => $adminVideoPreviewUrl,
            'video_orientation' => in_array($this->video_orientation, ['landscape', 'portrait'], true)
                ? $this->video_orientation
                : 'landscape',
            'video_poster_url' => $this->video_poster_url,
            'audio_url' => $resolvedAudioUrl,
            'audio_title_ar' => $this->audio_title_ar ?? $this->title_ar,
            'audio_title_en' => $this->audio_title_en ?? $this->title_en,
            'pdf_url' => $resolvedPdfUrl,
            'pdf_title_ar' => $this->pdf_title_ar,
            'pdf_title_en' => $this->pdf_title_en,
            'lesson_sections' => $lessonSections,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}

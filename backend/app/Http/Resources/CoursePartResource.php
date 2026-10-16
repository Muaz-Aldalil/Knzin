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
        $isAdmin = (bool) ($request->is('api/v1/admin/*') || $request->user('sanctum')?->isAdmin());
        $isFree = (bool) ($this->is_free ?? ($this->part_number === 1));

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
            'resource_types' => $this->resource_types ?? ['video', 'pdf'],
            'has_video' => in_array('video', $this->resource_types ?? ['video', 'pdf'], true),
            'has_audio' => in_array('audio', $this->resource_types ?? [], true) || !empty($this->audio_url),
            'has_pdf' => in_array('pdf', $this->resource_types ?? ['video', 'pdf'], true) && !empty($this->pdf_url),
            'duration_minutes' => (int) $this->duration_minutes,
            'is_free' => $isFree,
            'is_active' => (bool) $this->is_active,
            'video_url' => ($isAdmin || $isFree) ? $this->video_url : null,
            'audio_url' => ($isAdmin || $isFree) ? $this->audio_url : null,
            'audio_title_ar' => $this->audio_title_ar ?? $this->title_ar,
            'audio_title_en' => $this->audio_title_en ?? $this->title_en,
            'pdf_url' => ($isAdmin || $isFree) ? $this->pdf_url : null,
            'pdf_title_ar' => $this->pdf_title_ar,
            'pdf_title_en' => $this->pdf_title_en,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}

<?php

namespace App\Http\Requests\Admin;

use App\Rules\SafeMediaUrl;

class UpdateCoursePartRequest extends AdminFormRequest
{
    public function rules(): array
    {
        return [
            'title_ar' => ['sometimes', 'required', 'string', 'max:255'],
            'title_en' => ['sometimes', 'required', 'string', 'max:255'],
            'syllabus_ar' => ['nullable', 'string'],
            'syllabus_en' => ['nullable', 'string'],
            'preview_summary_ar' => ['nullable', 'string'],
            'preview_summary_en' => ['nullable', 'string'],
            'description_ar' => ['nullable', 'string'],
            'description_en' => ['nullable', 'string'],
            'part_number' => ['nullable', 'integer', 'min:1'],
            'part_price_cents' => ['nullable', 'integer', 'min:0'],
            'part_promotional_tickets' => ['nullable', 'integer', 'min:0'],
            'display_price_label' => ['nullable', 'string', 'max:100'],
            'duration_minutes' => ['nullable', 'integer', 'min:0'],
            'video_storage_path' => ['nullable', 'string', 'max:500'],
            'video_url' => ['nullable', 'string', 'max:1000', new SafeMediaUrl()],
            'audio_url' => ['nullable', 'string', 'max:1000', new SafeMediaUrl()],
            'audio_title_ar' => ['nullable', 'string', 'max:255'],
            'audio_title_en' => ['nullable', 'string', 'max:255'],
            'pdf_storage_path' => ['nullable', 'string', 'max:500'],
            'pdf_url' => ['nullable', 'string', 'max:1000', new SafeMediaUrl()],
            'pdf_title_ar' => ['nullable', 'string', 'max:255'],
            'pdf_title_en' => ['nullable', 'string', 'max:255'],
            'resource_types' => ['nullable', 'array'],
            'resource_types.*' => ['string', 'in:video,pdf,audio'],
            'is_free' => ['nullable', 'boolean'],
            'is_active' => ['nullable', 'boolean'],
        ];
    }
}

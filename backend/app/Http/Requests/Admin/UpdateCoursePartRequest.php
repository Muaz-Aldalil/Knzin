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
            'part_promotional_tickets' => ['nullable', 'integer', 'min:0'],
            'video_storage_path' => ['nullable', 'string', 'max:500'],
            'video_url' => ['nullable', 'string', 'max:1000', new SafeMediaUrl()],
            'video_orientation' => ['nullable', 'string', 'in:landscape,portrait'],
            'video_poster_url' => ['nullable', 'string', 'max:1000', new SafeMediaUrl()],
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
            'lesson_sections' => ['nullable', 'array'],
            'lesson_sections.summary_enabled' => ['nullable', 'boolean'],
            'lesson_sections.summary_ar' => ['nullable', 'string', 'max:5000'],
            'lesson_sections.summary_en' => ['nullable', 'string', 'max:5000'],
            'lesson_sections.key_points_ar' => ['nullable', 'array', 'max:30'],
            'lesson_sections.key_points_ar.*' => ['nullable', 'string', 'max:400'],
            'lesson_sections.key_points_en' => ['nullable', 'array', 'max:30'],
            'lesson_sections.key_points_en.*' => ['nullable', 'string', 'max:400'],
            'lesson_sections.pro_tip' => ['nullable', 'array'],
            'lesson_sections.pro_tip.enabled' => ['nullable', 'boolean'],
            'lesson_sections.pro_tip.title_ar' => ['nullable', 'string', 'max:200'],
            'lesson_sections.pro_tip.title_en' => ['nullable', 'string', 'max:200'],
            'lesson_sections.pro_tip.content_ar' => ['nullable', 'string', 'max:2000'],
            'lesson_sections.pro_tip.content_en' => ['nullable', 'string', 'max:2000'],
            'lesson_sections.checklist_enabled' => ['nullable', 'boolean'],
            'lesson_sections.checklist_items' => ['nullable', 'array', 'max:30'],
            'lesson_sections.checklist_items.*.title_ar' => ['nullable', 'string', 'max:200'],
            'lesson_sections.checklist_items.*.title_en' => ['nullable', 'string', 'max:200'],
            'lesson_sections.checklist_items.*.desc_ar' => ['nullable', 'string', 'max:1000'],
            'lesson_sections.checklist_items.*.desc_en' => ['nullable', 'string', 'max:1000'],
            'lesson_sections.resources_enabled' => ['nullable', 'boolean'],
            'lesson_sections.resources' => ['nullable', 'array', 'max:20'],
            'lesson_sections.resources.*.id' => ['nullable', 'string', 'max:64', 'regex:/^[a-zA-Z0-9_-]+$/'],
            'lesson_sections.resources.*.title_ar' => ['nullable', 'string', 'max:255'],
            'lesson_sections.resources.*.title_en' => ['nullable', 'string', 'max:255'],
            'lesson_sections.resources.*.type' => ['nullable', 'string', 'in:pdf,image,chart,guide,schematic'],
            'lesson_sections.resources.*.url' => ['nullable', 'string', 'max:1000', new SafeMediaUrl()],
            'lesson_sections.resources.*.size' => ['nullable', 'string', 'max:40'],
            'lesson_sections.notes_enabled' => ['nullable', 'boolean'],
            'lesson_sections.quick_prompts_ar' => ['nullable', 'array', 'max:20'],
            'lesson_sections.quick_prompts_ar.*' => ['nullable', 'string', 'max:240'],
            'lesson_sections.quick_prompts_en' => ['nullable', 'array', 'max:20'],
            'lesson_sections.quick_prompts_en.*' => ['nullable', 'string', 'max:240'],
        ];
    }
}

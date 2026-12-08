<?php

namespace App\Http\Requests\Admin;

use App\Rules\SafeMediaUrl;
use Illuminate\Validation\Rule;

class UpdateCourseRequest extends AdminFormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->has('price_usd_cents') && !$this->has('bundle_price_cents')) {
            $this->merge(['bundle_price_cents' => $this->input('price_usd_cents')]);
        }
    }

    public function rules(): array
    {
        $courseId = $this->route('id') ?? $this->route('course');

        return [
            'title_ar' => ['sometimes', 'required', 'string', 'max:255'],
            'title_en' => ['sometimes', 'required', 'string', 'max:255'],
            'category_ar' => ['nullable', 'string', 'max:120'],
            'category_en' => ['nullable', 'string', 'max:120'],
            'categories' => ['nullable', 'array'],
            'categories.*.name_ar' => ['nullable', 'string', 'max:120'],
            'categories.*.name_en' => ['nullable', 'string', 'max:120'],
            'slug' => ['sometimes', 'nullable', 'string', 'max:255', Rule::unique('courses', 'slug')->ignore($courseId)],
            'description_ar' => ['sometimes', 'required', 'string'],
            'description_en' => ['sometimes', 'required', 'string'],
            'cover_image_url' => ['nullable', 'string', 'max:1000', new SafeMediaUrl()],
            'bundle_price_cents' => ['sometimes', 'required', 'integer', 'min:0'],
            'bundle_promotional_tickets' => ['nullable', 'integer', 'min:0'],
            'sales_base_count' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:10000000'],
            'display_price_label' => ['nullable', 'string', 'max:255'],
            'compare_at_price_cents' => ['nullable', 'integer', 'min:0', 'max:100000000'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['nullable', 'boolean'],
            'curriculum_summary_ar' => ['nullable', 'string'],
            'curriculum_summary_en' => ['nullable', 'string'],
            'outcomes' => ['nullable', 'array'],
            'outcomes.*.title_ar' => ['nullable', 'string', 'max:255'],
            'outcomes.*.title_en' => ['nullable', 'string', 'max:255'],
            'outcomes.*.desc_ar' => ['nullable', 'string'],
            'outcomes.*.desc_en' => ['nullable', 'string'],
            'section_settings' => ['nullable', 'array'],
            'section_settings.outcomes' => ['nullable', 'array'],
            'section_settings.outcomes.enabled' => ['nullable', 'boolean'],
            'section_settings.outcomes.title_ar' => ['nullable', 'string', 'max:255'],
            'section_settings.outcomes.title_en' => ['nullable', 'string', 'max:255'],
            'section_settings.outcomes.subtitle_ar' => ['nullable', 'string', 'max:500'],
            'section_settings.outcomes.subtitle_en' => ['nullable', 'string', 'max:500'],
            'section_settings.lesson_summary' => ['nullable', 'array'],
            'section_settings.lesson_summary.enabled' => ['nullable', 'boolean'],
            'section_settings.lesson_summary.title_ar' => ['nullable', 'string', 'max:255'],
            'section_settings.lesson_summary.title_en' => ['nullable', 'string', 'max:255'],
            'section_settings.lesson_summary.key_points_ar' => ['nullable', 'array', 'max:30'],
            'section_settings.lesson_summary.key_points_ar.*' => ['nullable', 'string', 'max:400'],
            'section_settings.lesson_summary.key_points_en' => ['nullable', 'array', 'max:30'],
            'section_settings.lesson_summary.key_points_en.*' => ['nullable', 'string', 'max:400'],
            'section_settings.lesson_summary.pro_tip' => ['nullable', 'array'],
            'section_settings.lesson_summary.pro_tip.enabled' => ['nullable', 'boolean'],
            'section_settings.lesson_summary.pro_tip.title_ar' => ['nullable', 'string', 'max:200'],
            'section_settings.lesson_summary.pro_tip.title_en' => ['nullable', 'string', 'max:200'],
            'section_settings.lesson_summary.pro_tip.content_ar' => ['nullable', 'string', 'max:2000'],
            'section_settings.lesson_summary.pro_tip.content_en' => ['nullable', 'string', 'max:2000'],
            'section_settings.examination_list' => ['nullable', 'array'],
            'section_settings.examination_list.enabled' => ['nullable', 'boolean'],
            'section_settings.examination_list.title_ar' => ['nullable', 'string', 'max:255'],
            'section_settings.examination_list.title_en' => ['nullable', 'string', 'max:255'],
            'section_settings.examination_list.subtitle_ar' => ['nullable', 'string', 'max:500'],
            'section_settings.examination_list.subtitle_en' => ['nullable', 'string', 'max:500'],
            'section_settings.examination_list.items' => ['nullable', 'array', 'max:30'],
            'section_settings.examination_list.items.*.title_ar' => ['nullable', 'string', 'max:200'],
            'section_settings.examination_list.items.*.title_en' => ['nullable', 'string', 'max:200'],
            'section_settings.examination_list.items.*.desc_ar' => ['nullable', 'string', 'max:1000'],
            'section_settings.examination_list.items.*.desc_en' => ['nullable', 'string', 'max:1000'],
            'section_settings.attached_files' => ['nullable', 'array'],
            'section_settings.attached_files.enabled' => ['nullable', 'boolean'],
            'section_settings.attached_files.title_ar' => ['nullable', 'string', 'max:255'],
            'section_settings.attached_files.title_en' => ['nullable', 'string', 'max:255'],
            'section_settings.attached_files.items' => ['nullable', 'array', 'max:20'],
            'section_settings.attached_files.items.*.id' => ['nullable', 'string', 'max:64', 'regex:/^[a-zA-Z0-9_-]+$/'],
            'section_settings.attached_files.items.*.title_ar' => ['nullable', 'string', 'max:255'],
            'section_settings.attached_files.items.*.title_en' => ['nullable', 'string', 'max:255'],
            'section_settings.attached_files.items.*.type' => ['nullable', 'string', 'in:pdf,image,chart,guide,schematic'],
            'section_settings.attached_files.items.*.url' => ['nullable', 'string', 'max:1000', new SafeMediaUrl()],
            'section_settings.attached_files.items.*.size' => ['nullable', 'string', 'max:40'],
            'section_settings.tasks_notes' => ['nullable', 'array'],
            'section_settings.tasks_notes.enabled' => ['nullable', 'boolean'],
            'section_settings.tasks_notes.title_ar' => ['nullable', 'string', 'max:255'],
            'section_settings.tasks_notes.title_en' => ['nullable', 'string', 'max:255'],
            'section_settings.tasks_notes.subtitle_ar' => ['nullable', 'string', 'max:500'],
            'section_settings.tasks_notes.subtitle_en' => ['nullable', 'string', 'max:500'],
            'section_settings.tasks_notes.quick_prompts_ar' => ['nullable', 'array', 'max:20'],
            'section_settings.tasks_notes.quick_prompts_ar.*' => ['nullable', 'string', 'max:240'],
            'section_settings.tasks_notes.quick_prompts_en' => ['nullable', 'array', 'max:20'],
            'section_settings.tasks_notes.quick_prompts_en.*' => ['nullable', 'string', 'max:240'],
        ];
    }
}

<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CourseResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $salesBaseCount = (int) ($this->sales_base_count ?? \App\Models\Course::DEFAULT_SALES_BASE_COUNT);
        $completedPurchasesCount = (int) ($this->completed_purchases_count ?? 0);
        $effectivePurchaseCount = $salesBaseCount + $completedPurchasesCount;

        $isAdminRoute = (bool) $request->is('api/v1/admin/*');
        $sectionSettings = is_array($this->section_settings) ? $this->section_settings : null;
        if ($sectionSettings !== null && !$isAdminRoute && isset($sectionSettings['attached_files']['items']) && is_array($sectionSettings['attached_files']['items'])) {
            $sectionSettings['attached_files']['items'] = array_values(array_map(
                static function ($item) {
                    if (!is_array($item)) {
                        return $item;
                    }
                    $item['url'] = null;
                    return $item;
                },
                $sectionSettings['attached_files']['items']
            ));
        }

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'title_ar' => $this->title_ar,
            'title_en' => $this->title_en,
            'category_ar' => $this->category_ar ?? ($this->getNormalizedCategories()[0]['name_ar'] ?? null),
            'category_en' => $this->category_en ?? ($this->getNormalizedCategories()[0]['name_en'] ?? null),
            'categories' => $this->getNormalizedCategories(),
            'short_description_ar' => $this->short_description_ar ?? $this->description_ar,
            'short_description_en' => $this->short_description_en ?? $this->description_en,
            'description_ar' => $this->description_ar,
            'description_en' => $this->description_en,
            'cover_image_url' => $this->cover_image_url,
            'bundle_price_cents' => (int) $this->bundle_price_cents,
            'original_bundle_price_cents' => $this->compare_at_price_cents ? (int) $this->compare_at_price_cents : null,
            'bundle_promotional_tickets' => (int) $this->bundle_promotional_tickets,
            'sort_order' => (int) ($this->sort_order ?? 0),
            'is_free_course' => (int) $this->bundle_price_cents === 0,
            'compare_at_price_cents' => $this->compare_at_price_cents ? (int) $this->compare_at_price_cents : null,
            'compare_at_tickets' => (int) ($this->compare_at_tickets ?? 5),
            'sales_base_count' => $salesBaseCount,
            'completed_purchases_count' => $completedPurchasesCount,
            'sales_count' => $effectivePurchaseCount,
            'purchase_count' => $effectivePurchaseCount,
            'rating_score' => 4.9,
            'reviews_count' => 184,
            'display_price_label' => $this->display_price_label,
            'part_price_cents' => is_numeric($this->part_price_cents ?? null)
                ? (int) $this->part_price_cents
                : ($this->relationLoaded('parts') && $this->parts->isNotEmpty()
                    ? (int) $this->parts->max('part_price_cents')
                    : null),
            'is_active' => (bool) $this->is_active,
            'outcomes' => $this->outcomes,
            'section_settings' => $sectionSettings,
            'curriculum_summary_ar' => $this->curriculum_summary_ar,
            'curriculum_summary_en' => $this->curriculum_summary_en,
            'parts_count' => $this->parts_count ?? ($this->relationLoaded('parts') ? $this->parts->count() : 0),
            'parts' => CoursePartResource::collection($this->whenLoaded('parts')),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}

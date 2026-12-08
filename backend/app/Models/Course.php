<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Course extends Model
{
    use HasFactory, HasUuids;

    protected static function booted(): void
    {
        static::saved(static function (Course $course): void {
            \App\Http\Controllers\CatalogController::flushCatalogCache((string) $course->slug);
        });

        static::deleted(static function (Course $course): void {
            \App\Http\Controllers\CatalogController::flushCatalogCache((string) $course->slug);
        });
    }

    /**
     * Canonical baseline purchase count when a course has no explicit admin baseline set.
     */
    public const DEFAULT_SALES_BASE_COUNT = 2397;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'slug',
        'title_ar',
        'title_en',
        'category_ar',
        'category_en',
        'categories',
        'description_ar',
        'description_en',
        'short_description_ar',
        'short_description_en',
        'cover_image_url',
        'bundle_price_cents',
        'bundle_promotional_tickets',
        'sort_order',
        'sales_base_count',
        'compare_at_price_cents',
        'compare_at_tickets',
        'display_price_label',
        'is_active',
        'outcomes',
        'section_settings',
        'curriculum_summary_ar',
        'curriculum_summary_en',
        'content_version',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'bundle_price_cents' => 'integer',
            'bundle_promotional_tickets' => 'integer',
            'sort_order' => 'integer',
            'sales_base_count' => 'integer',
            'compare_at_price_cents' => 'integer',
            'compare_at_tickets' => 'integer',
            'is_active' => 'boolean',
            'categories' => 'array',
            'outcomes' => 'array',
            'section_settings' => 'array',
            'content_version' => 'integer',
        ];
    }

    /**
     * Return normalized multi-filter categories array (`[['name_ar' => string, 'name_en' => string], ...]`),
     * falling back to `category_ar` / `category_en` when `categories` is empty or null.
     *
     * @return array<int, array{name_ar: string, name_en: string}>
     */
    public function getNormalizedCategories(): array
    {
        $raw = $this->categories;
        $normalized = [];

        if (is_array($raw)) {
            foreach ($raw as $item) {
                if (!is_array($item)) {
                    continue;
                }
                $ar = trim((string) ($item['name_ar'] ?? $item['category_ar'] ?? ''));
                $en = trim((string) ($item['name_en'] ?? $item['category_en'] ?? ''));
                if ($ar === '' && $en === '') {
                    continue;
                }
                $ar = $ar !== '' ? $ar : $en;
                $en = $en !== '' ? $en : $ar;
                $key = mb_strtolower($en) . '|' . mb_strtolower($ar);
                $normalized[$key] = [
                    'name_ar' => $ar,
                    'name_en' => $en,
                ];
            }
        }

        if (empty($normalized)) {
            $ar = trim((string) ($this->category_ar ?? ''));
            $en = trim((string) ($this->category_en ?? ''));
            if ($ar !== '' || $en !== '') {
                $ar = $ar !== '' ? $ar : $en;
                $en = $en !== '' ? $en : $ar;
                $normalized[] = [
                    'name_ar' => $ar,
                    'name_en' => $en,
                ];
            }
        }

        return array_values($normalized);
    }

    /**
     * Get all modular parts for this course.
     */
    public function parts(): HasMany
    {
        return $this->hasMany(CoursePart::class)->orderBy('part_number', 'asc');
    }

    /**
     * Get all order items for this course.
     */
    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    /**
     * Eager-count verified completed purchases (`orders.status = 'completed'`) in a single SQL subquery.
     *
     * @param  Builder<Course>  $query
     * @return Builder<Course>
     */
    public function scopeWithCompletedPurchasesCount(Builder $query): Builder
    {
        return $query->withCount([
            'orderItems as completed_purchases_count' => function ($q) {
                $q->whereHas('order', fn ($oq) => $oq->where('status', 'completed'));
            },
        ]);
    }

    /**
     * Load verified completed purchases count onto an already-hydrated Course instance.
     */
    public function loadCompletedPurchasesCount(): self
    {
        return $this->loadCount([
            'orderItems as completed_purchases_count' => function ($q) {
                $q->whereHas('order', fn ($oq) => $oq->where('status', 'completed'));
            },
        ]);
    }

    /**
     * Authoritative effective purchase count (`sales_base_count + completed_purchases_count`).
     */
    public function effectivePurchaseCount(): int
    {
        return ((int) ($this->sales_base_count ?? self::DEFAULT_SALES_BASE_COUNT))
            + ((int) ($this->completed_purchases_count ?? 0));
    }
}

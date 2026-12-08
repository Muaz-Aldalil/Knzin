<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CoursePart extends Model
{
    use HasFactory, HasUuids;

    protected static function booted(): void
    {
        static::saved(static function (): void {
            \App\Http\Controllers\CatalogController::flushCatalogCache();
        });

        static::deleted(static function (): void {
            \App\Http\Controllers\CatalogController::flushCatalogCache();
        });
    }

    protected $attributes = [
        'resource_types' => '["video","pdf"]',
        'is_active' => true,
        'is_free' => false,
        'video_orientation' => 'landscape',
    ];

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'course_id',
        'part_number',
        'title_ar',
        'title_en',
        'syllabus_ar',
        'syllabus_en',
        'preview_summary_ar',
        'preview_summary_en',
        'part_price_cents',
        'part_promotional_tickets',
        'display_price_label',
        'resource_types',
        'is_active',
        'is_free',
        'video_url',
        'video_orientation',
        'video_poster_url',
        'pdf_url',
        'pdf_title_ar',
        'pdf_title_en',
        'audio_url',
        'audio_title_ar',
        'audio_title_en',
        'lesson_sections',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'part_number' => 'integer',
            'part_price_cents' => 'integer',
            'part_promotional_tickets' => 'integer',
            'resource_types' => 'array',
            'lesson_sections' => 'array',
            'is_active' => 'boolean',
            'is_free' => 'boolean',
        ];
    }

    /**
     * Get the course that owns this part.
     */
    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    /**
     * Get all order items for this part.
     */
    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }
}

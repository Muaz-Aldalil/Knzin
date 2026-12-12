<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Cache;

class PlatformSetting extends Model
{
    use HasFactory;

    protected static function booted(): void
    {
        static::saved(static function (): void {
            Cache::forget('platform_settings_all_v1');
            \App\Services\Admin\DrawLifecycleService::flushDrawContentConfigCache();
        });

        static::deleted(static function (): void {
            Cache::forget('platform_settings_all_v1');
            \App\Services\Admin\DrawLifecycleService::flushDrawContentConfigCache();
        });
    }

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'platform_settings';

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'key',
        'value',
        'description',
        'updated_by_user_id',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'value' => 'json',
        ];
    }

    /**
     * Admin user who last updated this setting.
     */
    public function updatedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by_user_id');
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AnalyticsSession extends Model
{
    use HasUuids;

    protected $table = 'analytics_sessions';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'user_id',
        'country_code',
        'device_type',
        'os',
        'browser',
        'referrer_domain',
        'utm_source',
        'entry_path',
        'locale',
        'pageviews_count',
        'is_bounce',
        'started_at',
        'last_activity_at',
    ];

    protected function casts(): array
    {
        return [
            'pageviews_count' => 'integer',
            'is_bounce' => 'boolean',
            'started_at' => 'datetime',
            'last_activity_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function pageviews(): HasMany
    {
        return $this->hasMany(AnalyticsPageview::class, 'session_id');
    }
}

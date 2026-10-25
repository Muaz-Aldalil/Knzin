<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NotificationPreference extends Model
{
    use HasFactory, HasUuids;

    public const CATEGORIES = [
        'course_announcements',
        'course_updates',
        'prize_draw_promotions',
        'admin_broadcasts',
    ];

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'user_id',
        'course_announcements',
        'course_updates',
        'prize_draw_promotions',
        'admin_broadcasts',
        'course_announcements_in_app',
        'course_announcements_email',
        'course_updates_in_app',
        'course_updates_email',
        'prize_draw_promotions_in_app',
        'prize_draw_promotions_email',
        'admin_broadcasts_in_app',
        'admin_broadcasts_email',
        'unsubscribed_at',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'course_announcements' => 'boolean',
            'course_updates' => 'boolean',
            'prize_draw_promotions' => 'boolean',
            'admin_broadcasts' => 'boolean',
            'course_announcements_in_app' => 'boolean',
            'course_announcements_email' => 'boolean',
            'course_updates_in_app' => 'boolean',
            'course_updates_email' => 'boolean',
            'prize_draw_promotions_in_app' => 'boolean',
            'prize_draw_promotions_email' => 'boolean',
            'admin_broadcasts_in_app' => 'boolean',
            'admin_broadcasts_email' => 'boolean',
            'unsubscribed_at' => 'datetime',
        ];
    }

    /**
     * Get the user that owns the preferences.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Determine if a specific notification category (and optional channel) is allowed.
     */
    public function allowsCategory(string $category, ?string $channel = null): bool
    {
        if ($this->unsubscribed_at !== null) {
            return false;
        }

        if (!in_array($category, self::CATEGORIES, true)) {
            return true;
        }

        $masterAllowed = (bool) ($this->{$category} ?? true);
        if (!$masterAllowed) {
            return false;
        }

        $inAppAttr = "{$category}_in_app";
        $emailAttr = "{$category}_email";
        $inAppAllowed = $this->{$inAppAttr} === null ? true : (bool) $this->{$inAppAttr};
        $emailAllowed = $this->{$emailAttr} === null ? true : (bool) $this->{$emailAttr};

        if ($channel === 'database' || $channel === 'in_app') {
            return $inAppAllowed;
        }

        if ($channel === 'mail' || $channel === 'email') {
            return $emailAllowed;
        }

        return $inAppAllowed || $emailAllowed;
    }

    /**
     * Determine if user has unsubscribed from all marketing communications.
     */
    public function isUnsubscribedFromAll(): bool
    {
        return $this->unsubscribed_at !== null;
    }
}

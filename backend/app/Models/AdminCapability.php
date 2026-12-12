<?php

declare(strict_types=1);

namespace App\Models;

use App\Support\AdminCapabilities;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AdminCapability extends Model
{
    use HasFactory;

    /**
     * In-process mutation counter incremented on every capability write so User::hasCapability()
     * and User::isAdmin() memoization never serve stale reads after mid-request mutations.
     */
    public static int $mutationVersion = 0;

    /**
     * Model boot hooks to protect the system owner's capabilities from deletion or revocation.
     */
    protected static function booted(): void
    {
        static::saved(static function (): void {
            self::$mutationVersion++;
        });

        static::deleted(static function (): void {
            self::$mutationVersion++;
        });

        static::deleting(function (AdminCapability $capability) {
            if ($capability->belongsToProtectedOwner()) {
                throw new AuthorizationException('Cannot delete administrative capabilities belonging to the protected system owner (muazaldalil@gmail.com).');
            }

            if ($capability->belongsToPermanentAdmin()) {
                throw new AuthorizationException('Cannot delete administrative capabilities belonging to a protected permanent administrator.');
            }
        });

        static::updating(function (AdminCapability $capability) {
            $isRevoking = ($capability->isDirty('status') && $capability->status !== 'active')
                || ($capability->isDirty('revoked_at') && $capability->revoked_at !== null);

            if (!$isRevoking) {
                return;
            }

            if ($capability->belongsToProtectedOwner()) {
                throw new AuthorizationException('Cannot revoke or deactivate administrative capabilities belonging to the protected system owner (muazaldalil@gmail.com).');
            }

            if ($capability->belongsToPermanentAdmin()) {
                throw new AuthorizationException('Cannot revoke or deactivate administrative capabilities belonging to a protected permanent administrator.');
            }
        });
    }

    /**
     * Determine whether this capability row belongs to the protected system owner.
     */
    public function belongsToProtectedOwner(): bool
    {
        if ($this->relationLoaded('user') && $this->user !== null) {
            return $this->user->isProtectedOwner();
        }

        if (empty($this->user_id)) {
            return false;
        }

        $ownerEmail = User::where('id', $this->user_id)->value('email');
        return AdminCapabilities::isProtectedOwnerEmail(is_string($ownerEmail) ? $ownerEmail : null);
    }

    /**
     * Determine whether this capability row belongs to an active promoted permanent administrator.
     */
    public function belongsToPermanentAdmin(): bool
    {
        if (empty($this->user_id)) {
            return false;
        }

        $row = User::where('id', $this->user_id)->first(['email', 'is_permanent_admin']);
        if (!$row) {
            return false;
        }

        return !AdminCapabilities::isProtectedOwnerEmail($row->email) && (bool) $row->is_permanent_admin;
    }

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'admin_capabilities';

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'user_id',
        'capability',
        'status',
        'provisioning_source',
        'granted_at',
        'granted_by_user_id',
        'revoked_at',
        'revoked_by_user_id',
        'revocation_reason',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'granted_at' => 'datetime',
            'revoked_at' => 'datetime',
        ];
    }

    /**
     * Scope query to only active, non-revoked capabilities.
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where('status', 'active')->whereNull('revoked_at');
    }

    /**
     * User owning this admin capability.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * Admin user who granted this capability.
     */
    public function grantedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'granted_by_user_id');
    }

    /**
     * Admin user who revoked this capability.
     */
    public function revokedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'revoked_by_user_id');
    }

    /**
     * Revoke this capability with provenance.
     */
    public function revoke(?User $revokedBy = null, ?string $reason = null): bool
    {
        if ($this->belongsToProtectedOwner()) {
            throw new AuthorizationException('Cannot revoke administrative capabilities belonging to the protected system owner (muazaldalil@gmail.com).');
        }

        if ($this->belongsToPermanentAdmin()) {
            throw new AuthorizationException('Cannot revoke administrative capabilities belonging to a protected permanent administrator.');
        }

        $this->status = 'revoked';
        $this->revoked_at = now();
        $this->revoked_by_user_id = $revokedBy?->id;
        $this->revocation_reason = $reason;
        return $this->save();
    }
}

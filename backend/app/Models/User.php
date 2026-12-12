<?php

declare(strict_types=1);

namespace App\Models;

use App\Support\AdminCapabilities;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, HasUuids, Notifiable;

    public const PROTECTED_OWNER_EMAIL = AdminCapabilities::PROTECTED_OWNER_EMAIL;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'email',
        'password',
        'password_set_at',
        'learner_code',
        'display_name',
        'auth_provider',
        'provider_id',
        'avatar_url',
        'country_code',
        'preferred_locale',
        'preferred_theme',
        'referred_by_user_id',
        'locked_commission_rate_bps',
        'custom_commission_rate_bps',
        'is_influencer',
        'status',
        'merged_into_user_id',
        'email_verified_at',
        'interest_answers_json',
        'interest_quiz_completed_at',
        'registration_device_fingerprint',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password_set_at' => 'datetime',
            'interest_answers_json' => 'array',
            'interest_quiz_completed_at' => 'datetime',
            'is_influencer' => 'boolean',
            'is_permanent_admin' => 'boolean',
            'permanent_admin_granted_at' => 'datetime',
            'locked_commission_rate_bps' => 'integer',
            'custom_commission_rate_bps' => 'integer',
        ];
    }

    /**
     * Model boot hooks.
     */
    protected static function booted(): void
    {
        static::creating(function (User $user) {
            if (empty($user->learner_code)) {
                $user->learner_code = static::generateUniqueLearnerCode();
            }
        });

        static::deleting(function (User $user) {
            $originalEmail = (string) ($user->getOriginal('email') ?: $user->email);
            if ($user->isProtectedOwner() || AdminCapabilities::isProtectedOwnerEmail($originalEmail)) {
                throw new AuthorizationException('Protected system owner account (muazaldalil@gmail.com) cannot be deleted.');
            }

            if ((bool) $user->getOriginal('is_permanent_admin') || $user->isPermanentAdmin()) {
                throw new AuthorizationException('Protected permanent administrator account cannot be deleted while permanent admin status is active.');
            }
        });

        static::updating(function (User $user) {
            $originalEmail = (string) $user->getOriginal('email');
            if (AdminCapabilities::isProtectedOwnerEmail($originalEmail)) {
                if ($user->isDirty('email') && !AdminCapabilities::isProtectedOwnerEmail((string) $user->email)) {
                    throw new AuthorizationException('Protected system owner email (muazaldalil@gmail.com) cannot be changed.');
                }

                if ($user->isDirty('status') && $user->status !== 'active') {
                    throw new AuthorizationException('Protected system owner account (muazaldalil@gmail.com) cannot be deactivated or suspended.');
                }

                if ($user->isDirty('merged_into_user_id') && $user->merged_into_user_id !== null) {
                    throw new AuthorizationException('Protected system owner account (muazaldalil@gmail.com) cannot be merged into another account.');
                }

                if ($user->isDirty('email_verified_at') && $user->getOriginal('email_verified_at') !== null && $user->email_verified_at === null) {
                    throw new AuthorizationException('Protected system owner verification status cannot be revoked.');
                }

                return;
            }

            $remainsPermanentAdmin = (bool) $user->getOriginal('is_permanent_admin') && (bool) $user->is_permanent_admin;
            if (!$remainsPermanentAdmin) {
                return;
            }

            if ($user->isDirty('status') && $user->status !== 'active') {
                throw new AuthorizationException('Protected permanent administrator account cannot be deactivated or suspended while permanent admin status is active.');
            }

            if ($user->isDirty('merged_into_user_id') && $user->merged_into_user_id !== null) {
                throw new AuthorizationException('Protected permanent administrator account cannot be merged into another account.');
            }

            if ($user->isDirty('email_verified_at') && $user->getOriginal('email_verified_at') !== null && $user->email_verified_at === null) {
                throw new AuthorizationException('Protected permanent administrator verification status cannot be revoked.');
            }
        });
    }

    /**
     * Determine whether this user account is the permanently protected founding system owner.
     */
    public function isProtectedOwner(): bool
    {
        return AdminCapabilities::isProtectedOwnerEmail($this->email);
    }

    /**
     * Determine whether this user account holds Protected-Owner-granted Permanent Admin status.
     */
    public function isPermanentAdmin(): bool
    {
        return !$this->isProtectedOwner() && (bool) ($this->is_permanent_admin ?? false);
    }

    /**
     * Determine whether this user is either the Founding Protected Owner or a Permanent Admin.
     */
    public function isProtectedAdmin(): bool
    {
        return $this->isProtectedOwner() || $this->isPermanentAdmin();
    }

    /**
     * Determine whether this user is authorized to view and manage Stripe Payment Gateway credentials.
     */
    public function canManagePaymentGateway(): bool
    {
        return $this->isProtectedOwner()
            || $this->isPermanentAdmin()
            || $this->hasCapability(AdminCapabilities::MANAGE_PAYMENT_GATEWAY);
    }

    /**
     * Generate unique Crockford Base32 learner code (LRN-XXXXXX).
     */
    public static function generateUniqueLearnerCode(): string
    {
        $alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
        for ($attempt = 0; $attempt < 3; $attempt++) {
            $bytes = random_bytes(6);
            $chars = '';
            for ($i = 0; $i < 6; $i++) {
                $chars .= $alphabet[ord($bytes[$i]) % 32];
            }
            $candidate = 'LRN-' . $chars;
            if (!static::where('learner_code', $candidate)->exists()) {
                return $candidate;
            }
        }

        // High-entropy fallback if 3 collisions occur
        return 'LRN-' . substr(str_shuffle($alphabet), 0, 6);
    }

    /**
     * Get all orders placed by this user.
     */
    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    /**
     * Get all course entitlements held by this user.
     */
    public function courseEntitlements(): HasMany
    {
        return $this->hasMany(CourseEntitlement::class);
    }

    /**
     * Get all promotional tickets owned by this user.
     */
    public function tickets(): HasMany
    {
        return $this->hasMany(Ticket::class);
    }

    /**
     * Get notification preferences for this user.
     */
    public function notificationPreferences(): HasOne
    {
        return $this->hasOne(NotificationPreference::class);
    }

    /**
     * Authoritative check whether this user allows a given notification category (and optional channel).
     * When $refresh is true (e.g. inside a queued worker's shouldSend check), reloads preferences from DB.
     */
    public function allowsNotificationCategory(string $category, bool $refresh = false, ?string $channel = null): bool
    {
        if ($refresh) {
            $this->unsetRelation('notificationPreferences');
        }

        $prefs = $this->notificationPreferences;
        if (!$prefs) {
            return true;
        }

        return $prefs->allowsCategory($category, $channel);
    }

    /**
     * Get the verified user account this record merged into.
     */
    public function mergedIntoUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'merged_into_user_id');
    }

    /**
     * Get guest accounts that merged into this user.
     */
    public function mergedUsers(): HasMany
    {
        return $this->hasMany(User::class, 'merged_into_user_id');
    }

    /**
     * Check if user is a verified account.
     */
     public function isVerified(): bool
     {
         return !is_null($this->email_verified_at) && $this->auth_provider !== 'guest';
     }

    /**
     * Affiliate profile associated with this user.
     */
    public function affiliateProfile(): HasOne
    {
        return $this->hasOne(AffiliateProfile::class);
    }

    /**
     * Users directly referred by this user via referred_by_user_id.
     */
    public function referredUsers(): HasMany
    {
        return $this->hasMany(User::class, 'referred_by_user_id');
    }

    /**
     * Referral attributions where this user is the credited referrer.
     */
    public function referralAttributions(): HasMany
    {
        return $this->hasMany(ReferralAttribution::class, 'referrer_user_id');
    }

    /**
     * Affiliate subledger entries owned by this user.
     */
    public function affiliateLedgerEntries(): HasMany
    {
        return $this->hasMany(AffiliateLedgerEntry::class);
    }

    /**
     * Affiliate payout requests submitted by this user.
     */
    public function affiliatePayouts(): HasMany
    {
        return $this->hasMany(AffiliatePayout::class);
    }

    /**
     * Check if user has a password configured.
     */
    public function hasPassword(): bool
    {
        return !empty($this->password);
    }

    /**
     * Admin security questions configured for this user.
     */
    public function adminSecurityQuestions(): HasMany
    {
        return $this->hasMany(AdminSecurityQuestion::class)->orderBy('question_index');
    }

    /**
     * Admin trusted devices recorded for this user.
     */
    public function adminTrustedDevices(): HasMany
    {
        return $this->hasMany(AdminTrustedDevice::class);
    }

    /**
     * Admin capabilities persistently granted to this user.
     */
    public function adminCapabilities(): HasMany
    {
        return $this->hasMany(AdminCapability::class);
    }

    public function capabilities(): HasMany
    {
        return $this->adminCapabilities();
    }

    /**
     * Per-instance memoized active capability names, keyed to AdminCapability::$mutationVersion
     * to eliminate N+1 `admin_capabilities` queries without serving stale reads after mutations.
     *
     * @var array<int, string>|null
     */
    private ?array $resolvedActiveCapabilities = null;

    private ?int $resolvedCapabilitiesVersion = null;

    /**
     * Clear any memoized active capability state on this User instance.
     */
    public function clearCapabilityCache(): void
    {
        $this->resolvedActiveCapabilities = null;
        $this->resolvedCapabilitiesVersion = null;
    }

    /**
     * Resolve all active capability names for this user in at most 1 query (or 0 when eager-loaded).
     *
     * @return array<int, string>
     */
    private function getActiveCapabilityNames(): array
    {
        $version = AdminCapability::$mutationVersion;

        if ($this->resolvedActiveCapabilities !== null && $this->resolvedCapabilitiesVersion === $version) {
            return $this->resolvedActiveCapabilities;
        }

        if ($this->relationLoaded('adminCapabilities')) {
            $caps = $this->adminCapabilities
                ->filter(static fn (AdminCapability $c): bool => $c->status === 'active' && $c->revoked_at === null)
                ->pluck('capability')
                ->map(static fn ($v): string => (string) $v)
                ->values()
                ->all();

            $this->resolvedActiveCapabilities = $caps;
            $this->resolvedCapabilitiesVersion = $version;

            return $caps;
        }

        $caps = $this->adminCapabilities()
            ->active()
            ->pluck('capability')
            ->map(static fn ($v): string => (string) $v)
            ->values()
            ->all();

        $this->resolvedActiveCapabilities = $caps;
        $this->resolvedCapabilitiesVersion = $version;

        return $caps;
    }

    /**
     * Check if user possesses an active persistent administrative capability.
     */
    public function hasCapability(string $capability): bool
    {
        if ($this->isProtectedAdmin() && in_array($capability, AdminCapabilities::ALL, true)) {
            return true;
        }

        return in_array($capability, $this->getActiveCapabilityNames(), true);
    }

    /**
     * Check if user possesses any active administrative capabilities.
     */
    public function isAdmin(): bool
    {
        if ($this->isProtectedAdmin()) {
            return true;
        }

        return count($this->getActiveCapabilityNames()) > 0;
    }

    /**
     * Check if user is an Influencer (or Admin) authorized to explore all courses and parts.
     */
    public function isInfluencer(): bool
    {
        return (bool) ($this->is_influencer ?? false);
    }

    /**
     * Determine whether this user can explore/open all courses and parts without purchasing.
     */
    public function canExploreAllCourses(): bool
    {
        return $this->isAdmin() || $this->isInfluencer();
    }

    /**
     * Grant a persistent administrative capability to this user.
     */
    public function grantCapability(
        string $capability,
        ?User $grantedBy = null,
        string $source = 'delegated_admin'
    ): AdminCapability {
        $existing = $this->adminCapabilities()
            ->where('capability', $capability)
            ->first();

        if ($existing !== null) {
            $existing->update([
                'status' => 'active',
                'provisioning_source' => $source,
                'granted_at' => now(),
                'granted_by_user_id' => $grantedBy?->id,
                'revoked_at' => null,
                'revoked_by_user_id' => null,
                'revocation_reason' => null,
            ]);
            $this->clearCapabilityCache();
            $this->unsetRelation('adminCapabilities');
            return $existing->fresh();
        }

        $created = AdminCapability::create([
            'user_id' => $this->id,
            'capability' => $capability,
            'status' => 'active',
            'provisioning_source' => $source,
            'granted_at' => now(),
            'granted_by_user_id' => $grantedBy?->id,
        ]);

        $this->clearCapabilityCache();
        $this->unsetRelation('adminCapabilities');

        return $created;
    }

    /**
     * Revoke a persistent administrative capability from this user with audit provenance.
     */
    public function revokeCapability(
        string $capability,
        ?User $revokedBy = null,
        ?string $reason = null
    ): bool {
        if ($this->isProtectedOwner()) {
            throw new AuthorizationException('Cannot revoke administrative capabilities from the protected system owner (muazaldalil@gmail.com).');
        }

        if ($this->isPermanentAdmin()) {
            throw new AuthorizationException('Cannot revoke administrative capabilities from a protected permanent administrator. Demote permanent admin status first as the Protected Owner.');
        }

        $existing = $this->adminCapabilities()
            ->where('capability', $capability)
            ->where('status', 'active')
            ->first();

        if ($existing === null) {
            return false;
        }

        $revoked = $existing->revoke($revokedBy, $reason);
        $this->clearCapabilityCache();
        $this->unsetRelation('adminCapabilities');

        return $revoked;
    }
}


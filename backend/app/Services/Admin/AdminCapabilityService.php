<?php

declare(strict_types=1);

namespace App\Services\Admin;

use App\Exceptions\LastAdminLockoutException;
use App\Models\PlatformSetting;
use App\Models\User;
use App\Support\AdminCapabilities;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;

class AdminCapabilityService
{
    public function __construct(
        private readonly AdminAuditWriter $auditWriter = new AdminAuditWriter()
    ) {
    }

    /**
     * Resolves and asserts target user eligibility for administrative privileges.
     */
    public function assertEligibleTarget(User|string $target): User
    {
        $user = is_string($target) ? $this->resolveUser($target) : $target;

        if ($user->status !== 'active') {
            throw ValidationException::withMessages([
                'target' => ['Target user account is not active.'],
            ]);
        }

        if ($user->merged_into_user_id !== null) {
            throw ValidationException::withMessages([
                'target' => ['Merged accounts cannot hold administrative capabilities.'],
            ]);
        }

        if (method_exists($user, 'isVerified') && !$user->isVerified()) {
            throw ValidationException::withMessages([
                'target' => ['Target user email must be verified.'],
            ]);
        }

        return $user;
    }

    /**
     * Grant an administrative capability to a target user.
     */
    public function grant(
        User|string $target,
        string $capability,
        User $actor,
        ?AdminAuditContext $auditContext = null
    ): void {
        if (!in_array($capability, AdminCapabilities::ALL, true)) {
            throw new InvalidArgumentException("Capability '{$capability}' is not an approved administrative capability.");
        }

        if (AdminCapabilities::isOwnerOnlyCapability($capability) && !$actor->isProtectedOwner()) {
            throw new AuthorizationException('Only the protected platform owner (muazaldalil@gmail.com) may grant this capability.');
        }

        $user = $this->assertEligibleTarget($target);

        if ($user->id === $actor->id) {
            throw new AuthorizationException('Self-granting administrative capabilities is strictly prohibited.');
        }

        if ($user->isPermanentAdmin() && !$actor->isProtectedOwner()) {
            throw new AuthorizationException('Only the protected platform owner (muazaldalil@gmail.com) may modify a permanent administrator.');
        }

        DB::transaction(function () use ($user, $capability, $actor, $auditContext) {
            if ($user->auth_provider !== 'google') {
                $user->update(['auth_provider' => 'google']);
            }

            $user->grantCapability($capability, $actor, 'delegated_admin');

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'capability.granted',
                    targetType: 'user',
                    targetId: $user->id,
                    beforeState: null,
                    afterState: [
                        'capability' => $capability,
                        'granted_to' => $user->id,
                    ]
                );
            }
        });
    }

    /**
     * Revoke an administrative capability from a target user.
     */
    public function revoke(
        User|string $target,
        string $capability,
        User $actor,
        ?string $reason = null,
        ?AdminAuditContext $auditContext = null
    ): void {
        if (!in_array($capability, AdminCapabilities::ALL, true)) {
            throw new InvalidArgumentException("Capability '{$capability}' is not an approved administrative capability.");
        }

        $user = is_string($target) ? $this->resolveUser($target) : $target;

        if ($user->isProtectedOwner()) {
            throw new AuthorizationException('The primary system owner account (muazaldalil@gmail.com) is permanently protected and its administrative capabilities cannot be revoked.');
        }

        if (AdminCapabilities::isOwnerOnlyCapability($capability) && !$actor->isProtectedOwner()) {
            throw new AuthorizationException('Only the protected platform owner (muazaldalil@gmail.com) may revoke this capability.');
        }

        if ($user->isPermanentAdmin()) {
            throw new AuthorizationException('Cannot revoke individual capabilities from a protected permanent administrator. Demote permanent admin status first as the Protected Owner.');
        }

        DB::transaction(function () use ($user, $capability, $actor, $reason, $auditContext) {
            // Lock target row and assess last-admin lockout
            if ($capability === AdminCapabilities::MANAGE_ADMIN_CAPABILITIES) {
                $activeHoldersCount = DB::table('admin_capabilities')
                    ->join('users', 'users.id', '=', 'admin_capabilities.user_id')
                    ->where('admin_capabilities.capability', AdminCapabilities::MANAGE_ADMIN_CAPABILITIES)
                    ->where('admin_capabilities.status', 'active')
                    ->where('users.status', 'active')
                    ->whereNull('users.merged_into_user_id')
                    ->lockForUpdate()
                    ->count();

                if ($activeHoldersCount <= 1 && $user->hasCapability(AdminCapabilities::MANAGE_ADMIN_CAPABILITIES)) {
                    throw new LastAdminLockoutException('Cannot revoke manage_admin_capabilities from the last active administrator.');
                }
            }

            $user->revokeCapability($capability, $actor, $reason);

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'capability.revoked',
                    targetType: 'user',
                    targetId: $user->id,
                    beforeState: ['capability' => $capability],
                    afterState: ['status' => 'revoked', 'reason' => $reason]
                );
            }
        });
    }

    /**
     * Bootstrap the initial administrator when zero active admins exist.
     */
    public function bootstrapInitialAdmin(User $targetUser): void
    {
        DB::transaction(function () use ($targetUser) {
            $activeAdminExists = DB::table('admin_capabilities')
                ->where('status', 'active')
                ->exists();

            if ($activeAdminExists) {
                throw new \DomainException('CRITICAL: Bootstrap rejected. An active Administrator already exists in the system. Use delegated Admin provisioning (knzin:grant-admin-capability).');
            }

            PlatformSetting::create([
                'key' => 'admin.bootstrap_singleton',
                'value' => [
                    'bootstrapped_user_id' => $targetUser->id,
                    'bootstrapped_at' => now()->toIso8601String(),
                ],
                'updated_by_user_id' => $targetUser->id,
                'description' => 'Initial administrator bootstrap lock',
            ]);

            $targetUser->grantCapability(AdminCapabilities::MANAGE_ADMIN_CAPABILITIES, null, 'bootstrap');
            $targetUser->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');
            $targetUser->grantCapability(AdminCapabilities::ADJUDICATE_AFFILIATE_COPRIZE, null, 'bootstrap');
        });
    }

    public function resolveUser(string $identifier): User
    {
        // Lookup by UUID
        if (preg_match('/^[0-9a-fA-F-]{36}$/', $identifier)) {
            $user = User::find($identifier);
            if ($user) {
                return $user;
            }
        }

        // Lookup by exact email
        $matches = User::where('email', $identifier)->get();
        if ($matches->count() > 1) {
            throw ValidationException::withMessages([
                'target' => ['Ambiguous user email: multiple accounts found. Please specify user UUID.'],
            ]);
        }

        if ($matches->count() === 1) {
            return $matches->first();
        }

        // Lookup by learner code
        $byCode = User::where('learner_code', $identifier)->first();
        if ($byCode) {
            return $byCode;
        }

        return $this->resolveUserFallbackNotFound();
    }

    /**
     * Promote an eligible user to Protected-Owner-granted Permanent Admin (full operational capabilities,
     * protected against modification/revocation by all non-owner administrators).
     */
    public function promotePermanentAdmin(
        User|string $target,
        User $actor,
        ?AdminAuditContext $auditContext = null
    ): User {
        if (!$actor->isProtectedOwner()) {
            throw new AuthorizationException('Only the protected platform owner (muazaldalil@gmail.com) may promote a user to Permanent Admin.');
        }

        $user = $this->assertEligibleTarget($target);

        if ($user->id === $actor->id || $user->isProtectedOwner()) {
            throw new AuthorizationException('The founding protected owner account already holds permanent sovereign privileges.');
        }

        return DB::transaction(function () use ($user, $actor, $auditContext): User {
            /** @var User $lockedUser */
            $lockedUser = User::where('id', $user->id)->lockForUpdate()->firstOrFail();

            $beforeState = [
                'is_permanent_admin' => (bool) $lockedUser->is_permanent_admin,
                'capabilities' => $lockedUser->adminCapabilities()->active()->pluck('capability')->values()->all(),
            ];

            if ($lockedUser->auth_provider !== 'google') {
                $lockedUser->auth_provider = 'google';
            }

            $lockedUser->forceFill([
                'is_permanent_admin' => true,
                'permanent_admin_granted_at' => now(),
                'permanent_admin_granted_by_user_id' => $actor->id,
            ])->save();

            foreach (AdminCapabilities::ALL as $capability) {
                $lockedUser->grantCapability($capability, $actor, 'owner_permanent_admin');
            }

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'permanent_admin.promoted',
                    targetType: 'user',
                    targetId: (string) $lockedUser->id,
                    beforeState: $beforeState,
                    afterState: [
                        'is_permanent_admin' => true,
                        'capabilities' => AdminCapabilities::ALL,
                        'granted_by' => $actor->id,
                    ],
                    outcome: 'success',
                    reasonCode: 'PERMANENT_ADMIN_PROMOTED'
                );
            }

            return $lockedUser->fresh();
        });
    }

    /**
     * Demote a promoted Permanent Admin back to a standard user (Protected Owner ONLY).
     * Clears permanent protection first inside the transaction, revokes active admin capabilities,
     * and terminates active admin portal tokens immediately.
     */
    public function demotePermanentAdmin(
        User|string $target,
        User $actor,
        ?string $reason = null,
        ?AdminAuditContext $auditContext = null
    ): User {
        if (!$actor->isProtectedOwner()) {
            throw new AuthorizationException('Only the protected platform owner (muazaldalil@gmail.com) may revoke Permanent Admin status.');
        }

        $user = is_string($target) ? $this->resolveUser($target) : $target;

        if ($user->isProtectedOwner()) {
            throw new AuthorizationException('The primary system owner account (muazaldalil@gmail.com) cannot be demoted.');
        }

        $effectiveReason = trim((string) $reason) !== ''
            ? trim((string) $reason)
            : 'Permanent admin status revoked by Protected Owner';

        return DB::transaction(function () use ($user, $actor, $effectiveReason, $auditContext): User {
            /** @var User $lockedUser */
            $lockedUser = User::where('id', $user->id)->lockForUpdate()->firstOrFail();

            $beforeState = [
                'is_permanent_admin' => (bool) $lockedUser->is_permanent_admin,
                'capabilities' => $lockedUser->adminCapabilities()->active()->pluck('capability')->values()->all(),
            ];

            // Clear permanent lock FIRST so AdminCapability boot guard permits revoking the rows atomically
            $lockedUser->forceFill([
                'is_permanent_admin' => false,
                'permanent_admin_granted_at' => null,
                'permanent_admin_granted_by_user_id' => null,
            ])->save();

            $activeCaps = $lockedUser->adminCapabilities()->active()->get();
            foreach ($activeCaps as $capRow) {
                $capRow->revoke($actor, $effectiveReason);
            }

            // Immediately invalidate active Admin Portal sessions
            $lockedUser->tokens()->where('name', 'admin_session_token')->delete();

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'permanent_admin.demoted',
                    targetType: 'user',
                    targetId: (string) $lockedUser->id,
                    beforeState: $beforeState,
                    afterState: [
                        'is_permanent_admin' => false,
                        'capabilities' => [],
                        'reason' => $effectiveReason,
                    ],
                    outcome: 'success',
                    reasonCode: 'PERMANENT_ADMIN_DEMOTED'
                );
            }

            return $lockedUser->fresh();
        });
    }

    private function resolveUserFallbackNotFound(): never
    {
        throw ValidationException::withMessages([
            'target' => ['Target user not found.'],
        ]);
    }
}

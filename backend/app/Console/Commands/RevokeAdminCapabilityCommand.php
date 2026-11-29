<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Exceptions\LastAdminLockoutException;
use App\Models\User;
use App\Services\Admin\AdminCapabilityService;
use App\Support\AdminCapabilities;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Console\Command;

class RevokeAdminCapabilityCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'knzin:revoke-admin-capability 
                            {user : Email address or UUID of the target user} 
                            {capability=manage_platform_settings : The administrative capability to revoke}
                            {--authorized-by= : Email address or UUID of the active Administrator authorizing this revocation}
                            {--reason= : Administrative audit reason for revocation}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Revoke a persistent administrative capability from a user with audit provenance';

    /**
     * Execute the console command.
     */
    public function handle(AdminCapabilityService $capabilityService): int
    {
        $identifier = (string) $this->argument('user');
        $capability = (string) $this->argument('capability');
        $authorizerOption = (string) $this->option('authorized-by');
        $reason = (string) ($this->option('reason') ?? 'Administrative deactivation');

        // Invariant 1: Explicit authorizer required (no convenience fallback)
        if (empty($authorizerOption)) {
            $this->error("AUTHORIZATION FAILED: Revocation requires explicit --authorized-by=<admin_email_or_id>.");
            return self::FAILURE;
        }

        $targetUser = User::where('id', $identifier)
            ->orWhere('email', $identifier)
            ->first();

        if ($targetUser === null) {
            $this->error("Target user not found for identifier: {$identifier}");
            return self::FAILURE;
        }

        if ($targetUser->isProtectedOwner()) {
            $this->error("AUTHORIZATION FAILED: Target user [{$targetUser->email}] is the permanently protected system owner. Capabilities cannot be revoked.");
            return self::FAILURE;
        }

        if ($targetUser->isPermanentAdmin()) {
            $this->error("AUTHORIZATION FAILED: Target user [{$targetUser->email}] is a protected permanent administrator. Only the protected owner may demote permanent admin status first.");
            return self::FAILURE;
        }

        $authorizer = User::where('id', $authorizerOption)
            ->orWhere('email', $authorizerOption)
            ->first();

        if ($authorizer === null) {
            $this->error("Authorizing Administrator not found for identifier: {$authorizerOption}");
            return self::FAILURE;
        }

        // Invariant 2: Authorizer must possess 'manage_admin_capabilities'
        if (!$authorizer->hasCapability('manage_admin_capabilities')) {
            $this->error("AUTHORIZATION FAILED: Authorizer [{$authorizer->id}] lacks required capability 'manage_admin_capabilities'.");
            return self::FAILURE;
        }

        if (AdminCapabilities::isOwnerOnlyCapability($capability) && !$authorizer->isProtectedOwner()) {
            $this->error("AUTHORIZATION FAILED: Only the protected system owner may revoke '{$capability}'.");
            return self::FAILURE;
        }

        if (!$targetUser->hasCapability($capability)) {
            $this->warn("User [{$targetUser->id}] had no active capability '{$capability}' to revoke.");
            return self::SUCCESS;
        }

        try {
            $capabilityService->revoke($targetUser, $capability, $authorizer, $reason);
        } catch (AuthorizationException $ae) {
            $this->error("AUTHORIZATION FAILED: " . $ae->getMessage());
            return self::FAILURE;
        } catch (LastAdminLockoutException $le) {
            $this->error("LOCKOUT PREVENTION: " . $le->getMessage());
            return self::FAILURE;
        }

        $this->info("Successfully revoked capability '{$capability}':");
        $this->line(" - Target User: {$targetUser->id} ({$targetUser->email})");
        $this->line(" - Revoked By: {$authorizer->id} ({$authorizer->email})");
        $this->line(" - Reason: {$reason}");

        return self::SUCCESS;
    }
}

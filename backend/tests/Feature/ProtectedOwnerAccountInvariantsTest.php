<?php

namespace Tests\Feature;

use App\Models\AdminCapability;
use App\Models\User;
use App\Services\Admin\AdminCapabilityService;
use App\Support\AdminCapabilities;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProtectedOwnerAccountInvariantsTest extends TestCase
{
    use RefreshDatabase;

    private function createProtectedOwner(): User
    {
        $owner = User::factory()->create([
            'email' => User::PROTECTED_OWNER_EMAIL,
            'display_name' => 'Muaz Aldalil',
            'auth_provider' => 'google',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        foreach (AdminCapabilities::ALL as $capability) {
            $owner->grantCapability($capability, null, 'bootstrap');
        }

        return $owner;
    }

    private function createDelegatedSuperAdmin(): User
    {
        $delegated = User::factory()->create([
            'email' => 'delegated-super-admin@knzin.com',
            'display_name' => 'Delegated Admin',
            'auth_provider' => 'google',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        foreach (AdminCapabilities::ALL as $capability) {
            $delegated->grantCapability($capability, null, 'delegated_admin');
        }

        return $delegated;
    }

    public function test_delegated_super_admin_with_all_six_capabilities_cannot_revoke_any_capability_from_protected_owner_via_api(): void
    {
        $owner = $this->createProtectedOwner();
        $delegatedAdmin = $this->createDelegatedSuperAdmin();
        $token = $delegatedAdmin->createToken('admin_session_token')->plainTextToken;

        foreach (AdminCapabilities::ALL as $capability) {
            $response = $this->withHeader('Authorization', "Bearer {$token}")
                ->deleteJson("/api/v1/admin/users/{$owner->id}/capabilities/{$capability}", [
                    'reason' => 'Attempting to unauthorize owner',
                ]);

            $response->assertStatus(403)
                ->assertJsonPath('code', 'ERR_PROTECTED_OWNER');

            $this->assertTrue($owner->fresh()->hasCapability($capability));
        }

        $this->assertEquals(
            count(AdminCapabilities::ALL),
            AdminCapability::where('user_id', $owner->id)->where('status', 'active')->count()
        );
    }

    public function test_cli_revoke_command_rejects_revoking_capabilities_from_protected_owner(): void
    {
        $owner = $this->createProtectedOwner();
        $delegatedAdmin = $this->createDelegatedSuperAdmin();

        foreach (AdminCapabilities::ALL as $capability) {
            $exitCode = $this->artisan(
                "knzin:revoke-admin-capability {$owner->email} {$capability} --authorized-by={$delegatedAdmin->email} --reason=\"Attempted CLI removal\""
            )
                ->expectsOutputToContain('permanently protected system owner')
                ->run();

            $this->assertEquals(1, $exitCode);
            $this->assertTrue($owner->fresh()->hasCapability($capability));
        }
    }

    public function test_capability_service_and_models_block_revocation_or_deletion_of_protected_owner_capabilities(): void
    {
        $owner = $this->createProtectedOwner();
        $delegatedAdmin = $this->createDelegatedSuperAdmin();
        $service = app(AdminCapabilityService::class);

        try {
            $service->revoke($owner, AdminCapabilities::MANAGE_ADMIN_CAPABILITIES, $delegatedAdmin, 'Service revoke attempt');
            $this->fail('Expected AuthorizationException when revoking capability via AdminCapabilityService');
        } catch (AuthorizationException $e) {
            $this->assertStringContainsString('muazaldalil@gmail.com', $e->getMessage());
        }

        try {
            $owner->revokeCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, $delegatedAdmin, 'Model revoke attempt');
            $this->fail('Expected AuthorizationException when revoking capability via User::revokeCapability');
        } catch (AuthorizationException $e) {
            $this->assertStringContainsString('muazaldalil@gmail.com', $e->getMessage());
        }

        $capRow = AdminCapability::where('user_id', $owner->id)->firstOrFail();

        try {
            $capRow->revoke($delegatedAdmin, 'Direct capability row revoke');
            $this->fail('Expected AuthorizationException when calling AdminCapability::revoke');
        } catch (AuthorizationException $e) {
            $this->assertStringContainsString('muazaldalil@gmail.com', $e->getMessage());
        }

        try {
            $capRow->delete();
            $this->fail('Expected AuthorizationException when deleting AdminCapability row of protected owner');
        } catch (AuthorizationException $e) {
            $this->assertStringContainsString('muazaldalil@gmail.com', $e->getMessage());
        }

        $this->assertEquals(
            count(AdminCapabilities::ALL),
            AdminCapability::where('user_id', $owner->id)->where('status', 'active')->count()
        );
    }

    public function test_protected_owner_user_account_cannot_be_deleted_deactivated_merged_or_have_email_changed(): void
    {
        $owner = $this->createProtectedOwner();
        $otherUser = User::factory()->create();

        try {
            $owner->delete();
            $this->fail('Expected AuthorizationException when deleting protected owner User model');
        } catch (AuthorizationException $e) {
            $this->assertStringContainsString('cannot be deleted', $e->getMessage());
        }

        try {
            $owner->fresh()->update(['email' => 'attacker@example.com']);
            $this->fail('Expected AuthorizationException when changing protected owner email');
        } catch (AuthorizationException $e) {
            $this->assertStringContainsString('email (muazaldalil@gmail.com) cannot be changed', $e->getMessage());
        }

        try {
            $owner->fresh()->update(['status' => 'deactivated']);
            $this->fail('Expected AuthorizationException when deactivating protected owner');
        } catch (AuthorizationException $e) {
            $this->assertStringContainsString('cannot be deactivated', $e->getMessage());
        }

        try {
            $owner->fresh()->update(['merged_into_user_id' => $otherUser->id]);
            $this->fail('Expected AuthorizationException when merging protected owner into another user');
        } catch (AuthorizationException $e) {
            $this->assertStringContainsString('cannot be merged', $e->getMessage());
        }

        // Verify legitimate profile updates (display_name, preferred_theme, preferred_locale) still succeed
        $owner->fresh()->update([
            'display_name' => 'Muaz Aldalil Updated',
            'preferred_theme' => 'light',
            'preferred_locale' => 'en',
        ]);

        $freshOwner = $owner->fresh();
        $this->assertNotNull($freshOwner);
        $this->assertEquals(User::PROTECTED_OWNER_EMAIL, $freshOwner->email);
        $this->assertEquals('active', $freshOwner->status);
        $this->assertNull($freshOwner->merged_into_user_id);
        $this->assertEquals('Muaz Aldalil Updated', $freshOwner->display_name);
    }

    public function test_admin_users_endpoint_marks_protected_owner_with_is_protected_owner_flag_and_all_six_capabilities(): void
    {
        $owner = $this->createProtectedOwner();
        $delegatedAdmin = $this->createDelegatedSuperAdmin();
        $token = $delegatedAdmin->createToken('admin_session_token')->plainTextToken;

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/admin/users?search=muazaldalil@gmail.com');

        $response->assertStatus(200)
            ->assertJsonPath('data.items.0.email', User::PROTECTED_OWNER_EMAIL)
            ->assertJsonPath('data.items.0.is_protected_owner', true);

        $returnedCaps = $response->json('data.items.0.capabilities');
        $this->assertCount(count(AdminCapabilities::ALL), $returnedCaps);
        foreach (AdminCapabilities::ALL as $cap) {
            $this->assertContains($cap, $returnedCaps);
        }
    }
}

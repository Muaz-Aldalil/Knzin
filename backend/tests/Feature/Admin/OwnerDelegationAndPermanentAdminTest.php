<?php

declare(strict_types=1);

namespace Tests\Feature\Admin;

use App\Models\AdminActivityLog;
use App\Models\AdminCapability;
use App\Models\AdminSecurityQuestion;
use App\Models\User;
use App\Services\Admin\AdminCapabilityService;
use App\Support\AdminCapabilities;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

class OwnerDelegationAndPermanentAdminTest extends TestCase
{
    use RefreshDatabase;

    private function createProtectedOwner(): array
    {
        $owner = User::factory()->create([
            'email' => AdminCapabilities::PROTECTED_OWNER_EMAIL,
            'display_name' => 'Muaz Aldalil',
            'auth_provider' => 'google',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        foreach (AdminCapabilities::ALL as $capability) {
            $owner->grantCapability($capability, null, 'bootstrap');
        }

        $this->seedSecurityQuestions($owner);
        $token = $owner->createToken('admin_session_token', ['admin:access'])->plainTextToken;

        return [$owner, $token];
    }

    private function createDelegatedAdmin(string $email, array $capabilities = AdminCapabilities::DELEGABLE): array
    {
        $admin = User::factory()->create([
            'email' => $email,
            'display_name' => 'Delegated Admin',
            'auth_provider' => 'google',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        foreach ($capabilities as $capability) {
            $admin->grantCapability($capability, null, 'delegated_admin');
        }

        $this->seedSecurityQuestions($admin);
        $token = $admin->createToken('admin_session_token', ['admin:access'])->plainTextToken;

        return [$admin, $token];
    }

    private function createRegularUser(string $email = 'learner-target@knzin.com'): User
    {
        return User::factory()->create([
            'email' => $email,
            'display_name' => 'Regular Learner',
            'auth_provider' => 'google',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);
    }

    private function seedSecurityQuestions(User $user): void
    {
        foreach ([1 => 'ans-one', 2 => 'ans-two', 3 => 'ans-three'] as $idx => $answer) {
            AdminSecurityQuestion::updateOrCreate(
                ['user_id' => $user->id, 'question_index' => $idx],
                [
                    'question_text' => "Security question #{$idx}?",
                    'answer_hash' => AdminSecurityQuestion::hashAnswer($answer),
                ]
            );
        }
    }

    private function clearAuth(): void
    {
        $this->flushHeaders();
        $this->app['auth']->forgetGuards();
    }

    public function test_only_protected_owner_can_grant_and_revoke_payment_gateway_capability(): void
    {
        [$owner, $ownerToken] = $this->createProtectedOwner();
        [$delegatedAdmin, $delegatedToken] = $this->createDelegatedAdmin('subadmin-caps@knzin.com');
        $target = $this->createRegularUser('gateway-operator@knzin.com');

        // Delegated admin (even with all 6 standard capabilities) is strictly blocked from granting manage_payment_gateway
        $this->withHeader('Authorization', "Bearer {$delegatedToken}")
            ->postJson("/api/v1/admin/users/{$target->id}/capabilities", [
                'capability' => AdminCapabilities::MANAGE_PAYMENT_GATEWAY,
            ])
            ->assertStatus(403)
            ->assertJsonPath('code', 'ERR_PROTECTED_OWNER_ONLY');

        $this->assertFalse($target->fresh()->canManagePaymentGateway());

        // Founding Protected Owner CAN grant manage_payment_gateway
        $this->clearAuth();
        $this->withHeader('Authorization', "Bearer {$ownerToken}")
            ->postJson("/api/v1/admin/users/{$target->id}/capabilities", [
                'capability' => AdminCapabilities::MANAGE_PAYMENT_GATEWAY,
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.granted', true)
            ->assertJsonPath('data.capability', AdminCapabilities::MANAGE_PAYMENT_GATEWAY);

        $this->assertTrue($target->fresh()->hasCapability(AdminCapabilities::MANAGE_PAYMENT_GATEWAY));
        $this->assertTrue($target->fresh()->canManagePaymentGateway());
        $this->assertFalse($target->fresh()->hasCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS));

        // Delegated admin is strictly blocked from revoking manage_payment_gateway
        $this->clearAuth();
        $this->withHeader('Authorization', "Bearer {$delegatedToken}")
            ->deleteJson("/api/v1/admin/users/{$target->id}/capabilities/" . AdminCapabilities::MANAGE_PAYMENT_GATEWAY, [
                'reason' => 'Unauthorized revoke attempt',
            ])
            ->assertStatus(403)
            ->assertJsonPath('code', 'ERR_PROTECTED_OWNER_ONLY');

        $this->assertTrue($target->fresh()->canManagePaymentGateway());

        // Founding Protected Owner CAN revoke manage_payment_gateway
        $this->clearAuth();
        $this->withHeader('Authorization', "Bearer {$ownerToken}")
            ->deleteJson("/api/v1/admin/users/{$target->id}/capabilities/" . AdminCapabilities::MANAGE_PAYMENT_GATEWAY, [
                'reason' => 'Rotation completed',
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.revoked', true);

        $this->assertFalse($target->fresh()->canManagePaymentGateway());
    }

    public function test_delegated_payment_gateway_user_can_configure_stripe_only_and_cannot_access_other_settings(): void
    {
        Mail::fake();
        RateLimiter::clear('stripe_vault:test');
        Http::fake([
            'https://api.stripe.com/v1/checkout/sessions*' => Http::response(['data' => []], 200),
        ]);

        [$owner, $ownerToken] = $this->createProtectedOwner();
        $operator = $this->createRegularUser('stripe-tech@knzin.com');
        $this->seedSecurityQuestions($operator);

        // Grant strictly manage_payment_gateway as Protected Owner
        $this->withHeader('Authorization', "Bearer {$ownerToken}")
            ->postJson("/api/v1/admin/users/{$operator->id}/capabilities", [
                'capability' => AdminCapabilities::MANAGE_PAYMENT_GATEWAY,
            ])
            ->assertStatus(200);

        $operatorToken = $operator->fresh()->createToken('admin_session_token', ['admin:access'])->plainTextToken;

        // Least privilege: operator CANNOT access general platform settings, users, or courses
        $this->clearAuth();
        $this->withHeader('Authorization', "Bearer {$operatorToken}")
            ->getJson('/api/v1/admin/settings')
            ->assertStatus(403);

        $this->withHeader('Authorization', "Bearer {$operatorToken}")
            ->getJson('/api/v1/admin/users')
            ->assertStatus(403);

        // Operator CAN inspect Stripe vault status
        $this->withHeader('Authorization', "Bearer {$operatorToken}")
            ->getJson('/api/v1/admin/settings/payment-gateway')
            ->assertStatus(200)
            ->assertJsonPath('data.gateway', 'stripe')
            ->assertJsonPath('data.has_security_questions', true);

        // Operator CAN rotate Stripe key behind their own Security Question
        $this->withHeader('Authorization', "Bearer {$operatorToken}")
            ->putJson('/api/v1/admin/settings/payment-gateway', [
                'question_index' => 1,
                'security_answer' => 'ans-one',
                'stripe_api_key' => 'rk_test_DelegatedKeyFixture7890',
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.configured', true)
            ->assertJsonPath('data.key_last4', '7890');

        // Operator CAN pause Stripe gateway behind their own Security Question
        $this->withHeader('Authorization', "Bearer {$operatorToken}")
            ->patchJson('/api/v1/admin/settings/payment-gateway/pause', [
                'question_index' => 2,
                'security_answer' => 'ans-two',
                'paused' => true,
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.is_paused', true);

        $this->assertDatabaseHas('admin_activity_logs', [
            'actor_user_id' => $operator->id,
            'action' => 'payment_gateway.stripe_key_rotated',
            'capability_used' => AdminCapabilities::MANAGE_PAYMENT_GATEWAY,
        ]);
    }

    public function test_permanent_admin_lifecycle_sovereign_boundaries_and_anti_takeover_protections(): void
    {
        [$owner, $ownerToken] = $this->createProtectedOwner();
        [$delegatedAdmin, $delegatedToken] = $this->createDelegatedAdmin('delegated-caps@knzin.com');
        $candidate = $this->createRegularUser('cofounder@knzin.com');
        $thirdUser = $this->createRegularUser('third-user@knzin.com');
        $this->seedSecurityQuestions($candidate);

        // 1. Mass-assignment guard: is_permanent_admin must NEVER be mass-assignable
        $candidate->fill(['is_permanent_admin' => true]);
        $candidate->save();
        $this->assertFalse($candidate->fresh()->isPermanentAdmin());

        // 2. Non-owner delegated admin CANNOT promote anyone to Permanent Admin
        $this->withHeader('Authorization', "Bearer {$delegatedToken}")
            ->patchJson("/api/v1/admin/users/{$candidate->id}/permanent-admin", [
                'is_permanent_admin' => true,
            ])
            ->assertStatus(403)
            ->assertJsonPath('code', 'ERR_PROTECTED_OWNER_ONLY');

        // 3. Founding Protected Owner promotes candidate to Permanent Admin
        $this->clearAuth();
        $promoteRes = $this->withHeader('Authorization', "Bearer {$ownerToken}")
            ->patchJson("/api/v1/admin/users/{$candidate->id}/permanent-admin", [
                'is_permanent_admin' => true,
            ]);

        $promoteRes->assertStatus(200)
            ->assertJsonPath('data.is_permanent_admin', true)
            ->assertJsonPath('data.is_protected_admin', true)
            ->assertJsonPath('data.can_manage_payment_gateway', true);

        $candidate = $candidate->fresh();
        $this->assertTrue($candidate->isPermanentAdmin());
        $this->assertTrue($candidate->canManagePaymentGateway());
        foreach (AdminCapabilities::ALL as $cap) {
            $this->assertTrue($candidate->hasCapability($cap));
        }

        // 4. Delegated admin CANNOT revoke any capability, toggle influencer, or demote Permanent Admin
        $this->clearAuth();
        $this->withHeader('Authorization', "Bearer {$delegatedToken}")
            ->deleteJson("/api/v1/admin/users/{$candidate->id}/capabilities/" . AdminCapabilities::MANAGE_PLATFORM_SETTINGS, [
                'reason' => 'Trying to strip permanent admin',
            ])
            ->assertStatus(403)
            ->assertJsonPath('code', 'ERR_PERMANENT_ADMIN_PROTECTED');

        $this->withHeader('Authorization', "Bearer {$delegatedToken}")
            ->patchJson("/api/v1/admin/users/{$candidate->id}/influencer", [
                'is_influencer' => true,
            ])
            ->assertStatus(403)
            ->assertJsonPath('code', 'ERR_PERMANENT_ADMIN_PROTECTED');

        // Model-level guards block direct deletion, deactivation, or capability row deletion while permanent
        try {
            $candidate->delete();
            $this->fail('Expected AuthorizationException when deleting active Permanent Admin');
        } catch (AuthorizationException) {
            $this->assertTrue(true);
        }

        try {
            $candidate->fresh()->update(['status' => 'suspended']);
            $this->fail('Expected AuthorizationException when suspending active Permanent Admin');
        } catch (AuthorizationException) {
            $this->assertTrue(true);
        }

        $capRow = AdminCapability::where('user_id', $candidate->id)->firstOrFail();
        try {
            $capRow->delete();
            $this->fail('Expected AuthorizationException when deleting capability row of active Permanent Admin');
        } catch (AuthorizationException) {
            $this->assertTrue(true);
        }

        // 5. Permanent Admin CAN use Payment Gateway Vault AND grant standard capabilities,
        //    but CANNOT grant manage_payment_gateway or promote/demote Permanent Admins (Owner Sovereign Boundary!)
        $permToken = $candidate->createToken('admin_session_token', ['admin:access'])->plainTextToken;
        $this->clearAuth();

        $this->withHeader('Authorization', "Bearer {$permToken}")
            ->getJson('/api/v1/admin/settings/payment-gateway')
            ->assertStatus(200);

        $this->withHeader('Authorization', "Bearer {$permToken}")
            ->postJson("/api/v1/admin/users/{$thirdUser->id}/capabilities", [
                'capability' => AdminCapabilities::MANAGE_PLATFORM_SETTINGS,
            ])
            ->assertStatus(200);

        $this->withHeader('Authorization', "Bearer {$permToken}")
            ->postJson("/api/v1/admin/users/{$thirdUser->id}/capabilities", [
                'capability' => AdminCapabilities::MANAGE_PAYMENT_GATEWAY,
            ])
            ->assertStatus(403)
            ->assertJsonPath('code', 'ERR_PROTECTED_OWNER_ONLY');

        $this->withHeader('Authorization', "Bearer {$permToken}")
            ->patchJson("/api/v1/admin/users/{$thirdUser->id}/permanent-admin", [
                'is_permanent_admin' => true,
            ])
            ->assertStatus(403)
            ->assertJsonPath('code', 'ERR_PROTECTED_OWNER_ONLY');

        // 6. Founding Protected Owner CAN demote Permanent Admin (requires audit reason, revokes caps & active tokens)
        $this->clearAuth();
        $this->withHeader('Authorization', "Bearer {$ownerToken}")
            ->patchJson("/api/v1/admin/users/{$candidate->id}/permanent-admin", [
                'is_permanent_admin' => false,
                'reason' => '',
            ])
            ->assertStatus(422);

        $demoteRes = $this->withHeader('Authorization', "Bearer {$ownerToken}")
            ->patchJson("/api/v1/admin/users/{$candidate->id}/permanent-admin", [
                'is_permanent_admin' => false,
                'reason' => 'Role handoff completed',
            ]);

        $demoteRes->assertStatus(200)
            ->assertJsonPath('data.is_permanent_admin', false)
            ->assertJsonPath('data.can_manage_payment_gateway', false);

        $demoted = $candidate->fresh();
        $this->assertFalse($demoted->isPermanentAdmin());
        $this->assertFalse($demoted->isAdmin());
        $this->assertEquals(0, $demoted->tokens()->where('name', 'admin_session_token')->count());

        $this->assertDatabaseHas('admin_activity_logs', [
            'actor_user_id' => $owner->id,
            'action' => 'permanent_admin.promoted',
            'target_id' => (string) $candidate->id,
        ]);
        $this->assertDatabaseHas('admin_activity_logs', [
            'actor_user_id' => $owner->id,
            'action' => 'permanent_admin.demoted',
            'target_id' => (string) $candidate->id,
        ]);

        // Service-level check confirms non-owner cannot invoke promotePermanentAdmin directly
        $service = app(AdminCapabilityService::class);
        try {
            $service->promotePermanentAdmin($thirdUser, $delegatedAdmin);
            $this->fail('Expected AuthorizationException when non-owner calls promotePermanentAdmin');
        } catch (AuthorizationException) {
            $this->assertTrue(true);
        }
    }
}

<?php

declare(strict_types=1);

namespace Tests\Feature\Admin;

use App\Models\AdminActivityLog;
use App\Models\AdminSecurityQuestion;
use App\Models\Course;
use App\Models\Order;
use App\Models\PaymentGatewayCredential;
use App\Models\User;
use App\Support\AdminCapabilities;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Tests\TestCase;

class AdminStripeKeyVaultTest extends TestCase
{
    use RefreshDatabase;

    private function createProtectedOwner(bool $withQuestions = true): array
    {
        $owner = User::factory()->create([
            'email' => AdminCapabilities::PROTECTED_OWNER_EMAIL,
            'display_name' => 'Muaz Aldalil',
            'auth_provider' => 'google',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        if ($withQuestions) {
            foreach ([1 => 'codename-alpha', 2 => 'khartoum-hub', 3 => 'vault-pin-991'] as $index => $answer) {
                AdminSecurityQuestion::create([
                    'user_id' => $owner->id,
                    'question_index' => $index,
                    'question_text' => "Owner security question #{$index}?",
                    'answer_hash' => AdminSecurityQuestion::hashAnswer($answer),
                ]);
            }
        }

        $token = $owner->createToken('admin_session_token', ['admin:access'])->plainTextToken;

        return [$owner, $token];
    }

    private function createSubAdminWithSettingsCapability(): array
    {
        $subAdmin = User::factory()->create([
            'email' => 'client-subadmin@knzin.com',
            'display_name' => 'Client Sub Admin',
            'auth_provider' => 'google',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        $subAdmin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'test-delegated');
        $token = $subAdmin->createToken('admin_session_token', ['admin:access'])->plainTextToken;

        return [$subAdmin, $token];
    }

    public function test_sub_admin_with_manage_platform_settings_is_strictly_blocked_from_stripe_vault(): void
    {
        [, $subAdminToken] = $this->createSubAdminWithSettingsCapability();

        $meRes = $this->withHeader('Authorization', 'Bearer ' . $subAdminToken)
            ->getJson('/api/v1/admin/me');
        $meRes->assertStatus(200)
            ->assertJsonPath('data.user.is_protected_owner', false);

        $showRes = $this->withHeader('Authorization', 'Bearer ' . $subAdminToken)
            ->getJson('/api/v1/admin/settings/payment-gateway');
        $showRes->assertStatus(403)
            ->assertJsonPath('code', 'ERR_FORBIDDEN');

        $putRes = $this->withHeader('Authorization', 'Bearer ' . $subAdminToken)
            ->putJson('/api/v1/admin/settings/payment-gateway', [
                'question_index' => 1,
                'security_answer' => 'codename-alpha',
                'stripe_api_key' => 'rk_live_AbCdEfGhIjKlMnOpQrStUvWx1234',
            ]);
        $putRes->assertStatus(403);

        $this->assertDatabaseCount('payment_gateway_credentials', 0);
    }

    public function test_learner_token_for_owner_is_rejected_by_admin_principal_middleware(): void
    {
        [$owner] = $this->createProtectedOwner();
        $learnerToken = $owner->createToken('google_auth_token', ['learner:access'])->plainTextToken;

        $this->withHeader('Authorization', 'Bearer ' . $learnerToken)
            ->getJson('/api/v1/admin/settings/payment-gateway')
            ->assertStatus(403);
    }

    public function test_owner_without_security_questions_fails_closed_with_409(): void
    {
        [, $ownerToken] = $this->createProtectedOwner(withQuestions: false);

        $showRes = $this->withHeader('Authorization', 'Bearer ' . $ownerToken)
            ->getJson('/api/v1/admin/settings/payment-gateway');
        $showRes->assertStatus(200)
            ->assertJsonPath('data.has_security_questions', false)
            ->assertJsonPath('data.security_question', null);

        $putRes = $this->withHeader('Authorization', 'Bearer ' . $ownerToken)
            ->putJson('/api/v1/admin/settings/payment-gateway', [
                'question_index' => 1,
                'security_answer' => 'anything',
                'stripe_api_key' => 'rk_live_AbCdEfGhIjKlMnOpQrStUvWx1234',
            ]);
        $putRes->assertStatus(409)
            ->assertJsonPath('code', 'ERR_SECURITY_QUESTIONS_REQUIRED');
    }

    public function test_wrong_security_question_answer_blocks_key_update_before_calling_stripe(): void
    {
        Http::fake();
        [, $ownerToken] = $this->createProtectedOwner();

        $res = $this->withHeader('Authorization', 'Bearer ' . $ownerToken)
            ->withHeader('X-Locale', 'en')
            ->putJson('/api/v1/admin/settings/payment-gateway', [
                'question_index' => 1,
                'security_answer' => 'wrong-secret-answer',
                'stripe_api_key' => 'rk_live_AbCdEfGhIjKlMnOpQrStUvWx1234',
            ]);

        $res->assertStatus(422)
            ->assertJsonPath('errors.security_answer.0', 'Security question answer is incorrect. Stripe API key was not saved.');

        Http::assertNothingSent();
        $this->assertDatabaseCount('payment_gateway_credentials', 0);
    }

    public function test_rejects_publishable_key_and_test_key_in_production_and_invalid_stripe_key(): void
    {
        [, $ownerToken] = $this->createProtectedOwner();

        // 1. Publishable key rejected
        $pkRes = $this->withHeader('Authorization', 'Bearer ' . $ownerToken)
            ->withHeader('X-Locale', 'en')
            ->putJson('/api/v1/admin/settings/payment-gateway', [
                'question_index' => 1,
                'security_answer' => 'codename-alpha',
                'stripe_api_key' => 'pk_live_AbCdEfGhIjKlMnOpQrStUvWx1234',
            ]);
        $pkRes->assertStatus(422)
            ->assertJsonPath('errors.stripe_api_key.0', 'This is a Publishable Key (pk_...). Please enter a Restricted Key (rk_live_...) or Secret Key (sk_live_...).');

        // 2. Live Stripe 401 rejection preserves existing credentials
        Http::fake([
            'https://api.stripe.com/v1/checkout/sessions*' => Http::response([
                'error' => ['message' => 'Invalid API Key provided'],
            ], 401),
        ]);

        $invalidLiveRes = $this->withHeader('Authorization', 'Bearer ' . $ownerToken)
            ->withHeader('X-Locale', 'en')
            ->putJson('/api/v1/admin/settings/payment-gateway', [
                'question_index' => 1,
                'security_answer' => 'codename-alpha',
                'stripe_api_key' => 'rk_live_InvalidKeyShouldBeRejected9999',
            ]);
        $invalidLiveRes->assertStatus(422)
            ->assertJsonPath('errors.stripe_api_key.0', 'Stripe rejected this API key (invalid or revoked). Your existing key was not modified.');

        // 3. Test key rejected when APP_ENV=production
        $this->app['env'] = 'production';
        $testInProdRes = $this->withHeader('Authorization', 'Bearer ' . $ownerToken)
            ->withHeader('X-Locale', 'en')
            ->putJson('/api/v1/admin/settings/payment-gateway', [
                'question_index' => 1,
                'security_answer' => 'codename-alpha',
                'stripe_api_key' => 'rk_test_ShouldBeBlockedInProd123456',
            ]);
        $testInProdRes->assertStatus(422)
            ->assertJsonPath('errors.stripe_api_key.0', 'Test Stripe keys cannot be saved in production. Please enter a live key (rk_live_... or sk_live_...).');

        $this->assertDatabaseCount('payment_gateway_credentials', 0);
    }

    public function test_owner_can_verify_encrypt_rotate_key_and_stripe_driver_immediately_uses_vaulted_key(): void
    {
        Mail::fake();
        $this->seed(\Database\Seeders\CourseCatalogSeeder::class);

        config(['payments.gateways.stripe.secret' => 'sk_test_old_env_key_should_be_overridden']);

        [$owner, $ownerToken] = $this->createProtectedOwner();
        $newLiveKey = 'rk_live_ValidRestrictedKeySecret8842';

        Http::fake([
            'https://api.stripe.com/v1/checkout/sessions?limit=1' => Http::response([
                'object' => 'list',
                'data' => [],
            ], 200),
            'https://api.stripe.com/v1/checkout/sessions' => Http::response([
                'id' => 'cs_live_vault_verified_001',
                'url' => 'https://checkout.stripe.com/c/pay/cs_live_vault_verified_001',
                'amount_total' => 200,
                'currency' => 'usd',
            ], 200),
        ]);

        // 1. /admin/me reports is_protected_owner = true
        $this->withHeader('Authorization', 'Bearer ' . $ownerToken)
            ->getJson('/api/v1/admin/me')
            ->assertStatus(200)
            ->assertJsonPath('data.user.is_protected_owner', true);

        // 2. Rotate key via owner-only endpoint with valid security answer
        $rotateRes = $this->withHeader('Authorization', 'Bearer ' . $ownerToken)
            ->putJson('/api/v1/admin/settings/payment-gateway', [
                'question_index' => 2,
                'security_answer' => 'KHARTOUM-HUB', // case-insensitive normalized check
                'stripe_api_key' => $newLiveKey,
            ]);

        $rotateRes->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.configured', true)
            ->assertJsonPath('data.source', 'vault')
            ->assertJsonPath('data.mode', 'live')
            ->assertJsonPath('data.key_type', 'restricted')
            ->assertJsonPath('data.key_last4', '8842');

        // Raw secret must NEVER be echoed in JSON response
        $this->assertStringNotContainsString($newLiveKey, $rotateRes->getContent());

        // 3. Stored encrypted at rest in isolated table (never plaintext, hidden from toArray)
        $stored = PaymentGatewayCredential::where('gateway', 'stripe')->firstOrFail();
        $this->assertNotSame($newLiveKey, $stored->secret_key_encrypted);
        $this->assertSame($newLiveKey, Crypt::decryptString($stored->secret_key_encrypted));
        $this->assertSame('8842', $stored->secret_key_last4);
        $this->assertSame($owner->id, $stored->updated_by_user_id);
        $this->assertArrayNotHasKey('secret_key_encrypted', $stored->toArray());

        // 4. Audit log recorded with zero raw secret leakage
        $auditLog = AdminActivityLog::where('action', 'payment_gateway.stripe_key_rotated')->latest('created_at')->first();
        $this->assertNotNull($auditLog);
        $this->assertSame('8842', $auditLog->after_state['key_last4'] ?? null);
        $this->assertStringNotContainsString($newLiveKey, json_encode($auditLog->toArray()));

        // 5. StripeDriver immediately uses the vaulted key for live checkout without server restart
        $course = Course::with('parts')->firstOrFail();
        $part = $course->parts->firstOrFail();
        $orderRes = $this->postJson('/api/v1/checkout/orders', [
            'email' => 'vault_buyer@example.com',
            'course_id' => $course->id,
            'course_part_id' => $part->id,
            'item_type' => 'part',
            'legal_terms_agreed' => true,
            'legal_shield_text' => 'أوافق على الشروط والأحكام وسياسة الخصوصية، وأقر بأنني أقوم بشراء محتوى رقمي تعليمي، وأن تذكرة السحب المرفقة هي هدية ترويجية مجانية غير مستردة أو قابلة للتبديل',
            'idempotency_key' => (string) Str::uuid(),
            'quiz_answers' => [
                'experience_level' => 'beginner',
                'learning_goal' => 'launch_workshop',
                'weekly_hours' => '6_to_10',
            ],
        ]);
        $orderRes->assertStatus(201);
        $order = Order::where('order_number', $orderRes->json('data.order_number'))->firstOrFail();

        $payRes = $this->postJson("/api/v1/checkout/orders/{$order->order_number}/pay", [
            'gateway' => 'stripe',
            'locale' => 'ar',
            'email' => 'vault_buyer@example.com',
        ]);
        $payRes->assertStatus(200)
            ->assertJsonPath('data.gateway_transaction_id', 'cs_live_vault_verified_001');

        Http::assertSent(function ($request) use ($newLiveKey) {
            return $request->url() === 'https://api.stripe.com/v1/checkout/sessions'
                && $request->hasHeader('Authorization', 'Bearer ' . $newLiveKey);
        });
    }
}

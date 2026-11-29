<?php

declare(strict_types=1);

namespace Tests\Feature\Admin;

use App\Models\AdminActivityLog;
use App\Models\AdminSecurityQuestion;
use App\Models\Course;
use App\Models\Order;
use App\Models\PaymentGatewayCredential;
use App\Models\PaymentTransaction;
use App\Models\User;
use App\Support\AdminCapabilities;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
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

    private function clearAuthContext(): void
    {
        $this->flushHeaders();
        $this->app['auth']->forgetGuards();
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

    public function test_sub_admin_holding_all_six_capabilities_is_blocked_from_pausing_or_resuming_stripe(): void
    {
        $subAdmin = User::factory()->create([
            'email' => 'full-six-caps-admin@knzin.com',
            'display_name' => 'All Caps Sub Admin',
            'auth_provider' => 'google',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        foreach (AdminCapabilities::DELEGABLE as $capability) {
            $subAdmin->grantCapability($capability, null, 'test-all-six');
        }

        $token = $subAdmin->createToken('admin_session_token', ['admin:access'])->plainTextToken;

        $this->withHeader('Authorization', 'Bearer ' . $token)
            ->patchJson('/api/v1/admin/settings/payment-gateway/pause', [
                'question_index' => 1,
                'security_answer' => 'codename-alpha',
                'paused' => true,
            ])
            ->assertStatus(403);

        $this->assertDatabaseCount('payment_gateway_credentials', 0);
    }

    public function test_owner_can_pause_env_only_deployment_without_misreporting_source_and_availability_discloses_no_config(): void
    {
        Mail::fake();
        Cache::flush();
        config(['payments.gateways.stripe.secret' => 'sk_test_env_fallback_key_99887766']);

        [$owner, $ownerToken] = $this->createProtectedOwner();

        // Wrong security answer fails with 422 before mutating DB
        $this->withHeader('Authorization', 'Bearer ' . $ownerToken)
            ->withHeader('X-Locale', 'en')
            ->patchJson('/api/v1/admin/settings/payment-gateway/pause', [
                'question_index' => 1,
                'security_answer' => 'wrong-answer',
                'paused' => true,
            ])
            ->assertStatus(422)
            ->assertJsonPath('errors.security_answer.0', 'Security question answer is incorrect. Payment gateway status was not changed.');

        // Public availability starts unpaused with Cache-Control: no-store and zero secret/config disclosure
        $availBefore = $this->getJson('/api/v1/payments/availability');
        $availBefore->assertStatus(200)
            ->assertJsonPath('data', ['payments_paused' => false]);
        $this->assertStringContainsString('no-store', (string) $availBefore->headers->get('Cache-Control'));

        // Pause gateway while running on .env (no vaulted key row yet)
        $pauseRes = $this->withHeader('Authorization', 'Bearer ' . $ownerToken)
            ->patchJson('/api/v1/admin/settings/payment-gateway/pause', [
                'question_index' => 1,
                'security_answer' => 'codename-alpha',
                'paused' => true,
            ]);

        $pauseRes->assertStatus(200)
            ->assertJsonPath('data.is_paused', true)
            ->assertJsonPath('data.source', 'env')
            ->assertJsonPath('data.configured', true)
            ->assertJsonPath('data.key_last4', '7766');

        // Idempotent repeat pause must NOT create duplicate audit rows
        $this->withHeader('Authorization', 'Bearer ' . $ownerToken)
            ->patchJson('/api/v1/admin/settings/payment-gateway/pause', [
                'question_index' => 1,
                'security_answer' => 'codename-alpha',
                'paused' => true,
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.is_paused', true);

        $this->assertSame(
            1,
            AdminActivityLog::where('action', 'payment_gateway.stripe_paused')->count()
        );

        // Public availability immediately flips to paused
        $this->getJson('/api/v1/payments/availability')
            ->assertStatus(200)
            ->assertJsonPath('data', ['payments_paused' => true]);

        // Verify stored pause-only row has null secret_key_encrypted and paused_by_user_id = owner
        $row = PaymentGatewayCredential::where('gateway', 'stripe')->firstOrFail();
        $this->assertNull($row->secret_key_encrypted);
        $this->assertFalse($row->is_active);
        $this->assertTrue($row->is_paused);
        $this->assertSame($owner->id, $row->paused_by_user_id);
    }

    public function test_pause_blocks_new_checkout_and_pay_while_preserving_vault_key_and_in_flight_webhooks(): void
    {
        Mail::fake();
        Cache::flush();
        $this->seed(\Database\Seeders\CourseCatalogSeeder::class);
        $this->seed(\Database\Seeders\PromotionalDrawSeeder::class);

        $vaultedKey = 'rk_live_VaultedKeyPreserved55443322';
        $webhookSecret = 'whsec_test_in_flight_secret_12345';
        config(['payments.gateways.stripe.webhook_secret' => $webhookSecret]);

        [$owner, $ownerToken] = $this->createProtectedOwner();

        Http::fake([
            'https://api.stripe.com/v1/checkout/sessions?limit=1' => Http::response(['object' => 'list', 'data' => []], 200),
            'https://api.stripe.com/v1/checkout/sessions' => Http::sequence()
                ->push([
                    'id' => 'cs_live_in_flight_001',
                    'url' => 'https://checkout.stripe.com/c/pay/cs_live_in_flight_001',
                    'amount_total' => 200,
                    'currency' => 'usd',
                ], 200)
                ->push([
                    'id' => 'cs_live_resumed_002',
                    'url' => 'https://checkout.stripe.com/c/pay/cs_live_resumed_002',
                    'amount_total' => 200,
                    'currency' => 'usd',
                ], 200),
        ]);

        // 1. Save vaulted Stripe API key
        $this->withHeader('Authorization', 'Bearer ' . $ownerToken)
            ->putJson('/api/v1/admin/settings/payment-gateway', [
                'question_index' => 1,
                'security_answer' => 'codename-alpha',
                'stripe_api_key' => $vaultedKey,
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.is_paused', false)
            ->assertJsonPath('data.key_last4', '3322');

        // 2. Create two orders BEFORE pausing: one in-flight (already initiated) and one pending (not yet paid)
        $this->clearAuthContext();
        $course = Course::with('parts')->firstOrFail();
        $part = $course->parts->firstOrFail();
        $legalShield = 'أوافق على الشروط والأحكام وسياسة الخصوصية، وأقر بأنني أقوم بشراء محتوى رقمي تعليمي، وأن تذكرة السحب المرفقة هي هدية ترويجية مجانية غير مستردة أو قابلة للتبديل';

        $inFlightOrderRes = $this->postJson('/api/v1/checkout/orders', [
            'email' => 'inflight_buyer@example.com',
            'course_id' => $course->id,
            'course_part_id' => $part->id,
            'item_type' => 'part',
            'legal_terms_agreed' => true,
            'legal_shield_text' => $legalShield,
            'idempotency_key' => (string) Str::uuid(),
            'quiz_answers' => ['experience_level' => 'beginner', 'learning_goal' => 'career_growth', 'weekly_hours' => '3_to_5'],
        ])->assertStatus(201);
        $inFlightOrder = Order::where('order_number', $inFlightOrderRes->json('data.order_number'))->firstOrFail();

        $this->postJson("/api/v1/checkout/orders/{$inFlightOrder->order_number}/pay", [
            'gateway' => 'stripe',
            'locale' => 'ar',
            'email' => 'inflight_buyer@example.com',
        ])->assertStatus(200);

        $pendingOrderRes = $this->postJson('/api/v1/checkout/orders', [
            'email' => 'pending_buyer@example.com',
            'course_id' => $course->id,
            'course_part_id' => $part->id,
            'item_type' => 'part',
            'legal_terms_agreed' => true,
            'legal_shield_text' => $legalShield,
            'idempotency_key' => (string) Str::uuid(),
            'quiz_answers' => ['experience_level' => 'beginner', 'learning_goal' => 'career_growth', 'weekly_hours' => '3_to_5'],
        ])->assertStatus(201);
        $pendingOrder = Order::where('order_number', $pendingOrderRes->json('data.order_number'))->firstOrFail();

        // 3. Owner pauses payment gateway
        $this->withHeader('Authorization', 'Bearer ' . $ownerToken)
            ->patchJson('/api/v1/admin/settings/payment-gateway/pause', [
                'question_index' => 2,
                'security_answer' => 'khartoum-hub',
                'paused' => true,
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.is_paused', true)
            ->assertJsonPath('data.source', 'vault')
            ->assertJsonPath('data.key_last4', '3322');

        $orderCountBefore = Order::count();
        $txnCountBefore = PaymentTransaction::count();

        // 4. New order creation is blocked with 503 ERR_PAYMENTS_PAUSED (0 orphan orders)
        $this->clearAuthContext();
        $this->withHeader('X-Locale', 'en')
            ->postJson('/api/v1/checkout/orders', [
                'email' => 'blocked_buyer@example.com',
                'course_id' => $course->id,
                'course_part_id' => $part->id,
                'item_type' => 'part',
                'legal_terms_agreed' => true,
                'legal_shield_text' => $legalShield,
                'idempotency_key' => (string) Str::uuid(),
                'quiz_answers' => ['experience_level' => 'beginner', 'learning_goal' => 'career_growth', 'weekly_hours' => '3_to_5'],
            ])
            ->assertStatus(503)
            ->assertJsonPath('code', 'ERR_PAYMENTS_PAUSED');
        $this->assertSame($orderCountBefore, Order::count());

        // 5. Existing pending order cannot initiate Stripe session while paused (0 orphan transactions)
        $this->postJson("/api/v1/checkout/orders/{$pendingOrder->order_number}/pay", [
            'gateway' => 'stripe',
            'locale' => 'ar',
            'email' => 'pending_buyer@example.com',
        ])
            ->assertStatus(503)
            ->assertJsonPath('code', 'ERR_PAYMENTS_PAUSED')
            ->assertJsonPath('error.code', 'ERR_PAYMENTS_PAUSED');
        $this->assertSame($txnCountBefore, PaymentTransaction::count());

        // 6. CRITICAL: In-flight Stripe webhook STILL succeeds and fulfills already-paid order while paused
        $webhookPayload = json_encode([
            'id' => 'evt_in_flight_paused_001',
            'type' => 'checkout.session.completed',
            'data' => [
                'object' => [
                    'id' => 'cs_live_in_flight_001',
                    'payment_status' => 'paid',
                    'client_reference_id' => $inFlightOrder->order_number,
                    'amount_total' => $inFlightOrder->total_amount_cents,
                    'currency' => 'usd',
                    'metadata' => [
                        'order_number' => $inFlightOrder->order_number,
                    ],
                ],
            ],
        ], JSON_THROW_ON_ERROR);
        $timestamp = time();
        $signature = hash_hmac('sha256', "{$timestamp}.{$webhookPayload}", $webhookSecret);

        $this->call(
            'POST',
            '/api/v1/payments/webhooks/stripe',
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_STRIPE_SIGNATURE' => "t={$timestamp},v1={$signature}",
            ],
            $webhookPayload
        )->assertStatus(200);

        $this->assertSame('completed', $inFlightOrder->fresh()->status);

        // 7. Rotating a new Stripe key while paused keeps is_paused = true (Option A safety)
        $rotatedKey = 'rk_live_RotatedWhilePaused77665544';
        $this->withHeader('Authorization', 'Bearer ' . $ownerToken)
            ->putJson('/api/v1/admin/settings/payment-gateway', [
                'question_index' => 3,
                'security_answer' => 'vault-pin-991',
                'stripe_api_key' => $rotatedKey,
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.is_paused', true)
            ->assertJsonPath('data.key_last4', '5544');

        // 8. Owner resumes payment gateway — preserved rotated vaulted key immediately works again
        $this->withHeader('Authorization', 'Bearer ' . $ownerToken)
            ->patchJson('/api/v1/admin/settings/payment-gateway/pause', [
                'question_index' => 1,
                'security_answer' => 'codename-alpha',
                'paused' => false,
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.is_paused', false)
            ->assertJsonPath('data.source', 'vault')
            ->assertJsonPath('data.key_last4', '5544');

        $this->clearAuthContext();
        $this->postJson("/api/v1/checkout/orders/{$pendingOrder->order_number}/pay", [
            'gateway' => 'stripe',
            'locale' => 'ar',
            'email' => 'pending_buyer@example.com',
        ])->assertStatus(200);

        $this->assertSame($rotatedKey, Crypt::decryptString(
            PaymentGatewayCredential::where('gateway', 'stripe')->firstOrFail()->secret_key_encrypted
        ));
    }

    public function test_shared_rate_limiter_enforces_five_total_mutations_across_rotate_and_pause(): void
    {
        [$owner, $ownerToken] = $this->createProtectedOwner();
        RateLimiter::clear('stripe-vault-mutation|stripe_vault:' . $owner->id);

        // 3 failed attempts on PUT + 2 failed attempts on PATCH = 5 total attempts consumed
        for ($i = 0; $i < 3; $i++) {
            $this->withHeader('Authorization', 'Bearer ' . $ownerToken)
                ->putJson('/api/v1/admin/settings/payment-gateway', [
                    'question_index' => 1,
                    'security_answer' => 'wrong-guess',
                    'stripe_api_key' => 'rk_live_AbCdEfGhIjKlMnOpQrStUvWx1234',
                ])
                ->assertStatus(422);
        }

        for ($i = 0; $i < 2; $i++) {
            $this->withHeader('Authorization', 'Bearer ' . $ownerToken)
                ->patchJson('/api/v1/admin/settings/payment-gateway/pause', [
                    'question_index' => 1,
                    'security_answer' => 'wrong-guess',
                    'paused' => true,
                ])
                ->assertStatus(422);
        }

        // 6th attempt on PATCH is rejected with 429 Too Many Requests (shared brute-force bucket)
        $this->withHeader('Authorization', 'Bearer ' . $ownerToken)
            ->patchJson('/api/v1/admin/settings/payment-gateway/pause', [
                'question_index' => 1,
                'security_answer' => 'codename-alpha',
                'paused' => true,
            ])
            ->assertStatus(429);
    }
}

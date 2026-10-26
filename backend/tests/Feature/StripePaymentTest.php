<?php

namespace Tests\Feature;

use App\Jobs\GenerateTicketsJob;
use App\Models\Course;
use App\Models\CourseEntitlement;
use App\Models\Order;
use App\Models\PaymentTransaction;
use App\Models\PaymentWebhook;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Tests\TestCase;

class StripePaymentTest extends TestCase
{
    use RefreshDatabase;

    protected string $webhookSecret = 'whsec_stripe_test_secret_12345';

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(\Database\Seeders\CourseCatalogSeeder::class);
        config([
            'payments.gateways.stripe.secret' => 'sk_test_mock_secret',
            'payments.gateways.stripe.webhook_secret' => $this->webhookSecret,
        ]);
    }

    protected function createPendingOrder(string $itemType = 'part'): Order
    {
        $course = Course::with('parts')->first();
        $part = $course->parts->first();
        $canonicalText = "أوافق على الشروط والأحكام وسياسة الخصوصية، وأقر بأنني أقوم بشراء محتوى رقمي تعليمي، وأن تذكرة السحب المرفقة هي هدية ترويجية مجانية غير مستردة أو قابلة للتبديل";

        $payload = [
            'email' => 'stripe_buyer@example.com',
            'course_id' => $course->id,
            'course_part_id' => $itemType === 'part' ? $part->id : null,
            'item_type' => $itemType,
            'legal_terms_agreed' => true,
            'legal_shield_text' => $canonicalText,
            'idempotency_key' => (string) Str::uuid(),
            'quiz_answers' => [
                'experience_level' => 'beginner',
                'learning_goal' => 'launch_workshop',
                'weekly_hours' => '6_to_10',
            ],
        ];

        $response = $this->postJson('/api/v1/checkout/orders', $payload);
        $response->assertStatus(201);

        return Order::where('idempotency_key', $payload['idempotency_key'])->firstOrFail();
    }

    public function test_checkout_pay_with_stripe_initiates_session_in_usd(): void
    {
        $order = $this->createPendingOrder('part');

        Http::fake([
            'https://api.stripe.com/v1/checkout/sessions' => Http::response([
                'id' => 'cs_test_session_123',
                'url' => 'https://checkout.stripe.com/c/pay/cs_test_session_123',
                'amount_total' => 200,
                'currency' => 'usd',
            ], 200),
        ]);

        $response = $this->postJson("/api/v1/checkout/orders/{$order->order_number}/pay", [
            'gateway' => 'stripe',
            'locale' => 'ar',
            'email' => $order->user->email,
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.gateway', 'stripe')
            ->assertJsonPath('data.gateway_transaction_id', 'cs_test_session_123')
            ->assertJsonPath('data.checkout_url', 'https://checkout.stripe.com/c/pay/cs_test_session_123')
            ->assertJsonPath('data.currency', 'USD')
            ->assertJsonPath('data.amount_cents', 200);

        $this->assertDatabaseHas('payment_transactions', [
            'order_id' => $order->id,
            'gateway' => 'stripe',
            'gateway_transaction_id' => 'cs_test_session_123',
            'currency' => 'USD',
            'amount_cents' => 200,
            'amount_iqd' => 2600,
            'status' => 'initiated',
        ]);
    }

    public function test_stripe_webhook_with_valid_signature_fulfills_order(): void
    {
        Queue::fake();

        $order = $this->createPendingOrder('part');
        $transaction = PaymentTransaction::create([
            'order_id' => $order->id,
            'gateway' => 'stripe',
            'gateway_transaction_id' => 'cs_test_valid_session',
            'amount_iqd' => 2600,
            'amount_cents' => 200,
            'currency' => 'USD',
            'status' => 'initiated',
            'attempt_number' => 1,
            'expires_at' => now()->addMinutes(30),
        ]);

        $payload = [
            'id' => 'evt_test_success_123',
            'type' => 'checkout.session.completed',
            'data' => [
                'object' => [
                    'id' => 'cs_test_valid_session',
                    'client_reference_id' => $order->order_number,
                    'payment_status' => 'paid',
                    'amount_total' => 200,
                    'currency' => 'usd',
                    'metadata' => [
                        'order_number' => $order->order_number,
                        'transaction_id' => $transaction->id,
                    ],
                ],
            ],
        ];

        $rawBody = json_encode($payload);
        $timestamp = time();
        $signature = hash_hmac('sha256', "{$timestamp}.{$rawBody}", $this->webhookSecret);
        $stripeHeader = "t={$timestamp},v1={$signature}";

        $response = $this->call(
            method: 'POST',
            uri: '/api/v1/payments/webhooks/stripe',
            server: [
                'HTTP_STRIPE_SIGNATURE' => $stripeHeader,
                'CONTENT_TYPE' => 'application/json',
            ],
            content: $rawBody
        );

        $response->assertStatus(200)
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('message', 'Webhook processed successfully');

        $this->assertEquals('success', $transaction->fresh()->status);
        $this->assertEquals('completed', $order->fresh()->status);

        // Course entitlement granted
        $this->assertDatabaseHas('course_entitlements', [
            'order_id' => $order->id,
            'user_id' => $order->user_id,
        ]);

        // Ticket minting job dispatched
        Queue::assertPushed(GenerateTicketsJob::class);
    }

    public function test_stripe_webhook_rejects_invalid_signature(): void
    {
        $order = $this->createPendingOrder('part');
        $transaction = PaymentTransaction::create([
            'order_id' => $order->id,
            'gateway' => 'stripe',
            'gateway_transaction_id' => 'cs_test_bad_sig',
            'amount_iqd' => 2600,
            'amount_cents' => 200,
            'currency' => 'USD',
            'status' => 'initiated',
            'attempt_number' => 1,
            'expires_at' => now()->addMinutes(30),
        ]);

        $rawBody = json_encode(['type' => 'checkout.session.completed']);
        $timestamp = time();
        $fakeSignature = 'invalid_tampered_signature_hex';
        $stripeHeader = "t={$timestamp},v1={$fakeSignature}";

        $response = $this->call(
            method: 'POST',
            uri: '/api/v1/payments/webhooks/stripe',
            server: [
                'HTTP_STRIPE_SIGNATURE' => $stripeHeader,
                'CONTENT_TYPE' => 'application/json',
            ],
            content: $rawBody
        );

        $response->assertStatus(401)
            ->assertJsonPath('error.code', 'ERR_SIGNATURE_VERIFICATION_FAILED');

        $this->assertEquals('initiated', $transaction->fresh()->status);
        $this->assertEquals('pending', $order->fresh()->status);
    }

    public function test_stripe_webhook_rejects_expired_timestamp(): void
    {
        $rawBody = json_encode(['type' => 'checkout.session.completed']);
        $oldTimestamp = time() - 600; // 10 minutes ago, exceeds 300s tolerance
        $signature = hash_hmac('sha256', "{$oldTimestamp}.{$rawBody}", $this->webhookSecret);
        $stripeHeader = "t={$oldTimestamp},v1={$signature}";

        $response = $this->call(
            method: 'POST',
            uri: '/api/v1/payments/webhooks/stripe',
            server: [
                'HTTP_STRIPE_SIGNATURE' => $stripeHeader,
                'CONTENT_TYPE' => 'application/json',
            ],
            content: $rawBody
        );

        $response->assertStatus(401)
            ->assertJsonPath('error.code', 'ERR_SIGNATURE_VERIFICATION_FAILED');
    }

    public function test_stripe_webhook_rejects_amount_cents_mismatch(): void
    {
        $order = $this->createPendingOrder('part');
        $transaction = PaymentTransaction::create([
            'order_id' => $order->id,
            'gateway' => 'stripe',
            'gateway_transaction_id' => 'cs_test_mismatch',
            'amount_iqd' => 2600,
            'amount_cents' => 200,
            'currency' => 'USD',
            'status' => 'initiated',
            'attempt_number' => 1,
            'expires_at' => now()->addMinutes(30),
        ]);

        $payload = [
            'id' => 'evt_test_mismatch_123',
            'type' => 'checkout.session.completed',
            'data' => [
                'object' => [
                    'id' => 'cs_test_mismatch',
                    'client_reference_id' => $order->order_number,
                    'payment_status' => 'paid',
                    'amount_total' => 100, // Attacker paid 100 cents ($1.00) instead of 200 ($2.00)
                    'currency' => 'usd',
                    'metadata' => [
                        'order_number' => $order->order_number,
                        'transaction_id' => $transaction->id,
                    ],
                ],
            ],
        ];

        $rawBody = json_encode($payload);
        $timestamp = time();
        $signature = hash_hmac('sha256', "{$timestamp}.{$rawBody}", $this->webhookSecret);
        $stripeHeader = "t={$timestamp},v1={$signature}";

        $response = $this->call(
            method: 'POST',
            uri: '/api/v1/payments/webhooks/stripe',
            server: [
                'HTTP_STRIPE_SIGNATURE' => $stripeHeader,
                'CONTENT_TYPE' => 'application/json',
            ],
            content: $rawBody
        );

        $response->assertStatus(422)
            ->assertJsonPath('error.code', 'ERR_AMOUNT_MISMATCH');

        $this->assertEquals('initiated', $transaction->fresh()->status);
        $this->assertEquals('pending', $order->fresh()->status);
    }

    public function test_stripe_webhook_is_idempotent_on_duplicate_delivery(): void
    {
        Queue::fake();

        $order = $this->createPendingOrder('part');
        $transaction = PaymentTransaction::create([
            'order_id' => $order->id,
            'gateway' => 'stripe',
            'gateway_transaction_id' => 'cs_test_duplicate',
            'amount_iqd' => 2600,
            'amount_cents' => 200,
            'currency' => 'USD',
            'status' => 'initiated',
            'attempt_number' => 1,
            'expires_at' => now()->addMinutes(30),
        ]);

        $payload = [
            'id' => 'evt_test_dup_123',
            'type' => 'checkout.session.completed',
            'data' => [
                'object' => [
                    'id' => 'cs_test_duplicate',
                    'client_reference_id' => $order->order_number,
                    'payment_status' => 'paid',
                    'amount_total' => 200,
                    'currency' => 'usd',
                    'metadata' => [
                        'order_number' => $order->order_number,
                        'transaction_id' => $transaction->id,
                    ],
                ],
            ],
        ];

        $rawBody = json_encode($payload);
        $timestamp = time();
        $signature = hash_hmac('sha256', "{$timestamp}.{$rawBody}", $this->webhookSecret);
        $stripeHeader = "t={$timestamp},v1={$signature}";

        // First delivery
        $res1 = $this->call(
            method: 'POST',
            uri: '/api/v1/payments/webhooks/stripe',
            server: [
                'HTTP_STRIPE_SIGNATURE' => $stripeHeader,
                'CONTENT_TYPE' => 'application/json',
            ],
            content: $rawBody
        );
        $res1->assertStatus(200)->assertJsonPath('message', 'Webhook processed successfully');

        // Second delivery (Duplicate event)
        $res2 = $this->call(
            method: 'POST',
            uri: '/api/v1/payments/webhooks/stripe',
            server: [
                'HTTP_STRIPE_SIGNATURE' => $stripeHeader,
                'CONTENT_TYPE' => 'application/json',
            ],
            content: $rawBody
        );
        $res2->assertStatus(200)->assertJsonPath('message', 'Duplicate webhook acknowledged');
    }

    public function test_stripe_session_initiation_sends_deterministic_idempotency_key_header(): void
    {
        $order = $this->createPendingOrder('bundle');

        Http::fake([
            'https://api.stripe.com/v1/checkout/sessions' => Http::response([
                'id' => 'cs_test_idemp_header_001',
                'url' => 'https://checkout.stripe.com/c/pay/cs_test_idemp_header_001',
                'amount_total' => 1000,
                'currency' => 'usd',
            ], 200),
        ]);

        $response = $this->postJson("/api/v1/checkout/orders/{$order->order_number}/pay", [
            'gateway' => 'stripe',
            'locale' => 'ar',
            'email' => $order->user->email,
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.amount_cents', 1000)
            ->assertJsonPath('data.currency', 'USD');

        Http::assertSent(function ($request) use ($order) {
            $expectedKey = sprintf('knzin_pay_%s_stripe_1', $order->id);
            return $request->url() === 'https://api.stripe.com/v1/checkout/sessions'
                && $request->hasHeader('Idempotency-Key', $expectedKey);
        });
    }

    public function test_stripe_expired_session_webhook_marks_transaction_expired_and_preserves_pending_order(): void
    {
        $order = $this->createPendingOrder('part');
        $transaction = PaymentTransaction::create([
            'order_id' => $order->id,
            'gateway' => 'stripe',
            'gateway_transaction_id' => 'cs_test_expired_session',
            'amount_iqd' => 2600,
            'amount_cents' => 200,
            'currency' => 'USD',
            'status' => 'initiated',
            'attempt_number' => 1,
            'expires_at' => now()->addMinutes(30),
        ]);

        $payload = [
            'id' => 'evt_test_expired_123',
            'type' => 'checkout.session.expired',
            'data' => [
                'object' => [
                    'id' => 'cs_test_expired_session',
                    'client_reference_id' => $order->order_number,
                    'status' => 'expired',
                    'payment_status' => 'unpaid',
                    'amount_total' => 200,
                    'currency' => 'usd',
                    'metadata' => [
                        'order_number' => $order->order_number,
                        'transaction_id' => $transaction->id,
                    ],
                ],
            ],
        ];

        $rawBody = json_encode($payload);
        $timestamp = time();
        $signature = hash_hmac('sha256', "{$timestamp}.{$rawBody}", $this->webhookSecret);
        $stripeHeader = "t={$timestamp},v1={$signature}";

        $res = $this->call(
            method: 'POST',
            uri: '/api/v1/payments/webhooks/stripe',
            server: [
                'HTTP_STRIPE_SIGNATURE' => $stripeHeader,
                'CONTENT_TYPE' => 'application/json',
            ],
            content: $rawBody
        );

        $res->assertStatus(200)
            ->assertJsonPath('message', 'Transaction marked as expired');

        $this->assertEquals('expired', $transaction->fresh()->status);
        $this->assertEquals('pending', $order->fresh()->status);
    }

    public function test_payment_status_returns_usd_currency_and_actively_reconciles_paid_stripe_session(): void
    {
        $order = $this->createPendingOrder('bundle');
        $transaction = PaymentTransaction::create([
            'order_id' => $order->id,
            'gateway' => 'stripe',
            'gateway_transaction_id' => 'cs_test_poll_paid_999',
            'amount_iqd' => 13000,
            'amount_cents' => 1000,
            'currency' => 'USD',
            'status' => 'initiated',
            'attempt_number' => 1,
            'expires_at' => now()->addMinutes(30),
        ]);

        Http::fake([
            'https://api.stripe.com/v1/checkout/sessions/cs_test_poll_paid_999' => Http::response([
                'id' => 'cs_test_poll_paid_999',
                'status' => 'complete',
                'payment_status' => 'paid',
                'amount_total' => 1000,
                'currency' => 'usd',
            ], 200),
        ]);

        $res = $this->getJson(
            "/api/v1/checkout/orders/{$order->order_number}/payment-status?email=" . urlencode($order->user->email) . "&session_id=cs_test_poll_paid_999"
        );

        $res->assertStatus(200)
            ->assertJsonPath('data.status', 'completed')
            ->assertJsonPath('data.currency', 'USD')
            ->assertJsonPath('data.total_amount_cents', 1000)
            ->assertJsonPath('data.latest_transaction.status', 'success');

        $this->assertEquals('completed', $order->fresh()->status);
        $this->assertEquals('completed', $order->fresh()->tickets_status);
        $this->assertEquals(12, \App\Models\Ticket::where('order_id', $order->id)->count());
    }
}

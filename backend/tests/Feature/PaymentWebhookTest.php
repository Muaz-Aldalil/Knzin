<?php

namespace Tests\Feature;

use App\Jobs\GenerateTicketsJob;
use App\Models\Course;
use App\Models\Order;
use App\Models\PaymentTransaction;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Tests\TestCase;

class PaymentWebhookTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(\Database\Seeders\CourseCatalogSeeder::class);
    }

    protected function createPendingOrder(string $itemType = 'part'): Order
    {
        $course = Course::with('parts')->first();
        $part = $course->parts->first();
        $canonicalText = "أوافق على الشروط والأحكام وسياسة الخصوصية، وأقر بأنني أقوم بشراء محتوى رقمي تعليمي، وأن تذكرة السحب المرفقة هي هدية ترويجية مجانية غير مستردة أو قابلة للتبديل";

        $payload = [
            'email' => 'webhook_buyer@example.com',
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

    protected function buildStripeSignedRequest(array $eventPayload, string $webhookSecret): array
    {
        $rawBody = json_encode($eventPayload);
        $timestamp = time();
        $sig = hash_hmac('sha256', "{$timestamp}.{$rawBody}", $webhookSecret);
        $header = "t={$timestamp},v1={$sig}";

        return [$rawBody, $header];
    }

    public function test_removed_digital_wallet_webhooks_return_404(): void
    {
        $this->postJson('/api/v1/payments/webhooks/zaincash', [])->assertStatus(404);
        $this->postJson('/api/v1/payments/webhooks/asiahawala', [])->assertStatus(404);
    }

    public function test_stripe_valid_signed_webhook_fulfills_order_and_grants_entitlements(): void
    {
        Queue::fake();

        $webhookSecret = 'whsec_test_stripe_secret_key';
        config([
            'payments.gateways.stripe.secret' => 'sk_test_mock_key',
            'payments.gateways.stripe.webhook_secret' => $webhookSecret,
        ]);

        $stripeSessionUrl = config('payments.gateways.stripe.checkout_session_url', 'https://api.stripe.com/v1/checkout/sessions');
        Http::fake([
            $stripeSessionUrl => Http::response([
                'id' => 'cs_test_webhook_777',
                'url' => 'https://checkout.stripe.com/c/pay/cs_test_webhook_777',
            ], 200),
        ]);

        $order = $this->createPendingOrder('bundle');

        $payResp = $this->postJson("/api/v1/checkout/orders/{$order->order_number}/pay", [
            'gateway' => 'stripe',
            'locale' => 'ar',
            'email' => $order->user->email,
        ]);
        $payResp->assertStatus(200);

        $eventPayload = [
            'id' => 'evt_stripe_valid_777',
            'type' => 'checkout.session.completed',
            'data' => [
                'object' => [
                    'id' => 'cs_test_webhook_777',
                    'payment_status' => 'paid',
                    'amount_total' => (int) $order->total_amount_cents,
                    'currency' => 'usd',
                    'client_reference_id' => $order->order_number,
                    'metadata' => [
                        'order_number' => $order->order_number,
                    ],
                ],
            ],
        ];

        [$rawBody, $sigHeader] = $this->buildStripeSignedRequest($eventPayload, $webhookSecret);

        $response = $this->call(
            'POST',
            '/api/v1/payments/webhooks/stripe',
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_STRIPE_SIGNATURE' => $sigHeader,
            ],
            $rawBody
        );

        $response->assertStatus(200)
            ->assertJsonPath('status', 'ok');

        $order->refresh();
        $this->assertEquals('completed', $order->status);

        $this->assertDatabaseHas('payment_transactions', [
            'order_id' => $order->id,
            'gateway_transaction_id' => 'cs_test_webhook_777',
            'status' => 'success',
        ]);

        $this->assertDatabaseHas('course_entitlements', [
            'user_id' => $order->user_id,
            'course_id' => $order->items->first()->course_id,
        ]);

        Queue::assertPushed(GenerateTicketsJob::class);
    }

    public function test_stripe_invalid_signature_is_rejected_with_401(): void
    {
        config(['payments.gateways.stripe.webhook_secret' => 'whsec_real_secret']);

        $eventPayload = [
            'id' => 'evt_stripe_invalid_1',
            'type' => 'checkout.session.completed',
            'data' => ['object' => ['id' => 'cs_fake']],
        ];

        [$rawBody, $badSigHeader] = $this->buildStripeSignedRequest($eventPayload, 'whsec_wrong_secret');

        $response = $this->call(
            'POST',
            '/api/v1/payments/webhooks/stripe',
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_STRIPE_SIGNATURE' => $badSigHeader,
            ],
            $rawBody
        );

        $response->assertStatus(401)
            ->assertJsonPath('error.code', 'ERR_SIGNATURE_VERIFICATION_FAILED');
    }

    public function test_cross_gateway_duplicate_payment_transitions_to_duplicate_charge_flagged(): void
    {
        Queue::fake();

        $webhookSecret = 'whsec_test_dup_secret';
        config([
            'payments.gateways.stripe.secret' => 'sk_test_mock_key',
            'payments.gateways.stripe.webhook_secret' => $webhookSecret,
        ]);

        $order = $this->createPendingOrder('part');

        // First transaction via simulator succeeds
        $pay1 = $this->postJson("/api/v1/checkout/orders/{$order->order_number}/pay", [
            'gateway' => 'simulator',
            'email' => $order->user->email,
        ]);
        $txn1Id = $pay1->json('data.gateway_transaction_id');

        $this->postJson('/api/v1/payments/webhooks/simulator', [
            'transaction_id' => $txn1Id,
            'outcome' => 'success',
            'amount_iqd' => 2600,
        ])->assertStatus(200);

        $order->refresh();
        $this->assertEquals('completed', $order->status);

        // Second transaction via Stripe arrives after order already completed
        $txn2 = PaymentTransaction::create([
            'order_id' => $order->id,
            'gateway' => 'stripe',
            'gateway_transaction_id' => 'cs_test_dup_999',
            'amount_iqd' => 2600,
            'amount_cents' => (int) $order->total_amount_cents,
            'currency' => 'USD',
            'status' => 'initiated',
            'attempt_number' => 2,
            'expires_at' => now()->addMinutes(30),
        ]);

        $eventPayload = [
            'id' => 'evt_stripe_dup_999',
            'type' => 'checkout.session.completed',
            'data' => [
                'object' => [
                    'id' => 'cs_test_dup_999',
                    'payment_status' => 'paid',
                    'amount_total' => (int) $order->total_amount_cents,
                    'currency' => 'usd',
                    'client_reference_id' => $order->order_number,
                    'metadata' => [
                        'order_number' => $order->order_number,
                    ],
                ],
            ],
        ];

        [$rawBody, $sigHeader] = $this->buildStripeSignedRequest($eventPayload, $webhookSecret);

        $response = $this->call(
            'POST',
            '/api/v1/payments/webhooks/stripe',
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_STRIPE_SIGNATURE' => $sigHeader,
            ],
            $rawBody
        );

        $response->assertStatus(200);

        $txn2->refresh();
        $this->assertEquals('duplicate_charge_flagged', $txn2->status);
        $this->assertNotNull($txn2->paid_at);

        Queue::assertPushed(GenerateTicketsJob::class, 1);
    }
}

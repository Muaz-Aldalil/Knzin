<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\CourseEntitlement;
use App\Models\Order;
use App\Models\PaymentTransaction;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Tests\TestCase;

class PaymentInitiationTest extends TestCase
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
            'email' => 'initiation_tester@example.com',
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

    public function test_checkout_pay_validates_gateway_choice(): void
    {
        $order = $this->createPendingOrder('part');

        $response = $this->postJson("/api/v1/checkout/orders/{$order->order_number}/pay", [
            'gateway' => 'unsupported_wallet',
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('error.code', 'ERR_INVALID_GATEWAY');
    }

    public function test_checkout_pay_returns_404_when_order_not_found(): void
    {
        $response = $this->postJson('/api/v1/checkout/orders/KNZ-ORD-NON-EXISTENT/pay', [
            'gateway' => 'simulator',
        ]);

        $response->assertStatus(404)
            ->assertJsonPath('error.code', 'ERR_ORDER_NOT_FOUND');
    }

    public function test_checkout_pay_rejects_completed_order(): void
    {
        $order = $this->createPendingOrder('part');
        $order->update(['status' => 'completed']);

        $response = $this->postJson("/api/v1/checkout/orders/{$order->order_number}/pay", [
            'gateway' => 'simulator',
            'email' => $order->user->email,
        ]);

        $response->assertStatus(409)
            ->assertJsonPath('error.code', 'ERR_ORDER_ALREADY_COMPLETED');
    }

    public function test_checkout_pay_rejects_expired_order(): void
    {
        $order = $this->createPendingOrder('part');
        $order->update(['expires_at' => now()->subMinutes(5)]);

        $response = $this->postJson("/api/v1/checkout/orders/{$order->order_number}/pay", [
            'gateway' => 'simulator',
            'email' => $order->user->email,
        ]);

        $response->assertStatus(409)
            ->assertJsonPath('error.code', 'ERR_ORDER_EXPIRED');
    }

    public function test_checkout_pay_rejects_order_if_user_already_entitled(): void
    {
        $order = $this->createPendingOrder('bundle');
        $order->load('items');
        $courseId = $order->items->first()->course_id;

        CourseEntitlement::create([
            'user_id' => $order->user_id,
            'course_id' => $courseId,
            'course_part_id' => null,
            'order_id' => $order->id,
            'status' => 'active',
        ]);

        $response = $this->postJson("/api/v1/checkout/orders/{$order->order_number}/pay", [
            'gateway' => 'simulator',
            'email' => $order->user->email,
        ]);

        $response->assertStatus(409)
            ->assertJsonPath('code', 'ERR_ALREADY_ENTITLED')
            ->assertJsonPath('error.code', 'ERR_ALREADY_ENTITLED');
    }

    public function test_checkout_pay_rejects_removed_digital_wallets_and_initiates_stripe_session(): void
    {
        config(['payments.gateways.stripe.secret' => 'sk_test_mock_key']);
        $stripeSessionUrl = config('payments.gateways.stripe.checkout_session_url', 'https://api.stripe.com/v1/checkout/sessions');
        Http::fake([
            $stripeSessionUrl => Http::response([
                'id' => 'cs_test_stripe_12345',
                'url' => 'https://checkout.stripe.com/c/pay/cs_test_stripe_12345',
            ], 200),
        ]);

        $order = $this->createPendingOrder('bundle');

        // Digital wallets (zaincash, asiahawala) must be rejected with 422
        foreach (['zaincash', 'asiahawala'] as $removedWallet) {
            $this->postJson("/api/v1/checkout/orders/{$order->order_number}/pay", [
                'gateway' => $removedWallet,
                'locale' => 'ar',
                'email' => $order->user->email,
            ])->assertStatus(422)
              ->assertJsonPath('error.code', 'ERR_INVALID_GATEWAY');
        }

        // Stripe session initiates cleanly
        $response = $this->postJson("/api/v1/checkout/orders/{$order->order_number}/pay", [
            'gateway' => 'stripe',
            'locale' => 'ar',
            'email' => $order->user->email,
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.gateway', 'stripe')
            ->assertJsonPath('data.gateway_transaction_id', 'cs_test_stripe_12345');

        $this->assertDatabaseHas('payment_transactions', [
            'order_id' => $order->id,
            'gateway' => 'stripe',
            'gateway_transaction_id' => 'cs_test_stripe_12345',
            'status' => 'initiated',
            'attempt_number' => 1,
        ]);
    }

    public function test_checkout_pay_handles_gateway_outage_gracefully(): void
    {
        config(['payments.gateways.stripe.secret' => 'sk_test_mock_key']);
        $stripeSessionUrl = config('payments.gateways.stripe.checkout_session_url', 'https://api.stripe.com/v1/checkout/sessions');
        Http::fake([
            $stripeSessionUrl => Http::response(['error' => ['message' => 'Gateway unavailable']], 503),
        ]);

        $order = $this->createPendingOrder('part');

        $response = $this->postJson("/api/v1/checkout/orders/{$order->order_number}/pay", [
            'gateway' => 'stripe',
            'locale' => 'ar',
            'email' => $order->user->email,
        ]);

        $response->assertStatus(503)
            ->assertJsonPath('error.code', 'ERR_GATEWAY_UNAVAILABLE');
    }

    public function test_checkout_pay_supports_multi_attempt_continuity(): void
    {
        $order = $this->createPendingOrder('part');

        // First attempt via simulator
        $resp1 = $this->postJson("/api/v1/checkout/orders/{$order->order_number}/pay", [
            'gateway' => 'simulator',
            'email' => $order->user->email,
        ]);
        $resp1->assertStatus(200)
            ->assertJsonPath('data.is_duplicate', false);

        // Rapid double-click on the same active initiated transaction reuses attempt 1 idempotently
        $respDuplicate = $this->postJson("/api/v1/checkout/orders/{$order->order_number}/pay", [
            'gateway' => 'simulator',
            'email' => $order->user->email,
        ]);
        $respDuplicate->assertStatus(200)
            ->assertJsonPath('data.is_duplicate', true)
            ->assertJsonPath('data.transaction_id', $resp1->json('data.transaction_id'));

        $this->assertEquals(1, PaymentTransaction::where('order_id', $order->id)->count());

        // When first attempt fails/expires, a retry creates attempt_number = 2
        PaymentTransaction::where('order_id', $order->id)->update(['status' => 'failed']);

        $resp2 = $this->postJson("/api/v1/checkout/orders/{$order->order_number}/pay", [
            'gateway' => 'simulator',
            'email' => $order->user->email,
        ]);
        $resp2->assertStatus(200)
            ->assertJsonPath('data.is_duplicate', false);

        $this->assertEquals(2, PaymentTransaction::where('order_id', $order->id)->count());

        $this->assertDatabaseHas('payment_transactions', [
            'order_id' => $order->id,
            'attempt_number' => 1,
        ]);

        $this->assertDatabaseHas('payment_transactions', [
            'order_id' => $order->id,
            'attempt_number' => 2,
        ]);
    }
}

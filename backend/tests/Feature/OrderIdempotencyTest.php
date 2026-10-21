<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\CourseEntitlement;
use App\Models\Order;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class OrderIdempotencyTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(\Database\Seeders\CourseCatalogSeeder::class);
    }

    public function test_replaying_idempotency_key_returns_existing_order_with_200_and_no_duplicates(): void
    {
        $course = Course::first();
        $idempotencyKey = (string) Str::uuid();
        $canonicalText = "أوافق على الشروط والأحكام وسياسة الخصوصية، وأقر بأنني أقوم بشراء محتوى رقمي تعليمي، وأن تذكرة السحب المرفقة هي هدية ترويجية مجانية غير مستردة أو قابلة للتبديل";

        $payload = [
            'email' => 'student@example.com',
            'course_id' => $course->id,
            'item_type' => 'bundle',
            'legal_terms_agreed' => true,
            'legal_shield_text' => $canonicalText,
            'idempotency_key' => $idempotencyKey,
            'quiz_answers' => [
                'experience_level' => 'intermediate',
                'learning_goal' => 'job_placement',
                'weekly_hours' => '2_to_5',
            ],
        ];

        // First attempt creates order (HTTP 201)
        $firstResponse = $this->postJson('/api/v1/checkout/orders', $payload);
        $firstResponse->assertStatus(201);
        $orderNumber = $firstResponse->json('data.order_number');

        $this->assertEquals(1, Order::where('idempotency_key', $idempotencyKey)->count());

        // Second attempt with exact same idempotency_key returns existing order with HTTP 200
        $secondResponse = $this->postJson('/api/v1/checkout/orders', $payload);
        $secondResponse->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.order_number', $orderNumber);

        // Database must still contain exactly 1 order row
        $this->assertEquals(1, Order::where('idempotency_key', $idempotencyKey)->count());
    }

    public function test_creating_order_with_new_idempotency_key_reuses_active_pending_order_for_same_item(): void
    {
        $course = Course::first();
        $canonicalText = "أوافق على الشروط والأحكام وسياسة الخصوصية، وأقر بأنني أقوم بشراء محتوى رقمي تعليمي، وأن تذكرة السحب المرفقة هي هدية ترويجية مجانية غير مستردة أو قابلة للتبديل";

        $firstPayload = [
            'email' => 'doubleclick@example.com',
            'course_id' => $course->id,
            'item_type' => 'bundle',
            'legal_terms_agreed' => true,
            'legal_shield_text' => $canonicalText,
            'idempotency_key' => (string) Str::uuid(),
            'quiz_answers' => [
                'experience_level' => 'beginner',
                'learning_goal' => 'job_placement',
                'weekly_hours' => '2_to_5',
            ],
        ];

        $firstResponse = $this->postJson('/api/v1/checkout/orders', $firstPayload);
        $firstResponse->assertStatus(201);
        $orderNumber = $firstResponse->json('data.order_number');

        // Rapid second submission with a fresh idempotency_key for the exact same user + course + item_type
        $secondPayload = $firstPayload;
        $secondPayload['idempotency_key'] = (string) Str::uuid();

        $secondResponse = $this->postJson('/api/v1/checkout/orders', $secondPayload);
        $secondResponse->assertStatus(200)
            ->assertJsonPath('data.order_number', $orderNumber);

        $user = User::where('email', 'doubleclick@example.com')->firstOrFail();
        $this->assertEquals(1, Order::where('user_id', $user->id)->count());
    }

    public function test_creating_order_when_user_already_owns_bundle_or_part_returns_409_err_already_entitled(): void
    {
        $course = Course::with('parts')->first();
        $part2 = $course->parts->sortBy('part_number')->values()[1];
        $user = User::factory()->create(['email' => 'entitled_buyer@example.com']);
        $canonicalText = "أوافق على الشروط والأحكام وسياسة الخصوصية، وأقر بأنني أقوم بشراء محتوى رقمي تعليمي، وأن تذكرة السحب المرفقة هي هدية ترويجية مجانية غير مستردة أو قابلة للتبديل";

        $completedOrder = Order::create([
            'id' => (string) Str::uuid(),
            'order_number' => 'KNZ-ORD-' . Str::upper(Str::random(8)),
            'user_id' => $user->id,
            'total_amount_cents' => 200,
            'currency' => 'USD',
            'exchange_rate' => 1.3100,
            'paid_amount_gateway' => 2620,
            'display_price_label' => '2,000 IQD',
            'promotional_tickets_granted' => 1,
            'status' => 'completed',
            'tickets_status' => 'completed',
            'idempotency_key' => 'idem_' . Str::random(16),
            'legal_terms_agreed' => true,
            'terms_agreed_ip' => '127.0.0.1',
            'terms_agreed_at' => Carbon::now(),
            'expires_at' => Carbon::now()->addHour(),
        ]);

        // 1. User owns Part 2 -> attempting to buy Part 2 again returns 409 ERR_ALREADY_ENTITLED
        CourseEntitlement::create([
            'user_id' => $user->id,
            'course_id' => $course->id,
            'course_part_id' => $part2->id,
            'order_id' => $completedOrder->id,
            'status' => 'active',
        ]);

        $partAttempt = $this->postJson('/api/v1/checkout/orders', [
            'email' => $user->email,
            'course_id' => $course->id,
            'course_part_id' => $part2->id,
            'item_type' => 'part',
            'legal_terms_agreed' => true,
            'legal_shield_text' => $canonicalText,
            'idempotency_key' => (string) Str::uuid(),
            'quiz_answers' => [
                'experience_level' => 'intermediate',
                'learning_goal' => 'job_placement',
                'weekly_hours' => '2_to_5',
            ],
        ]);

        $partAttempt->assertStatus(409)
            ->assertJsonPath('code', 'ERR_ALREADY_ENTITLED')
            ->assertJsonPath('error.code', 'ERR_ALREADY_ENTITLED');

        // 2. Grant Bundle entitlement -> attempting to buy Bundle or any Part returns 409 ERR_ALREADY_ENTITLED
        CourseEntitlement::create([
            'user_id' => $user->id,
            'course_id' => $course->id,
            'course_part_id' => null,
            'order_id' => $completedOrder->id,
            'status' => 'active',
        ]);

        $bundleAttempt = $this->postJson('/api/v1/checkout/orders', [
            'email' => $user->email,
            'course_id' => $course->id,
            'item_type' => 'bundle',
            'legal_terms_agreed' => true,
            'legal_shield_text' => $canonicalText,
            'idempotency_key' => (string) Str::uuid(),
            'quiz_answers' => [
                'experience_level' => 'intermediate',
                'learning_goal' => 'job_placement',
                'weekly_hours' => '2_to_5',
            ],
        ]);

        $bundleAttempt->assertStatus(409)
            ->assertJsonPath('code', 'ERR_ALREADY_ENTITLED')
            ->assertJsonPath('error.code', 'ERR_ALREADY_ENTITLED');
    }
}

<?php

namespace Tests\Feature;

use App\Models\AffiliateLedgerEntry;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AffiliateDashboardContractTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_request_to_dashboard_returns_401(): void
    {
        $response = $this->getJson('/api/v1/affiliate/dashboard');
        $response->assertStatus(401);
    }

    public function test_authenticated_dashboard_returns_accurate_kpis_and_active_threshold(): void
    {
        $user = User::factory()->create([
            'learner_code' => 'LRN-DASH1',
            'status' => 'active',
        ]);

        // Create mature credit entry ($50.00 = 5000 cents)
        AffiliateLedgerEntry::create([
            'user_id' => $user->id,
            'entry_type' => 'sales_commission',
            'amount_cents' => 5000,
            'status' => 'available',
            'idempotency_key' => 'dash_test_entry_1',
        ]);

        // Create pending entry ($25.00 = 2500 cents)
        AffiliateLedgerEntry::create([
            'user_id' => $user->id,
            'entry_type' => 'sales_commission',
            'amount_cents' => 2500,
            'status' => 'pending',
            'matures_at' => now()->addDay(),
            'idempotency_key' => 'dash_test_entry_2',
        ]);

        $response = $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/affiliate/dashboard');

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'referral_info' => [
                        'learner_code' => 'LRN-DASH1',
                    ],
                    'kpis' => [
                        'unpaid_available_cents' => 5000,
                        'unpaid_pending_cents' => 2500,
                        'total_earned_cents' => 7500,
                        'accounts_created_count' => 0,
                        'referred_buyers_count' => 0,
                    ],
                    'recent_conversions' => [],
                ],
            ]);

        $canonicalUrl = (string) $response->json('data.referral_info.canonical_url');
        $expectedFrontendUrl = rtrim((string) env('FRONTEND_URL', 'http://localhost:3000'), '/');
        $this->assertStringStartsWith($expectedFrontendUrl, $canonicalUrl);
        $this->assertStringContainsString('?ref=LRN-DASH1', $canonicalUrl);
    }

    public function test_partner_dashboard_shows_anonymous_accounts_and_unique_buyers_hides_courses_and_gates_bonus_tickets_on_purchases(): void
    {
        $partner = User::factory()->create([
            'learner_code' => 'LRN-PARTNER40',
            'status' => 'active',
            'auth_provider' => 'google',
            'email_verified_at' => now(),
        ]);

        $course1 = \App\Models\Course::create([
            'slug' => 'course-one',
            'title_ar' => 'دورة رقم 1',
            'title_en' => 'Course One',
            'description_ar' => 'وصف 1',
            'description_en' => 'Desc 1',
            'cover_image_url' => '/images/courses/default.webp',
            'bundle_price_cents' => 1000,
            'bundle_promotional_tickets' => 12,
            'is_active' => true,
            'sort_order' => 1,
        ]);

        $course2 = \App\Models\Course::create([
            'slug' => 'course-two',
            'title_ar' => 'دورة رقم 2',
            'title_en' => 'Course Two',
            'description_ar' => 'وصف 2',
            'description_en' => 'Desc 2',
            'cover_image_url' => '/images/courses/default.webp',
            'bundle_price_cents' => 1000,
            'bundle_promotional_tickets' => 12,
            'is_active' => true,
            'sort_order' => 2,
        ]);

        // 1. Unverified guest session must NOT count as an account created
        User::create([
            'email' => 'guest_visitor@example.com',
            'display_name' => 'ضيف',
            'auth_provider' => 'guest',
            'status' => 'active',
            'referred_by_user_id' => $partner->id,
        ]);

        // 2. Register User 1 via /auth/register with referral_code (App Link / Course Link flow)
        $regRes = $this->postJson('/api/v1/auth/register', [
            'email' => 'buyer1@example.com',
            'display_name' => 'Buyer One',
            'password' => 'Password@123',
            'password_confirmation' => 'Password@123',
            'referral_code' => 'LRN-PARTNER40',
        ])->assertOk();

        // Verify OTP WITHOUT resending referral_code — OtpAuthService must restore cached referral_code
        $verifyRes = $this->postJson('/api/v1/auth/otp/verify', [
            'email' => 'buyer1@example.com',
            'code' => $regRes->json('data.dev_code'),
        ])->assertOk();

        $buyer1 = User::where('email', 'buyer1@example.com')->firstOrFail();
        $this->assertSame($partner->id, $buyer1->referred_by_user_id);

        // 3. Two more users create verified accounts via partner link (total 3 accounts created, 0 buyers so far)
        $buyer2 = User::factory()->create([
            'email' => 'buyer2@example.com',
            'referred_by_user_id' => $partner->id,
            'locked_commission_rate_bps' => 4000,
            'auth_provider' => 'google',
            'email_verified_at' => now(),
            'status' => 'active',
        ]);

        $buyer3 = User::factory()->create([
            'email' => 'buyer3@example.com',
            'referred_by_user_id' => $partner->id,
            'locked_commission_rate_bps' => 4000,
            'auth_provider' => 'google',
            'email_verified_at' => now(),
            'status' => 'active',
        ]);

        // Signups alone without course purchases must NOT mint bonus tickets
        $dashBeforePurchases = $this->actingAs($partner, 'sanctum')
            ->getJson('/api/v1/affiliate/dashboard')
            ->assertOk();

        $this->assertSame(3, $dashBeforePurchases->json('data.kpis.accounts_created_count'));
        $this->assertSame(0, $dashBeforePurchases->json('data.kpis.referred_buyers_count'));
        $this->assertSame(0, $dashBeforePurchases->json('data.kpis.signup_bonus_tickets_earned'));
        $this->assertSame([], $dashBeforePurchases->json('data.recent_conversions'));

        // 4. Buyer 1 buys TWO separate courses ($10 each). Partner earns 40% on BOTH ($4 + $4 = $8 = 800 cents),
        //    but referred_buyers_count MUST remain 1 (unique person, never exposing that Buyer 1 bought 2 courses).
        /** @var \App\Services\OrderService $orderService */
        $orderService = app(\App\Services\OrderService::class);

        $order1a = $orderService->createOrder([
            'email' => $buyer1->email,
            'course_id' => $course1->id,
            'item_type' => 'bundle',
            'idempotency_key' => 'b1-order-1',
            'legal_terms_agreed' => true,
        ])['order'];
        $orderService->fulfillOrder($order1a);

        $order1b = $orderService->createOrder([
            'email' => $buyer1->email,
            'course_id' => $course2->id,
            'item_type' => 'bundle',
            'idempotency_key' => 'b1-order-2',
            'legal_terms_agreed' => true,
        ])['order'];
        $orderService->fulfillOrder($order1b);

        // Unpaid pending order by Buyer 2 must NOT count as a course buyer
        $orderService->createOrder([
            'email' => $buyer2->email,
            'course_id' => $course1->id,
            'item_type' => 'bundle',
            'idempotency_key' => 'b2-order-pending',
            'legal_terms_agreed' => true,
        ]);

        $dashAfterBuyer1 = $this->actingAs($partner, 'sanctum')
            ->getJson('/api/v1/affiliate/dashboard')
            ->assertOk();

        $this->assertSame(3, $dashAfterBuyer1->json('data.kpis.accounts_created_count'));
        $this->assertSame(1, $dashAfterBuyer1->json('data.kpis.referred_buyers_count'));
        $this->assertSame(1, $dashAfterBuyer1->json('data.kpis.total_referred_orders_count'));
        $this->assertSame(800, $dashAfterBuyer1->json('data.kpis.total_earned_cents'));
        $this->assertSame(0, $dashAfterBuyer1->json('data.kpis.signup_bonus_tickets_earned'));
        $this->assertSame([], $dashAfterBuyer1->json('data.recent_conversions'));

        // 5. Buyer 2 and Buyer 3 complete paid course purchases -> reaches 3 unique course buyers -> 1 bonus ticket minted!
        $order2 = $orderService->createOrder([
            'email' => $buyer2->email,
            'course_id' => $course2->id,
            'item_type' => 'bundle',
            'idempotency_key' => 'b2-order-paid',
            'legal_terms_agreed' => true,
        ])['order'];
        $orderService->fulfillOrder($order2);

        $order3 = $orderService->createOrder([
            'email' => $buyer3->email,
            'course_id' => $course1->id,
            'item_type' => 'bundle',
            'idempotency_key' => 'b3-order-paid',
            'legal_terms_agreed' => true,
        ])['order'];
        $orderService->fulfillOrder($order3);

        $dashAfter3Buyers = $this->actingAs($partner, 'sanctum')
            ->getJson('/api/v1/affiliate/dashboard')
            ->assertOk();

        $this->assertSame(3, $dashAfter3Buyers->json('data.kpis.accounts_created_count'));
        $this->assertSame(3, $dashAfter3Buyers->json('data.kpis.referred_buyers_count'));
        $this->assertSame(1600, $dashAfter3Buyers->json('data.kpis.total_earned_cents'));
        $this->assertSame(1, $dashAfter3Buyers->json('data.kpis.signup_bonus_tickets_earned'));
        $this->assertSame(0, $dashAfter3Buyers->json('data.kpis.signup_progress_current'));
        $this->assertSame([], $dashAfter3Buyers->json('data.recent_conversions'));
    }

    public function test_web_root_redirects_referral_query_to_frontend(): void
    {
        $response = $this->get('/?ref=LRN-DASH1');
        $expectedFrontendUrl = rtrim((string) env('FRONTEND_URL', 'http://localhost:3000'), '/');
        $response->assertRedirect("{$expectedFrontendUrl}?ref=LRN-DASH1");
    }

    public function test_authenticated_ledger_returns_paginated_entries(): void
    {
        $user = User::factory()->create(['learner_code' => 'LRN-LEDG1']);

        AffiliateLedgerEntry::create([
            'user_id' => $user->id,
            'entry_type' => 'sales_commission',
            'amount_cents' => 250,
            'status' => 'available',
            'idempotency_key' => 'ledg_test_1',
        ]);

        $response = $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/affiliate/ledger');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'status',
                'data' => [
                    'entries',
                    'meta' => [
                        'current_page',
                        'last_page',
                        'per_page',
                        'total',
                    ],
                ],
            ]);
    }
}

<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Order;
use App\Models\ReferralAttribution;
use App\Models\User;
use App\Services\AccountMergeService;
use App\Services\OrderService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class ReferralAttributionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(\Database\Seeders\CourseCatalogSeeder::class);
    }

    public function test_first_click_permanent_lock_preserves_referrer_across_organic_and_later_partner_orders(): void
    {
        $referrerA = User::factory()->create(['learner_code' => 'LRN-REFA']);
        $referrerB = User::factory()->create(['learner_code' => 'LRN-REFB']);
        $buyer = User::factory()->create();
        $courses = Course::take(3)->get();
        $this->assertGreaterThanOrEqual(3, $courses->count(), 'CourseCatalogSeeder must provide at least 3 courses');

        $orderService = app(OrderService::class);

        // Order 1: referred by Partner A and fulfilled -> permanently locks buyer to Partner A at 40%
        $res1 = $orderService->createOrder([
            'email' => $buyer->email,
            'user_id' => $buyer->id,
            'course_id' => $courses[0]->id,
            'item_type' => 'bundle',
            'legal_terms_agreed' => true,
            'legal_shield_text' => 'canonical text',
            'idempotency_key' => (string) Str::uuid(),
            'referral_code' => 'LRN-REFA',
            'campaign_tag' => 'spring_promo',
        ]);
        $order1 = $res1['order'];
        $orderService->fulfillOrder($order1);

        $buyer->refresh();
        $this->assertEquals($referrerA->id, $buyer->referred_by_user_id);
        $this->assertEquals(4000, $buyer->locked_commission_rate_bps);

        $this->assertDatabaseHas('referral_attributions', [
            'order_id' => $order1->id,
            'referrer_user_id' => $referrerA->id,
            'referral_code' => 'LRN-REFA',
            'campaign_tag' => 'spring_promo',
            'commission_rate_bps' => 4000,
        ]);

        // Order 2: 1+ year later organic purchase (no referral code/cookie) -> STILL permanently locked to Partner A
        $res2 = $orderService->createOrder([
            'email' => $buyer->email,
            'user_id' => $buyer->id,
            'course_id' => $courses[1]->id,
            'item_type' => 'bundle',
            'legal_terms_agreed' => true,
            'legal_shield_text' => 'canonical text',
            'idempotency_key' => (string) Str::uuid(),
        ]);
        $order2 = $res2['order'];
        $orderService->fulfillOrder($order2);

        $this->assertDatabaseHas('referral_attributions', [
            'order_id' => $order2->id,
            'referrer_user_id' => $referrerA->id,
            'referral_code' => 'LRN-REFA',
            'commission_rate_bps' => 4000,
        ]);
        $this->assertDatabaseHas('affiliate_ledger_entries', [
            'order_id' => $order2->id,
            'user_id' => $referrerA->id,
            'amount_cents' => intdiv($courses[1]->bundle_price_cents * 4000, 10000),
        ]);

        // Order 3: buyer clicks Partner B's link -> First-Click Permanent Lock STILL attributes to Partner A, NOT Partner B
        $res3 = $orderService->createOrder([
            'email' => $buyer->email,
            'user_id' => $buyer->id,
            'course_id' => $courses[2]->id,
            'item_type' => 'bundle',
            'legal_terms_agreed' => true,
            'legal_shield_text' => 'canonical text',
            'idempotency_key' => (string) Str::uuid(),
            'referral_code' => 'LRN-REFB',
        ]);
        $order3 = $res3['order'];
        $orderService->fulfillOrder($order3);

        $this->assertDatabaseHas('referral_attributions', [
            'order_id' => $order3->id,
            'referrer_user_id' => $referrerA->id,
            'referral_code' => 'LRN-REFA',
            'commission_rate_bps' => 4000,
        ]);
        $this->assertDatabaseMissing('affiliate_ledger_entries', [
            'order_id' => $order3->id,
            'user_id' => $referrerB->id,
        ]);
        $this->assertDatabaseHas('affiliate_ledger_entries', [
            'order_id' => $order3->id,
            'user_id' => $referrerA->id,
            'amount_cents' => intdiv($courses[2]->bundle_price_cents * 4000, 10000),
        ]);
    }

    public function test_guest_checkout_attribution_and_account_merge_preservation(): void
    {
        $referrer = User::factory()->create(['learner_code' => 'LRN-REF1']);
        $guestEmail = 'guest_student_' . Str::random(6) . '@example.com';
        $courses = Course::take(2)->get();
        $course1 = $courses[0];
        $course2 = $courses[1];
        $orderService = app(OrderService::class);

        // Guest purchase & fulfillment
        $res = $orderService->createOrder([
            'email' => $guestEmail,
            'course_id' => $course1->id,
            'item_type' => 'bundle',
            'legal_terms_agreed' => true,
            'legal_shield_text' => 'canonical text',
            'idempotency_key' => (string) Str::uuid(),
            'referral_code' => 'LRN-REF1',
        ]);
        $order = $res['order'];
        $orderService->fulfillOrder($order);

        $attribution = ReferralAttribution::where('order_id', $order->id)->first();
        $this->assertNotNull($attribution);
        $this->assertEquals($referrer->id, $attribution->referrer_user_id);
        $this->assertEquals($order->user_id, $attribution->buyer_user_id);

        // Later, guest merges into Google account
        $googleUser = User::factory()->create([
            'email' => $guestEmail,
            'auth_provider' => 'google',
            'email_verified_at' => now(),
        ]);

        $mergeService = app(AccountMergeService::class);
        $mergeService->mergeAccounts($order->user, $googleUser);

        // Attribution record preserves referrer while updating buyer_user_id
        $attribution->refresh();
        $this->assertEquals($referrer->id, $attribution->referrer_user_id);
        $this->assertEquals($googleUser->id, $attribution->buyer_user_id);

        // Permanent referral lock is carried over onto the surviving Google account
        $googleUser->refresh();
        $this->assertEquals($referrer->id, $googleUser->referred_by_user_id);
        $this->assertEquals(4000, $googleUser->locked_commission_rate_bps);

        // Future organic purchase on a brand-new device (no cookie/code) still credits original referrer
        $laterRes = $orderService->createOrder([
            'email' => $googleUser->email,
            'user_id' => $googleUser->id,
            'course_id' => $course2->id,
            'item_type' => 'bundle',
            'legal_terms_agreed' => true,
            'legal_shield_text' => 'canonical text',
            'idempotency_key' => (string) Str::uuid(),
        ]);
        $orderService->fulfillOrder($laterRes['order']);

        $this->assertDatabaseHas('affiliate_ledger_entries', [
            'order_id' => $laterRes['order']->id,
            'user_id' => $referrer->id,
            'amount_cents' => intdiv($course2->bundle_price_cents * 4000, 10000),
        ]);
    }

    public function test_unpaid_guest_order_does_not_poison_verified_google_account_referral_lock(): void
    {
        $attacker = User::factory()->create(['learner_code' => 'LRN-ATK1']);
        $victimEmail = 'victim_student_' . Str::random(6) . '@example.com';
        $course = Course::first();
        $orderService = app(OrderService::class);

        // Unpaid pending guest order placed with victim's email before victim registers
        $res = $orderService->createOrder([
            'email' => $victimEmail,
            'course_id' => $course->id,
            'item_type' => 'bundle',
            'legal_terms_agreed' => true,
            'legal_shield_text' => 'canonical text',
            'idempotency_key' => (string) Str::uuid(),
            'referral_code' => 'LRN-ATK1',
        ]);
        $unpaidOrder = $res['order'];

        $googleUser = User::factory()->create([
            'email' => $victimEmail,
            'auth_provider' => 'google',
            'email_verified_at' => now(),
        ]);

        app(AccountMergeService::class)->mergeAccounts($unpaidOrder->user, $googleUser);
        $googleUser->refresh();

        $this->assertNull($googleUser->referred_by_user_id);
        $this->assertNull($googleUser->locked_commission_rate_bps);
    }

    public function test_cookie_changed_after_order_creation_preserves_first_click_permanent_attribution(): void
    {
        $referrerA = User::factory()->create(['learner_code' => 'LRN-FIRST-CLICK']);
        $referrerB = User::factory()->create(['learner_code' => 'LRN-LATER-CLICK']);
        $buyer = User::factory()->create();
        $courses = Course::take(2)->get();
        $orderService = app(OrderService::class);

        // 1. Order 1 created under Referrer A and fulfilled -> locks buyer permanently to Referrer A
        $res1 = $orderService->createOrder([
            'email' => $buyer->email,
            'user_id' => $buyer->id,
            'course_id' => $courses[0]->id,
            'item_type' => 'bundle',
            'legal_terms_agreed' => true,
            'legal_shield_text' => 'canonical text',
            'idempotency_key' => (string) Str::uuid(),
            'referral_code' => $referrerA->learner_code,
        ]);
        $order1 = $res1['order'];
        $orderService->fulfillOrder($order1);

        // 2. Later, a request attempts to pass Referrer B on Order 2 -> First-Click Permanent Lock keeps Referrer A
        $res2 = $orderService->createOrder([
            'email' => $buyer->email,
            'user_id' => $buyer->id,
            'course_id' => $courses[1]->id,
            'item_type' => 'bundle',
            'legal_terms_agreed' => true,
            'legal_shield_text' => 'canonical text',
            'idempotency_key' => (string) Str::uuid(),
            'referral_code' => $referrerB->learner_code,
        ]);
        $order2 = $res2['order'];
        $orderService->fulfillOrder($order2);

        // Both Order 1 and Order 2 are permanently attributed to Referrer A (40% = 4000 bps), never Referrer B
        $attr1 = ReferralAttribution::where('order_id', $order1->id)->first();
        $attr2 = ReferralAttribution::where('order_id', $order2->id)->first();
        $this->assertEquals($referrerA->id, $attr1->referrer_user_id);
        $this->assertEquals($referrerA->id, $attr2->referrer_user_id);

        $this->assertDatabaseHas('affiliate_ledger_entries', [
            'order_id' => $order1->id,
            'user_id' => $referrerA->id,
            'amount_cents' => intdiv($courses[0]->bundle_price_cents * 4000, 10000),
        ]);
        $this->assertDatabaseHas('affiliate_ledger_entries', [
            'order_id' => $order2->id,
            'user_id' => $referrerA->id,
            'amount_cents' => intdiv($courses[1]->bundle_price_cents * 4000, 10000),
        ]);
        $this->assertDatabaseMissing('affiliate_ledger_entries', [
            'user_id' => $referrerB->id,
        ]);
    }

    public function test_direct_traffic_order_creates_zero_commission_upon_fulfillment(): void
    {
        $buyer = User::factory()->create();
        $course = Course::first();
        $orderService = app(OrderService::class);

        // Direct purchase with no referral code
        $res = $orderService->createOrder([
            'email' => $buyer->email,
            'user_id' => $buyer->id,
            'course_id' => $course->id,
            'item_type' => 'part',
            'course_part_id' => $course->parts()->first()->id,
            'legal_terms_agreed' => true,
            'legal_shield_text' => 'canonical text',
            'idempotency_key' => (string) Str::uuid(),
        ]);
        $order = $res['order'];

        $this->assertDatabaseMissing('referral_attributions', ['order_id' => $order->id]);

        $orderService->fulfillOrder($order);

        // Zero affiliate ledger entries generated
        $this->assertDatabaseMissing('affiliate_ledger_entries', ['order_id' => $order->id]);
    }

    public function test_financial_ledger_entries_are_append_only_and_cannot_be_mutated_or_deleted(): void
    {
        $user = User::factory()->create();
        $entry = \App\Models\AffiliateLedgerEntry::create([
            'user_id' => $user->id,
            'entry_type' => 'sales_commission',
            'amount_cents' => 500,
            'currency' => 'USD',
            'status' => 'pending',
            'funding_source' => 'commercial_operations',
            'idempotency_key' => 'immutable_test_' . Str::random(8),
        ]);

        // Attempting to modify amount_cents throws ImmutableLedgerException
        try {
            $entry->amount_cents = 999;
            $entry->save();
            $this->fail('Expected ImmutableLedgerException was not thrown on modifying amount_cents.');
        } catch (\App\Exceptions\ImmutableLedgerException $e) {
            $this->assertStringContainsString('Affiliate ledger financial figures are immutable', $e->getMessage());
        }

        // Attempting to delete throws ImmutableLedgerException
        try {
            $entry->delete();
            $this->fail('Expected ImmutableLedgerException was not thrown on deleting ledger entry.');
        } catch (\App\Exceptions\ImmutableLedgerException $e) {
            $this->assertStringContainsString('strictly append-only', $e->getMessage());
        }

        // Verify entry remains intact in database
        $this->assertDatabaseHas('affiliate_ledger_entries', [
            'id' => $entry->id,
            'amount_cents' => 500,
        ]);
    }
}

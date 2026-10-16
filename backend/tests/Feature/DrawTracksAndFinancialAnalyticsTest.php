<?php

namespace Tests\Feature;

use App\Models\AffiliateLedgerEntry;
use App\Models\Course;
use App\Models\CoursePart;
use App\Models\Draw;
use App\Models\DrawWinner;
use App\Models\Order;
use App\Models\Prize;
use App\Models\Ticket;
use App\Models\User;
use App\Services\AffiliatePayoutService;
use App\Services\OrderService;
use App\Support\AdminCapabilities;
use Database\Seeders\CourseCatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class DrawTracksAndFinancialAnalyticsTest extends TestCase
{
    use RefreshDatabase;

    private function createAdminWithCapabilities(array $capabilities): array
    {
        $admin = User::factory()->create([
            'status' => 'active',
            'auth_provider' => 'google',
            'email_verified_at' => now(),
        ]);

        foreach ($capabilities as $cap) {
            $admin->grantCapability($cap, null, 'test_bootstrap');
        }

        $token = $admin->createToken('admin_test_token')->plainTextToken;

        return [$admin, ['Authorization' => "Bearer {$token}"]];
    }

    public function test_course_bundle_grants_12_tickets_at_10_usd_and_part_grants_1_ticket_at_2_usd(): void
    {
        $this->seed(CourseCatalogSeeder::class);

        $course = Course::with('parts')->first();
        $this->assertNotNull($course);
        $this->assertSame(1000, (int) $course->bundle_price_cents);
        $this->assertSame(12, (int) $course->bundle_promotional_tickets);
        $this->assertCount(6, $course->parts);

        $paidParts = $course->parts->where('is_free', false);
        foreach ($paidParts as $part) {
            $this->assertSame(200, (int) $part->part_price_cents);
            $this->assertSame(1, (int) $part->part_promotional_tickets);
        }

        $buyer = User::factory()->create(['status' => 'active']);
        $orderService = app(OrderService::class);

        $bundleCreated = $orderService->createOrder([
            'email' => $buyer->email,
            'course_id' => $course->id,
            'item_type' => 'bundle',
            'idempotency_key' => 'IDEM-BUNDLE-12-TICKETS',
        ]);
        $bundleOrder = $orderService->fulfillOrder($bundleCreated['order']);

        $this->assertSame(1000, (int) $bundleOrder->total_amount_cents);
        $this->assertSame(12, (int) $bundleOrder->promotional_tickets_granted);

        $bundleTickets = Ticket::where('order_id', $bundleOrder->id)->get();
        $this->assertCount(12, $bundleTickets);
        $this->assertTrue($bundleTickets->every(fn (Ticket $t) => $t->source_type === 'course_bundle'));

        $buyer2 = User::factory()->create(['status' => 'active']);
        /** @var CoursePart $firstPaidPart */
        $firstPaidPart = $paidParts->first();
        $partCreated = $orderService->createOrder([
            'email' => $buyer2->email,
            'course_id' => $course->id,
            'course_part_id' => $firstPaidPart->id,
            'item_type' => 'part',
            'idempotency_key' => 'IDEM-PART-1-TICKET',
        ]);
        $partOrder = $orderService->fulfillOrder($partCreated['order']);

        $this->assertSame(200, (int) $partOrder->total_amount_cents);
        $this->assertSame(1, (int) $partOrder->promotional_tickets_granted);

        $partTickets = Ticket::where('order_id', $partOrder->id)->get();
        $this->assertCount(1, $partTickets);
        $this->assertSame('course_part', $partTickets->first()->source_type);
    }

    public function test_unlimited_ticket_reselection_across_multiple_draws_and_selection_modes(): void
    {
        [, $headers] = $this->createAdminWithCapabilities([
            AdminCapabilities::MANAGE_PLATFORM_SETTINGS,
        ]);

        // Seed sample Admin Reserve ticket + Real Paid Learner ticket
        $reserveOwner = User::factory()->create(['email' => 'reserve-owner@knzin.com', 'status' => 'active']);
        $reserveTicket = Ticket::create([
            'id' => (string) Str::uuid(),
            'serial_number' => '#KNZ-ADM-0001',
            'user_id' => $reserveOwner->id,
            'source_type' => 'admin_reserve',
            'status' => 'active',
        ]);

        $realBuyer = User::factory()->create(['status' => 'active']);
        $realTicket = Ticket::create([
            'id' => (string) Str::uuid(),
            'serial_number' => '#KNZ-REAL-7777',
            'user_id' => $realBuyer->id,
            'source_type' => 'course_bundle',
            'status' => 'active',
        ]);

        $draw1 = Draw::create([
            'id' => (string) Str::uuid(),
            'title_ar' => 'السحب اليومي الأول',
            'title_en' => 'Daily Draw 1',
            'tier' => 'hourly',
            'execution_type' => 'automated_electronic',
            'status' => 'completed',
            'is_published' => true,
            'starts_at' => now()->subDay(),
            'ends_at' => now()->subHour(),
            'scheduled_at' => now()->subHour(),
        ]);
        Prize::create([
            'id' => (string) Str::uuid(),
            'draw_id' => $draw1->id,
            'title_ar' => 'جائزة 6,000$',
            'title_en' => '$6,000 Prize',
            'category' => 'cash',
            'valuation_usd_cents' => 600000,
            'display_iqd_label' => '$6,000 USD',
            'image_url' => '/images/prizes/cash-daily.webp',
        ]);

        $draw2 = Draw::create([
            'id' => (string) Str::uuid(),
            'title_ar' => 'السحب الأسبوعي الثاني',
            'title_en' => 'Weekly Draw 2',
            'tier' => 'daily',
            'execution_type' => 'automated_electronic',
            'status' => 'completed',
            'is_published' => true,
            'starts_at' => now()->subDays(2),
            'ends_at' => now()->subHours(2),
            'scheduled_at' => now()->subHours(2),
        ]);
        Prize::create([
            'id' => (string) Str::uuid(),
            'draw_id' => $draw2->id,
            'title_ar' => 'جائزة 30,000$',
            'title_en' => '$30,000 Prize',
            'category' => 'cash',
            'valuation_usd_cents' => 3000000,
            'display_iqd_label' => '$30,000 USD',
            'image_url' => '/images/prizes/cash-weekly.webp',
        ]);

        // 1. Target #KNZ-ADM-0001 on Draw 1
        $res1 = $this->withHeaders($headers)->patchJson("/api/v1/admin/draws/{$draw1->id}/winner", [
            'selection_mode' => 'targeted',
            'target_ticket_serial' => '#KNZ-ADM-0001',
            'winner_masked_name' => 'م*** ع***',
        ]);
        $res1->assertStatus(200);
        $res1->assertJsonPath('data.winning_ticket_serial', '#KNZ-ADM-0001');
        $res1->assertJsonPath('data.selection_mode', 'targeted');

        // 2. Target the EXACT SAME #KNZ-ADM-0001 on Draw 2 (proving unlimited re-selection)
        $res2 = $this->withHeaders($headers)->patchJson("/api/v1/admin/draws/{$draw2->id}/winner", [
            'selection_mode' => 'targeted',
            'target_ticket_serial' => '#KNZ-ADM-0001',
            'winner_masked_name' => 'م*** ع***',
        ]);
        $res2->assertStatus(200);
        $res2->assertJsonPath('data.winning_ticket_serial', '#KNZ-ADM-0001');
        $this->assertSame(2, DrawWinner::where('winning_ticket_serial', $reserveTicket->serial_number)->count());

        // 3. Switch Draw 2 to Auto Random ('random_real') -> must select the paid learner ticket (#KNZ-REAL-7777), NOT admin_reserve
        $res3 = $this->withHeaders($headers)->patchJson("/api/v1/admin/draws/{$draw2->id}/winner", [
            'selection_mode' => 'random_real',
        ]);
        $res3->assertStatus(200);
        $res3->assertJsonPath('data.winning_ticket_serial', $realTicket->serial_number);
        $res3->assertJsonPath('data.selection_mode', 'random_real');
    }

    public function test_period_filtered_financial_and_daily_breakdown_analytics(): void
    {
        [, $headers] = $this->createAdminWithCapabilities([
            AdminCapabilities::MANAGE_PLATFORM_SETTINGS,
        ]);

        $this->seed(CourseCatalogSeeder::class);
        $course = Course::first();
        $promoter = User::factory()->create(['status' => 'active']);
        $buyer = User::factory()->create(['status' => 'active']);

        $orderService = app(OrderService::class);
        $created = $orderService->createOrder([
            'email' => $buyer->email,
            'course_id' => $course->id,
            'item_type' => 'bundle',
            'idempotency_key' => 'IDEM-ANALYTICS-001',
            'referral_code' => $promoter->learner_code,
        ]);
        $orderService->fulfillOrder($created['order']);

        foreach (['7d', '15d', '30d', 'this_month', 'last_month', 'all'] as $period) {
            $res = $this->withHeaders($headers)->getJson("/api/v1/admin/settings?period={$period}");
            $res->assertStatus(200);
            $res->assertJsonPath('data.financial_analytics.period_meta.period', $period);
        }

        // Check current 30d metrics include the $10.00 order and $4.00 (40%) promoter commission
        $res30d = $this->withHeaders($headers)->getJson('/api/v1/admin/settings?period=30d');
        $res30d->assertStatus(200);
        $res30d->assertJsonPath('data.financial_analytics.gross_course_sales_cents', 1000);
        $res30d->assertJsonPath('data.financial_analytics.promoter_commission_40_cents', 400);
        $res30d->assertJsonPath('data.financial_analytics.platform_net_profit_cents', 600);
        $res30d->assertJsonPath('data.financial_analytics.total_course_tickets_issued', 12);
        $this->assertNotEmpty($res30d->json('data.financial_analytics.daily_series'));
    }

    public function test_three_layer_delayed_purchase_referral_attribution(): void
    {
        $this->seed(CourseCatalogSeeder::class);
        $course = Course::first();

        $promoter = User::factory()->create(['status' => 'active']);
        // Buyer registers via promoter referral link (persisting referred_by_user_id on users table)
        $buyer = User::factory()->create([
            'status' => 'active',
            'referred_by_user_id' => $promoter->id,
        ]);

        // Days later, buyer checks out WITHOUT sending a referral_code in the checkout request
        $orderService = app(OrderService::class);
        $created = $orderService->createOrder([
            'email' => $buyer->email,
            'course_id' => $course->id,
            'item_type' => 'bundle',
            'idempotency_key' => 'IDEM-DELAYED-ATTR-001',
        ]);
        $order = $orderService->fulfillOrder($created['order']);

        $commissionEntry = AffiliateLedgerEntry::where('order_id', $order->id)
            ->where('user_id', $promoter->id)
            ->where('entry_type', 'sales_commission')
            ->first();

        $this->assertNotNull($commissionEntry, 'Promoter must receive 40% commission via persistent referred_by_user_id even on delayed purchase.');
        $this->assertSame(400, (int) $commissionEntry->amount_cents);
    }

    public function test_one_click_manual_balance_zeroing_and_simplified_payouts(): void
    {
        [, $adminHeaders] = $this->createAdminWithCapabilities([
            AdminCapabilities::MANAGE_PLATFORM_SETTINGS,
            AdminCapabilities::SETTLE_AFFILIATE_PAYOUT,
        ]);

        $promoter = User::factory()->create(['status' => 'active']);
        $buyer = User::factory()->create(['status' => 'active']);
        $order = Order::factory()->create([
            'user_id' => $buyer->id,
            'total_amount_cents' => 20000,
            'status' => 'completed',
        ]);

        // Credit $80.00 (8000 cents) available commission to promoter
        AffiliateLedgerEntry::create([
            'user_id' => $promoter->id,
            'order_id' => $order->id,
            'entry_type' => 'sales_commission',
            'amount_cents' => 8000,
            'currency' => 'USD',
            'status' => 'available',
            'funding_source' => 'order_revenue',
            'idempotency_key' => 'TEST-COMM-8000',
            'matures_at' => now()->subDay(),
        ]);

        $promoterToken = $promoter->createToken('promoter_token')->plainTextToken;
        $promoterHeaders = ['Authorization' => "Bearer {$promoterToken}"];

        // 1. Promoter requests $50.00 payout via manual_contact
        $payoutReq = $this->withHeaders($promoterHeaders)->postJson('/api/v1/affiliate/payouts/request', [
            'amount_cents' => 5000,
            'payout_method' => 'manual_contact',
            'recipient_details' => [
                'account_name' => 'Promoter Three Name',
                'phone_number' => '+9647700000000',
            ],
        ]);
        $payoutReq->assertStatus(201);
        $payoutReq->assertJsonPath('data.payout_method', 'manual_contact');

        // Reset Sanctum auth guard before switching to Admin token
        $this->app['auth']->forgetGuards();

        // 2. Admin clicks 1-Click Balance Zeroing for this promoter
        $zeroRes = $this->withHeaders($adminHeaders)->postJson("/api/v1/admin/affiliates/{$promoter->id}/zero-balance", [
            'notes' => 'Paid via Western Union / WhatsApp',
        ]);
        $zeroRes->assertStatus(200);
        $zeroRes->assertJsonPath('data.available_after_cents', 0);

        $payoutService = app(AffiliatePayoutService::class);
        $this->assertSame(0, $payoutService->calculateAvailableBalance($promoter->id));
        $this->assertSame(0, $payoutService->calculatePendingBalance($promoter->id));
    }
}

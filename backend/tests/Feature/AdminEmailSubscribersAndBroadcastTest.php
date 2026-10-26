<?php

namespace Tests\Feature;

use App\Models\AdminActivityLog;
use App\Models\AffiliateLedgerEntry;
use App\Models\Draw;
use App\Models\NotificationPreference;
use App\Models\Order;
use App\Models\Ticket;
use App\Models\User;
use App\Notifications\AdminBroadcastNotification;
use App\Support\AdminCapabilities;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminEmailSubscribersAndBroadcastTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;
    protected User $regularLearner;
    protected User $courseBuyer;
    protected User $activeDrawTicketHolder;
    protected User $affiliateUser;
    protected User $reserveOnlyUser;
    protected User $optedOutBuyer;

    protected Draw $activeDraw;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create([
            'email' => 'admin-console@example.com',
            'display_name' => 'Console Admin',
            'status' => 'active',
            'auth_provider' => 'google',
            'email_verified_at' => now(),
        ]);
        $this->admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');

        $this->regularLearner = User::factory()->create([
            'email' => 'learner@example.com',
            'display_name' => 'General Learner',
            'status' => 'active',
        ]);

        // Course buyer with a completed order (no active draw ticket yet)
        $this->courseBuyer = User::factory()->create([
            'email' => 'buyer-only@example.com',
            'display_name' => 'Course Buyer Only',
            'status' => 'active',
        ]);
        $this->createCompletedOrder($this->courseBuyer, 200);

        // Active draw ticket holder (bought during an active published draw window)
        $this->activeDrawTicketHolder = User::factory()->create([
            'email' => 'draw-holder@example.com',
            'display_name' => 'Active Draw Ticket Holder',
            'status' => 'active',
        ]);
        $this->activeDraw = Draw::create([
            'id' => (string) Str::uuid(),
            'tier' => 'monthly',
            'execution_type' => 'live_broadcast',
            'title_ar' => 'السحب الشهري $20,000',
            'title_en' => 'Monthly Draw $20,000',
            'status' => 'active',
            'is_published' => true,
            'starts_at' => now()->subDay(),
            'ends_at' => now()->addDays(5),
            'total_eligible_tickets' => 1,
        ]);
        $holderOrder = $this->createCompletedOrder($this->activeDrawTicketHolder, 1000);
        Ticket::create([
            'id' => (string) Str::uuid(),
            'order_id' => $holderOrder->id,
            'user_id' => $this->activeDrawTicketHolder->id,
            'serial_number' => '#KNZ-ACT-1001',
            'source_type' => 'learner_purchase',
            'status' => 'active',
            'order_ticket_index' => 1,
            'issued_at' => now(),
        ]);

        // Affiliate partner with ledger entry
        $this->affiliateUser = User::factory()->create([
            'email' => 'partner@example.com',
            'display_name' => '=SUM(1,1) Dangerous Partner',
            'status' => 'active',
        ]);
        AffiliateLedgerEntry::create([
            'user_id' => $this->affiliateUser->id,
            'entry_type' => 'sales_commission',
            'amount_cents' => 400,
            'currency' => 'USD',
            'status' => 'available',
            'matures_at' => now()->subMinute(),
            'idempotency_key' => 'aff_comm_400',
        ]);

        // User who ONLY holds an admin_reserve ticket (must be excluded from ticket_holders & active_draw_ticket_holders)
        $this->reserveOnlyUser = User::factory()->create([
            'email' => 'reserve-only@example.com',
            'display_name' => 'Reserve Ticket Only',
            'status' => 'active',
        ]);
        Ticket::create([
            'id' => (string) Str::uuid(),
            'order_id' => null,
            'user_id' => $this->reserveOnlyUser->id,
            'serial_number' => '#KNZ-RES-9999',
            'source_type' => 'admin_reserve',
            'status' => 'active',
            'order_ticket_index' => 1,
            'issued_at' => now(),
        ]);

        // Opted-out course buyer (must be excluded from marketing broadcast delivery)
        $this->optedOutBuyer = User::factory()->create([
            'email' => 'optedout-buyer@example.com',
            'display_name' => 'Opted Out Buyer',
            'status' => 'active',
        ]);
        $this->createCompletedOrder($this->optedOutBuyer, 200);
        NotificationPreference::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->optedOutBuyer->id,
            'course_announcements' => false,
            'prize_draw_promotions' => false,
            'admin_broadcasts' => false,
            'unsubscribed_at' => now(),
        ]);
    }

    private function createCompletedOrder(User $user, int $amountCents): Order
    {
        return Order::create([
            'id' => (string) Str::uuid(),
            'order_number' => 'KNZ-ORD-' . Str::upper(Str::random(8)),
            'user_id' => $user->id,
            'total_amount_cents' => $amountCents,
            'currency' => 'USD',
            'exchange_rate' => 1.0000,
            'paid_amount_gateway' => $amountCents,
            'display_price_label' => '$' . number_format($amountCents / 100, 2) . ' USD',
            'promotional_tickets_granted' => 1,
            'status' => 'completed',
            'tickets_status' => 'completed',
            'idempotency_key' => 'idem_' . Str::random(16),
            'legal_terms_agreed' => true,
            'terms_agreed_ip' => '127.0.0.1',
        ]);
    }

    public function test_non_admin_receives_403_across_all_broadcast_and_subscriber_endpoints(): void
    {
        Sanctum::actingAs($this->regularLearner);

        $this->getJson('/api/v1/admin/notifications/broadcasts')->assertStatus(403);
        $this->getJson('/api/v1/admin/notifications/subscribers')->assertStatus(403);
        $this->get('/api/v1/admin/notifications/subscribers/export')->assertStatus(403);
        $this->postJson('/api/v1/admin/notifications/broadcast', [
            'title_ar' => 'عنوان',
            'title_en' => 'Title',
            'body_ar' => 'محتوى',
            'body_en' => 'Body',
            'channels' => ['email'],
        ])->assertStatus(403);
    }

    public function test_targeted_broadcast_dispatches_only_to_selected_segment_strips_html_and_lists_history(): void
    {
        Notification::fake();
        Sanctum::actingAs($this->admin);

        // 1. Target 'course_buyers' (hits courseBuyer and activeDrawTicketHolder, skips optedOutBuyer and regularLearner)
        $resBuyers = $this->postJson('/api/v1/admin/notifications/broadcast', [
            'title_ar' => '<script>alert(1)</script>تحديث لمشتري الدورة',
            'title_en' => '<b>Update for Course Buyers</b>',
            'body_ar' => '<p>محتوى خاص بالمشترين</p>',
            'body_en' => '<div>Exclusive buyer content</div>',
            'channels' => ['in_app', 'email'],
            'target_segment' => 'course_buyers',
        ]);

        $resBuyers->assertStatus(201)
            ->assertJsonPath('data.target_segment', 'course_buyers')
            ->assertJsonPath('data.sent_count', 2);

        Notification::assertSentTo($this->courseBuyer, AdminBroadcastNotification::class, function (AdminBroadcastNotification $n) {
            return $n->broadcast->title_ar === 'alert(1)تحديث لمشتري الدورة'
                && $n->broadcast->title_en === 'Update for Course Buyers'
                && $n->broadcast->body_ar === 'محتوى خاص بالمشترين';
        });
        Notification::assertSentTo($this->activeDrawTicketHolder, AdminBroadcastNotification::class);
        Notification::assertNotSentTo($this->regularLearner, AdminBroadcastNotification::class);
        Notification::assertNotSentTo($this->optedOutBuyer, AdminBroadcastNotification::class);

        // 2. Target 'active_draw_ticket_holders' (hits ONLY activeDrawTicketHolder, excludes reserveOnlyUser and courseBuyer)
        Notification::fake();

        $resDrawHolders = $this->postJson('/api/v1/admin/notifications/broadcast', [
            'title_ar' => 'تنبيه السحب النشط',
            'title_en' => 'Active Draw Alert',
            'body_ar' => 'السحب الشهري يقترب',
            'body_en' => 'Monthly draw approaching',
            'channels' => ['email'],
            'target_segment' => 'active_draw_ticket_holders',
        ]);

        $resDrawHolders->assertStatus(201)
            ->assertJsonPath('data.target_segment', 'active_draw_ticket_holders')
            ->assertJsonPath('data.sent_count', 1);

        Notification::assertSentTo($this->activeDrawTicketHolder, AdminBroadcastNotification::class);
        Notification::assertNotSentTo($this->reserveOnlyUser, AdminBroadcastNotification::class);
        Notification::assertNotSentTo($this->courseBuyer, AdminBroadcastNotification::class);

        // 3. Target 'affiliates' (hits ONLY affiliateUser)
        Notification::fake();

        $resAffiliates = $this->postJson('/api/v1/admin/notifications/broadcast', [
            'title_ar' => 'رسالة لشركاء النجاح',
            'title_en' => 'Message for Affiliates',
            'body_ar' => 'عمولة 40% فورية',
            'body_en' => 'Instant 40% commission',
            'channels' => ['email'],
            'target_segment' => 'affiliates',
        ]);

        $resAffiliates->assertStatus(201)
            ->assertJsonPath('data.target_segment', 'affiliates')
            ->assertJsonPath('data.sent_count', 1);

        Notification::assertSentTo($this->affiliateUser, AdminBroadcastNotification::class);
        Notification::assertNotSentTo($this->courseBuyer, AdminBroadcastNotification::class);

        // 4. Verify broadcast history pagination & AdminActivityLog entries
        $historyRes = $this->getJson('/api/v1/admin/notifications/broadcasts');
        $historyRes->assertStatus(200)
            ->assertJsonPath('meta.total', 3);

        $this->assertEquals(
            3,
            AdminActivityLog::where('action', 'notification.broadcast_sent')->count()
        );
    }

    public function test_subscribers_directory_returns_segment_counts_and_filters_accurately(): void
    {
        Sanctum::actingAs($this->admin);

        $response = $this->getJson('/api/v1/admin/notifications/subscribers?segment=ticket_holders');

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.meta.segment', 'ticket_holders')
            ->assertJsonPath('data.meta.total', 1)
            ->assertJsonPath('data.segment_counts.all_learners', 6)
            ->assertJsonPath('data.segment_counts.course_buyers', 3)
            ->assertJsonPath('data.segment_counts.ticket_holders', 1)
            ->assertJsonPath('data.segment_counts.active_draw_ticket_holders', 1)
            ->assertJsonPath('data.segment_counts.affiliates', 1);

        $emails = collect($response->json('data.subscribers'))->pluck('email')->all();
        $this->assertContains('draw-holder@example.com', $emails);
        $this->assertNotContains('reserve-only@example.com', $emails);

        // Search filter verification
        $searchRes = $this->getJson('/api/v1/admin/notifications/subscribers?segment=all_learners&search=partner@example.com');
        $searchRes->assertStatus(200)
            ->assertJsonPath('data.meta.total', 1)
            ->assertJsonPath('data.subscribers.0.email', 'partner@example.com')
            ->assertJsonPath('data.subscribers.0.is_affiliate', true);
    }

    public function test_csv_export_emits_utf8_bom_neutralizes_formula_injection_and_records_audit_log(): void
    {
        Sanctum::actingAs($this->admin);

        $response = $this->get('/api/v1/admin/notifications/subscribers/export?segment=affiliates');

        $response->assertStatus(200);
        $this->assertStringContainsString('text/csv', (string) $response->headers->get('Content-Type'));

        $csvContent = $response->streamedContent();

        // Verify UTF-8 BOM prefix (\xEF\xBB\xBF)
        $this->assertTrue(str_starts_with($csvContent, "\xEF\xBB\xBF"));

        // Verify formula injection neutralization on '=SUM(1,1) Dangerous Partner' -> "'=SUM(1,1) Dangerous Partner"
        $this->assertStringContainsString("'=SUM(1,1) Dangerous Partner", $csvContent);
        $this->assertStringContainsString('partner@example.com', $csvContent);

        // Verify audit log creation
        $this->assertEquals(
            1,
            AdminActivityLog::where('action', 'notification.subscribers_exported')
                ->where('target_id', 'affiliates')
                ->count()
        );
    }

    public function test_smtp_mode_excludes_synthetic_non_routable_emails_from_subscribers_and_broadcasts(): void
    {
        Notification::fake();
        config(['mail.default' => 'smtp']);

        $realLearner = User::factory()->create([
            'email' => 'real.learner@gmail.com',
            'display_name' => 'Real Gmail Learner',
            'status' => 'active',
        ]);

        $perfBot = User::factory()->create([
            'email' => 'guest_perf_123@knzin-perf.test',
            'display_name' => 'Perf Bot',
            'status' => 'active',
        ]);

        Sanctum::actingAs($this->admin);

        $subRes = $this->getJson('/api/v1/admin/notifications/subscribers?segment=all_learners');
        $subRes->assertStatus(200)
            ->assertJsonPath('data.segment_counts.all_learners', 1)
            ->assertJsonPath('data.meta.total', 1)
            ->assertJsonPath('data.subscribers.0.email', 'real.learner@gmail.com');

        $broadcastRes = $this->postJson('/api/v1/admin/notifications/broadcast', [
            'title_ar' => 'رسالة حقيقية',
            'title_en' => 'Real Broadcast',
            'body_ar' => 'محتوى للمشتركين الحقيقيين فقط',
            'body_en' => 'Content for real subscribers only',
            'channels' => ['in_app', 'email'],
            'target_segment' => 'all_learners',
        ]);

        $broadcastRes->assertStatus(201)
            ->assertJsonPath('data.sent_count', 1);

        Notification::assertSentTo($realLearner, AdminBroadcastNotification::class);
        Notification::assertNotSentTo($this->regularLearner, AdminBroadcastNotification::class);
        Notification::assertNotSentTo($perfBot, AdminBroadcastNotification::class);
    }
}

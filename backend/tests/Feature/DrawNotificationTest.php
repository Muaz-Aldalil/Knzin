<?php

namespace Tests\Feature;

use App\Models\Draw;
use App\Models\DrawWinner;
use App\Models\Order;
use App\Models\Prize;
use App\Models\Ticket;
use App\Models\User;
use App\Notifications\LiveDrawAlertNotification;
use App\Notifications\WinnerKycNotification;
use App\Services\Admin\DrawLifecycleService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Ramsey\Uuid\Uuid;
use Tests\TestCase;

class DrawNotificationTest extends TestCase
{
    use RefreshDatabase;

    protected User $ticketHolder;
    protected User $nonTicketHolder;
    protected User $admin;
    protected Order $order;

    protected function setUp(): void
    {
        parent::setUp();

        $this->ticketHolder = User::factory()->create([
            'email' => 'ticketholder@example.com',
            'display_name' => 'Ticket Holder',
        ]);

        $this->nonTicketHolder = User::factory()->create([
            'email' => 'notickets@example.com',
            'display_name' => 'Non Ticket Holder',
        ]);

        $this->admin = User::factory()->create([
            'email' => 'admin@example.com',
            'display_name' => 'Admin User',
        ]);

        $this->order = Order::create([
            'id' => (string) Str::uuid(),
            'order_number' => 'KNZ-ORD-' . Str::upper(Str::random(8)),
            'user_id' => $this->ticketHolder->id,
            'total_amount_cents' => 1000,
            'currency' => 'USD',
            'exchange_rate' => 1.3100,
            'paid_amount_gateway' => 13100,
            'display_price_label' => '13,000 IQD',
            'promotional_tickets_granted' => 1,
            'status' => 'completed',
            'tickets_status' => 'completed',
            'idempotency_key' => 'idem_' . Str::random(16),
            'legal_terms_agreed' => true,
            'terms_agreed_ip' => '127.0.0.1',
        ]);

        Ticket::create([
            'id' => (string) Str::uuid(),
            'order_id' => $this->order->id,
            'user_id' => $this->ticketHolder->id,
            'serial_number' => 'TCK-WIN-1001',
            'order_ticket_index' => 1,
            'issued_at' => now(),
        ]);
    }

    private function createDraw(array $attributes = []): Draw
    {
        return Draw::create(array_merge([
            'id' => (string) Str::uuid(),
            'tier' => 'daily',
            'execution_type' => 'live_broadcast',
            'title_ar' => 'سحب برونزي أسبوعي',
            'title_en' => 'Weekly Bronze Draw',
            'status' => 'upcoming',
            'is_published' => true,
            'starts_at' => now()->subHour(),
            'ends_at' => now()->addMinutes(10),
            'broadcast_url' => 'https://live.knzin.com/stream/weekly-bronze',
            'total_eligible_tickets' => 1,
        ], $attributes));
    }

    public function test_evaluate_draw_alerts_notifies_ticket_holders_within_3_hours(): void
    {
        Notification::fake();

        // 1. Draw ending in 2 hours (within 3h window) -> SHOULD notify
        $eligibleDraw = $this->createDraw([
            'ends_at' => Carbon::now()->addHours(2),
        ]);

        // 2. Draw ending in 4 hours (> 3h window) -> SHOULD NOT notify
        $farDraw = $this->createDraw([
            'title_en' => 'Future Draw',
            'ends_at' => Carbon::now()->addHours(4),
        ]);

        // 3. Unpublished draw ending in 5 minutes -> SHOULD NOT notify
        $unpublishedDraw = $this->createDraw([
            'title_en' => 'Draft Draw',
            'is_published' => false,
            'ends_at' => Carbon::now()->addMinutes(5),
        ]);

        $exitCode = Artisan::call('notifications:evaluate-draw-alerts');
        $this->assertEquals(0, $exitCode);

        // Assert notification sent to ticket holder
        Notification::assertSentTo(
            $this->ticketHolder,
            LiveDrawAlertNotification::class,
            function (LiveDrawAlertNotification $notification) use ($eligibleDraw) {
                return $notification->draw->id === $eligibleDraw->id;
            }
        );

        // Assert notification NOT sent to user without tickets
        Notification::assertNotSentTo(
            $this->nonTicketHolder,
            LiveDrawAlertNotification::class
        );

        // Assert total count is exactly 1
        Notification::assertSentTimes(LiveDrawAlertNotification::class, 1);
    }

    public function test_evaluate_draw_alerts_uses_fallback_url_when_broadcast_url_is_null(): void
    {
        $draw = $this->createDraw([
            'broadcast_url' => null,
            'ends_at' => Carbon::now()->addMinutes(10),
        ]);

        $notification = new LiveDrawAlertNotification($draw, $this->ticketHolder, 2, ['#KNZ-1001', '#KNZ-1002']);
        $payload = $notification->toArray($this->ticketHolder);

        $this->assertEquals('/draws', $payload['action_url']);
        $this->assertEquals(2, $payload['metadata']['active_ticket_count']);
        $this->assertEquals(['#KNZ-1001', '#KNZ-1002'], $payload['metadata']['sample_serials']);
    }

    public function test_evaluate_draw_alerts_excludes_expired_and_admin_reserve_tickets(): void
    {
        Notification::fake();

        $expiredHolder = User::factory()->create([
            'email' => 'expiredholder@example.com',
            'display_name' => 'Expired Holder',
            'status' => 'active',
        ]);
        Ticket::create([
            'id' => (string) Str::uuid(),
            'order_id' => $this->order->id,
            'user_id' => $expiredHolder->id,
            'serial_number' => '#KNZ-EXP-1001',
            'source_type' => 'learner_purchase',
            'status' => 'expired',
            'order_ticket_index' => 2,
            'issued_at' => now(),
        ]);

        $reserveHolder = User::factory()->create([
            'email' => 'reserveholder@example.com',
            'display_name' => 'Reserve Holder',
            'status' => 'active',
        ]);
        Ticket::create([
            'id' => (string) Str::uuid(),
            'order_id' => null,
            'user_id' => $reserveHolder->id,
            'serial_number' => '#KNZ-ADM-0001',
            'source_type' => 'admin_reserve',
            'status' => 'active',
            'order_ticket_index' => 1,
            'issued_at' => now(),
        ]);

        $draw = $this->createDraw([
            'ends_at' => Carbon::now()->addMinutes(10),
        ]);

        Artisan::call('notifications:evaluate-draw-alerts');

        Notification::assertSentTo(
            $this->ticketHolder,
            LiveDrawAlertNotification::class,
            function (LiveDrawAlertNotification $notification) use ($draw) {
                $payload = $notification->toArray($this->ticketHolder);
                return $notification->draw->id === $draw->id
                    && $payload['action_url'] === '/draws'
                    && $payload['metadata']['active_ticket_count'] === 1
                    && in_array('TCK-WIN-1001', $payload['metadata']['sample_serials'], true);
            }
        );

        Notification::assertNotSentTo($expiredHolder, LiveDrawAlertNotification::class);
        Notification::assertNotSentTo($reserveHolder, LiveDrawAlertNotification::class);
    }

    public function test_evaluate_draw_alerts_prevents_duplicate_dispatches(): void
    {
        Notification::fake();

        $draw = $this->createDraw([
            'ends_at' => Carbon::now()->addMinutes(12),
        ]);

        // First run
        Artisan::call('notifications:evaluate-draw-alerts');
        Notification::assertSentTimes(LiveDrawAlertNotification::class, 1);

        // Simulate database notification persistence
        \Illuminate\Support\Facades\DB::table('notifications')->insert([
            'id' => Uuid::uuid5(Uuid::NAMESPACE_OID, "draw_15m:{$draw->id}:{$this->ticketHolder->id}")->toString(),
            'type' => LiveDrawAlertNotification::class,
            'notifiable_type' => User::class,
            'notifiable_id' => $this->ticketHolder->id,
            'data' => json_encode(['title_en' => 'Live Draw']),
            'read_at' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Second run
        Artisan::call('notifications:evaluate-draw-alerts');

        // Should still be exactly 1
        Notification::assertSentTimes(LiveDrawAlertNotification::class, 1);
    }

    public function test_draw_completion_dispatches_winner_kyc_notification_to_winning_ticket_owner(): void
    {
        Notification::fake();

        $draw = $this->createDraw([
            'status' => 'upcoming',
        ]);

        $prize = Prize::create([
            'id' => (string) Str::uuid(),
            'draw_id' => $draw->id,
            'title_ar' => 'آيفون 16 برو',
            'title_en' => 'iPhone 16 Pro',
            'category' => 'merchandise',
            'valuation_usd_cents' => 120000,
            'display_iqd_label' => '1,500,000 IQD',
            'image_url' => 'https://knzin.com/images/iphone16.jpg',
        ]);

        $winner = DrawWinner::create([
            'id' => (string) Str::uuid(),
            'draw_id' => $draw->id,
            'prize_id' => $prize->id,
            'winning_ticket_serial' => 'TCK-WIN-1001',
            'winner_masked_name' => 'T*** H***',
            'winner_governorate' => '',
            'prize_delivered' => false,
            'drawn_at' => now(),
        ]);

        $service = app(DrawLifecycleService::class);
        $service->complete($draw, $this->admin);

        Notification::assertSentTo(
            $this->ticketHolder,
            WinnerKycNotification::class,
            function (WinnerKycNotification $notification) use ($winner) {
                return $notification->winner->id === $winner->id
                    && $notification->id === Uuid::uuid5(Uuid::NAMESPACE_OID, "winner_kyc:{$winner->id}")->toString();
            }
        );

        Notification::assertNotSentTo(
            $this->nonTicketHolder,
            WinnerKycNotification::class
        );
    }

    public function test_execute_live_draw_dispatches_winner_kyc_notification_with_prize_metadata(): void
    {
        Notification::fake();

        $draw = $this->createDraw([
            'status' => 'upcoming',
        ]);

        $prize = Prize::create([
            'id' => (string) Str::uuid(),
            'draw_id' => $draw->id,
            'title_ar' => 'جائزة نقدية كبرى',
            'title_en' => 'Grand Cash Prize',
            'category' => 'cash',
            'valuation_usd_cents' => 600000,
            'display_iqd_label' => '$6,000 USD',
            'image_url' => 'https://knzin.com/images/cash6000.jpg',
        ]);

        DrawWinner::create([
            'id' => (string) Str::uuid(),
            'draw_id' => $draw->id,
            'prize_id' => $prize->id,
            'winning_ticket_serial' => 'TCK-WIN-1001',
            'selection_mode' => 'targeted',
            'winner_masked_name' => 'T*** H***',
            'winner_governorate' => 'SD',
            'prize_delivered' => false,
            'drawn_at' => now(),
        ]);

        $service = app(DrawLifecycleService::class);
        $service->executeLiveDraw($draw, $this->admin);

        Notification::assertSentTo(
            $this->ticketHolder,
            WinnerKycNotification::class,
            function (WinnerKycNotification $notification) {
                $payload = $notification->toArray($this->ticketHolder);
                return $payload['action_url'] === '/account/kyc'
                    && ltrim((string) $payload['metadata']['winning_ticket_serial'], '#') === 'TCK-WIN-1001'
                    && (float) $payload['metadata']['prize_valuation_usd'] === 6000.0;
            }
        );
    }

    public function test_imminent_draw_within_60_seconds_notifies_all_active_users_and_primes_moving_belt_spin(): void
    {
        Notification::fake();

        $imminentDraw = $this->createDraw([
            'tier' => 'hourly',
            'title_ar' => 'السحب الساعي ($100 كاش)',
            'title_en' => 'Hourly Draw ($100 Cash)',
            'status' => 'active',
            'is_published' => true,
            'ends_at' => Carbon::now()->addSeconds(13),
        ]);

        $exitCode = Artisan::call('notifications:evaluate-draw-alerts');
        $this->assertEquals(0, $exitCode);

        // Both ticket holder and active non-ticket holder receive the imminent <=60s notification
        Notification::assertSentTo(
            $this->ticketHolder,
            LiveDrawAlertNotification::class,
            function (LiveDrawAlertNotification $notification) use ($imminentDraw) {
                $payload = $notification->toArray($this->ticketHolder);
                return $notification->draw->id === $imminentDraw->id
                    && $notification->alertWindow === 'imminent_60s'
                    && $payload['metadata']['autospin'] === true
                    && $payload['metadata']['target_section'] === 'admin-moving-belt-studio';
            }
        );

        Notification::assertSentTo(
            $this->nonTicketHolder,
            LiveDrawAlertNotification::class,
            function (LiveDrawAlertNotification $notification) use ($imminentDraw) {
                return $notification->draw->id === $imminentDraw->id
                    && $notification->alertWindow === 'imminent_60s';
            }
        );

        // Public live-belt endpoint returns imminent_draw and primes live_spin so users arriving on /draws see the belt moving
        $response = $this->getJson('/api/v1/draws/live-belt');
        $response->assertStatus(200);
        $response->assertJsonPath('data.imminent_draw.draw_id', $imminentDraw->id);
        $response->assertJsonPath('data.live_spin.status', 'spinning');
        $response->assertJsonPath('data.live_spin.draw_id', $imminentDraw->id);
        $this->assertCount(84, $response->json('data.live_spin.belt_tickets'));
    }
}

<?php

namespace Tests\Feature;

use App\Models\AffiliateLedgerEntry;
use App\Models\AffiliatePayout;
use App\Models\Draw;
use App\Models\Order;
use App\Models\Prize;
use App\Models\ReferralAttribution;
use App\Models\Ticket;
use App\Models\User;
use App\Notifications\AffiliateCommissionEarnedNotification;
use App\Notifications\AffiliatePayoutStatusNotification;
use App\Notifications\OrderConfirmationNotification;
use App\Notifications\WinnerKycNotification;
use App\Services\Admin\DrawLifecycleService;
use App\Services\AffiliateCommissionService;
use App\Services\AffiliatePayoutService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Ramsey\Uuid\Uuid;
use Tests\TestCase;

class TransactionalEmailSuiteTest extends TestCase
{
    use RefreshDatabase;

    protected User $affiliate;
    protected User $buyer;
    protected User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->affiliate = User::factory()->create([
            'email' => 'promoter@example.com',
            'display_name' => 'Promoter Partner',
            'status' => 'active',
        ]);

        $this->buyer = User::factory()->create([
            'email' => 'buyer@example.com',
            'display_name' => 'Course Buyer',
            'status' => 'active',
            'referred_by_user_id' => $this->affiliate->id,
        ]);

        $this->admin = User::factory()->create([
            'email' => 'admin@example.com',
            'display_name' => 'Finance Admin',
            'status' => 'active',
        ]);
    }

    private function createOrder(User $user, int $amountCents, string $priceLabel = '$10.00 USD'): Order
    {
        return Order::create([
            'id' => (string) Str::uuid(),
            'order_number' => 'KNZ-ORD-' . Str::upper(Str::random(8)),
            'user_id' => $user->id,
            'total_amount_cents' => $amountCents,
            'currency' => 'USD',
            'exchange_rate' => 1.0000,
            'paid_amount_gateway' => $amountCents,
            'display_price_label' => $priceLabel,
            'promotional_tickets_granted' => $amountCents >= 1000 ? 12 : 1,
            'status' => 'completed',
            'tickets_status' => 'completed',
            'idempotency_key' => 'idem_' . Str::random(16),
            'legal_terms_agreed' => true,
            'terms_agreed_ip' => '127.0.0.1',
        ]);
    }

    public function test_instant_40_percent_commission_notification_on_part_and_bundle_and_idempotent_replay(): void
    {
        Notification::fake();

        $commissionService = app(AffiliateCommissionService::class);

        // 1. $2.00 part purchase -> $0.80 (80 cents) commission
        $partOrder = $this->createOrder($this->buyer, 200, '$2.00 USD');
        ReferralAttribution::create([
            'order_id' => $partOrder->id,
            'referrer_user_id' => $this->affiliate->id,
            'referred_user_id' => $this->buyer->id,
            'referral_code' => $this->affiliate->learner_code,
            'commission_rate_bps' => 4000,
            'attribution_source' => 'cookie',
        ]);

        $partEntry = $commissionService->creditSalesCommission($partOrder);
        $this->assertNotNull($partEntry);
        $this->assertEquals(80, $partEntry->amount_cents);

        Notification::assertSentTo(
            $this->affiliate,
            AffiliateCommissionEarnedNotification::class,
            function (AffiliateCommissionEarnedNotification $notification) use ($partEntry, $partOrder) {
                $payload = $notification->toArray($this->affiliate);
                $mail = $notification->toMail($this->affiliate);

                return $notification->id === Uuid::uuid5(Uuid::NAMESPACE_OID, "affiliate_commission_earned:{$partEntry->id}")->toString()
                    && $payload['metadata']['commission_cents'] === 80
                    && $payload['metadata']['commission_usd'] === '$0.80'
                    && $payload['metadata']['order_number'] === $partOrder->order_number
                    && $payload['action_url'] === '/affiliate'
                    && str_contains($mail->subject, '$0.80 USD');
            }
        );

        // 2. $10.00 full course bundle purchase -> $4.00 (400 cents) commission, available balance becomes $4.80
        $bundleOrder = $this->createOrder($this->buyer, 1000, '$10.00 USD');
        ReferralAttribution::create([
            'order_id' => $bundleOrder->id,
            'referrer_user_id' => $this->affiliate->id,
            'referred_user_id' => $this->buyer->id,
            'referral_code' => $this->affiliate->learner_code,
            'commission_rate_bps' => 4000,
            'attribution_source' => 'cookie',
        ]);

        $bundleEntry = $commissionService->creditSalesCommission($bundleOrder);
        $this->assertNotNull($bundleEntry);
        $this->assertEquals(400, $bundleEntry->amount_cents);

        Notification::assertSentTo(
            $this->affiliate,
            AffiliateCommissionEarnedNotification::class,
            function (AffiliateCommissionEarnedNotification $notification) use ($bundleEntry) {
                $payload = $notification->toArray($this->affiliate);
                return $notification->entry->id === $bundleEntry->id
                    && $payload['metadata']['commission_cents'] === 400
                    && $payload['metadata']['commission_usd'] === '$4.00'
                    && $payload['metadata']['available_balance_cents'] === 480
                    && $payload['metadata']['available_balance_usd'] === '$4.80';
            }
        );

        Notification::assertSentTimes(AffiliateCommissionEarnedNotification::class, 2);

        // 3. Idempotent replay of creditSalesCommission MUST NOT dispatch a duplicate notification
        $replayed = $commissionService->creditSalesCommission($bundleOrder);
        $this->assertEquals($bundleEntry->id, $replayed->id);
        Notification::assertSentTimes(AffiliateCommissionEarnedNotification::class, 2);
    }

    public function test_affiliate_payout_settle_reject_and_consolidated_zero_balance_notifications(): void
    {
        Notification::fake();

        $payoutService = app(AffiliatePayoutService::class);

        // Seed $50.00 available balance for affiliate
        AffiliateLedgerEntry::create([
            'user_id' => $this->affiliate->id,
            'entry_type' => 'sales_commission',
            'amount_cents' => 5000,
            'currency' => 'USD',
            'status' => 'available',
            'matures_at' => now()->subMinute(),
            'idempotency_key' => 'seed_comm_5000',
        ]);

        // 1. Settle a $20.00 payout request
        $payout1 = $payoutService->requestPayout($this->affiliate, 2000, 'western_union', ['full_name' => 'Promoter']);
        $payoutService->settlePayout($payout1, 'WU-REF-1001', $this->admin->id, 'Settled via WU');

        Notification::assertSentTo(
            $this->affiliate,
            AffiliatePayoutStatusNotification::class,
            function (AffiliatePayoutStatusNotification $notification) use ($payout1) {
                $payload = $notification->toArray($this->affiliate);
                $mail = $notification->toMail($this->affiliate);
                return $notification->eventType === 'settled'
                    && $notification->id === Uuid::uuid5(Uuid::NAMESPACE_OID, "affiliate_payout:{$payout1->id}:settled")->toString()
                    && $payload['metadata']['amount_usd'] === '20.00'
                    && $payload['metadata']['currency'] === 'USD'
                    && !str_contains($mail->subject, 'IQD')
                    && !str_contains($payload['body_ar'], 'د.ع');
            }
        );

        // 2. Reject a $15.00 payout request
        $payout2 = $payoutService->requestPayout($this->affiliate, 1500, 'western_union', ['full_name' => 'Promoter']);
        $payoutService->rejectPayout($payout2, 'Name mismatch on ID', $this->admin->id);

        Notification::assertSentTo(
            $this->affiliate,
            AffiliatePayoutStatusNotification::class,
            function (AffiliatePayoutStatusNotification $notification) use ($payout2) {
                $payload = $notification->toArray($this->affiliate);
                return $notification->eventType === 'rejected'
                    && $notification->id === Uuid::uuid5(Uuid::NAMESPACE_OID, "affiliate_payout:{$payout2->id}:rejected")->toString()
                    && $payload['metadata']['amount_usd'] === '15.00'
                    && $payload['metadata']['rejection_reason'] === 'Name mismatch on ID';
            }
        );

        // 3. 1-Click zeroAffiliateBalance with an open $15.00 payout + $15.00 remaining available ($30.00 total)
        // Must suppress the intermediate 'settled' notification and dispatch exactly ONE 'manual_zeroed' notification for $30.00
        $payout3 = $payoutService->requestPayout($this->affiliate, 1500, 'western_union', ['full_name' => 'Promoter']);
        $zeroResult = $payoutService->zeroAffiliateBalance($this->affiliate, $this->admin, 'Zeroed all via WhatsApp', 'WU-ZERO-3000');

        $this->assertEquals(3000, $zeroResult['zeroed_amount_cents']);
        $this->assertEquals(0, $zeroResult['available_after_cents']);

        Notification::assertSentTo(
            $this->affiliate,
            AffiliatePayoutStatusNotification::class,
            function (AffiliatePayoutStatusNotification $notification) {
                $payload = $notification->toArray($this->affiliate);
                return $notification->eventType === 'manual_zeroed'
                    && $payload['metadata']['amount_cents'] === 3000
                    && $payload['metadata']['amount_usd'] === '30.00';
            }
        );

        // Total AffiliatePayoutStatusNotification sent across the 3 operations: 1 (settled) + 1 (rejected) + 1 (manual_zeroed) = 3
        Notification::assertSentTimes(AffiliatePayoutStatusNotification::class, 3);
    }

    public function test_update_winner_metadata_dispatches_kyc_notification_for_real_tickets_and_excludes_reserve(): void
    {
        Notification::fake();

        $winnerOne = User::factory()->create(['email' => 'winner1@example.com', 'display_name' => 'Winner One']);
        $winnerTwo = User::factory()->create(['email' => 'winner2@example.com', 'display_name' => 'Winner Two']);

        $order1 = $this->createOrder($winnerOne, 200);
        $order2 = $this->createOrder($winnerTwo, 200);

        Ticket::create([
            'id' => (string) Str::uuid(),
            'order_id' => $order1->id,
            'user_id' => $winnerOne->id,
            'serial_number' => '#KNZ-REAL-1001',
            'source_type' => 'learner_purchase',
            'status' => 'active',
            'order_ticket_index' => 1,
            'issued_at' => now(),
        ]);

        Ticket::create([
            'id' => (string) Str::uuid(),
            'order_id' => $order2->id,
            'user_id' => $winnerTwo->id,
            'serial_number' => '#KNZ-REAL-2002',
            'source_type' => 'learner_purchase',
            'status' => 'active',
            'order_ticket_index' => 1,
            'issued_at' => now(),
        ]);

        Ticket::create([
            'id' => (string) Str::uuid(),
            'order_id' => null,
            'user_id' => $this->admin->id,
            'serial_number' => '#KNZ-ADM-0099',
            'source_type' => 'admin_reserve',
            'status' => 'active',
            'order_ticket_index' => 1,
            'issued_at' => now(),
        ]);

        $draw = Draw::create([
            'id' => (string) Str::uuid(),
            'tier' => 'daily',
            'execution_type' => 'live_broadcast',
            'title_ar' => 'السحب اليومي $6,000',
            'title_en' => 'Daily Draw $6,000',
            'status' => 'active',
            'is_published' => true,
            'starts_at' => now()->subHour(),
            'ends_at' => now()->addHour(),
            'total_eligible_tickets' => 2,
        ]);

        Prize::create([
            'id' => (string) Str::uuid(),
            'draw_id' => $draw->id,
            'title_ar' => 'جائزة $6,000',
            'title_en' => '$6,000 Cash Prize',
            'category' => 'cash',
            'valuation_usd_cents' => 600000,
            'display_iqd_label' => '$6,000 USD',
            'image_url' => 'https://knzin.com/prize.png',
        ]);

        $drawService = app(DrawLifecycleService::class);

        // 1. Selecting an admin_reserve ticket MUST NOT send WinnerKycNotification
        $winnerRecord = $drawService->updateWinnerMetadata($draw, [
            'selection_mode' => 'targeted',
            'target_ticket_serial' => '#KNZ-ADM-0099',
        ], $this->admin);

        Notification::assertNothingSent();

        // 1b. Pre-selecting a real learner ticket while the draw is still 'active' MUST NOT send WinnerKycNotification prematurely
        $winnerRecord = $drawService->updateWinnerMetadata($draw, [
            'selection_mode' => 'targeted',
            'target_ticket_serial' => '#KNZ-REAL-1001',
        ], $this->admin);

        Notification::assertNothingSent();

        // 2. Once the draw is completed, updating/confirming the real learner ticket (#KNZ-REAL-1001) MUST send WinnerKycNotification to winnerOne
        $draw->update(['status' => 'completed', 'seed_revealed_at' => now()]);
        $winnerRecord = $drawService->updateWinnerMetadata($draw->fresh(), [
            'selection_mode' => 'targeted',
            'target_ticket_serial' => '#KNZ-REAL-1001',
        ], $this->admin);

        Notification::assertSentTo($winnerOne, WinnerKycNotification::class);
        Notification::assertSentTimes(WinnerKycNotification::class, 1);

        // Simulate persisted notification row in DB
        $notifId = Uuid::uuid5(Uuid::NAMESPACE_OID, "winner_kyc:{$winnerRecord->id}")->toString();
        DB::table('notifications')->insert([
            'id' => $notifId,
            'type' => WinnerKycNotification::class,
            'notifiable_type' => User::class,
            'notifiable_id' => $winnerOne->id,
            'data' => json_encode(['winning_ticket_serial' => '#KNZ-REAL-1001']),
            'read_at' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // 3. Updating non-serial metadata (stream_recording_url) MUST NOT re-send WinnerKycNotification
        $drawService->updateWinnerMetadata($draw, [
            'stream_recording_url' => 'https://knzin.com/replay/1',
        ], $this->admin);
        Notification::assertSentTimes(WinnerKycNotification::class, 1);

        // 4. Changing winning_ticket_serial to #KNZ-REAL-2002 clears old notification and notifies winnerTwo
        $drawService->updateWinnerMetadata($draw, [
            'selection_mode' => 'targeted',
            'target_ticket_serial' => '#KNZ-REAL-2002',
        ], $this->admin);

        Notification::assertSentTo($winnerTwo, WinnerKycNotification::class);
        Notification::assertSentTimes(WinnerKycNotification::class, 2);
    }

    public function test_order_confirmation_notification_enforces_100_percent_usd_and_hybrid_layout(): void
    {
        // Even if a legacy order row has '13,000 IQD' in display_price_label, OrderConfirmationNotification must sanitize to USD
        $legacyOrder = $this->createOrder($this->buyer, 1000, '13,000 IQD');

        $notification = new OrderConfirmationNotification($legacyOrder);
        $mail = $notification->toMail($this->buyer);
        $payload = $notification->toArray($this->buyer);

        $this->assertStringContainsString('$10.00 USD', $mail->subject);
        $this->assertStringNotContainsString('IQD', implode(' ', $mail->introLines));
        $this->assertStringContainsString('$10.00 USD', implode(' ', $mail->introLines));
        $this->assertEquals('USD', $payload['metadata']['currency']);
        $this->assertEquals('$10.00', $payload['metadata']['formatted_usd']);
        $this->assertEquals('emails.layout', $mail->view);

        $renderedHtml = view($mail->view, array_merge($mail->toArray(), $mail->viewData))->render();
        $this->assertStringContainsString('color-scheme', $renderedHtml);
        $this->assertStringContainsString('$10.00 USD', $renderedHtml);
        $this->assertStringNotContainsString('IQD', $renderedHtml);
        $this->assertDoesNotMatchRegularExpression(
            '/<table\b[^>]*width="100%"[^>]*style="[^"]*padding:\s*\d+px\s+[1-9]\d*px/i',
            $renderedHtml,
            'Outer full-width email tables must never carry horizontal padding (causes RTL mobile left-side overflow).'
        );
    }

    public function test_otp_verification_email_renders_accessible_zero_overflow_template(): void
    {
        $mailable = new \App\Mail\OtpVerificationMail('894833', 'learner@example.com', 10);
        $html = $mailable->render();

        $this->assertStringContainsString('894833', $html);
        $this->assertStringContainsString('learner@example.com', $html);
        $this->assertStringContainsString('صالح لمدة 10 دقائق فقط', $html);
        $this->assertStringContainsString('color-scheme', $html);
        $this->assertStringContainsString('KNZiN', $html);
        $this->assertStringContainsString('padding-left: 8px', $html);
        $this->assertStringNotContainsString('border: 2px dashed', $html);
        $this->assertStringNotContainsString('padding-right: 12px', $html);
        $this->assertStringNotContainsString('IQD', $html);
        $this->assertDoesNotMatchRegularExpression(
            '/<table\b[^>]*width="100%"[^>]*style="[^"]*padding:\s*\d+px\s+[1-9]\d*px/i',
            $html,
            'Outer full-width OTP email table must never carry horizontal padding (causes RTL mobile left-side overflow).'
        );
    }
}

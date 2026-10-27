<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\AffiliateLedgerEntry;
use App\Models\PromotionalAward;
use App\Models\User;
use App\Notifications\AffiliatePayoutStatusNotification;
use App\Notifications\PromotionalAwardGrantedNotification;
use App\Services\PlatformSettingsService;
use App\Support\AdminCapabilities;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class CashPrizeWalletAndWithdrawalTest extends TestCase
{
    use RefreshDatabase;

    public function test_granting_cash_promotional_award_credits_wallet_and_links_notification_to_wallet_section(): void
    {
        Notification::fake();

        $admin = User::factory()->create(['status' => 'active', 'auth_provider' => 'google']);
        $admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');

        $recipient = User::factory()->create([
            'status' => 'active',
            'auth_provider' => 'google',
            'learner_code' => 'LRN-CASH-10',
        ]);

        $response = $this->actingAs($admin, 'sanctum')->postJson('/api/v1/admin/awards', [
            'recipient_user_id' => $recipient->learner_code,
            'award_title' => 'you won',
            'award_details' => 'no descripton',
            'valuation_usd_cents' => 1000,
            'reason' => 'Promotional $10 cash prize',
        ]);

        $response->assertStatus(201);
        $awardId = $response->json('data.id');
        $this->assertNotEmpty($awardId);

        // 1. Verify wallet ledger entry created atomically
        $this->assertDatabaseHas('affiliate_ledger_entries', [
            'user_id' => $recipient->id,
            'entry_type' => 'promotional_award_credit',
            'amount_cents' => 1000,
            'currency' => 'USD',
            'status' => 'available',
            'idempotency_key' => "promotional_award_{$awardId}",
        ]);

        // 2. Verify notification action_url points to /tickets#wallet
        Notification::assertSentTo(
            $recipient,
            PromotionalAwardGrantedNotification::class,
            function (PromotionalAwardGrantedNotification $notif) use ($recipient, $awardId) {
                $payload = $notif->toArray($recipient);
                return $notif->award->id === $awardId
                    && $payload['action_url'] === '/tickets#wallet'
                    && $payload['entity_type'] === 'promotional_award';
            }
        );
    }

    public function test_pre_existing_promotional_cash_award_is_retroactively_and_idempotently_synced_on_tickets_and_affiliate_endpoints(): void
    {
        $admin = User::factory()->create(['status' => 'active']);
        $learner = User::factory()->create(['status' => 'active']);

        // Simulate a pre-existing promotional cash award created before the ledger hook existed
        $award = PromotionalAward::create([
            'recipient_user_id' => $learner->id,
            'draw_id' => null,
            'award_title' => 'you won',
            'award_details' => 'no descripton',
            'valuation_usd_cents' => 1000,
            'awarded_by_admin_id' => $admin->id,
            'reason' => 'Retroactive sync test',
        ]);

        $this->assertSame(
            0,
            AffiliateLedgerEntry::where('user_id', $learner->id)->count()
        );

        // Call GET /api/v1/tickets (First time -> syncs the $10.00 prize)
        $ticketsRes = $this->actingAs($learner, 'sanctum')->getJson('/api/v1/tickets');
        $ticketsRes->assertStatus(200)
            ->assertJsonPath('data.wallet.available_cents', 1000)
            ->assertJsonPath('data.wallet.available_formatted', '$10.00')
            ->assertJsonPath('data.wallet.lifetime_earned_cents', 1000)
            ->assertJsonPath('data.wallet.minimum_payout_cents', 100)
            ->assertJsonPath('data.wallet.promotional_awards.0.id', (string) $award->id)
            ->assertJsonPath('data.wallet.promotional_awards.0.award_title', 'you won');

        // Call GET /api/v1/tickets and GET /api/v1/affiliate/dashboard again -> idempotent (no duplicate credits)
        $this->actingAs($learner, 'sanctum')->getJson('/api/v1/tickets')->assertStatus(200);
        $dashRes = $this->actingAs($learner, 'sanctum')->getJson('/api/v1/affiliate/dashboard');
        $dashRes->assertStatus(200)
            ->assertJsonPath('data.kpis.unpaid_available_cents', 1000)
            ->assertJsonPath('data.kpis.total_earned_cents', 1000)
            ->assertJsonPath('data.commission_policy.minimum_payout_cents', 100);

        $this->assertSame(
            1,
            AffiliateLedgerEntry::where('user_id', $learner->id)
                ->where('entry_type', 'promotional_award_credit')
                ->count()
        );
    }

    public function test_learner_with_10_dollar_cash_prize_can_request_withdrawal_and_notify_admins(): void
    {
        Notification::fake();

        $ownerAdmin = User::factory()->create([
            'status' => 'active',
            'email' => User::PROTECTED_OWNER_EMAIL,
        ]);
        $financeAdmin = User::factory()->create(['status' => 'active']);
        $financeAdmin->grantCapability(AdminCapabilities::SETTLE_AFFILIATE_PAYOUT, null, 'bootstrap');

        // Configure standard $15.00 (1500 cents) affiliate threshold
        $settingsAdmin = User::factory()->create(['status' => 'active']);
        $settingsAdmin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');
        app(PlatformSettingsService::class)->set('affiliate.payout_min_cents', 1500, $settingsAdmin);

        $winner = User::factory()->create([
            'status' => 'active',
            'display_name' => 'Muaz Winner',
            'email' => 'winner@knzin.com',
        ]);

        // Pre-existing $10.00 promotional award
        PromotionalAward::create([
            'recipient_user_id' => $winner->id,
            'draw_id' => null,
            'award_title' => 'you won',
            'award_details' => 'no descripton',
            'valuation_usd_cents' => 1000,
            'awarded_by_admin_id' => $ownerAdmin->id,
            'reason' => 'Prize grant',
        ]);

        // Learner requests $10.00 withdrawal via Stripe / Admin coordination
        $payoutRes = $this->actingAs($winner, 'sanctum')->postJson('/api/v1/affiliate/payouts/request', [
            'amount_cents' => 1000,
            'payout_method' => 'stripe',
            'recipient_details' => [
                'account_name' => 'Muaz Al-Dalil',
                'phone_number' => '+9647701234567',
                'account_identifier' => 'winner@knzin.com',
                'governorate' => 'Baghdad',
                'notes' => 'Please send via Stripe or coordinate by phone',
            ],
        ]);

        $payoutRes->assertStatus(201)
            ->assertJsonPath('data.amount_cents', 1000)
            ->assertJsonPath('data.payout_method', 'stripe')
            ->assertJsonPath('data.status', 'requested')
            ->assertJsonPath('data.remaining_available_cents', 0);

        // Verify both protected owner admin and finance admin received in-app + email notification pointing to /admin/payouts
        foreach ([$ownerAdmin, $financeAdmin] as $adminRecipient) {
            Notification::assertSentTo(
                $adminRecipient,
                AffiliatePayoutStatusNotification::class,
                function (AffiliatePayoutStatusNotification $notif) use ($adminRecipient) {
                    $payload = $notif->toArray($adminRecipient);
                    return $notif->eventType === 'requested_admin'
                        && $payload['action_url'] === '/admin/payouts'
                        && ($payload['metadata']['contact_identifier'] ?? null) === 'winner@knzin.com';
                }
            );
        }
    }

    public function test_pure_sales_commission_user_still_requires_15_dollar_minimum_threshold(): void
    {
        $settingsAdmin = User::factory()->create(['status' => 'active']);
        $settingsAdmin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');
        app(PlatformSettingsService::class)->set('affiliate.payout_min_cents', 1500, $settingsAdmin);

        $affiliate = User::factory()->create(['status' => 'active']);
        AffiliateLedgerEntry::create([
            'user_id' => $affiliate->id,
            'entry_type' => 'sales_commission',
            'amount_cents' => 1000,
            'currency' => 'USD',
            'status' => 'available',
            'idempotency_key' => 'pure_comm_10_usd',
        ]);

        $response = $this->actingAs($affiliate, 'sanctum')->postJson('/api/v1/affiliate/payouts/request', [
            'amount_cents' => 1000,
            'payout_method' => 'zain_cash',
            'recipient_details' => [
                'account_name' => 'Pure Affiliate',
                'phone_number' => '07701234567',
            ],
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('code', 'ERR_PAYOUT_THRESHOLD_UNMET')
            ->assertJsonPath('data.minimum_threshold_cents', 1500);
    }
}

<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\ApprovalRecord;
use App\Models\Draw;
use App\Models\DrawWinner;
use App\Models\Prize;
use App\Models\Ticket;
use App\Models\User;
use App\Models\WinnerPrizeClaim;
use App\Support\AdminCapabilities;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class WinnerClaimsAndAutomatedDrawTest extends TestCase
{
    use RefreshDatabase;

    public function test_automated_draw_executes_notifies_winner_and_rolls_over_window(): void
    {
        $admin = User::factory()->create([
            'status' => 'active',
            'preferred_locale' => 'ar',
        ]);
        $admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS);
        $admin->grantCapability(AdminCapabilities::ISSUE_KYC_APPROVAL);

        $learner = User::factory()->create([
            'display_name' => 'أحمد محمد',
            'status' => 'active',
            'preferred_locale' => 'ar',
        ]);

        Ticket::create([
            'user_id' => $learner->id,
            'serial_number' => '#KNZ-AUTO-7777',
            'source_type' => 'course_purchase',
            'status' => 'active',
            'issued_at' => now()->subDay(),
        ]);

        $draw = Draw::create([
            'tier' => 'daily',
            'execution_type' => 'automated_electronic',
            'title_ar' => 'السحب اليومي النقدي',
            'title_en' => 'Daily Cash Draw',
            'status' => 'active',
            'is_published' => true,
            'published_at' => now()->subDay(),
            'published_by_user_id' => $admin->id,
            'starts_at' => now()->subDay(),
            'ends_at' => now()->subMinute(),
            'total_eligible_tickets' => 1,
        ]);

        Prize::create([
            'draw_id' => $draw->id,
            'title_ar' => 'جائزة يومية $500',
            'title_en' => 'Daily Prize $500',
            'description_ar' => 'جائزة نقدية فورية',
            'description_en' => 'Instant cash prize',
            'category' => 'cash',
            'valuation_usd_cents' => 50000,
            'display_iqd_label' => '$500',
            'image_url' => '/images/prize-cash.png',
        ]);

        // Run the scheduled Artisan command for expired automated_electronic draws
        $this->artisan('draws:execute-automated')
            ->assertExitCode(0);

        // Verify source draw concluded without auto-rollover and entered the 5-minute disappearance window
        $draw->refresh();
        $this->assertNotNull($draw->seed_revealed_at);
        $this->assertSame('completed', $draw->computeEffectiveStatus());

        // Within 5 minutes (at +4 minutes), the concluded card remains visible in /api/v1/draws/active
        $this->travel(4)->minutes();
        $activeWithin5m = collect($this->getJson('/api/v1/draws/active')->json('data.draws'))
            ->firstWhere('id', $draw->id);
        $this->assertNotNull($activeWithin5m);
        $this->assertSame('completed', $activeWithin5m['status']);
        $this->assertNotEmpty($activeWithin5m['disappears_at']);

        // After 5 minutes (at +6 minutes total), the targeted draw card disappears from /api/v1/draws/active
        $this->travel(2)->minutes();
        $activeAfter5m = collect($this->getJson('/api/v1/draws/active')->json('data.draws'))
            ->firstWhere('id', $draw->id);
        $this->assertNull($activeAfter5m);
        $this->travelBack();

        // Verify a completed draw winner exists with the learner's ticket
        $winner = DrawWinner::where('winning_ticket_serial', '#KNZ-AUTO-7777')
            ->whereHas('draw', fn ($q) => $q->where('status', 'completed'))
            ->first();

        $this->assertNotNull($winner);

        // Verify the learner received-exactly 1 WinnerKycNotification pointing to /account/kyc
        $notifications = $learner->notifications()->get();
        $this->assertCount(1, $notifications);
        $notifData = $notifications->first()->data;
        $this->assertSame('transactional', $notifData['category'] ?? null);
        $this->assertSame('winner', $notifData['entity_type'] ?? null);
        $this->assertSame('/account/kyc', $notifData['action_url'] ?? null);
        $this->assertSame('#KNZ-AUTO-7777', $notifData['metadata']['winning_ticket_serial'] ?? null);
    }

    public function test_live_and_automated_draws_notify_winner_and_ticket_holders_respecting_email_toggle_and_5m_disappearance(): void
    {
        $admin = User::factory()->create([
            'status' => 'active',
            'auth_provider' => 'google',
            'email_verified_at' => now(),
        ]);
        $admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS);

        // Winner user with default preferences (both in-app and email enabled by default)
        $winnerUser = User::factory()->create([
            'display_name' => 'خالد الفائز',
            'status' => 'active',
        ]);
        Ticket::create([
            'user_id' => $winnerUser->id,
            'serial_number' => '#KNZ-26-WINR-1111',
            'source_type' => 'course_bundle',
            'status' => 'active',
            'issued_at' => now()->subDay(),
        ]);

        // Ticket holder with email toggled OFF (in-app stays ON)
        $emailOffUser = User::factory()->create([
            'display_name' => 'مشارك بدون إيميل',
            'status' => 'active',
        ]);
        \App\Models\NotificationPreference::create([
            'user_id' => $emailOffUser->id,
            'prize_draw_promotions' => true,
            'prize_draw_promotions_in_app' => true,
            'prize_draw_promotions_email' => false,
        ]);
        Ticket::create([
            'user_id' => $emailOffUser->id,
            'serial_number' => '#KNZ-26-PART-2222',
            'source_type' => 'course_part',
            'status' => 'active',
            'issued_at' => now()->subDay(),
        ]);

        $hourlyDraw = Draw::create([
            'tier' => 'hourly',
            'execution_type' => 'live_broadcast',
            'title_ar' => 'السحب الساعي المباشر',
            'title_en' => 'Hourly Live Draw',
            'status' => 'active',
            'is_published' => true,
            'published_at' => now()->subHour(),
            'published_by_user_id' => $admin->id,
            'starts_at' => now()->subHour(),
            'ends_at' => now()->addMinutes(30),
            'total_eligible_tickets' => 2,
        ]);
        Prize::create([
            'draw_id' => $hourlyDraw->id,
            'title_ar' => '$100 كاش',
            'title_en' => '$100 Cash',
            'category' => 'cash',
            'valuation_usd_cents' => 10000,
            'display_iqd_label' => '$100 USD',
            'image_url' => '/images/prizes/iphone16.svg',
        ]);

        // 1. Refreshing /api/v1/draws/active returns identical ends_at without resetting the timer
        $firstFetch = collect($this->getJson('/api/v1/draws/active')->json('data.draws'))->firstWhere('id', $hourlyDraw->id);
        $secondFetch = collect($this->getJson('/api/v1/draws/active')->json('data.draws'))->firstWhere('id', $hourlyDraw->id);
        $this->assertSame($firstFetch['ends_at'], $secondFetch['ends_at']);

        // 2. Admin executes live draw on the Moving Belt
        \Illuminate\Support\Facades\Notification::fake();
        Sanctum::actingAs($admin);

        $this->postJson("/api/v1/admin/draws/{$hourlyDraw->id}/execute-live", [
            'winning_ticket_serial' => '#KNZ-26-WINR-1111',
            'selection_mode' => 'targeted',
        ])->assertStatus(200);

        // Winner receives WinnerKycNotification on BOTH database & mail (default ON)
        \Illuminate\Support\Facades\Notification::assertSentTo(
            $winnerUser,
            \App\Notifications\WinnerKycNotification::class,
            function (\App\Notifications\WinnerKycNotification $n, array $channels) {
                return in_array('database', $channels, true) && in_array('mail', $channels, true);
            }
        );

        // Non-winning ticket holder with email toggled OFF receives DrawConcludedNotification ONLY on 'database' (NOT 'mail')
        \Illuminate\Support\Facades\Notification::assertSentTo(
            $emailOffUser,
            \App\Notifications\DrawConcludedNotification::class,
            function (\App\Notifications\DrawConcludedNotification $n, array $channels) {
                return in_array('database', $channels, true) && !in_array('mail', $channels, true);
            }
        );

        // 3. Targeted hourly draw card remains visible for 5 minutes and disappears after 5 minutes
        $this->travel(4)->minutes();
        $visibleAt4m = collect($this->getJson('/api/v1/draws/active')->json('data.draws'))->firstWhere('id', $hourlyDraw->id);
        $this->assertNotNull($visibleAt4m);
        $this->assertSame('completed', $visibleAt4m['status']);

        $this->travel(2)->minutes();
        $hiddenAt6m = collect($this->getJson('/api/v1/draws/active')->json('data.draws'))->firstWhere('id', $hourlyDraw->id);
        $this->assertNull($hiddenAt6m);
        $this->travelBack();
    }

    public function test_winner_submits_claim_request_and_admin_responds_with_delivery_and_approval(): void
    {
        $admin = User::factory()->create([
            'display_name' => 'مسؤول الجوائز',
            'status' => 'active',
            'auth_provider' => 'google',
            'email_verified_at' => now(),
            'preferred_locale' => 'ar',
        ]);
        $admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS);
        $admin->grantCapability(AdminCapabilities::ISSUE_KYC_APPROVAL);

        $learner = User::factory()->create([
            'display_name' => 'سارة عبدالله',
            'status' => 'active',
            'preferred_locale' => 'ar',
        ]);

        Ticket::create([
            'user_id' => $learner->id,
            'serial_number' => '#KNZ-WIN-9001',
            'source_type' => 'course_purchase',
            'status' => 'active',
            'issued_at' => now()->subDays(2),
        ]);

        $draw = Draw::create([
            'tier' => 'weekly',
            'execution_type' => 'automated_electronic',
            'title_ar' => 'السحب الأسبوعي',
            'title_en' => 'Weekly Draw',
            'status' => 'completed',
            'is_published' => true,
            'published_at' => now()->subDays(2),
            'published_by_user_id' => $admin->id,
            'starts_at' => now()->subDays(3),
            'ends_at' => now()->subHour(),
            'total_eligible_tickets' => 10,
        ]);

        $prize = Prize::create([
            'draw_id' => $draw->id,
            'title_ar' => 'جائزة أسبوعية $1,000',
            'title_en' => 'Weekly Prize $1,000',
            'description_ar' => 'جائزة نقدية',
            'description_en' => 'Cash prize',
            'category' => 'cash',
            'valuation_usd_cents' => 100000,
            'display_iqd_label' => '$1,000',
            'image_url' => '/images/prize-cash.png',
        ]);

        $winner = DrawWinner::create([
            'draw_id' => $draw->id,
            'prize_id' => $prize->id,
            'winning_ticket_serial' => '#KNZ-WIN-9001',
            'selection_mode' => 'random_real',
            'winner_masked_name' => 'سا***',
            'winner_governorate' => 'SD',
            'prize_delivered' => false,
            'belt_spin_seconds' => 12,
            'drawn_at' => now()->subHour(),
        ]);

        // 1. Phone validation rejects letters in /api/v1/user/kyc-claims
        Sanctum::actingAs($learner);

        $invalidPhoneResp = $this->postJson('/api/v1/user/kyc-claims', [
            'full_name' => 'سارة عبدالله محمد',
            'national_id' => '119988776655',
            'governorate' => 'الخرطوم - السودان',
            'phone' => '+2499123ABC',
            'winning_ticket_serial' => '#KNZ-WIN-9001',
        ]);
        $invalidPhoneResp->assertStatus(422);

        // 2. Learner submits valid KYC & Prize Claim request
        $submitResp = $this->postJson('/api/v1/user/kyc-claims', [
            'full_name' => 'سارة عبدالله محمد',
            'national_id' => '119988776655',
            'governorate' => 'الخرطوم - السودان',
            'phone' => '+249912345678',
            'learner_notes' => 'متاحة عبر واتساب على نفس الرقم',
            'winning_ticket_serial' => '#KNZ-WIN-9001',
        ]);

        $submitResp->assertStatus(201)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.winning_ticket_serial', '#KNZ-WIN-9001')
            ->assertJsonPath('data.prize_valuation_usd', 1000);

        $claimId = (string) $submitResp->json('data.id');
        $claimNumber = (string) $submitResp->json('data.claim_number');
        $this->assertStringStartsWith('KNZ-CLM-', $claimNumber);

        // 3. Verify Admin received WinnerClaimSubmittedAdminNotification (category = admin_ops)
        $adminNotifs = $admin->notifications()->get();
        $this->assertCount(1, $adminNotifs);
        $adminNotifData = $adminNotifs->first()->data;
        $this->assertSame('admin_ops', $adminNotifData['category'] ?? null);
        $this->assertSame('winner_claim', $adminNotifData['entity_type'] ?? null);
        $this->assertSame("/admin/winner-claims?claim={$claimId}", $adminNotifData['action_url'] ?? null);

        // 4. Admin lists claims via GET /api/v1/admin/winner-claims
        Sanctum::actingAs($admin);

        $indexResp = $this->getJson('/api/v1/admin/winner-claims');
        $indexResp->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.summary.total', 1)
            ->assertJsonPath('data.summary.pending', 1)
            ->assertJsonPath('data.items.0.id', $claimId);

        // 5. Admin responds to the claim and marks status = delivered
        $respondResp = $this->postJson("/api/v1/admin/winner-claims/{$claimId}/respond", [
            'status' => 'delivered',
            'admin_response_message' => 'تم التحقق من بياناتك وتحويل جائزة $1,000 بنجاح عبر بنكك.',
            'payout_reference' => 'BNK-2026-998877',
            'admin_internal_notes' => 'تمت مطابقة الرقم الوطني مع المستند.',
        ]);

        $respondResp->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.status', 'delivered')
            ->assertJsonPath('data.payout_reference', 'BNK-2026-998877')
            ->assertJsonPath('data.admin_response_message', 'تم التحقق من بياناتك وتحويل جائزة $1,000 بنجاح عبر بنكك.');

        // 6. Verify DrawWinner.prize_delivered synced to true & ApprovalRecord created
        $this->assertTrue((bool) $winner->fresh()->prize_delivered);
        $this->assertTrue(
            ApprovalRecord::where('approval_type', 'kyc')
                ->where('subject_id', (string) $learner->id)
                ->where('status', 'approved')
                ->exists()
        );

        // 7. Verify Learner received WinnerClaimResponseNotification (category = transactional)
        $learnerNotifs = $learner->notifications()->get();
        $this->assertCount(1, $learnerNotifs);
        $learnerNotifData = $learnerNotifs->first()->data;
        $this->assertSame('transactional', $learnerNotifData['category'] ?? null);
        $this->assertSame('winner_claim_response', $learnerNotifData['entity_type'] ?? null);
        $this->assertStringContainsString('/account/kyc?serial=%23KNZ-WIN-9001', (string) ($learnerNotifData['action_url'] ?? ''));

        // 8. Learner fetches GET /api/v1/user/kyc-claims and sees the official admin response
        Sanctum::actingAs($learner);
        $learnerClaimsResp = $this->getJson('/api/v1/user/kyc-claims');
        $learnerClaimsResp->assertStatus(200)
            ->assertJsonPath('data.items.0.id', $claimId)
            ->assertJsonPath('data.items.0.status', 'delivered')
            ->assertJsonPath('data.items.0.payout_reference', 'BNK-2026-998877')
            ->assertJsonPath('data.items.0.admin_response_message', 'تم التحقق من بياناتك وتحويل جائزة $1,000 بنجاح عبر بنكك.');
    }
}

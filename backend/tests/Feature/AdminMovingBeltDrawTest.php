<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Draw;
use App\Models\Prize;
use App\Models\Ticket;
use App\Models\User;
use App\Support\AdminCapabilities;
use Database\Seeders\PromotionalDrawSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class AdminMovingBeltDrawTest extends TestCase
{
    use RefreshDatabase;

    private function createAdminWithSettingsCapability(): array
    {
        $admin = User::factory()->create([
            'status' => 'active',
            'auth_provider' => 'google',
            'email_verified_at' => now(),
        ]);

        $admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'test_bootstrap');
        $token = $admin->createToken('admin_test_token')->plainTextToken;

        return [$admin, ['Authorization' => "Bearer {$token}"]];
    }

    public function test_non_admin_and_unauthenticated_users_cannot_access_belt_pool_or_execute_live(): void
    {
        $this->seed(PromotionalDrawSeeder::class);
        $draw = Draw::where('status', 'active')->firstOrFail();

        // Unauthenticated (401)
        $this->getJson("/api/v1/admin/draws/{$draw->id}/belt-pool")->assertStatus(401);
        $this->postJson("/api/v1/admin/draws/{$draw->id}/execute-live")->assertStatus(401);

        // Regular learner without admin capabilities (403)
        $learner = User::factory()->create(['status' => 'active']);
        $learnerToken = $learner->createToken('learner_token')->plainTextToken;
        $learnerHeaders = ['Authorization' => "Bearer {$learnerToken}"];

        $this->withHeaders($learnerHeaders)->getJson("/api/v1/admin/draws/{$draw->id}/belt-pool")->assertStatus(403);
        $this->withHeaders($learnerHeaders)->postJson("/api/v1/admin/draws/{$draw->id}/execute-live")->assertStatus(403);
    }

    public function test_belt_pool_returns_84_strictly_unique_serials_with_winner_hidden_at_landing_index_64(): void
    {
        [, $headers] = $this->createAdminWithSettingsCapability();

        $learner = User::factory()->create(['status' => 'active']);
        for ($i = 1; $i <= 35; $i++) {
            Ticket::create([
                'id' => (string) Str::uuid(),
                'serial_number' => sprintf('#KNZ-REAL-%04d', $i),
                'user_id' => $learner->id,
                'source_type' => 'course_bundle',
                'status' => 'active',
            ]);
        }

        $targetSerial = '#KNZ-26-7K4M-9P2X';
        Ticket::create([
            'id' => (string) Str::uuid(),
            'serial_number' => $targetSerial,
            'user_id' => $learner->id,
            'source_type' => 'admin_reserve',
            'status' => 'active',
        ]);

        $draw = Draw::create([
            'id' => (string) Str::uuid(),
            'title_ar' => 'السحب الشهري الكبرى 100,000$',
            'title_en' => 'Monthly $100,000 Grand Draw',
            'tier' => 'monthly',
            'execution_type' => 'live_broadcast',
            'status' => 'active',
            'is_published' => true,
            'starts_at' => now()->subDays(5),
            'ends_at' => now()->addDays(10),
            'total_eligible_tickets' => 120000,
        ]);

        Prize::create([
            'id' => (string) Str::uuid(),
            'draw_id' => $draw->id,
            'title_ar' => 'جائزة 100,000$ نقداً',
            'title_en' => '$100,000 Cash Prize',
            'category' => 'cash',
            'valuation_usd_cents' => 10000000,
            'display_iqd_label' => '$100,000 USD',
            'image_url' => '/images/prizes/cash-monthly.webp',
        ]);

        // Pre-configure winner in Admin Dashboard (/admin/draws/{id}/winner)
        $this->withHeaders($headers)->patchJson("/api/v1/admin/draws/{$draw->id}/winner", [
            'selection_mode' => 'targeted',
            'target_ticket_serial' => $targetSerial,
            'winner_masked_name' => 'أح*** ال***',
            'winner_governorate' => 'الخرطوم',
        ])->assertStatus(200);

        // Ensure public /api/v1/draws/active does NOT leak pointer_target_serial before draw is concluded
        $publicActive = $this->getJson('/api/v1/draws/active')->assertStatus(200);
        $publicMatched = collect($publicActive->json('data.draws'))->firstWhere('id', $draw->id);
        $this->assertNotNull($publicMatched);
        $this->assertNull($publicMatched['track_config']['pointer_target_serial']);

        // Fetch belt pool as Admin
        $poolRes = $this->withHeaders($headers)
            ->getJson("/api/v1/admin/draws/{$draw->id}/belt-pool")
            ->assertStatus(200);

        $beltTickets = $poolRes->json('data.belt_tickets');
        $landingIndex = $poolRes->json('data.landing_index');

        $this->assertCount(84, $beltTickets);
        $this->assertSame(64, $landingIndex);

        // 100% unique serials across all 84 cards
        $this->assertCount(84, array_unique($beltTickets), 'All 84 belt tickets must be 100% unique with zero duplicates.');

        // Winning ticket is placed exclusively at index 64 (never at start 0..15, center 3..8, or end 75..83)
        $this->assertSame($targetSerial, $beltTickets[64]);
        $winnerIndices = array_keys($beltTickets, $targetSerial, true);
        $this->assertSame([64], $winnerIndices);

        // Includes real DB tickets from `tickets` table
        $this->assertContains('#KNZ-REAL-0001', $beltTickets);
        $this->assertSame('SD', $poolRes->json('data.winner.country_code'));
    }

    public function test_execute_live_publishes_winner_to_number_one_in_concluded_draws_while_preserving_active_tier_draws(): void
    {
        $this->seed(PromotionalDrawSeeder::class);
        [, $headers] = $this->createAdminWithSettingsCapability();

        $activeDaily = Draw::with('prize')
            ->where('status', 'active')
            ->where('tier', 'daily')
            ->firstOrFail();

        $targetSerial = '#KNZ-LIVE-9999';
        $this->withHeaders($headers)->patchJson("/api/v1/admin/draws/{$activeDaily->id}/winner", [
            'selection_mode' => 'targeted',
            'target_ticket_serial' => $targetSerial,
            'winner_masked_name' => 'م*** د***',
            'winner_governorate' => 'السودان',
        ])->assertStatus(200);

        // Execute live draw from the Moving Belt Studio
        $execRes = $this->withHeaders($headers)
            ->postJson("/api/v1/admin/draws/{$activeDaily->id}/execute-live")
            ->assertStatus(200);

        $this->assertSame($targetSerial, $execRes->json('data.concluded_draw.winner.winning_ticket_serial'));
        $this->assertSame('SD', $execRes->json('data.concluded_draw.winner.country_code'));

        // Verify winner is immediately #1 (index 0) in public Last 10 Cash Draw Winners (/api/v1/draws/concluded)
        $concludedRes = $this->getJson('/api/v1/draws/concluded')->assertStatus(200);
        $concludedDraws = $concludedRes->json('data.draws');
        $this->assertNotEmpty($concludedDraws);
        $this->assertSame($targetSerial, $concludedDraws[0]['winner']['winning_ticket_serial']);
        $this->assertSame('م*** د***', $concludedDraws[0]['winner']['masked_name']);
        $this->assertSame('SD', $concludedDraws[0]['winner']['country_code']);

        // Verify re-spinning (Spin Again for a video re-take) is idempotent and does not duplicate the concluded row
        $countBefore = count($concludedDraws);
        $this->withHeaders($headers)
            ->postJson("/api/v1/admin/draws/{$activeDaily->id}/execute-live")
            ->assertStatus(200);
        $concludedAfterRetake = $this->getJson('/api/v1/draws/concluded')->json('data.draws');
        $this->assertCount($countBefore, $concludedAfterRetake);
        $this->assertSame($targetSerial, $concludedAfterRetake[0]['winner']['winning_ticket_serial']);

        // Verify the active Daily draw remains active in /api/v1/draws/active
        $activeAfter = $this->getJson('/api/v1/draws/active')->json('data.draws');
        $stillActiveDaily = collect($activeAfter)->firstWhere('id', $activeDaily->id);
        $this->assertNotNull($stillActiveDaily, 'Active daily draw must remain in /api/v1/draws/active after live execution.');
    }

    public function test_admin_draw_routes_resolve_tier_aliases_such_as_draw_daily_active(): void
    {
        $this->seed(PromotionalDrawSeeder::class);
        [, $headers] = $this->createAdminWithSettingsCapability();

        $dailyRes = $this->withHeaders($headers)
            ->getJson('/api/v1/admin/draws/draw-daily-active')
            ->assertStatus(200);
        $this->assertSame('daily', $dailyRes->json('data.tier'));

        $weeklyRes = $this->withHeaders($headers)
            ->getJson('/api/v1/admin/draws/draw-weekly-active')
            ->assertStatus(200);
        $this->assertSame('weekly', $weeklyRes->json('data.tier'));

        $monthlyRes = $this->withHeaders($headers)
            ->getJson('/api/v1/admin/draws/draw-monthly-grand')
            ->assertStatus(200);
        $this->assertSame('monthly', $monthlyRes->json('data.tier'));

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/draws/draw-daily-active/belt-pool')
            ->assertStatus(200)
            ->assertJsonPath('data.tier', 'daily');

        $hourlyRes = $this->withHeaders($headers)
            ->getJson('/api/v1/admin/draws/draw-hourly-active')
            ->assertStatus(200);
        $this->assertSame('hourly', $hourlyRes->json('data.tier'));
    }

    public function test_belt_pool_get_is_side_effect_free_and_persists_belt_spin_seconds_on_patch(): void
    {
        [, $headers] = $this->createAdminWithSettingsCapability();

        $draw = Draw::create([
            'id' => (string) Str::uuid(),
            'title_ar' => 'سحب تجريبي بدون فائز مسبق',
            'title_en' => 'Test Draw Without Preassigned Winner',
            'tier' => 'hourly',
            'execution_type' => 'automated_electronic',
            'status' => 'active',
            'is_published' => true,
            'starts_at' => now()->subMinutes(15),
            'ends_at' => now()->addMinutes(45),
            'total_eligible_tickets' => 100,
        ]);

        Prize::create([
            'id' => (string) Str::uuid(),
            'draw_id' => $draw->id,
            'title_ar' => 'جائزة 100$ نقداً',
            'title_en' => '$100 Cash Prize',
            'category' => 'cash',
            'valuation_usd_cents' => 10000,
            'display_iqd_label' => '$100 USD',
            'image_url' => '/images/prizes/iphone16.svg',
        ]);

        // 1. GET /belt-pool must NOT create a DrawWinner row in the DB
        $this->assertSame(0, \App\Models\DrawWinner::where('draw_id', $draw->id)->count());

        $poolRes = $this->withHeaders($headers)
            ->getJson("/api/v1/admin/draws/{$draw->id}/belt-pool")
            ->assertStatus(200);

        $this->assertSame(0, \App\Models\DrawWinner::where('draw_id', $draw->id)->count(), 'GET /belt-pool must be strictly side-effect-free.');
        $this->assertCount(84, $poolRes->json('data.belt_tickets'));
        $this->assertSame(12, $poolRes->json('data.winner.belt_spin_seconds'));

        // 2. PATCH /winner with belt_spin_seconds persists and validates range 3..120
        $this->withHeaders($headers)->patchJson("/api/v1/admin/draws/{$draw->id}/winner", [
            'selection_mode' => 'targeted',
            'target_ticket_serial' => '#KNZ-ADM-0100',
            'belt_spin_seconds' => 2,
        ])->assertStatus(422);

        $this->withHeaders($headers)->patchJson("/api/v1/admin/draws/{$draw->id}/winner", [
            'selection_mode' => 'targeted',
            'target_ticket_serial' => '#KNZ-ADM-0100',
            'belt_spin_seconds' => 18,
        ])->assertStatus(200)
          ->assertJsonPath('data.belt_spin_seconds', 18);

        $this->withHeaders($headers)
            ->getJson("/api/v1/admin/draws/{$draw->id}")
            ->assertStatus(200)
            ->assertJsonPath('data.winner.belt_spin_seconds', 18);

        $poolAfterPatch = $this->withHeaders($headers)
            ->getJson("/api/v1/admin/draws/{$draw->id}/belt-pool")
            ->assertStatus(200);
        $this->assertSame(18, $poolAfterPatch->json('data.winner.belt_spin_seconds'));
    }

    public function test_admin_can_update_starts_at_and_ends_at_on_active_and_locked_draws_even_with_winner(): void
    {
        $this->seed(PromotionalDrawSeeder::class);
        [, $headers] = $this->createAdminWithSettingsCapability();

        $activeDaily = Draw::where('status', 'active')->where('tier', 'daily')->firstOrFail();

        // Assign a pre-selected winner on the active draw
        $this->withHeaders($headers)->patchJson("/api/v1/admin/draws/{$activeDaily->id}/winner", [
            'selection_mode' => 'targeted',
            'target_ticket_serial' => '#KNZ-ADM-0055',
            'belt_spin_seconds' => 15,
        ])->assertStatus(200);

        // Updating starts_at and ends_at on an active draw with a pre-assigned winner must succeed (200 OK)
        $newStartsAt = now()->subHours(2)->toIso8601String();
        $newEndsAt = now()->addHours(12)->toIso8601String();

        $this->withHeaders($headers)->patchJson("/api/v1/admin/draws/{$activeDaily->id}", [
            'starts_at' => $newStartsAt,
            'ends_at' => $newEndsAt,
        ])->assertStatus(200);

        // Completed draw must still reject schedule mutations (422 ProtectedFieldException)
        $completedDraw = Draw::where('status', 'completed')->firstOrFail();
        $this->withHeaders($headers)->patchJson("/api/v1/admin/draws/{$completedDraw->id}", [
            'ends_at' => now()->addDays(5)->toIso8601String(),
        ])->assertStatus(422);
    }

    public function test_public_active_draws_returns_all_four_tiers_and_activity_feed_includes_winners_and_courses(): void
    {
        $this->seed(\Database\Seeders\CourseCatalogSeeder::class);
        $this->seed(PromotionalDrawSeeder::class);

        $activeRes = $this->getJson('/api/v1/draws/active')->assertStatus(200);
        $tiers = collect($activeRes->json('data.draws'))->pluck('tier')->all();

        $this->assertContains('monthly', $tiers);
        $this->assertContains('weekly', $tiers);
        $this->assertContains('daily', $tiers);
        $this->assertContains('hourly', $tiers);

        $activityRes = $this->getJson('/api/v1/activity/recent')->assertStatus(200);
        $events = collect($activityRes->json('data.events'));
        $this->assertNotEmpty($events);

        foreach ($events as $event) {
            $this->assertMatchesRegularExpression('/^evt_(ord|drw|blt)_[a-f0-9]{12}$/', $event['id']);
        }

        // Verify concluded draw winners appear in the activity feed
        $winnerEvents = $events->filter(fn ($e) => str_contains($e['text_en'], 'won ') && str_contains($e['text_en'], '#KNZ-'));
        $this->assertNotEmpty($winnerEvents, 'Activity feed must include real concluded DrawWinner records from DB.');
    }

    public function test_saving_winner_on_active_draw_and_spinning_multiple_tickets_publishes_to_last_10_winners(): void
    {
        [, $headers] = $this->createAdminWithSettingsCapability();

        $draw = Draw::create([
            'id' => (string) Str::uuid(),
            'title_ar' => 'سحب نشط مباشر',
            'title_en' => 'Active Live Draw',
            'tier' => 'daily',
            'execution_type' => 'live_broadcast',
            'status' => 'active',
            'is_published' => true,
            'starts_at' => now()->subHour(),
            'ends_at' => now()->addHours(10),
            'total_eligible_tickets' => 500,
        ]);

        Prize::create([
            'id' => (string) Str::uuid(),
            'draw_id' => $draw->id,
            'title_ar' => '$6,000 كاش',
            'title_en' => '$6,000 Cash',
            'category' => 'cash',
            'valuation_usd_cents' => 600000,
            'display_iqd_label' => '$6,000 USD',
            'image_url' => '/images/prizes/cash-daily.webp',
        ]);

        // 1. Pre-selecting a winner on an active draw MUST NOT leak to Last 10 Winners (/draws/concluded) or News Belt (/activity/recent) until the draw finishes
        $this->withHeaders($headers)->patchJson("/api/v1/admin/draws/{$draw->id}/winner", [
            'selection_mode' => 'targeted',
            'target_ticket_serial' => '#KNZ-26-9P1V-4GXG',
            'winner_masked_name' => 'مصطفى ج***',
            'winner_governorate' => 'كركوك',
        ])->assertStatus(200);

        $concludedBeforeExecution = $this->getJson('/api/v1/draws/concluded')->assertStatus(200)->json('data.draws');
        $this->assertCount(0, $concludedBeforeExecution, 'Preselected winner on an active draw must remain hidden from Last 10 Winners before draw completion.');

        $activityBeforeExecution = collect($this->getJson('/api/v1/activity/recent')->assertStatus(200)->json('data.events'));
        $leakedInBelt = $activityBeforeExecution->first(fn ($e) => str_contains((string) ($e['text_en'] ?? ''), '#KNZ-26-9P1V-4GXG'));
        $this->assertNull($leakedInBelt, 'Preselected winner on an active draw must remain hidden from the Live News Belt before draw completion.');

        // 2. Executing the live draw publishes the preselected winner to Last 10 Winners (#1) and the Live News Belt
        $this->withHeaders($headers)->postJson("/api/v1/admin/draws/{$draw->id}/execute-live")->assertStatus(200);

        $concluded1 = $this->getJson('/api/v1/draws/concluded')->assertStatus(200)->json('data.draws');
        $this->assertCount(1, $concluded1);
        $this->assertSame('#KNZ-26-9P1V-4GXG', $concluded1[0]['winner']['winning_ticket_serial']);
        $this->assertSame('مصطفى ج***', $concluded1[0]['winner']['masked_name']);
        $this->assertSame('IQ', $concluded1[0]['winner']['country_code']);

        $activityAfterExecution = collect($this->getJson('/api/v1/activity/recent')->assertStatus(200)->json('data.events'));
        $publishedInBelt = $activityAfterExecution->first(fn ($e) => str_contains((string) ($e['text_en'] ?? ''), '#KNZ-26-9P1V-4GXG'));
        $this->assertNotNull($publishedInBelt, 'Completed draw winner must appear in the Live News Belt after execution.');

        // 3. Re-executing the SAME already-concluded draw with a different ticket serial MUST NOT overwrite its chosen winner or add a duplicate winner row
        $reexecRes = $this->withHeaders($headers)->postJson("/api/v1/admin/draws/{$draw->id}/execute-live", [
            'winning_ticket_serial' => '#KNZ-26-8M2K-3R9W',
            'winner_masked_name' => 'عمر س***',
            'winner_governorate' => 'الخرطوم',
            'selection_mode' => 'targeted',
            'tier' => 'hourly',
            'prize_valuation_usd' => 100,
        ])->assertStatus(200);
        $this->assertSame('#KNZ-26-9P1V-4GXG', $reexecRes->json('data.concluded_draw.winner.winning_ticket_serial'));

        $concludedAfterSameDrawRetry = $this->getJson('/api/v1/draws/concluded')->assertStatus(200)->json('data.draws');
        $this->assertCount(1, $concludedAfterSameDrawRetry, 'Re-executing the exact same concluded draw must never create a second winning ticket.');

        // 4. Executing a SEPARATE active draw (Hourly tier) adds its winning ticket at #1 while keeping the previous winner in Last 10 Winners
        $hourlyDraw = Draw::create([
            'id' => (string) Str::uuid(),
            'title_ar' => 'سحب ساعي مباشر',
            'title_en' => 'Hourly Live Draw',
            'tier' => 'hourly',
            'execution_type' => 'live_broadcast',
            'status' => 'active',
            'is_published' => true,
            'starts_at' => now()->subMinutes(15),
            'ends_at' => now()->addMinutes(45),
            'total_eligible_tickets' => 150,
        ]);
        Prize::create([
            'id' => (string) Str::uuid(),
            'draw_id' => $hourlyDraw->id,
            'title_ar' => '$100 كاش',
            'title_en' => '$100 Cash',
            'category' => 'cash',
            'valuation_usd_cents' => 10000,
            'display_iqd_label' => '$100 USD',
            'image_url' => '/images/prizes/cash-hourly.webp',
        ]);

        $this->withHeaders($headers)->postJson("/api/v1/admin/draws/{$hourlyDraw->id}/execute-live", [
            'winning_ticket_serial' => '#KNZ-26-8M2K-3R9W',
            'winner_masked_name' => 'عمر س***',
            'winner_governorate' => 'الخرطوم',
            'selection_mode' => 'targeted',
            'tier' => 'hourly',
            'prize_valuation_usd' => 100,
        ])->assertStatus(200);

        $concluded2 = $this->getJson('/api/v1/draws/concluded')->assertStatus(200)->json('data.draws');
        $this->assertCount(2, $concluded2);
        $serials = collect($concluded2)->pluck('winner.winning_ticket_serial')->all();
        $this->assertContains('#KNZ-26-8M2K-3R9W', $serials);
        $this->assertContains('#KNZ-26-9P1V-4GXG', $serials);
    }

    public function test_execute_live_settles_live_belt_cache_blocks_re_broadcast_and_excludes_concluded_draw_from_imminent_alerts(): void
    {
        \Illuminate\Support\Facades\Notification::fake();
        [, $headers] = $this->createAdminWithSettingsCapability();

        $draw = Draw::create([
            'id' => (string) Str::uuid(),
            'title_ar' => 'السحب الساعي المحدد',
            'title_en' => 'Targeted Hourly Draw',
            'tier' => 'hourly',
            'execution_type' => 'live_broadcast',
            'status' => 'active',
            'is_published' => true,
            'starts_at' => now()->subMinutes(10),
            'ends_at' => now()->addSeconds(30),
            'total_eligible_tickets' => 250,
        ]);

        Prize::create([
            'id' => (string) Str::uuid(),
            'draw_id' => $draw->id,
            'title_ar' => '$100 كاش',
            'title_en' => '$100 Cash',
            'category' => 'cash',
            'valuation_usd_cents' => 10000,
            'display_iqd_label' => '$100 USD',
            'image_url' => '/images/prizes/cash-hourly.webp',
        ]);

        // Preselect an explicit ticket even if pick_from_admin_reserve is passed true: explicit serial must win
        $chosenSerial = '#KNZ-26-LOCK-5555';
        $this->withHeaders($headers)->patchJson("/api/v1/admin/draws/{$draw->id}/winner", [
            'selection_mode' => 'targeted',
            'target_ticket_serial' => $chosenSerial,
            'pick_from_admin_reserve' => true,
            'winner_masked_name' => 'أحمد م***',
            'winner_governorate' => 'بغداد',
        ])->assertStatus(200)
            ->assertJsonPath('data.winning_ticket_serial', $chosenSerial);

        $spinId = 'spin-regression-hourly-001';

        // 1. Admin broadcasts start of spin
        $this->withHeaders($headers)->postJson('/api/v1/admin/draws/live-belt/broadcast', [
            'spin_id' => $spinId,
            'draw_id' => $draw->id,
            'tier' => 'hourly',
            'winning_ticket_serial' => $chosenSerial,
            'winner_masked_name' => 'أحمد م***',
            'winner_governorate' => 'بغداد',
            'prize_valuation_usd' => 100,
            'belt_spin_seconds' => 12,
        ])->assertStatus(200);

        // 2. Admin finishes spin -> execute-live MUST mark live_spin as 'settled' (never 'spinning') with same spin_id & full winner object
        $this->withHeaders($headers)->postJson("/api/v1/admin/draws/{$draw->id}/execute-live", [
            'spin_id' => $spinId,
            'winning_ticket_serial' => '#KNZ-26-FAKE-9999', // must be ignored in favor of the chosen preselected ticket
        ])->assertStatus(200)
            ->assertJsonPath('data.concluded_draw.winner.winning_ticket_serial', $chosenSerial);

        $liveBeltAfter = $this->getJson('/api/v1/draws/live-belt')->assertStatus(200);
        $liveBeltAfter
            ->assertJsonPath('data.imminent_draw', null)
            ->assertJsonPath('data.live_spin.status', 'settled')
            ->assertJsonPath('data.live_spin.spin_id', $spinId)
            ->assertJsonPath('data.live_spin.winner.winning_ticket_serial', $chosenSerial);
        $this->assertCount(84, $liveBeltAfter->json('data.live_spin.belt_tickets'));

        // 3. Re-broadcasting the same already-concluded draw must NOT put 'spinning' back into cache
        $this->withHeaders($headers)->postJson('/api/v1/admin/draws/live-belt/broadcast', [
            'draw_id' => $draw->id,
            'tier' => 'hourly',
            'winning_ticket_serial' => '#KNZ-26-FAKE-9999',
        ])->assertStatus(200)
            ->assertJsonPath('data.already_concluded', true)
            ->assertJsonPath('data.live_spin.status', 'settled');

        $this->getJson('/api/v1/draws/live-belt')
            ->assertStatus(200)
            ->assertJsonPath('data.live_spin.status', 'settled');

        // 4. Imminent draw alert evaluator must skip already-concluded draws even when ends_at is still 30s in the future
        \Illuminate\Support\Facades\Notification::fake();
        $this->artisan('notifications:evaluate-draw-alerts')->assertExitCode(0);
        \Illuminate\Support\Facades\Notification::assertNothingSent();
    }
}

<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Draw;
use App\Models\DrawWinner;
use App\Models\Prize;
use App\Services\Admin\DrawSeedService;
use Carbon\Carbon;
use Database\Seeders\DrawShowcaseSeeder;
use Database\Seeders\PromotionalDrawSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CanonicalFourDrawsSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_draw_showcase_seeder_creates_all_four_canonical_active_draws_with_complete_metadata(): void
    {
        $this->seed(DrawShowcaseSeeder::class);

        $draws = Draw::with('prize')->get()->keyBy('tier');
        $this->assertCount(4, $draws);
        $this->assertEqualsCanonicalizing(['monthly', 'weekly', 'daily', 'hourly'], $draws->keys()->all());

        $expected = [
            'monthly' => ['execution_type' => 'live_broadcast', 'cents' => 10000000, 'image' => '/images/prizes/cash-monthly.webp', 'broadcast' => true, 'tickets' => 120000],
            'weekly' => ['execution_type' => 'live_broadcast', 'cents' => 3000000, 'image' => '/images/prizes/cash-weekly.webp', 'broadcast' => true, 'tickets' => 18500],
            'daily' => ['execution_type' => 'automated_electronic', 'cents' => 600000, 'image' => '/images/prizes/cash-daily.webp', 'broadcast' => false, 'tickets' => 6400],
            'hourly' => ['execution_type' => 'automated_electronic', 'cents' => 10000, 'image' => '/images/prizes/cash-hourly.webp', 'broadcast' => false, 'tickets' => 420],
        ];

        $seedService = app(DrawSeedService::class);

        foreach ($expected as $tier => $cfg) {
            /** @var Draw $draw */
            $draw = $draws[$tier];
            $this->assertTrue((bool) $draw->is_published);
            $this->assertEquals('active', $draw->status);
            $this->assertEquals('active', $draw->computeEffectiveStatus());
            $this->assertEquals($cfg['execution_type'], $draw->execution_type);
            $this->assertNotEmpty($draw->title_ar);
            $this->assertNotEmpty($draw->title_en);
            $this->assertNotNull($draw->starts_at);
            $this->assertNotNull($draw->ends_at);
            $this->assertTrue($draw->ends_at->greaterThan($draw->starts_at));
            $this->assertTrue($draw->ends_at->greaterThan(Carbon::now('UTC')));
            $this->assertEquals($cfg['tickets'], $draw->total_eligible_tickets);

            if ($cfg['broadcast']) {
                $this->assertNotEmpty($draw->broadcast_url);
            } else {
                $this->assertNull($draw->broadcast_url);
            }

            // Cryptographic pre-commitment integrity + reveal verification
            $this->assertNotNull($draw->server_seed_hash);
            $this->assertEquals(64, strlen((string) $draw->server_seed_hash));
            $this->assertNotNull($draw->server_seed_encrypted);
            $this->assertNotNull($draw->seed_committed_at);
            $revealed = $seedService->reveal($draw);
            $this->assertTrue($seedService->verifyRevealedSeed($revealed, (string) $draw->server_seed_hash));

            // Complete Prize metadata + USD-only + zero IQD + local WebP asset
            $this->assertNotNull($draw->prize);
            $this->assertEquals('cash', $draw->prize->category);
            $this->assertEquals($cfg['cents'], $draw->prize->valuation_usd_cents);
            $this->assertEquals($cfg['image'], $draw->prize->image_url);
            $this->assertNotEmpty($draw->prize->title_ar);
            $this->assertNotEmpty($draw->prize->title_en);
            $this->assertNotEmpty($draw->prize->description_ar);
            $this->assertNotEmpty($draw->prize->description_en);
            $this->assertStringContainsString('USD', $draw->prize->display_iqd_label);
            $this->assertStringNotContainsString('IQD', $draw->prize->display_iqd_label);
            $this->assertStringNotContainsString('د.ع', $draw->prize->display_iqd_label);
            $this->assertStringNotContainsString('كَنزين', $draw->title_ar . ' ' . $draw->prize->description_ar);
        }
    }

    public function test_draw_showcase_seeder_is_idempotent_preserves_existing_active_and_hall_of_fame_and_repairs_legacy_images(): void
    {
        $now = Carbon::now('UTC');

        // Pre-existing active monthly draw with legacy broken image and no seed yet
        $existingMonthly = Draw::create([
            'tier' => 'monthly',
            'execution_type' => 'live_broadcast',
            'title_ar' => 'سحب شهري مخصص حالي',
            'title_en' => 'Existing Custom Monthly Draw',
            'status' => 'active',
            'is_published' => true,
            'published_at' => $now->copy()->subHours(2),
            'starts_at' => $now->copy()->subHours(2),
            'ends_at' => $now->copy()->addDays(10),
            'total_eligible_tickets' => 99999,
        ]);
        $existingMonthlyPrize = Prize::create([
            'draw_id' => $existingMonthly->id,
            'title_ar' => '$100,000 كاش',
            'title_en' => '$100,000 Cash',
            'category' => 'cash',
            'valuation_usd_cents' => 10000000,
            'display_iqd_label' => '$100,000 USD',
            'image_url' => '/images/prizes/iphone16.svg',
        ]);

        // Pre-existing concluded Hall-of-Fame winner
        $concluded = Draw::create([
            'tier' => 'daily',
            'execution_type' => 'automated_electronic',
            'title_ar' => 'سحب يومي سابق',
            'title_en' => 'Past Daily Draw',
            'status' => 'completed',
            'is_published' => true,
            'starts_at' => $now->copy()->subDays(2),
            'ends_at' => $now->copy()->subDay(),
            'total_eligible_tickets' => 500,
        ]);
        $concludedPrize = Prize::create([
            'draw_id' => $concluded->id,
            'title_ar' => '$6,000 كاش',
            'title_en' => '$6,000 Cash',
            'category' => 'cash',
            'valuation_usd_cents' => 600000,
            'display_iqd_label' => '$6,000 USD',
            'image_url' => '/images/prizes/iphone16.svg',
        ]);
        DrawWinner::create([
            'draw_id' => $concluded->id,
            'prize_id' => $concludedPrize->id,
            'winning_ticket_serial' => '#KNZ-26-7K4M-9P2X',
            'selection_mode' => 'random_real',
            'winner_masked_name' => 'أحمد م***',
            'winner_governorate' => '',
            'prize_delivered' => true,
            'drawn_at' => $now->copy()->subDay(),
        ]);

        // Run twice to prove idempotency
        DrawShowcaseSeeder::ensureFourCanonicalActiveDraws($now);
        $monthlyHashAfterFirstRun = $existingMonthly->fresh()->server_seed_hash;
        DrawShowcaseSeeder::ensureFourCanonicalActiveDraws($now);

        // Exactly 4 active draws + 1 preserved concluded draw = 5 total
        $this->assertEquals(4, Draw::where('status', '!=', 'completed')->count());
        $this->assertEquals(1, Draw::where('status', 'completed')->count());
        $this->assertEquals(1, DrawWinner::count());

        // Existing monthly draw kept its title, received seed once (immutable on 2nd run), and repaired broken image
        $freshMonthly = $existingMonthly->fresh(['prize']);
        $this->assertEquals('Existing Custom Monthly Draw', $freshMonthly->title_en);
        $this->assertNotNull($monthlyHashAfterFirstRun);
        $this->assertEquals($monthlyHashAfterFirstRun, $freshMonthly->server_seed_hash);
        $this->assertEquals('/images/prizes/cash-monthly.webp', $freshMonthly->prize->image_url);

        // Concluded Hall-of-Fame prize also repaired from broken iphone16.svg
        $this->assertEquals('/images/prizes/cash-daily.webp', $concludedPrize->fresh()->image_url);
        $this->assertEquals(0, Prize::where('image_url', '/images/prizes/iphone16.svg')->count());
    }

    public function test_public_active_draws_api_exposes_all_four_draws_in_ar_and_en_respecting_badge_contract(): void
    {
        $this->seed(PromotionalDrawSeeder::class);

        $arRes = $this->withHeader('X-Locale', 'ar')->getJson('/api/v1/draws/active');
        $enRes = $this->withHeader('X-Locale', 'en')->getJson('/api/v1/draws/active');

        $arRes->assertStatus(200);
        $enRes->assertStatus(200);

        $arDraws = collect($arRes->json('data.draws'))->keyBy('tier');
        $enDraws = collect($enRes->json('data.draws'))->keyBy('tier');

        $this->assertCount(4, $arDraws);
        $this->assertCount(4, $enDraws);

        // DEC-022: live_broadcast emits null badge_label; automated_electronic emits localized badge_label
        $this->assertNull($arDraws['monthly']['badge_label']);
        $this->assertNull($arDraws['weekly']['badge_label']);
        $this->assertEquals('سحب مضمون ومجدول رسمياً', $arDraws['daily']['badge_label']);
        $this->assertEquals('سحب مضمون ومجدول رسمياً', $arDraws['hourly']['badge_label']);

        $this->assertNull($enDraws['monthly']['badge_label']);
        $this->assertNull($enDraws['weekly']['badge_label']);
        $this->assertEquals('Officially Scheduled & Guaranteed', $enDraws['daily']['badge_label']);
        $this->assertEquals('Officially Scheduled & Guaranteed', $enDraws['hourly']['badge_label']);

        // Distinct bilingual titles & local WebP prize assets
        foreach (['monthly', 'weekly', 'daily', 'hourly'] as $tier) {
            $this->assertNotEquals($arDraws[$tier]['title'], $enDraws[$tier]['title']);
            $this->assertEquals("/images/prizes/cash-{$tier}.webp", $arDraws[$tier]['prize']['image_url']);
            $this->assertNotNull($arDraws[$tier]['server_seed_hash']);
        }
    }
}

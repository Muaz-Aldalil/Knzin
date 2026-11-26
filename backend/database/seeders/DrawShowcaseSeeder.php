<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Http\Controllers\DrawController;
use App\Models\Draw;
use App\Models\Prize;
use App\Services\Admin\DrawLifecycleService;
use App\Services\Admin\DrawSeedService;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Purpose: Single authoritative definition & idempotent creator for KNZiN's 4 canonical active draws
 *          (Monthly $100,000, Weekly $30,000, Daily $6,000, Hourly $100) with complete bilingual copy,
 *          KSA-aligned UTC schedules, cryptographic seed commitments, and bundled local prize images.
 * Reused In: DatabaseSeeder, PromotionalDrawSeeder, 2026_11_26_000001_ensure_four_canonical_active_draws migration.
 */
class DrawShowcaseSeeder extends Seeder
{
    /**
     * Canonical 4-tier active draw definitions (100% USD, zero country names, كنزين without tashkeel).
     *
     * @return array<string, array<string, mixed>>
     */
    public static function canonicalDraws(?Carbon $now = null): array
    {
        $base = ($now ? $now->copy() : Carbon::now('UTC'))->utc();

        return [
            'monthly' => [
                'id' => '33333333-3333-3333-3333-333333333333',
                'prize_id' => 'cccc3333-3333-3333-3333-333333333333',
                'tier' => 'monthly',
                'execution_type' => 'live_broadcast',
                'title_ar' => 'السحب الشهري الكبير — $100,000 كاش',
                'title_en' => 'Monthly Grand Draw — $100,000 Cash',
                'starts_at' => $base->copy()->subHour(),
                'ends_at' => $base->copy()->addDays(30),
                'broadcast_url' => 'https://youtube.com/live/knzin-grand-draw',
                'total_eligible_tickets' => 120000,
                'prize_title_ar' => '$100,000 جائزة نقدية كبرى لتمويل مشروعك الشخصي',
                'prize_title_en' => '$100,000 Grand Cash Prize to Fund Your Project',
                'prize_desc_ar' => 'جائزة نقدية كبرى بقيمة $100,000 USD تُسحب وتُسلّم للفائز عبر البث المباشر الرسمي لمنصة كنزين لتمويل مشروعك الشخصي.',
                'prize_desc_en' => 'Grand cash prize worth $100,000 USD drawn and delivered via the official KNZiN live broadcast to fund your personal venture.',
                'category' => 'cash',
                'valuation_usd_cents' => 10000000,
                'display_iqd_label' => '$100,000 USD',
                'image_url' => DrawLifecycleService::defaultImageUrlForTier('monthly'),
            ],
            'weekly' => [
                'id' => '22222222-2222-2222-2222-222222222221',
                'prize_id' => 'bbbb2222-2222-2222-2222-222222222221',
                'tier' => 'weekly',
                'execution_type' => 'live_broadcast',
                'title_ar' => 'السحب الأسبوعي المباشر — $30,000 كاش',
                'title_en' => 'Weekly Live Draw — $30,000 Cash',
                'starts_at' => $base->copy()->subHour(),
                'ends_at' => $base->copy()->addDays(7),
                'broadcast_url' => 'https://youtube.com/live/knzin-weekly-draw',
                'total_eligible_tickets' => 18500,
                'prize_title_ar' => '$30,000 جائزة نقدية أسبوعية مباشرة',
                'prize_title_en' => '$30,000 Weekly Live Cash Prize',
                'prize_desc_ar' => 'جائزة نقدية أسبوعية بقيمة $30,000 USD تُسحب عبر البث المباشر الرسمي كل أسبوع لجميع حاملي تذاكر كنزين الفعالة.',
                'prize_desc_en' => 'Weekly cash prize worth $30,000 USD drawn live every week for all active KNZiN ticket holders.',
                'category' => 'cash',
                'valuation_usd_cents' => 3000000,
                'display_iqd_label' => '$30,000 USD',
                'image_url' => DrawLifecycleService::defaultImageUrlForTier('weekly'),
            ],
            'daily' => [
                'id' => '22222222-2222-2222-2222-222222222222',
                'prize_id' => 'bbbb2222-2222-2222-2222-222222222222',
                'tier' => 'daily',
                'execution_type' => 'automated_electronic',
                'title_ar' => 'السحب اليومي النقدي — $6,000 كاش',
                'title_en' => 'Daily Cash Draw — $6,000 Cash',
                'starts_at' => $base->copy()->subHour(),
                'ends_at' => $base->copy()->addHours(24),
                'broadcast_url' => null,
                'total_eligible_tickets' => 6400,
                'prize_title_ar' => '$6,000 جائزة نقدية يومية فورية',
                'prize_title_en' => '$6,000 Instant Daily Cash Prize',
                'prize_desc_ar' => 'جائزة نقدية يومية بقيمة $6,000 USD تُسحب إلكترونياً بشكل مؤتمت وتُسلّم للفائز فور توثيق السحب.',
                'prize_desc_en' => 'Daily cash prize worth $6,000 USD drawn automatically and delivered to the winner immediately upon draw verification.',
                'category' => 'cash',
                'valuation_usd_cents' => 600000,
                'display_iqd_label' => '$6,000 USD',
                'image_url' => DrawLifecycleService::defaultImageUrlForTier('daily'),
            ],
            'hourly' => [
                'id' => '11111111-1111-1111-1111-111111111111',
                'prize_id' => 'aaaa1111-1111-1111-1111-111111111111',
                'tier' => 'hourly',
                'execution_type' => 'automated_electronic',
                'title_ar' => 'السحب الساعي السريع — $100 كاش',
                'title_en' => 'Hourly Express Draw — $100 Cash',
                'starts_at' => $base->copy()->subMinutes(5),
                'ends_at' => $base->copy()->addHour(),
                'broadcast_url' => null,
                'total_eligible_tickets' => 420,
                'prize_title_ar' => '$100 جائزة نقدية ساعية فورية',
                'prize_title_en' => '$100 Instant Hourly Cash Award',
                'prize_desc_ar' => 'جائزة نقدية فورية بقيمة $100 USD تُسحب إلكترونياً كل ساعة وتُسلّم للفائز فور توثيق السحب الساعي.',
                'prize_desc_en' => 'Instant cash award worth $100 USD drawn automatically every hour and delivered upon hourly draw verification.',
                'category' => 'cash',
                'valuation_usd_cents' => 10000,
                'display_iqd_label' => '$100 USD',
                'image_url' => DrawLifecycleService::defaultImageUrlForTier('hourly'),
            ],
        ];
    }

    /**
     * Idempotently ensure 4 active published draws (monthly, weekly, daily, hourly) exist
     * with complete metadata, prizes, bundled local images, and cryptographic seed commitments,
     * while preserving any existing active draws and all concluded Hall-of-Fame winners.
     *
     * @return array<string, Draw>
     */
    public static function ensureFourCanonicalActiveDraws(?Carbon $now = null): array
    {
        $base = ($now ? $now->copy() : Carbon::now('UTC'))->utc();
        $canonicalTiers = self::canonicalDraws($base);
        $seedService = app(DrawSeedService::class);
        $ensured = [];

        DB::transaction(function () use ($canonicalTiers, $base, $seedService, &$ensured): void {
            foreach ($canonicalTiers as $tier => $cfg) {
                $activeDraw = Draw::with('prize')
                    ->where('tier', $tier)
                    ->where('is_published', true)
                    ->where('status', '!=', 'completed')
                    ->whereNull('seed_revealed_at')
                    ->where('ends_at', '>', $base)
                    ->first();

                if ($activeDraw) {
                    if ($activeDraw->server_seed_hash === null) {
                        $commitment = $seedService->generateAndCommit($activeDraw);
                        $activeDraw->update([
                            'server_seed_hash' => $commitment['hash'],
                            'server_seed_encrypted' => $commitment['encrypted'],
                            'seed_committed_at' => $commitment['committed_at'],
                        ]);
                    }

                    if (!$activeDraw->prize) {
                        Prize::create([
                            'draw_id' => $activeDraw->id,
                            'title_ar' => $cfg['prize_title_ar'],
                            'title_en' => $cfg['prize_title_en'],
                            'description_ar' => $cfg['prize_desc_ar'],
                            'description_en' => $cfg['prize_desc_en'],
                            'category' => $cfg['category'],
                            'valuation_usd_cents' => $cfg['valuation_usd_cents'],
                            'display_iqd_label' => $cfg['display_iqd_label'],
                            'image_url' => $cfg['image_url'],
                        ]);
                    } elseif (
                        trim((string) $activeDraw->prize->image_url) === '' ||
                        trim((string) $activeDraw->prize->image_url) === '/images/prizes/iphone16.svg'
                    ) {
                        $activeDraw->prize->update([
                            'image_url' => $cfg['image_url'],
                        ]);
                    }

                    $ensured[$tier] = $activeDraw->fresh(['prize']);
                    continue;
                }

                $commitment = $seedService->generateAndCommit(new Draw());

                $draw = Draw::create([
                    'tier' => $cfg['tier'],
                    'execution_type' => $cfg['execution_type'],
                    'title_ar' => $cfg['title_ar'],
                    'title_en' => $cfg['title_en'],
                    'status' => 'active',
                    'is_published' => true,
                    'published_at' => $cfg['starts_at'],
                    'starts_at' => $cfg['starts_at'],
                    'ends_at' => $cfg['ends_at'],
                    'broadcast_url' => $cfg['broadcast_url'],
                    'total_eligible_tickets' => $cfg['total_eligible_tickets'],
                    'server_seed_hash' => $commitment['hash'],
                    'server_seed_encrypted' => $commitment['encrypted'],
                    'seed_committed_at' => $commitment['committed_at'],
                ]);

                Prize::create([
                    'draw_id' => $draw->id,
                    'title_ar' => $cfg['prize_title_ar'],
                    'title_en' => $cfg['prize_title_en'],
                    'description_ar' => $cfg['prize_desc_ar'],
                    'description_en' => $cfg['prize_desc_en'],
                    'category' => $cfg['category'],
                    'valuation_usd_cents' => $cfg['valuation_usd_cents'],
                    'display_iqd_label' => $cfg['display_iqd_label'],
                    'image_url' => $cfg['image_url'],
                ]);

                $ensured[$tier] = $draw->fresh(['prize']);
            }

            // Repair any legacy prizes still pointing to missing /images/prizes/iphone16.svg
            Prize::with('draw')
                ->where('image_url', '/images/prizes/iphone16.svg')
                ->get()
                ->each(function (Prize $prize): void {
                    $prize->update([
                        'image_url' => DrawLifecycleService::defaultImageUrlForTier($prize->draw?->tier),
                    ]);
                });
        });

        try {
            DrawController::flushPublicDrawCaches();
        } catch (\Throwable) {
            // Safe no-op during early CLI bootstrap/migrations
        }

        return $ensured;
    }

    /**
     * Run the database seeder.
     */
    public function run(): void
    {
        self::ensureFourCanonicalActiveDraws();
    }
}

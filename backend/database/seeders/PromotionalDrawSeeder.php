<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Draw;
use App\Models\DrawWinner;
use App\Models\Prize;
use App\Services\Admin\DrawLifecycleService;
use App\Services\Admin\DrawSeedService;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class PromotionalDrawSeeder extends Seeder
{
    /**
     * Run the promotional draws seeder with deterministic idempotent USD cash-only records
     * (4 canonical active draws + 10 concluded Hall-of-Fame draws).
     */
    public function run(): void
    {
        $now = Carbon::now('UTC');
        $seedService = app(DrawSeedService::class);

        // 1–4. Canonical 4 Active Draws (Monthly $100k, Weekly $30k, Daily $6k, Hourly $100)
        foreach (DrawShowcaseSeeder::canonicalDraws($now) as $cfg) {
            $draw = Draw::updateOrCreate(
                ['id' => $cfg['id']],
                [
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
                ]
            );

            if ($draw->server_seed_hash === null) {
                $commitment = $seedService->generateAndCommit($draw);
                $draw->update([
                    'server_seed_hash' => $commitment['hash'],
                    'server_seed_encrypted' => $commitment['encrypted'],
                    'seed_committed_at' => $commitment['committed_at'],
                ]);
            }

            Prize::updateOrCreate(
                ['draw_id' => $draw->id],
                [
                    'id' => $cfg['prize_id'],
                    'title_ar' => $cfg['prize_title_ar'],
                    'title_en' => $cfg['prize_title_en'],
                    'description_ar' => $cfg['prize_desc_ar'],
                    'description_en' => $cfg['prize_desc_en'],
                    'category' => $cfg['category'],
                    'valuation_usd_cents' => $cfg['valuation_usd_cents'],
                    'display_iqd_label' => $cfg['display_iqd_label'],
                    'image_url' => $cfg['image_url'],
                ]
            );
        }

        // 5. Concluded Past Monthly Draw (Hall of Fame — USD Cash, Zero Country Names)
        $pastMonthly = Draw::updateOrCreate(
            ['id' => '44444444-4444-4444-4444-444444444441'],
            [
                'tier' => 'monthly',
                'execution_type' => 'live_broadcast',
                'title_ar' => 'السحب الشهري الكبير السابق ($100,000 كاش)',
                'title_en' => 'Previous Monthly Grand Draw ($100,000 Cash)',
                'status' => 'completed',
                'is_published' => true,
                'starts_at' => $now->copy()->subDays(45),
                'ends_at' => $now->copy()->subDays(15),
                'broadcast_url' => 'https://youtube.com/watch?v=knzin-m01-replay',
                'total_eligible_tickets' => 14210,
            ]
        );

        $pastMonthlyPrize = Prize::updateOrCreate(
            ['draw_id' => $pastMonthly->id],
            [
                'id' => 'dddd4444-4444-4444-4444-444444444441',
                'title_ar' => '$100,000 كاش',
                'title_en' => '$100,000 Cash',
                'description_ar' => 'تم تسليم الجائزة النقدية للفائز وتوثيق البث المباشر.',
                'description_en' => 'Delivered to verified winner with recorded live broadcast.',
                'category' => 'cash',
                'valuation_usd_cents' => 10000000,
                'display_iqd_label' => '$100,000 USD',
                'image_url' => DrawLifecycleService::defaultImageUrlForTier('monthly'),
            ]
        );

        DrawWinner::updateOrCreate(
            ['draw_id' => $pastMonthly->id],
            [
                'id' => 'eeee5555-5555-5555-5555-555555555551',
                'prize_id' => $pastMonthlyPrize->id,
                'winning_ticket_serial' => '#KNZ-ADM-0023',
                'selection_mode' => 'targeted',
                'winner_masked_name' => 'سامر المعموري',
                'winner_governorate' => 'VIP',
                'prize_delivered' => true,
                'stream_recording_url' => null,
                'drawn_at' => $now->copy()->subDays(15),
            ]
        );

        // 6. Concluded Past Weekly Draw (Hall of Fame — $30,000 Cash)
        $pastWeekly = Draw::updateOrCreate(
            ['id' => '44444444-4444-4444-4444-444444444442'],
            [
                'tier' => 'weekly',
                'execution_type' => 'live_broadcast',
                'title_ar' => 'السحب الأسبوعي السابق ($30,000 كاش)',
                'title_en' => 'Previous Weekly Draw ($30,000 Cash)',
                'status' => 'completed',
                'is_published' => true,
                'starts_at' => $now->copy()->subDays(10),
                'ends_at' => $now->copy()->subDays(3),
                'broadcast_url' => null,
                'total_eligible_tickets' => 6840,
            ]
        );

        $pastWeeklyPrize = Prize::updateOrCreate(
            ['draw_id' => $pastWeekly->id],
            [
                'id' => 'dddd4444-4444-4444-4444-444444444442',
                'title_ar' => '$30,000 كاش',
                'title_en' => '$30,000 Cash',
                'description_ar' => 'تم تحويل الجائزة النقدية الأسبوعية بالكامل بالدولار.',
                'description_en' => 'Weekly cash award transferred in USD.',
                'category' => 'cash',
                'valuation_usd_cents' => 3000000,
                'display_iqd_label' => '$30,000 USD',
                'image_url' => DrawLifecycleService::defaultImageUrlForTier('weekly'),
            ]
        );

        DrawWinner::updateOrCreate(
            ['draw_id' => $pastWeekly->id],
            [
                'id' => 'eeee5555-5555-5555-5555-555555555552',
                'prize_id' => $pastWeeklyPrize->id,
                'winning_ticket_serial' => '#KNZ-ADM-0049',
                'selection_mode' => 'targeted',
                'winner_masked_name' => 'أحمد الكيلاني',
                'winner_governorate' => 'VIP',
                'prize_delivered' => true,
                'stream_recording_url' => null,
                'drawn_at' => $now->copy()->subDays(3),
            ]
        );

        // 7. Concluded Past Daily Draw (Hall of Fame — $6,000 Cash)
        $pastDaily = Draw::updateOrCreate(
            ['id' => '44444444-4444-4444-4444-444444444443'],
            [
                'tier' => 'daily',
                'execution_type' => 'automated_electronic',
                'title_ar' => 'السحب اليومي السابق ($6,000 كاش)',
                'title_en' => 'Previous Daily Draw ($6,000 Cash)',
                'status' => 'completed',
                'is_published' => true,
                'starts_at' => $now->copy()->subDays(2),
                'ends_at' => $now->copy()->subDays(1),
                'broadcast_url' => null,
                'total_eligible_tickets' => 3120,
            ]
        );

        $pastDailyPrize = Prize::updateOrCreate(
            ['draw_id' => $pastDaily->id],
            [
                'id' => 'dddd4444-4444-4444-4444-444444444443',
                'title_ar' => '$6,000 كاش',
                'title_en' => '$6,000 Cash',
                'description_ar' => 'تم تحويل الجائزة النقدية اليومية للفائز بالدولار.',
                'description_en' => 'Daily cash award transferred in USD.',
                'category' => 'cash',
                'valuation_usd_cents' => 600000,
                'display_iqd_label' => '$6,000 USD',
                'image_url' => DrawLifecycleService::defaultImageUrlForTier('daily'),
            ]
        );

        DrawWinner::updateOrCreate(
            ['draw_id' => $pastDaily->id],
            [
                'id' => 'eeee5555-5555-5555-5555-555555555553',
                'prize_id' => $pastDailyPrize->id,
                'winning_ticket_serial' => '#KNZ-26-D821',
                'selection_mode' => 'random_real',
                'winner_masked_name' => 'مروة الهاشمي',
                'winner_governorate' => 'VIP',
                'prize_delivered' => true,
                'stream_recording_url' => null,
                'drawn_at' => $now->copy()->subDays(1),
            ]
        );

        // 8–14. Additional 7 concluded draws so Last 10 Winners (آخر 10 فائزين) displays a full 10-winner history
        $extraWinners = [
            ['idx' => 4, 'tier' => 'daily', 'cents' => 600000, 'label' => '$6,000 USD', 'title_ar' => '$6,000 كاش', 'title_en' => '$6,000 Cash', 'serial' => '#KNZ-ADM-0104', 'mode' => 'targeted', 'name' => 'يوسف النجار', 'days_ago' => 2],
            ['idx' => 5, 'tier' => 'daily', 'cents' => 600000, 'label' => '$6,000 USD', 'title_ar' => '$6,000 كاش', 'title_en' => '$6,000 Cash', 'serial' => '#KNZ-26-D512', 'mode' => 'random_real', 'name' => 'سارة العلي', 'days_ago' => 4],
            ['idx' => 6, 'tier' => 'weekly', 'cents' => 3000000, 'label' => '$30,000 USD', 'title_ar' => '$30,000 كاش', 'title_en' => '$30,000 Cash', 'serial' => '#KNZ-ADM-0219', 'mode' => 'targeted', 'name' => 'خالد المنصور', 'days_ago' => 6],
            ['idx' => 7, 'tier' => 'daily', 'cents' => 600000, 'label' => '$6,000 USD', 'title_ar' => '$6,000 كاش', 'title_en' => '$6,000 Cash', 'serial' => '#KNZ-26-D309', 'mode' => 'random_real', 'name' => 'نور الهدى', 'days_ago' => 7],
            ['idx' => 8, 'tier' => 'daily', 'cents' => 600000, 'label' => '$6,000 USD', 'title_ar' => '$6,000 كاش', 'title_en' => '$6,000 Cash', 'serial' => '#KNZ-ADM-0388', 'mode' => 'targeted', 'name' => 'مصطفى الربيعي', 'days_ago' => 9],
            ['idx' => 9, 'tier' => 'weekly', 'cents' => 3000000, 'label' => '$30,000 USD', 'title_ar' => '$30,000 كاش', 'title_en' => '$30,000 Cash', 'serial' => '#KNZ-ADM-0412', 'mode' => 'targeted', 'name' => 'ريم الخطيب', 'days_ago' => 11],
            ['idx' => 10, 'tier' => 'daily', 'cents' => 600000, 'label' => '$6,000 USD', 'title_ar' => '$6,000 كاش', 'title_en' => '$6,000 Cash', 'serial' => '#KNZ-26-D118', 'mode' => 'random_real', 'name' => 'عمر السعدي', 'days_ago' => 13],
        ];

        foreach ($extraWinners as $w) {
            $suffix = sprintf('%02d', $w['idx']);
            $draw = Draw::updateOrCreate(
                ['id' => "44444444-4444-4444-4444-4444444444{$suffix}"],
                [
                    'tier' => $w['tier'],
                    'execution_type' => 'automated_electronic',
                    'title_ar' => $w['tier'] === 'weekly' ? "السحب الأسبوعي ({$w['title_ar']})" : "السحب اليومي ({$w['title_ar']})",
                    'title_en' => $w['tier'] === 'weekly' ? "Weekly Draw ({$w['title_en']})" : "Daily Draw ({$w['title_en']})",
                    'status' => 'completed',
                    'is_published' => true,
                    'starts_at' => $now->copy()->subDays($w['days_ago'] + 1),
                    'ends_at' => $now->copy()->subDays($w['days_ago']),
                    'broadcast_url' => null,
                    'total_eligible_tickets' => $w['tier'] === 'weekly' ? 4250 : 620,
                ]
            );

            $prize = Prize::updateOrCreate(
                ['draw_id' => $draw->id],
                [
                    'id' => "dddd4444-4444-4444-4444-4444444444{$suffix}",
                    'title_ar' => $w['title_ar'],
                    'title_en' => $w['title_en'],
                    'description_ar' => 'تم توثيق السحب البرمجي وتحويل الجائزة النقدية بالدولار.',
                    'description_en' => 'Programmatic draw certified and cash award transferred in USD.',
                    'category' => 'cash',
                    'valuation_usd_cents' => $w['cents'],
                    'display_iqd_label' => $w['label'],
                    'image_url' => DrawLifecycleService::defaultImageUrlForTier($w['tier']),
                ]
            );

            DrawWinner::updateOrCreate(
                ['draw_id' => $draw->id],
                [
                    'id' => "eeee5555-5555-5555-5555-5555555555{$suffix}",
                    'prize_id' => $prize->id,
                    'winning_ticket_serial' => $w['serial'],
                    'selection_mode' => $w['mode'],
                    'winner_masked_name' => $w['name'],
                    'winner_governorate' => 'VIP',
                    'prize_delivered' => true,
                    'stream_recording_url' => null,
                    'drawn_at' => $now->copy()->subDays($w['days_ago']),
                ]
            );
        }
    }
}

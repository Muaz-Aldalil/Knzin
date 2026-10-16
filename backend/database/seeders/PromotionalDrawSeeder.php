<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Draw;
use App\Models\DrawWinner;
use App\Models\Prize;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class PromotionalDrawSeeder extends Seeder
{
    /**
     * Run the promotional draws seeder with deterministic idempotent USD cash-only records.
     */
    public function run(): void
    {
        $now = Carbon::now();

        // 1. Active Monthly Grand Cash Draw ($100,000)
        $monthlyGrand = Draw::updateOrCreate(
            ['id' => '33333333-3333-3333-3333-333333333333'],
            [
                'tier' => 'monthly',
                'execution_type' => 'live_broadcast',
                'title_ar' => 'السحب الشهري الكبير — $100,000 كاش',
                'title_en' => 'Monthly Grand Draw — $100,000 Cash',
                'status' => 'active',
                'starts_at' => $now->copy()->subDays(2),
                'ends_at' => $now->copy()->addDays(28)->addHours(6),
                'broadcast_url' => 'https://youtube.com/live/knzin-grand-draw',
                'total_eligible_tickets' => 18920,
            ]
        );

        Prize::updateOrCreate(
            ['draw_id' => $monthlyGrand->id],
            [
                'id' => 'cccc3333-3333-3333-3333-333333333333',
                'title_ar' => '$100,000 جائزة نقدية كبرى لتمويل مشروعك الشخصي',
                'title_en' => '$100,000 Grand Cash Prize to Fund Your Venture',
                'description_ar' => 'جائزة نقدية كبرى بقيمة 100,000 دولار أمريكي تُسلّم للفائز عبر البث المباشر الرسمي.',
                'description_en' => '$100,000 USD grand cash award certified during the official live broadcast.',
                'category' => 'cash',
                'valuation_usd_cents' => 10000000,
                'display_iqd_label' => '$100,000 USD',
                'image_url' => 'https://images.unsplash.com/photo-1580519542036-c47de6196ba5?auto=format&fit=crop&q=80&w=1200',
            ]
        );

        // 2. Active Weekly Cash Draw ($30,000)
        $weeklyActive = Draw::updateOrCreate(
            ['id' => '22222222-2222-2222-2222-222222222221'],
            [
                'tier' => 'weekly',
                'execution_type' => 'live_broadcast',
                'title_ar' => 'السحب الأسبوعي المباشر — $30,000 كاش',
                'title_en' => 'Weekly Live Draw — $30,000 Cash',
                'status' => 'active',
                'starts_at' => $now->copy()->subDays(3),
                'ends_at' => $now->copy()->addDays(4)->addHours(4),
                'broadcast_url' => 'https://youtube.com/live/knzin-weekly-draw',
                'total_eligible_tickets' => 7420,
            ]
        );

        Prize::updateOrCreate(
            ['draw_id' => $weeklyActive->id],
            [
                'id' => 'bbbb2222-2222-2222-2222-222222222221',
                'title_ar' => '$30,000 جائزة نقدية أسبوعية',
                'title_en' => '$30,000 Weekly Cash Award',
                'description_ar' => 'جائزة نقدية أسبوعية بقيمة 30,000 دولار أمريكي لكل حاملي تذاكر السحب الفعالة.',
                'description_en' => '$30,000 USD weekly cash prize open to all active draw ticket holders.',
                'category' => 'cash',
                'valuation_usd_cents' => 3000000,
                'display_iqd_label' => '$30,000 USD',
                'image_url' => 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?auto=format&fit=crop&q=80&w=800',
            ]
        );

        // 3. Active Daily Cash Draw ($6,000)
        $dailyActive = Draw::updateOrCreate(
            ['id' => '22222222-2222-2222-2222-222222222222'],
            [
                'tier' => 'daily',
                'execution_type' => 'automated_electronic',
                'title_ar' => 'السحب اليومي السريع — $6,000 كاش',
                'title_en' => 'Daily Cash Draw — $6,000 Cash',
                'status' => 'active',
                'starts_at' => $now->copy()->subHours(20),
                'ends_at' => $now->copy()->addHours(4),
                'broadcast_url' => 'https://youtube.com/live/knzin-daily-draw',
                'total_eligible_tickets' => 2450,
            ]
        );

        Prize::updateOrCreate(
            ['draw_id' => $dailyActive->id],
            [
                'id' => 'bbbb2222-2222-2222-2222-222222222222',
                'title_ar' => '$6,000 جائزة نقدية يومية',
                'title_en' => '$6,000 Daily Cash Award',
                'description_ar' => 'جائزة نقدية يومية بقيمة 6,000 دولار أمريكي تُسحب يومياً لحاملي التذاكر الفعالة.',
                'description_en' => '$6,000 USD daily cash award drawn every 24 hours for active ticket holders.',
                'category' => 'cash',
                'valuation_usd_cents' => 600000,
                'display_iqd_label' => '$6,000 USD',
                'image_url' => 'https://images.unsplash.com/photo-1580519542036-c47de6196ba5?auto=format&fit=crop&q=80&w=800',
            ]
        );

        // 4. Legacy Hourly Draw (kept for backward-compatible test fixtures, USD-only)
        $hourlyActive = Draw::updateOrCreate(
            ['id' => '11111111-1111-1111-1111-111111111111'],
            [
                'tier' => 'hourly',
                'execution_type' => 'automated_electronic',
                'title_ar' => 'السحب الساعي السريع ($100 كاش)',
                'title_en' => 'Hourly Micro-Draw ($100 Instant Cash)',
                'status' => 'active',
                'starts_at' => $now->copy()->subMinutes(25),
                'ends_at' => $now->copy()->addMinutes(35),
                'broadcast_url' => null,
                'total_eligible_tickets' => 420,
            ]
        );

        Prize::updateOrCreate(
            ['draw_id' => $hourlyActive->id],
            [
                'id' => 'aaaa1111-1111-1111-1111-111111111111',
                'title_ar' => 'مبلغ $100 نقداً يُسلّم فورياً',
                'title_en' => '$100 Instant Cash Award',
                'description_ar' => 'جائزة نقدية فورية تُسلّم إلى الفائز فور توثيق السحب.',
                'description_en' => 'Instant cash award transferred directly upon certification.',
                'category' => 'cash',
                'valuation_usd_cents' => 10000,
                'display_iqd_label' => '$100 USD',
                'image_url' => 'https://images.unsplash.com/photo-1580519542036-c47de6196ba5?auto=format&fit=crop&q=80&w=800',
            ]
        );

        // 5. Concluded Past Monthly Draw (Hall of Fame — USD Cash, Zero Country Names)
        $pastMonthly = Draw::updateOrCreate(
            ['id' => '44444444-4444-4444-4444-444444444441'],
            [
                'tier' => 'monthly',
                'execution_type' => 'live_broadcast',
                'title_ar' => 'السحب الشهري الكبير السابق ($100,000 كاش)',
                'title_en' => 'Previous Monthly Grand Draw ($100,000 Cash)',
                'status' => 'completed',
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
                'image_url' => 'https://images.unsplash.com/photo-1580519542036-c47de6196ba5?auto=format&fit=crop&q=80&w=800',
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
                'image_url' => 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?auto=format&fit=crop&q=80&w=800',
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
                'image_url' => 'https://images.unsplash.com/photo-1580519542036-c47de6196ba5?auto=format&fit=crop&q=80&w=800',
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
                    'image_url' => 'https://images.unsplash.com/photo-1580519542036-c47de6196ba5?auto=format&fit=crop&q=80&w=800',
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

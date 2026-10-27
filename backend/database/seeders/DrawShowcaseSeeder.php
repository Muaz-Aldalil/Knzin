<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Draw;
use App\Models\Prize;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class DrawShowcaseSeeder extends Seeder
{
    /**
     * Ensure 4 active published draws (monthly, weekly, daily, hourly) exist with live future timers.
     */
    public function run(): void
    {
        $now = Carbon::now('UTC');

        $canonicalTiers = [
            'monthly' => [
                'execution_type' => 'live_broadcast',
                'title_ar' => 'السحب الشهري الكبير — $100,000 كاش',
                'title_en' => 'Monthly Grand Draw — $100,000 Cash',
                'ends_at' => $now->copy()->addDays(14)->addHours(6),
                'total_eligible_tickets' => 120000,
                'prize_title_ar' => '$100,000 جائزة نقدية كبرى لتمويل مشروعك الشخصي',
                'prize_title_en' => '$100,000 Grand Cash Prize to Fund Your Project',
                'prize_desc_ar' => 'جائزة نقدية كبرى بقيمة $100,000 USD تُسلّم للفائز عبر البث المباشر الرسمي.',
                'prize_desc_en' => 'Grand cash prize worth $100,000 USD delivered via official live broadcast.',
                'valuation_usd_cents' => 10000000,
                'display_iqd_label' => '$100,000 USD',
                'image_url' => '/images/prizes/cash-monthly.webp',
            ],
            'weekly' => [
                'execution_type' => 'live_broadcast',
                'title_ar' => 'السحب الأسبوعي المباشر — $30,000 كاش',
                'title_en' => 'Weekly Live Draw — $30,000 Cash',
                'ends_at' => $now->copy()->addDays(4)->addHours(12),
                'total_eligible_tickets' => 18500,
                'prize_title_ar' => '$30,000 جائزة نقدية أسبوعية مباشرة',
                'prize_title_en' => '$30,000 Weekly Live Cash Prize',
                'prize_desc_ar' => 'جائزة نقدية أسبوعية بقيمة $30,000 USD تُسحب مباشرة كل أسبوع.',
                'prize_desc_en' => 'Weekly cash prize worth $30,000 USD drawn live every week.',
                'valuation_usd_cents' => 3000000,
                'display_iqd_label' => '$30,000 USD',
                'image_url' => '/images/prizes/cash-weekly.webp',
            ],
            'daily' => [
                'execution_type' => 'automated_electronic',
                'title_ar' => 'السحب اليومي النقدي — $6,000 كاش',
                'title_en' => 'Daily Cash Draw — $6,000 Cash',
                'ends_at' => $now->copy()->addHours(10)->addMinutes(30),
                'total_eligible_tickets' => 6400,
                'prize_title_ar' => '$6,000 جائزة نقدية يومية فورية',
                'prize_title_en' => '$6,000 Instant Daily Cash Prize',
                'prize_desc_ar' => 'جائزة نقدية يومية بقيمة $6,000 USD تُسلّم للفائز فور توثيق السحب.',
                'prize_desc_en' => 'Daily cash prize worth $6,000 USD delivered immediately upon draw verification.',
                'valuation_usd_cents' => 600000,
                'display_iqd_label' => '$6,000 USD',
                'image_url' => '/images/prizes/cash-daily.webp',
            ],
            'hourly' => [
                'execution_type' => 'automated_electronic',
                'title_ar' => 'السحب الساعي السريع — $100 كاش',
                'title_en' => 'Hourly Express Draw — $100 Cash',
                'ends_at' => $now->copy()->addMinutes(55),
                'total_eligible_tickets' => 420,
                'prize_title_ar' => 'مبلغ $100 نقداً يُسلّم فورياً',
                'prize_title_en' => '$100 Instant Cash Award',
                'prize_desc_ar' => 'جائزة نقدية فورية بقيمة $100 USD تُسلّم إلى الفائز فور توثيق السحب الساعي.',
                'prize_desc_en' => 'Instant cash award worth $100 USD delivered upon hourly draw verification.',
                'valuation_usd_cents' => 10000,
                'display_iqd_label' => '$100 USD',
                'image_url' => '/images/prizes/cash-daily.webp',
            ],
        ];

        foreach ($canonicalTiers as $tier => $cfg) {
            $activeDraw = Draw::query()
                ->where('tier', $tier)
                ->where('is_published', true)
                ->where('status', '!=', 'completed')
                ->whereNull('seed_revealed_at')
                ->where('ends_at', '>', $now)
                ->first();

            if ($activeDraw) {
                continue;
            }

            $draw = Draw::create([
                'tier' => $tier,
                'execution_type' => $cfg['execution_type'],
                'title_ar' => $cfg['title_ar'],
                'title_en' => $cfg['title_en'],
                'status' => 'active',
                'is_published' => true,
                'published_at' => $now->copy()->subHour(),
                'starts_at' => $now->copy()->subHour(),
                'ends_at' => $cfg['ends_at'],
                'total_eligible_tickets' => $cfg['total_eligible_tickets'],
            ]);

            Prize::create([
                'draw_id' => $draw->id,
                'title_ar' => $cfg['prize_title_ar'],
                'title_en' => $cfg['prize_title_en'],
                'description_ar' => $cfg['prize_desc_ar'],
                'description_en' => $cfg['prize_desc_en'],
                'category' => 'cash',
                'valuation_usd_cents' => $cfg['valuation_usd_cents'],
                'display_iqd_label' => $cfg['display_iqd_label'],
                'image_url' => $cfg['image_url'],
            ]);
        }
    }
}

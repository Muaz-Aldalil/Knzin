<?php

declare(strict_types=1);

use App\Models\PlatformSetting;
use App\Services\LandingCmsService;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const NORMALIZED_SECTIONS = [
        'hero',
        'courses_display',
        'promotional_banner',
        'promotional_referral',
        'free_referral_card',
        'legal_compliance',
        'referral_faq',
        'ticket_ladder',
        'affiliate_referral',
        'draw_content',
        'site_shell',
        'raffle_arena',
        'course_detail',
        'lesson_player',
        'affiliate_portal',
        'learner_dashboard',
        'checkout_cart',
        'search_page',
    ];

    /**
     * Upgrade untouched legacy CMS copy in platform_settings (including Hourly raffle defaults,
     * KYC verification notice, enrollment FAQ, purchase-gated referral copy, EN/AR parity,
     * Pan-Arab legal alignment, and Arabic grammar/orthography) without overwriting custom Admin edits.
     */
    public function up(): void
    {
        if (!Schema::hasTable('platform_settings')) {
            return;
        }

        /** @var LandingCmsService $cms */
        $cms = app(LandingCmsService::class);
        $updatedAny = false;

        foreach (self::NORMALIZED_SECTIONS as $section) {
            $key = "landing.{$section}";
            $setting = PlatformSetting::where('key', $key)->first();
            if (!$setting || !is_array($setting->value)) {
                continue;
            }

            $resolved = $cms->getSection($section);
            $upgraded = $resolved['content'] ?? null;

            if (is_array($upgraded) && $upgraded !== $setting->value) {
                $setting->update(['value' => $upgraded]);
                $updatedAny = true;
            }
        }

        if ($updatedAny) {
            LandingCmsService::flushCmsCache();
        }
    }

    /**
     * Data-normalization migration; intentionally no-op on down to preserve corrected copy.
     */
    public function down(): void
    {
        // Intentionally left empty.
    }
};

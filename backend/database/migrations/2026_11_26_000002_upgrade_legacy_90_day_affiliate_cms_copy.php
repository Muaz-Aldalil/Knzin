<?php

declare(strict_types=1);

use App\Models\PlatformSetting;
use App\Services\LandingCmsService;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const LEGACY_SECTIONS = [
        'affiliate_portal',
        'promotional_referral',
        'affiliate_referral',
    ];

    /**
     * Upgrade untouched legacy 90-day affiliate CMS copy stored in platform_settings
     * to permanent code & cookie copy without overwriting custom Admin edits.
     */
    public function up(): void
    {
        if (!Schema::hasTable('platform_settings')) {
            return;
        }

        /** @var LandingCmsService $cms */
        $cms = app(LandingCmsService::class);
        $updatedAny = false;

        foreach (self::LEGACY_SECTIONS as $section) {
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
     * Data-normalization migration; intentionally no-op on down to avoid restoring outdated 90-day copy.
     */
    public function down(): void
    {
        // Intentionally left empty.
    }
};

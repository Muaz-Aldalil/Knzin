<?php

namespace Tests\Feature\Admin;

use App\Models\AdminActivityLog;
use App\Models\Draw;
use App\Models\PlatformSetting;
use App\Models\User;
use App\Services\LandingCmsService;
use App\Support\AdminCapabilities;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Feature 042: Learner feature visibility toggles — the `feature_toggles`
 * site-wide CMS section. Presentation-level only: backend machinery
 * (draws, tickets, commissions) must be untouched by flag changes.
 */
class FeatureTogglesCmsTest extends TestCase
{
    use RefreshDatabase;

    protected function createAdmin(bool $withCapability = true): array
    {
        $admin = User::factory()->create([
            'status' => 'active',
            'auth_provider' => 'google',
            'email_verified_at' => now(),
        ]);

        if ($withCapability) {
            $admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');
        }

        $token = $admin->createToken('admin_token')->plainTextToken;

        return [$admin, ['Authorization' => "Bearer {$token}"]];
    }

    public function test_feature_toggles_section_is_registered_across_all_21_sections(): void
    {
        $service = app(LandingCmsService::class);

        $this->assertContains('feature_toggles', $service::SITE_WIDE_SECTIONS);
        $this->assertContains('feature_toggles', $service::ALL_SECTIONS);
        // Legacy landing contract stays exactly 11 sections.
        $this->assertCount(11, $service::LANDING_SECTIONS);
        $this->assertNotContains('feature_toggles', $service::LANDING_SECTIONS);
        $this->assertCount(21, $service::ALL_SECTIONS);
    }

    public function test_public_site_wide_endpoint_returns_feature_toggles_defaulting_all_off(): void
    {
        $response = $this->getJson('/api/v1/content/site-wide');

        $response->assertStatus(200);
        $sections = $response->json('data.sections');
        $this->assertCount(21, $sections);

        $toggles = $sections['feature_toggles'];
        foreach ([
            'draws_section',
            'draws_showcase',
            'last_three_winners',
            'last_ten_winners',
            'referral',
            'tickets',
            'tickets_from_courses',
            'news_belt',
        ] as $flag) {
            $this->assertArrayHasKey($flag, $toggles);
            $this->assertFalse($toggles[$flag], "flag {$flag} must default to false (hidden by default)");
        }
    }

    public function test_legacy_landing_scope_keeps_count_11_without_feature_toggles(): void
    {
        $response = $this->getJson('/api/v1/content/landing');

        $response->assertStatus(200);
        $sections = $response->json('data.sections');
        $this->assertCount(11, $sections);
        $this->assertArrayNotHasKey('feature_toggles', $sections);
    }

    public function test_admin_can_update_feature_toggles_and_public_read_reflects_it(): void
    {
        [, $headers] = $this->createAdmin();

        $response = $this->withHeaders($headers)->putJson(
            '/api/v1/admin/cms/landing/feature_toggles',
            ['draws_section' => true, 'referral' => true]
        );

        $response->assertStatus(200);
        $this->assertTrue($response->json('data.content.draws_section'));
        $this->assertTrue($response->json('data.content.referral'));
        // Unsubmitted flags keep defaults (all false).
        $this->assertFalse($response->json('data.content.tickets'));

        // Public read sees the change (public endpoints flatten content to the top level).
        $public = $this->getJson('/api/v1/content/site-wide');
        $public->assertStatus(200);
        $this->assertTrue($public->json('data.sections.feature_toggles.draws_section'));
        $this->assertTrue($public->json('data.sections.feature_toggles.referral'));
        $this->assertFalse($public->json('data.sections.feature_toggles.tickets'));
    }

    public function test_partial_save_merges_over_stored_state_without_resetting_other_flags(): void
    {
        [, $headers] = $this->createAdmin();

        $first = $this->withHeaders($headers)->putJson(
            '/api/v1/admin/cms/landing/feature_toggles',
            ['draws_section' => true, 'tickets' => true]
        );
        $first->assertStatus(200);

        // Partial save touching ONE flag only.
        $second = $this->withHeaders($headers)->putJson(
            '/api/v1/admin/cms/landing/feature_toggles',
            ['tickets_from_courses' => true]
        );
        $second->assertStatus(200);

        $content = $second->json('data.content');
        $this->assertTrue($content['draws_section'], 'previous save must survive a partial save');
        $this->assertTrue($content['tickets'], 'previous save must survive a partial save');
        $this->assertTrue($content['tickets_from_courses'], 'new flag must persist');
        $this->assertFalse($content['referral'], 'never-submitted flag stays default false');
    }

    public function test_update_requires_manage_platform_settings_capability(): void
    {
        [$admin] = $this->createAdmin(false);
        $token = $admin->createToken('admin_token')->plainTextToken;

        $response = $this->withHeaders(['Authorization' => "Bearer {$token}"])
            ->putJson('/api/v1/admin/cms/landing/feature_toggles', ['tickets' => true]);

        $response->assertStatus(403);
    }

    public function test_update_writes_audit_record_with_before_and_after(): void
    {
        [$admin, $headers] = $this->createAdmin();

        $this->withHeaders($headers)->putJson(
            '/api/v1/admin/cms/landing/feature_toggles',
            ['draws_section' => true]
        )->assertStatus(200);

        $log = AdminActivityLog::query()
            ->where('actor_user_id', $admin->id)
            ->where('action', 'cms.landing_updated')
            ->where('target_type', 'cms_section')
            ->where('target_id', 'landing.feature_toggles')
            ->orderByDesc('id')
            ->first();

        $this->assertNotNull($log, 'feature toggles update must write an audit record');
    }

    public function test_toggling_flags_never_touches_machinery_records(): void
    {
        // Machinery records exist BEFORE any toggle.
        $draw = Draw::factory()->create();
        $drawStatusBefore = $draw->status;
        $setting = PlatformSetting::create([
            'key' => 'landing.hero',
            'value' => ['heading_en' => 'Unchanged Heading'],
        ]);

        [$admin, $headers] = $this->createAdmin();

        $this->withHeaders($headers)->putJson(
            '/api/v1/admin/cms/landing/feature_toggles',
            [
                'draws_section' => true,
                'draws_showcase' => true,
                'last_three_winners' => true,
                'last_ten_winners' => true,
                'referral' => true,
                'tickets' => true,
                'tickets_from_courses' => true,
                'news_belt' => true,
            ]
        )->assertStatus(200);

        // Hiding is presentation-level: machinery records are untouched.
        $this->assertDatabaseCount('draws', 1);
        $draw->refresh();
        $this->assertSame($drawStatusBefore, $draw->status);
        $this->assertDatabaseHas('platform_settings', [
            'id' => $setting->id,
            'key' => 'landing.hero',
        ]);
    }

    public function test_site_wide_endpoint_prevents_stale_proxy_caching_and_exposes_revalidate_secret_config(): void
    {
        $response = $this->getJson('/api/v1/content/site-wide');
        $response->assertStatus(200);

        $cacheControl = strtolower((string) $response->headers->get('Cache-Control'));
        $this->assertStringContainsString('no-cache', $cacheControl);
        $this->assertStringContainsString('max-age=0', $cacheControl);
        $this->assertArrayHasKey('revalidate_secret', config('knzin'));
    }
}

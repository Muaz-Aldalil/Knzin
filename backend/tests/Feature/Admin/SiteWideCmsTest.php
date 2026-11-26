<?php

namespace Tests\Feature\Admin;

use App\Models\AdminActivityLog;
use App\Models\Course;
use App\Models\Draw;
use App\Models\PlatformSetting;
use App\Models\User;
use App\Support\AdminCapabilities;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SiteWideCmsTest extends TestCase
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

    public function test_public_site_wide_endpoint_returns_all_21_sections(): void
    {
        $response = $this->getJson('/api/v1/content/site-wide');

        $response->assertStatus(200);
        $sections = $response->json('data.sections');
        $this->assertIsArray($sections);
        $this->assertCount(21, $sections);

        // Verify key site-wide sections exist
        $this->assertArrayHasKey('site_shell', $sections);
        $this->assertArrayHasKey('raffle_arena', $sections);
        $this->assertArrayHasKey('course_detail', $sections);
        $this->assertArrayHasKey('lesson_player', $sections);
        $this->assertArrayHasKey('affiliate_portal', $sections);
        $this->assertArrayHasKey('learner_dashboard', $sections);
        $this->assertArrayHasKey('checkout_cart', $sections);
        $this->assertArrayHasKey('search_page', $sections);
        $this->assertArrayHasKey('system_notices', $sections);
        $this->assertArrayHasKey('feature_toggles', $sections);

        // Check defaults
        $this->assertTrue($sections['site_shell']['ticker_enabled']);
        $this->assertEquals('normal', $sections['site_shell']['ticker_speed']);
        $this->assertTrue($sections['site_shell']['ticker_include_live_feed']);
        $this->assertTrue($sections['site_shell']['social_facebook_enabled']);
        $this->assertTrue($sections['site_shell']['social_instagram_enabled']);
        $this->assertTrue($sections['site_shell']['social_x_enabled']);
        $this->assertTrue($sections['site_shell']['social_tiktok_enabled']);
        $this->assertTrue($sections['site_shell']['social_youtube_enabled']);
        $this->assertTrue($sections['site_shell']['social_linkedin_enabled']);
        $this->assertCount(15, $sections['site_shell']['ticker_announcements']);
        $tickerTypes = array_unique(array_column($sections['site_shell']['ticker_announcements'], 'type'));
        $this->assertContains('winner', $tickerTypes);
        $this->assertContains('enrollment', $tickerTypes);
        $this->assertContains('joined', $tickerTypes);
        $this->assertCount(4, $sections['site_shell']['how_it_works_steps']);
        $this->assertEquals('40% Partners — Instant Cash Commission', $sections['site_shell']['how_it_works_steps'][3]['title_en']);
        $this->assertEquals('Watch the 4 Live Programmatic Draw Tracks', $sections['site_shell']['how_it_works_steps'][2]['title_en']);
        $this->assertEquals('Licensed Promotional Draws', $sections['raffle_arena']['hero_badge_en']);
        $this->assertEquals('KNZiN 4-Track Programmatic Draw Arena', $sections['raffle_arena']['hero_title_en']);
        $this->assertStringContainsString('Hourly Violet Track ($100), Daily Blue Track ($6,000)', $sections['raffle_arena']['hero_description_en']);
        $this->assertStringContainsString('المسار الساعي البنفسجي ($100)، المسار اليومي الأزرق ($6,000)', $sections['raffle_arena']['hero_description_ar']);
        $this->assertEquals('KNZiN Certified Vocational Guarantee', $sections['course_detail']['guarantee_badge_en']);
        $this->assertEquals('This Lesson Part Is Locked', $sections['lesson_player']['paywall_headline_en']);
    }

    public function test_public_landing_endpoint_with_scope_all_returns_all_21_sections(): void
    {
        $response = $this->getJson('/api/v1/content/landing?scope=all');

        $response->assertStatus(200);
        $sections = $response->json('data.sections');
        $this->assertCount(21, $sections);
    }

    public function test_admin_can_read_all_site_wide_sections_with_scope_all(): void
    {
        [$admin, $headers] = $this->createAdmin();

        $response = $this->withHeaders($headers)->getJson('/api/v1/admin/cms/landing?scope=all');
        $response->assertStatus(200);
        $sections = $response->json('data.sections');
        $this->assertCount(21, $sections);
    }

    public function test_admin_can_update_site_shell_and_checkout_cart_sections(): void
    {
        [$admin, $headers] = $this->createAdmin();

        // 1. Update site_shell
        $shellPayload = [
            'ticker_enabled' => false,
            'whatsapp_url' => 'https://wa.me/9647701234567',
            'footer_copyright_ar' => 'حقوق مخصصة كنزين 2026',
        ];

        $shellResponse = $this->withHeaders($headers)->putJson('/api/v1/admin/cms/landing/site_shell', $shellPayload);
        $shellResponse->assertStatus(200);
        $this->assertFalse($shellResponse->json('data.content.ticker_enabled'));
        $this->assertEquals('https://wa.me/9647701234567', $shellResponse->json('data.content.whatsapp_url'));
        $this->assertEquals('حقوق مخصصة كنزين 2026', $shellResponse->json('data.content.footer_copyright_ar'));

        // 2. Update checkout_cart
        $cartPayload = [
            'trust_headline_ar' => 'ضمان كنزين الذهبي للدفع الآمن',
            'trust_headline_en' => 'KNZiN Golden Checkout Guarantee',
        ];

        $cartResponse = $this->withHeaders($headers)->putJson('/api/v1/admin/cms/landing/checkout_cart', $cartPayload);
        $cartResponse->assertStatus(200);
        $this->assertEquals('ضمان كنزين الذهبي للدفع الآمن', $cartResponse->json('data.content.trust_headline_ar'));

        // 3. Confirm persistence via public endpoint
        $publicResponse = $this->getJson('/api/v1/content/site-wide');
        $publicResponse->assertStatus(200);
        $this->assertFalse($publicResponse->json('data.sections.site_shell.ticker_enabled'));
        $this->assertEquals('ضمان كنزين الذهبي للدفع الآمن', $publicResponse->json('data.sections.checkout_cart.trust_headline_ar'));

        // 4. Verify audit log entry
        $this->assertDatabaseHas('admin_activity_logs', [
            'actor_user_id' => $admin->id,
            'action' => 'cms.landing_updated',
            'target_id' => 'landing.site_shell',
        ]);
    }

    public function test_admin_updating_with_malicious_script_is_sanitized(): void
    {
        [$admin, $headers] = $this->createAdmin();

        $payload = [
            'hero_title_en' => 'Promotional Raffles <script>alert("hacked")</script>',
            'hero_title_ar' => 'سحوبات كنزين الترويجية <img src="x" onerror="alert(1)">',
        ];

        $response = $this->withHeaders($headers)->putJson('/api/v1/admin/cms/landing/raffle_arena', $payload);
        $response->assertStatus(200);

        // Scripts/tags stripped
        $this->assertEquals('Promotional Raffles alert("hacked")', $response->json('data.content.hero_title_en'));
        $this->assertEquals('سحوبات كنزين الترويجية', $response->json('data.content.hero_title_ar'));
    }

    public function test_unauthenticated_and_unauthorized_admin_access_are_rejected(): void
    {
        // Unauthenticated access fails with 401
        $this->getJson('/api/v1/admin/cms/landing?scope=all')->assertStatus(401);
        $this->putJson('/api/v1/admin/cms/landing/site_shell', ['ticker_enabled' => false])->assertStatus(401);

        // User without capability fails with 403
        [$nonAdmin, $headers] = $this->createAdmin(withCapability: false);
        $this->withHeaders($headers)->getJson('/api/v1/admin/cms/landing?scope=all')->assertStatus(403);
        $this->withHeaders($headers)->putJson('/api/v1/admin/cms/landing/site_shell', ['ticker_enabled' => false])->assertStatus(403);
    }

    public function test_visible_to_hidden_and_active_to_inactive_lifecycle(): void
    {
        [$admin, $headers] = $this->createAdmin();

        // 1. Initial public state: visible
        $publicInit = $this->getJson('/api/v1/content/site-wide');
        $this->assertTrue($publicInit->json('data.sections.course_detail.is_visible'));
        $this->assertTrue($publicInit->json('data.sections.site_shell.whatsapp_enabled'));

        // 2. Admin sets is_visible = false and whatsapp_enabled = false
        $updateResp = $this->withHeaders($headers)->putJson('/api/v1/admin/cms/landing/course_detail', [
            'is_visible' => false,
            'guarantee_headline_en' => 'Updated Guarantee Headline',
        ]);
        $updateResp->assertStatus(200);
        $this->assertFalse($updateResp->json('data.content.is_visible'));

        $shellResp = $this->withHeaders($headers)->putJson('/api/v1/admin/cms/landing/site_shell', [
            'whatsapp_enabled' => false,
            'social_facebook_enabled' => false,
            'social_tiktok_enabled' => false,
            'social_instagram_url' => '',
        ]);
        $shellResp->assertStatus(200);
        $this->assertFalse($shellResp->json('data.content.whatsapp_enabled'));
        $this->assertFalse($shellResp->json('data.content.social_facebook_enabled'));
        $this->assertFalse($shellResp->json('data.content.social_tiktok_enabled'));
        $this->assertSame('', $shellResp->json('data.content.social_instagram_url'));

        // 3. Confirm public consumption reflects state transition
        $publicUpdated = $this->getJson('/api/v1/content/site-wide');
        $this->assertFalse($publicUpdated->json('data.sections.course_detail.is_visible'));
        $this->assertEquals('Updated Guarantee Headline', $publicUpdated->json('data.sections.course_detail.guarantee_headline_en'));
        $this->assertFalse($publicUpdated->json('data.sections.site_shell.whatsapp_enabled'));
        $this->assertFalse($publicUpdated->json('data.sections.site_shell.social_facebook_enabled'));
        $this->assertFalse($publicUpdated->json('data.sections.site_shell.social_tiktok_enabled'));
        $this->assertSame('', $publicUpdated->json('data.sections.site_shell.social_instagram_url'));
        $this->assertTrue($publicUpdated->json('data.sections.site_shell.social_youtube_enabled'));
    }

    public function test_repeatable_content_ordering_and_manipulation(): void
    {
        [$admin, $headers] = $this->createAdmin();

        // Manage repeatable suggested queries in search_page
        $reorderedQueriesEn = [
            'Query B (First)',
            'Query A (Second)',
            'Query C (Third)',
        ];

        $resp = $this->withHeaders($headers)->putJson('/api/v1/admin/cms/landing/search_page', [
            'suggested_queries_en' => $reorderedQueriesEn,
            'search_tips_items_en' => ['Tip 1', 'Tip 2'],
        ]);

        $resp->assertStatus(200);
        $this->assertEquals($reorderedQueriesEn, $resp->json('data.content.suggested_queries_en'));

        // Public site-wide reflects the exact array ordering
        $publicResp = $this->getJson('/api/v1/content/site-wide');
        $this->assertEquals($reorderedQueriesEn, $publicResp->json('data.sections.search_page.suggested_queries_en'));
    }

    public function test_cms_updates_cannot_mutate_financial_or_draw_invariants(): void
    {
        [$admin, $headers] = $this->createAdmin();

        // 1. Create a course and draw in DB
        $course = Course::create([
            'slug' => 'welding-pro',
            'title_en' => 'Professional Welding',
            'title_ar' => 'اللحام الاحترافي',
            'description_en' => 'Trade course',
            'description_ar' => 'دورة مهنية',
            'bundle_price_cents' => 1000,
            'bundle_promotional_tickets' => 15,
            'cover_image_url' => 'https://example.com/cover.jpg',
            'status' => 'published',
        ]);

        // 2. Attempt to pass rogue financial properties in CMS payload
        $payload = [
            'bundle_promo_title_en' => 'Super Promo Title',
            'bundle_price_cents' => 50, // Malicious override attempt
            'price' => 0,               // Malicious attempt
        ];

        $resp = $this->withHeaders($headers)->putJson('/api/v1/admin/cms/landing/course_detail', $payload);
        $resp->assertStatus(200);

        // 3. Verify CMS stored only allowed presentation fields
        $this->assertEquals('Super Promo Title', $resp->json('data.content.bundle_promo_title_en'));

        // 4. Verify authoritative database Course entity remained 100% untouched
        $freshCourse = Course::find($course->id);
        $this->assertEquals(1000, $freshCourse->bundle_price_cents);
        $this->assertEquals(15, $freshCourse->bundle_promotional_tickets);
    }

    public function test_legacy_three_track_defaults_auto_upgrade_to_four_tracks_while_preserving_custom_edits(): void
    {
        PlatformSetting::create([
            'key' => 'landing.raffle_arena',
            'value' => [
                'hero_badge_en' => 'Custom Admin Badge',
                'hero_title_en' => 'KNZiN 3-Track Programmatic Draw Arena',
                'hero_title_ar' => 'مسارات السحب البرمجي المباشر كنزين',
                'hero_description_en' => 'Track your ticket live across the 3 Programmatic Draw Tracks: Daily Blue Track ($6,000), Weekly Green U-Track ($30,000), and Monthly Gold U-Track ($100,000) plus the Last 10 Winners.',
                'hero_description_ar' => 'تابع تذكرتك مباشرة داخل مسارات السحب الثلاثة: المسار اليومي الأزرق ($6,000)، المسار الأسبوعي الأخضر ($30,000)، والمسار الشهري الذهبي الكبير ($100,000) مع قائمة آخر 10 فائزين.',
            ],
            'description' => 'Site-Wide CMS section: raffle_arena',
        ]);

        $response = $this->getJson('/api/v1/content/site-wide');
        $response->assertStatus(200);

        $raffleArena = $response->json('data.sections.raffle_arena');
        $this->assertEquals('Custom Admin Badge', $raffleArena['hero_badge_en']);
        $this->assertEquals('KNZiN 4-Track Programmatic Draw Arena', $raffleArena['hero_title_en']);
        $this->assertEquals('مسارات السحب البرمجي الأربعة المباشرة كنزين', $raffleArena['hero_title_ar']);
        $this->assertStringContainsString(
            'Hourly Violet Track ($100), Daily Blue Track ($6,000), Weekly Green U-Track ($30,000), and Monthly Gold U-Track ($100,000)',
            $raffleArena['hero_description_en']
        );
        $this->assertStringContainsString(
            'المسار الساعي البنفسجي ($100)، المسار اليومي الأزرق ($6,000)',
            $raffleArena['hero_description_ar']
        );
    }

    public function test_legacy_ninety_day_affiliate_cms_copy_auto_upgrades_to_permanent_code_and_cookie_copy_while_preserving_custom_edits(): void
    {
        PlatformSetting::create([
            'key' => 'landing.affiliate_portal',
            'value' => [
                'badge_ar' => 'شارة مخصصة للإدارة',
                'banner_subtitle_ar' => 'شارك المعرفة التطبيقية واكسب 40% من قيمة كل دورة أو جزء يشتريه متابعوك مع حفظ الكود لمدة 90 يوماً.',
                'banner_subtitle_en' => 'Share applied skills and earn 40% of every course or part purchased by your audience with 90-day referral persistence.',
                'coprize_rules_title_ar' => 'ضمان الكوكيز الذكي لمدة 90 يوماً',
                'coprize_rules_title_en' => '90-Day Smart Cookie Guarantee',
                'coprize_rules_desc_ar' => 'عند دخول أي زائر عبر رابط الإحالة الخاص بك، يحفظ النظام كودك في متصفحه لمدة 90 يوماً ويربطه بحسابه عند التسجيل لضمان حصولك على نسبة الـ 40% حتى لو اشترى بعد أسابيع!',
                'coprize_rules_desc_en' => 'When a visitor lands via your referral link, your code is stored for 90 days and bound to their account on signup/login so you always earn your 40% commission even if they buy weeks later!',
                'onboarding_points_ar' => [
                    'عمولة نقدية مباشرة 40% ($4.00 عن كل باقة $10 و $0.80 عن كل جزء $2)',
                    'كوكيز ذكي محفوظ لمدة 90 يوماً يضمن نسبتك حتى لو اشترى الزائر لاحقاً',
                ],
                'onboarding_points_en' => [
                    'Direct 40% USD cash commission ($4.00 per $10 bundle, $0.80 per $2 part)',
                    '90-day smart referral cookie guarantees your commission on delayed purchases',
                ],
            ],
            'description' => 'Site-Wide CMS section: affiliate_portal',
        ]);

        $response = $this->getJson('/api/v1/content/site-wide');
        $response->assertStatus(200);

        $portal = $response->json('data.sections.affiliate_portal');
        $this->assertEquals('شارة مخصصة للإدارة', $portal['badge_ar']);
        $this->assertStringContainsString('حفظ دائم للكود والكوكيز', $portal['banner_subtitle_ar']);
        $this->assertStringNotContainsString('90 يوماً', $portal['banner_subtitle_ar']);
        $this->assertStringNotContainsString('90-day', strtolower($portal['banner_subtitle_en']));
        $this->assertEquals('ضمان الحفظ الدائم للكود والكوكيز', $portal['coprize_rules_title_ar']);
        $this->assertEquals('Permanent Code & Cookie Guarantee', $portal['coprize_rules_title_en']);
        $this->assertStringContainsString('حفظ دائم للكود والكوكيز', $portal['coprize_rules_desc_ar']);
        $this->assertStringNotContainsString('90 يوماً', $portal['coprize_rules_desc_ar']);
        $this->assertStringNotContainsString('90 days', strtolower($portal['coprize_rules_desc_en']));
        $this->assertStringContainsString('حفظ دائم للكود والكوكيز', $portal['onboarding_points_ar'][1]);
        $this->assertStringNotContainsString('90-day', strtolower($portal['onboarding_points_en'][1]));
    }
}

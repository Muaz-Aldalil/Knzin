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
        $this->assertEquals('Promotional Cash Draws', $sections['raffle_arena']['hero_badge_en']);
        $this->assertEquals('KNZiN 4-Track Programmatic Draw Arena', $sections['raffle_arena']['hero_title_en']);
        $this->assertStringContainsString('Hourly Violet Track ($100), Daily Blue Track ($6,000), Weekly Green Track ($30,000), and Monthly Gold Track ($100,000)', $sections['raffle_arena']['hero_description_en']);
        $this->assertStringContainsString('المسار الساعي البنفسجي ($100)، المسار اليومي الأزرق ($6,000)', $sections['raffle_arena']['hero_description_ar']);
        $this->assertEquals('Hourly Cash Draw', $sections['raffle_arena']['hourly_badge_en']);
        $this->assertStringContainsString('$100', $sections['raffle_arena']['hourly_description_en']);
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
        $this->assertEquals('مسارات السحب البرمجي الأربعة المباشرة في كنزين', $raffleArena['hero_title_ar']);
        $this->assertStringContainsString(
            'Hourly Violet Track ($100), Daily Blue Track ($6,000), Weekly Green Track ($30,000), and Monthly Gold Track ($100,000)',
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

    public function test_cms_copy_audit_normalization_auto_upgrades_legacy_strings_while_preserving_custom_admin_edits(): void
    {
        PlatformSetting::create([
            'key' => 'landing.hero',
            'value' => [
                'heading_ar' => 'كنزين : حيث تلتقي خبرة المستشارين الاقتصاديين بفرصة الفوز لتمويل مشروعك الشخصي',
                'subheading_ar' => 'نحن نؤمن بأن الشباب يحتاجون إلى المهارة ورأس المال معاً. لذلك في كنزين، نمنحك التدريب التطبيقي وندعمك بفرصة ربح تمويل مالي حقيقي لتبدأ رحلتك الخاصة.',
                'latest_winners_cta_en' => 'Explore all',
                'badge_en' => 'Custom Admin Hero Badge',
            ],
            'description' => 'Site-Wide CMS section: hero',
        ]);

        PlatformSetting::create([
            'key' => 'landing.legal_compliance',
            'value' => [
                'legal_statement_en' => 'I agree to the Terms, Conditions, and Privacy Policy, acknowledging that I am purchasing educational digital content, and the attached draw tickets are free non-refundable promotional gifts.',
                'kyc_notice_ar' => 'تُسحب الجوائز النقدية بالدولار الأمريكي ($100 ساعياً، $6,000 يومياً، $30,000 أسبوعياً، $100,000 شهرياً) لحاملي التذاكر الفعالة.',
                'kyc_notice_en' => 'Cash prizes in USD ($100 Hourly, $6,000 Daily, $30,000 Weekly, $100,000 Monthly) are drawn for active ticket holders.',
            ],
            'description' => 'Site-Wide CMS section: legal_compliance',
        ]);

        PlatformSetting::create([
            'key' => 'landing.referral_faq',
            'value' => [
                'items' => [
                    [
                        'id' => 'faq-1',
                        'question_ar' => 'هل أنا أشتري تذكرة سحب أم دورة تدريبية؟',
                        'question_en' => 'Am I buying a lottery ticket or a training course?',
                        'answer_ar' => 'أنت تشتري محتوى تعليمياً ومهنياً 100%.',
                        'answer_en' => 'You are 100% purchasing educational vocational content. Sweepstakes tickets are free promotional gifts attached to motivate learners and have no independent purchase value.',
                    ],
                    [
                        'id' => 'faq-2',
                        'question_ar' => 'كيف يتم تحديد الفائز في السحوبات؟',
                        'question_en' => 'How is the winner determined in promotional draws?',
                        'answer_ar' => 'إجابة مخصصة من الإدارة',
                        'answer_en' => 'Custom admin answer',
                    ],
                    [
                        'id' => 'faq-3',
                        'question_ar' => 'متى وكيف أستلم أرباحي من برنامج شركاء الـ 40%؟',
                        'question_en' => 'When and how do I receive my 40% partner earnings?',
                        'answer_ar' => 'تُضاف عمولة الـ 40% فور إتمام الطلب ($4.00 للباقة الكاملة و $0.67 للجزء)، ويمكنك طلب السحب اليدوي عبر ويسترن يونيون بمجرد بلوغ رصيدك $15.',
                        'answer_en' => 'Your 40% commission is credited upon order completion.',
                    ],
                ],
            ],
            'description' => 'Site-Wide CMS section: referral_faq',
        ]);

        PlatformSetting::create([
            'key' => 'landing.free_referral_card',
            'value' => [
                'card_text_ar' => 'شارك رابط الإحالة الخاص بك؛ عند تسجيل 5 أصدقاء عبر رابطك تحصل على تذكرة سحب مجانية إضافية تلقائياً.',
                'card_text_en' => 'Share your referral link; when 5 friends register via your link, you automatically receive 1 bonus draw ticket.',
            ],
            'description' => 'Site-Wide CMS section: free_referral_card',
        ]);

        PlatformSetting::create([
            'key' => 'landing.affiliate_portal',
            'value' => [
                'badge_ar' => 'برنامج شركاء كنزيْن الرسمي',
                'policy_notice_text_en' => 'The minimum payout threshold is $15.00. Transfers are settled manually via Western Union or direct contact.',
                'share_message_template_en' => "My friend, don't miss this opportunity! The \"KNZiN\" platform has opened its doors to offer you two real treasures: the \"Treasure of Knowledge\" to build your business from scratch, and the \"Treasure of the Prize\" to win $100,000 in funding for your project!\nGet the course and your free draw ticket now via this link:\n[رابط_الإحالة_هنا]",
            ],
            'description' => 'Site-Wide CMS section: affiliate_portal',
        ]);

        $response = $this->getJson('/api/v1/content/site-wide');
        $response->assertStatus(200);
        $sections = $response->json('data.sections');

        // Hero: normalized spacing/parity, custom admin badge preserved
        $this->assertEquals('Custom Admin Hero Badge', $sections['hero']['badge_en']);
        $this->assertStringStartsWith('كنزين: حيث', $sections['hero']['heading_ar']);
        $this->assertStringContainsString('الشباب الطموح', $sections['hero']['subheading_ar']);
        $this->assertEquals('Explore all winners', $sections['hero']['latest_winners_cta_en']);

        // Legal compliance: real KYC notice & non-exchangeable parity
        $this->assertStringContainsString('non-exchangeable', $sections['legal_compliance']['legal_statement_en']);
        $this->assertStringContainsString('KYC', $sections['legal_compliance']['kyc_notice_ar']);
        $this->assertStringContainsString('government-issued ID', $sections['legal_compliance']['kyc_notice_en']);

        // FAQ: no "lottery", enrollment FAQ #4 appended, custom faq-2 preserved
        $this->assertCount(4, $sections['referral_faq']['items']);
        $this->assertStringNotContainsString('lottery', strtolower($sections['referral_faq']['items'][0]['question_en']));
        $this->assertEquals('إجابة مخصصة من الإدارة', $sections['referral_faq']['items'][1]['answer_ar']);
        $this->assertStringContainsString('الـ40%', $sections['referral_faq']['items'][2]['question_ar']);
        $this->assertEquals('faq-4', $sections['referral_faq']['items'][3]['id']);

        // Free referral card: aligned with 3 referred course buyers rule (DEC-028)
        $this->assertStringContainsString('شراء 3 مستخدمين', $sections['free_referral_card']['card_text_ar']);
        $this->assertStringContainsString('3 referred users purchase', $sections['free_referral_card']['card_text_en']);

        // Affiliate portal: tashkeel removed, EN payout reset parity, EN {referral_url} placeholder
        $this->assertEquals('برنامج شركاء كنزين الرسمي', $sections['affiliate_portal']['badge_ar']);
        $this->assertStringContainsString('reset to zero', $sections['affiliate_portal']['policy_notice_text_en']);
        $this->assertStringContainsString('{referral_url}', $sections['affiliate_portal']['share_message_template_en']);
        $this->assertStringNotContainsString('[رابط_الإحالة_هنا]', $sections['affiliate_portal']['share_message_template_en']);
    }
}

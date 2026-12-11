<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\PlatformSetting;
use App\Models\User;
use App\Services\Admin\AdminAuditContext;
use App\Services\Admin\AdminAuditWriter;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;

class LandingCmsService
{
    public const LANDING_SECTIONS = [
        'hero',
        'skill_capital',
        'courses_display',
        'promotional_banner',
        'promotional_referral',
        'free_referral_card',
        'legal_compliance',
        'referral_faq',
        'ticket_ladder',
        'affiliate_referral',
        'draw_content',
    ];

    public const SITE_WIDE_SECTIONS = [
        'site_shell',
        'raffle_arena',
        'course_detail',
        'lesson_player',
        'affiliate_portal',
        'learner_dashboard',
        'checkout_cart',
        'search_page',
        'system_notices',
        'feature_toggles',
    ];

    public const ALL_SECTIONS = [
        'hero',
        'skill_capital',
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
        'system_notices',
        'feature_toggles',
    ];

    /**
     * Backward-compatible alias for existing landing tests.
     */
    public const SECTIONS = self::LANDING_SECTIONS;

    public const CACHE_PREFIX = 'cms_sections_v2_';

    /**
     * Legacy 3-track default strings that auto-upgrade to 4-track defaults when untouched by Admin.
     */
    private const LEGACY_THREE_TRACK_STRINGS = [
        'hero' => [
            'hero_image_url' => [
                '/images/hero/hero-direction-1-architectural-stage.jpg',
                '/images/hero/hero-direction-1-architectural-stage-mobile.jpg',
            ],
            'heading_ar' => [
                'كنزين : حيث تلتقي خبرة المستشارين الاقتصاديين بفرصة الفوز لتمويل مشروعك الشخصي',
            ],
            'subheading_ar' => [
                'نحن نؤمن بأن الشباب يحتاجون إلى المهارة ورأس المال معاً. لذلك في كنزين، نمنحك التدريب التطبيقي وندعمك بفرصة ربح تمويل مالي حقيقي لتبدأ رحلتك الخاصة.',
            ],
            'latest_winners_cta_en' => [
                'Explore all',
            ],
        ],
        'courses_display' => [
            'section_subtitle_ar' => [
                'اختر الدورة المهنية التي تناسب طموحك — الجزء بـ $1.67 أو الكورس كامل 6 أجزاء بـ $10.',
            ],
            'bundle_badge_text_ar' => [
                'الكورس كامل 6 أجزاء بـ $10',
            ],
        ],
        'promotional_banner' => [
            'headline_ar' => ['سحوبات كنزين النقدية: يومي $6,000 | أسبوعي $30,000 | شهري $100,000'],
            'headline_en' => ['KNZiN Cash Draws: Daily $6,000 | Weekly $30,000 | Monthly $100,000'],
            'subheadline_ar' => [
                'كل جزء تدريبي بـ $1.67 يمنحك تذكرة سحب واحدة، وعند شراء الكورس كاملاً (6 أجزاء بـ $10) تحصل على 12 تذكرة سحب!',
            ],
        ],
        'free_referral_card' => [
            'card_text_ar' => [
                'شارك رابط الإحالة الخاص بك؛ عند تسجيل 5 أصدقاء عبر رابطك تحصل على تذكرة سحب مجانية إضافية تلقائياً.',
            ],
            'card_text_en' => [
                'Share your referral link; when 5 friends register via your link, you automatically receive 1 bonus draw ticket.',
            ],
        ],
        'legal_compliance' => [
            'legal_statement_en' => [
                'I agree to the Terms, Conditions, and Privacy Policy, acknowledging that I am purchasing educational digital content, and the attached draw tickets are free non-refundable promotional gifts.',
            ],
            'kyc_notice_ar' => [
                'تُسحب الجوائز النقدية بالدولار الأمريكي ($6,000 يومياً، $30,000 أسبوعياً، $100,000 شهرياً) لحاملي التذاكر الفعالة.',
                'تُسحب الجوائز النقدية بالدولار الأمريكي ($100 ساعياً، $6,000 يومياً، $30,000 أسبوعياً، $100,000 شهرياً) لحاملي التذاكر الفعالة.',
            ],
            'kyc_notice_en' => [
                'Cash prizes in USD ($6,000 Daily, $30,000 Weekly, $100,000 Monthly) are drawn for active ticket holders.',
                'Cash prizes in USD ($100 Hourly, $6,000 Daily, $30,000 Weekly, $100,000 Monthly) are drawn for active ticket holders.',
            ],
        ],
        'ticket_ladder' => [
            'bundle_rate_text_ar' => [
                '12 تذكرة سحب مع الكورس الكامل 6 أجزاء ($10) — مضاعفة الفرص!',
            ],
        ],
        'draw_content' => [
            'hall_of_fame_subtitle_ar' => ['قائمة أحدث الفائزين في السحب اليومي ($6,000) والأسبوعي ($30,000) والشهري الكبير ($100,000).'],
            'hall_of_fame_subtitle_en' => ['Latest verified winners across the Daily ($6,000), Weekly ($30,000), and Monthly Grand ($100,000) cash draws.'],
            'podcast_title_en' => ['In-Platform 3-Track Programmatic Draw System'],
            'podcast_description_ar' => ['تابع حركة المؤشر البرمجي المباشر على المسار الأزرق اليومي، المسار الأخضر الأسبوعي، والمسار الذهبي الشهري.'],
            'podcast_description_en' => [
                'Follow the live programmatic pointer across the Daily Blue Track, Weekly Green U-Track, and Monthly Gold U-Track.',
                'Follow the live programmatic pointer across the Hourly Violet Track, Daily Blue Track, Weekly Green U-Track, and Monthly Gold U-Track.',
            ],
        ],
        'raffle_arena' => [
            'hero_badge_ar' => ['نظام السحوبات القانوني المرخص'],
            'hero_badge_en' => ['Licensed Promotional Draws'],
            'hero_title_ar' => [
                'مسارات السحب البرمجي المباشر كنزين',
                'مسارات السحب البرمجي المباشر — كنزين',
                'مسارات السحب البرمجي الأربعة المباشرة كنزين',
            ],
            'hero_title_en' => ['KNZiN 3-Track Programmatic Draw Arena'],
            'hero_description_ar' => ['تابع تذكرتك مباشرة داخل مسارات السحب الثلاثة: المسار اليومي الأزرق ($6,000)، المسار الأسبوعي الأخضر ($30,000)، والمسار الشهري الذهبي الكبير ($100,000) مع قائمة آخر 10 فائزين.'],
            'hero_description_en' => [
                'Track your ticket live across the 3 Programmatic Draw Tracks: Daily Blue Track ($6,000), Weekly Green U-Track ($30,000), and Monthly Gold U-Track ($100,000) plus the Last 10 Winners.',
                'Track your ticket live across the 4 Programmatic Draw Tracks: Hourly Violet Track ($100), Daily Blue Track ($6,000), Weekly Green U-Track ($30,000), and Monthly Gold U-Track ($100,000) plus the Last 10 Winners.',
            ],
            'bundle_title_ar' => ['شراء الكورس الكامل (6 أجزاء بـ $10)'],
        ],
        'course_detail' => [
            'bundle_promo_title_ar' => ['الكورس كامل (6 أجزاء) بـ $10 + 12 تذكرة سحب'],
        ],
        'lesson_player' => [
            'paywall_subheadline_ar' => ['اشترك في هذا الجزء بـ $1.67 فقط، أو احصل على الكورس الكامل 6 أجزاء بـ $10.'],
        ],
        'learner_dashboard' => [
            'empty_desc_ar' => ['ابدأ باكتساب مهارات عملية بـ $1.67 فقط للجزء (+ 1 تذكرة) أو $10 للكورس الكامل (+ 12 تذكرة سحب).'],
        ],
        'checkout_cart' => [
            'trust_headline_ar' => ['دفع إلكتروني فوري ومضمون بالدولار ($1.67 للجزء | $10 للكورس الكامل)'],
            'order_ticket_reassurance_ar' => ['يمكنك معاينة تذاكرك ومراقبتها في مسارات السحب الثلاثة في أي وقت.'],
            'order_ticket_reassurance_en' => ['You can view and track your minted tickets across the 3 Draw Tracks anytime.'],
        ],
        'promotional_referral' => [
            'title_ar' => ['شركاء الـ 40% — برنامج الإحالة الترويجي'],
            'description_ar' => [
                'شارك رابط إحالتك واكسب 40% عمولة نقدية فورية بالدولار ($4.00 عن كل باقة $10 و $0.80 عن كل جزء $2) مع كوكيز ذكي محفوظ لمدة 90 يوماً!',
                'شارك رابط إحالتك واكسب 40% عمولة نقدية فورية بالدولار ($4.00 عن كل باقة $10 و $0.67 عن كل جزء $1.67) مع حفظ دائم للكود والكوكيز!',
            ],
            'description_en' => [
                'Share your referral link and earn 40% instant USD cash commission ($4.00 per $10 bundle and $0.80 per $2 part) backed by a 90-day persistent cookie!',
            ],
            'coprize_badge_ar' => [
                'كوكيز ذكي محفوظ لمدة 90 يوماً',
            ],
            'coprize_badge_en' => [
                '90-Day Smart Referral Persistence',
            ],
            'cta_label_ar' => ['انضم إلى شركاء الـ 40%'],
        ],
        'affiliate_referral' => [
            'hero_title_ar' => ['شركاء الـ 40%: شارك المعرفة واكسب بالدولار'],
            'hero_subtitle_ar' => [
                'اربح عمولة نقدية مباشرة 40% عن كل مشترك يشتري عبر رابطك — حتى لو اشترى بعد أيام أو أسابيع بفضل الكوكيز الذكي المحفوظ لمدة 90 يوماً.',
            ],
            'hero_subtitle_en' => [
                'Earn 40% direct USD cash commission on every learner who buys via your link — even days or weeks later thanks to our 90-day smart referral cookie.',
            ],
            'how_it_works_ar' => [
                '1. انسخ رابطك الفريد. 2. يزور المشترك الموقع ويُحفظ الكود لمدة 90 يوماً. 3. تستلم 40% عمولة نقدية فورية عند شرائه.',
            ],
            'how_it_works_en' => [
                '1. Copy your unique link. 2. Visitor lands and cookie persists for 90 days. 3. Earn 40% instant USD commission when they buy.',
            ],
        ],
        'affiliate_portal' => [
            'badge_ar' => ['برنامج شركاء كنزيْن الرسمي'],
            'onboarding_title_ar' => ['شركاء الـ 40% — بوابة المروجين وصناع المحتوى'],
            'banner_title_ar' => ['برنامج شركاء الـ 40% الرسمي'],
            'banner_subtitle_ar' => [
                'شارك المعرفة التطبيقية واكسب 40% من قيمة كل دورة أو جزء يشتريه متابعوك مع حفظ الكود لمدة 90 يوماً.',
            ],
            'banner_subtitle_en' => [
                'Share applied skills and earn 40% of every course or part purchased by your audience with 90-day referral persistence.',
            ],
            'policy_notice_text_en' => [
                'The minimum payout threshold is $15.00. Transfers are settled manually via Western Union or direct contact.',
            ],
            'coprize_rules_title_ar' => [
                'ضمان الكوكيز الذكي لمدة 90 يوماً',
            ],
            'coprize_rules_title_en' => [
                '90-Day Smart Cookie Guarantee',
            ],
            'coprize_rules_desc_ar' => [
                'عند دخول أي زائر عبر رابط الإحالة الخاص بك، يحفظ النظام كودك في متصفحه لمدة 90 يوماً ويربطه بحسابه عند التسجيل لضمان حصولك على نسبة الـ 40% حتى لو اشترى بعد أسابيع!',
                'عند دخول أي زائر عبر رابط الإحالة الخاص بك، يتم حفظ دائم للكود والكوكيز في متصفحه وربطه بحسابه مدى الحياة عند التسجيل أو الشراء لضمان حصولك على نسبة الـ 40% حتى لو اشترى بعد سنة أو أكثر!',
            ],
            'coprize_rules_desc_en' => [
                'When a visitor lands via your referral link, your code is stored for 90 days and bound to their account on signup/login so you always earn your 40% commission even if they buy weeks later!',
            ],
            'bonus_progress_hint_ar' => [
                'تحصل تلقائياً على تذكرة سحب إضافية مجانية عند تسجيل 5 أصدقاء عبر رابطك.',
                'تحصل تلقائياً على تذكرة سحب إضافية مجانية عند تسجيل 3 أصدقاء عبر رابطك.',
            ],
            'bonus_progress_hint_en' => [
                'Automatically receive 1 free bonus draw ticket for every 5 verified signups via your link.',
                'Automatically receive 1 free bonus draw ticket for every 3 verified signups via your link.',
            ],
            'share_message_template_ar' => [
                "صديقي، لا تفوت هذه الفرصة! منصة \"كَنزَين\" فتحت أبوابها لتقدم لك كنزين حقيقيين: \"كنز المعرفة\" لتأسيس مشروعك من الصفر، و\"كنز الجائزة\" لتربح تمويلاً لمشروعك بقيمة 100,000 دولار!\nاحصل على الكورس وتذكرة السحب المجانية الآن عبر هذا الرابط:\n[رابط_الإحالة_هنا]",
            ],
            'share_message_template_en' => [
                "My friend, don't miss this opportunity! The \"KNZiN\" platform has opened its doors to offer you two real treasures: the \"Treasure of Knowledge\" to build your business from scratch, and the \"Treasure of the Prize\" to win $100,000 in funding for your project!\nGet the course and your free draw ticket now via this link:\n[رابط_الإحالة_هنا]",
            ],
        ],
    ];

    public function __construct(
        protected AdminAuditWriter $auditWriter
    ) {
    }

    /**
     * Centralize CMS cache invalidation across LANDING_SECTIONS, SITE_WIDE_SECTIONS, ALL_SECTIONS,
     * legacy cms_sections_* keys, and optional single-section hash keys, then trigger Next.js revalidation.
     */
    public static function flushCmsCache(?string $sectionKey = null): void
    {
        foreach ([self::LANDING_SECTIONS, self::SITE_WIDE_SECTIONS, self::ALL_SECTIONS] as $group) {
            $hash = md5(implode(',', $group));
            Cache::forget(self::CACHE_PREFIX . $hash);
            Cache::forget('cms_sections_' . $hash);
        }

        if ($sectionKey !== null && $sectionKey !== '') {
            Cache::forget(self::CACHE_PREFIX . md5($sectionKey));
            Cache::forget(self::CACHE_PREFIX . $sectionKey);
            Cache::forget('cms_sections_' . md5($sectionKey));
        }

        Cache::forget(PlatformSettingsService::CACHE_KEY_ALL);
        self::triggerFrontendRevalidation(['cms']);
    }

    /**
     * Best-effort non-blocking webhook to revalidate Next.js Data Cache tags on demand.
     *
     * @param  array<int, string>  $tags
     */
    public static function triggerFrontendRevalidation(array $tags): void
    {
        $cleanTags = array_values(array_unique(array_filter(array_map('strval', $tags))));
        if (empty($cleanTags)) {
            return;
        }

        $secret = trim((string) config('knzin.revalidate_secret', env('REVALIDATE_SECRET', '')));
        if ($secret === '') {
            return;
        }

        if (app()->environment('testing') && !config('knzin.enable_revalidate_in_tests', false)) {
            return;
        }

        $internalUrl = rtrim((string) config('knzin.frontend_internal_url', env('FRONTEND_INTERNAL_URL', '')), '/');
        $frontendUrl = rtrim((string) config('app.frontend_url', env('FRONTEND_URL', 'http://127.0.0.1:3000')), '/');
        $candidateOrigins = array_values(array_unique(array_filter([
            $internalUrl,
            'http://127.0.0.1:3000',
            $frontendUrl,
        ])));

        foreach ($candidateOrigins as $origin) {
            try {
                $response = Http::timeout(0.8)
                    ->withHeaders(['x-revalidate-secret' => $secret])
                    ->post("{$origin}/api/revalidate", ['tags' => $cleanTags]);

                if ($response->successful()) {
                    return;
                }
            } catch (\Throwable) {
                // Non-blocking best-effort cache revalidation — try next origin
            }
        }
    }

    /**
     * Get all legacy landing CMS sections with saved values merged over canonical defaults.
     * Preserves strict assertion counts for existing landing tests.
     */
    public function getAllSections(): array
    {
        return $this->getSectionsList(self::LANDING_SECTIONS);
    }

    /**
     * Get all 21 site-wide CMS sections covering the entire application.
     */
    public function getAllCmsSections(): array
    {
        return $this->getSectionsList(self::ALL_SECTIONS);
    }

    /**
     * Internal helper to load and merge section lists against platform_settings.
     */
    protected function getSectionsList(array $sectionList): array
    {
        $cacheKey = self::CACHE_PREFIX . md5(implode(',', $sectionList));

        return Cache::remember($cacheKey, 300, function () use ($sectionList) {
            $keys = array_map(fn ($s) => "landing.{$s}", $sectionList);
            $settings = PlatformSetting::whereIn('key', $keys)->get()->keyBy('key');

            $result = [];
            foreach ($sectionList as $section) {
                $key = "landing.{$section}";
                $setting = $settings->get($key);
                $default = $this->getDefaults($section);
                $content = $this->mergeSectionWithDefaults($section, $default, $setting && is_array($setting->value) ? $setting->value : null);

                $result[$section] = [
                    'section' => $section,
                    'content' => $content,
                    'updated_at' => $setting?->updated_at?->toIso8601String(),
                    'updated_by_user_id' => $setting?->updated_by_user_id,
                ];
            }

            return $result;
        });
    }

    /**
     * Get a specific section with default fallbacks.
     */
    public function getSection(string $section): array
    {
        if (!in_array($section, self::ALL_SECTIONS, true)) {
            throw ValidationException::withMessages([
                'section' => ["Unknown CMS section: '{$section}'"],
            ]);
        }

        $key = "landing.{$section}";
        $setting = PlatformSetting::where('key', $key)->first();
        $default = $this->getDefaults($section);
        $content = $this->mergeSectionWithDefaults($section, $default, $setting && is_array($setting->value) ? $setting->value : null);

        return [
            'section' => $section,
            'content' => $content,
            'updated_at' => $setting?->updated_at?->toIso8601String(),
            'updated_by_user_id' => $setting?->updated_by_user_id,
        ];
    }

    /**
     * Merge stored section values over canonical defaults and auto-upgrade legacy 3-item ticker placeholders.
     */
    protected function mergeSectionWithDefaults(string $section, array $default, ?array $stored): array
    {
        if (!$stored) {
            return $default;
        }

        $merged = array_merge($default, $stored);

        if ($section === 'site_shell' && isset($stored['ticker_announcements']) && is_array($stored['ticker_announcements'])) {
            $items = $stored['ticker_announcements'];
            $ids = array_values(array_filter(array_map(fn ($i) => is_array($i) ? ($i['id'] ?? '') : '', $items)));
            $firstTextAr = is_array($items[0] ?? null) ? ($items[0]['text_ar'] ?? '') : '';

            if (
                $ids === ['ticker-1', 'ticker-2', 'ticker-3'] &&
                str_contains($firstTextAr, 'مشترك جديد انضم إلى الكورس الكامل ($10)')
            ) {
                $merged['ticker_announcements'] = $default['ticker_announcements'];
            }
        }

        if ($section === 'raffle_arena' && isset($merged['hero_title_ar']) && is_string($merged['hero_title_ar'])) {
            $merged['hero_title_ar'] = trim((string) preg_replace('/\s*—\s*/u', ' ', $merged['hero_title_ar']));
        }

        return $this->upgradeLegacyThreeTrackDefaults($section, $default, $merged);
    }

    /**
     * Auto-upgrade stored pre-hourly 3-track canonical defaults without overwriting custom Admin edits.
     */
    protected function upgradeLegacyThreeTrackDefaults(string $section, array $default, array $merged): array
    {
        foreach (self::LEGACY_THREE_TRACK_STRINGS[$section] ?? [] as $field => $legacyValues) {
            if (
                isset($merged[$field], $default[$field]) &&
                is_string($merged[$field]) &&
                in_array(trim($merged[$field]), $legacyValues, true)
            ) {
                $merged[$field] = $default[$field];
            }
        }

        if ($section === 'raffle_arena') {
            if (isset($merged['bundle_perks_ar']) && is_array($merged['bundle_perks_ar'])) {
                foreach ($merged['bundle_perks_ar'] as $idx => $perk) {
                    if ($perk === 'مشاركة تلقائية في السحب اليومي والأسبوعي والشهري') {
                        $merged['bundle_perks_ar'][$idx] = 'مشاركة تلقائية في السحب الساعي واليومي والأسبوعي والشهري';
                    }
                }
            }
            if (isset($merged['bundle_perks_en']) && is_array($merged['bundle_perks_en'])) {
                foreach ($merged['bundle_perks_en'] as $idx => $perk) {
                    if ($perk === 'Automatic entry into Daily, Weekly, and Monthly draws') {
                        $merged['bundle_perks_en'][$idx] = 'Automatic entry into Hourly, Daily, Weekly, and Monthly draws';
                    }
                }
            }
            if (isset($merged['faq_items']) && is_array($merged['faq_items'])) {
                $defaultById = collect($default['faq_items'] ?? [])->keyBy('id');
                foreach ($merged['faq_items'] as $idx => $item) {
                    if (!is_array($item)) {
                        continue;
                    }
                    $id = $item['id'] ?? null;
                    if ($id === 'rf-1' && $defaultById->has('rf-1')) {
                        $defItem = $defaultById->get('rf-1');
                        if (($item['question_ar'] ?? '') === 'كم تذكرة أحصل عليها عند شراء الكورس الكامل مقارنة بالجزء الواحد؟') {
                            $merged['faq_items'][$idx]['question_ar'] = $defItem['question_ar'];
                        }
                        if (($item['answer_ar'] ?? '') === 'يتكون كل كورس من 6 أجزاء: شراء جزء واحد ($2) يمنحك تذكرة سحب واحدة (1)، أما شراء الكورس كاملاً (6 أجزاء دفعة واحدة بـ $10 بدلاً من $12) فيمنحك 12 تذكرة سحب بدلاً من 6.') {
                            $merged['faq_items'][$idx]['answer_ar'] = $defItem['answer_ar'];
                        }
                        if (($item['answer_en'] ?? '') === 'Each course has 6 parts: buying 1 part ($2) grants 1 draw ticket, whereas buying all 6 parts at once ($10 instead of $12) grants 12 draw tickets instead of 6.') {
                            $merged['faq_items'][$idx]['answer_en'] = $defItem['answer_en'];
                        }
                    } elseif ($id === 'rf-2' && $defaultById->has('rf-2')) {
                        $defItem = $defaultById->get('rf-2');
                        if (($item['question_ar'] ?? '') === 'كيف تعمل مسارات السحب الثلاثة؟') {
                            $merged['faq_items'][$idx]['question_ar'] = $defItem['question_ar'];
                        }
                        if (($item['question_en'] ?? '') === 'How do the 3 Programmatic Draw Tracks work?') {
                            $merged['faq_items'][$idx]['question_en'] = $defItem['question_en'];
                        }
                        if (in_array($item['answer_ar'] ?? '', [
                            'تضم المنصة 3 مسارات سحب برمجية: المسار الأزرق اليومي ($6,000)، المسار الأخضر الأسبوعي على شكل حرف U ($30,000)، والمسار الذهبي الشهري الكبير ($100,000) حيث يتحرك المؤشر البرمجي ويستقر على التذكرة الفائزة.',
                            'تضم المنصة 4 مسارات سحب برمجية: المسار الساعي البنفسجي ($100)، المسار الأزرق اليومي ($6,000)، المسار الأخضر الأسبوعي على شكل حرف U ($30,000)، والمسار الذهبي الشهري الكبير ($100,000) حيث يتحرك المؤشر البرمجي ويستقر على التذكرة الفائزة.',
                        ], true)) {
                            $merged['faq_items'][$idx]['answer_ar'] = $defItem['answer_ar'];
                        }
                        if (in_array($item['answer_en'] ?? '', [
                            'The arena features 3 tracks: Daily Blue Straight Track ($6,000), Weekly Green U-Track ($30,000), and Monthly Gold U-Track ($100,000) where the pointer locks onto the winning ticket.',
                            'The arena features 4 tracks: Hourly Violet Track ($100), Daily Blue Straight Track ($6,000), Weekly Green U-Track ($30,000), and Monthly Gold U-Track ($100,000) where the pointer locks onto the winning ticket.',
                        ], true)) {
                            $merged['faq_items'][$idx]['answer_en'] = $defItem['answer_en'];
                        }
                    } elseif ($id === 'rf-3' && $defaultById->has('rf-3')) {
                        $defItem = $defaultById->get('rf-3');
                        if (($item['answer_ar'] ?? '') === 'تظهر قائمة آخر 10 فائزين مباشرة أسفل مسارات السحب الثلاثة في صفحة السحوبات وفي صالة الشرف بالصفحة الرئيسية.') {
                            $merged['faq_items'][$idx]['answer_ar'] = $defItem['answer_ar'];
                        }
                        if (($item['answer_en'] ?? '') === 'The Last 10 Winners are displayed directly below the 3 draw tracks on the Draws page and in the Home Hall of Fame.') {
                            $merged['faq_items'][$idx]['answer_en'] = $defItem['answer_en'];
                        }
                    }
                }
            }
        }

        if ($section === 'site_shell') {
            if (isset($merged['ticker_announcements']) && is_array($merged['ticker_announcements'])) {
                $defaultTickersById = collect($default['ticker_announcements'] ?? [])->keyBy('id');
                foreach ($merged['ticker_announcements'] as $idx => $tickerItem) {
                    if (!is_array($tickerItem)) {
                        continue;
                    }
                    $tid = $tickerItem['id'] ?? null;
                    if ($tid === 'ticker-join-2' && $defaultTickersById->has('ticker-join-2')) {
                        if (($tickerItem['text_ar'] ?? '') === 'انضمام ريم ح. وتفعيل حسابها في برنامج شركاء الـ 40%') {
                            $merged['ticker_announcements'][$idx]['text_ar'] = $defaultTickersById->get('ticker-join-2')['text_ar'];
                        }
                    } elseif ($tid === 'ticker-join-3' && $defaultTickersById->has('ticker-join-3')) {
                        $defTicker = $defaultTickersById->get('ticker-join-3');
                        if (($tickerItem['text_ar'] ?? '') === 'انضمام طارق ب. وحصوله على تذكرة سحب إضافية مجانية لدعوة الأصدقاء') {
                            $merged['ticker_announcements'][$idx]['text_ar'] = $defTicker['text_ar'];
                        }
                        if (($tickerItem['text_en'] ?? '') === 'Tariq B. joined KNZiN and earned a bonus draw ticket via friend referrals') {
                            $merged['ticker_announcements'][$idx]['text_en'] = $defTicker['text_en'];
                        }
                    } elseif ($tid === 'ticker-win-4' && $defaultTickersById->has('ticker-win-4')) {
                        $defTicker = $defaultTickersById->get('ticker-win-4');
                        if (($tickerItem['highlight_label_ar'] ?? '') === 'مكافأة الشريك 40%') {
                            $merged['ticker_announcements'][$idx]['highlight_label_ar'] = $defTicker['highlight_label_ar'];
                        }
                        if (($tickerItem['highlight_label_en'] ?? '') === '40% Partner Win') {
                            $merged['ticker_announcements'][$idx]['highlight_label_en'] = $defTicker['highlight_label_en'];
                        }
                        if (($tickerItem['text_ar'] ?? '') === 'خالد ر. حصل على مكافأة الشريك ($2,400) لفوز تذكرة صديقه المُحال #KNZ-8492 في السحب اليومي') {
                            $merged['ticker_announcements'][$idx]['text_ar'] = $defTicker['text_ar'];
                        }
                        if (($tickerItem['text_en'] ?? '') === 'Khaled R. earned a $2,400 (40% Co-Prize) after his referred learner won with #KNZ-8492') {
                            $merged['ticker_announcements'][$idx]['text_en'] = $defTicker['text_en'];
                        }
                    } elseif ($tid === 'ticker-join-4' && $defaultTickersById->has('ticker-join-4')) {
                        $defTicker = $defaultTickersById->get('ticker-join-4');
                        if (($tickerItem['highlight_label_ar'] ?? '') === 'انضمام جديد') {
                            $merged['ticker_announcements'][$idx]['highlight_label_ar'] = $defTicker['highlight_label_ar'];
                        }
                        if (($tickerItem['text_ar'] ?? '') === 'انضمام ليلى ع. و 18 متدرباً جديداً إلى منصة كنزين خلال الساعة الماضية') {
                            $merged['ticker_announcements'][$idx]['text_ar'] = $defTicker['text_ar'];
                        }
                    }
                }
            }

            if (isset($merged['how_it_works_steps']) && is_array($merged['how_it_works_steps'])) {
                $defStepsByNum = collect($default['how_it_works_steps'] ?? [])->keyBy('step');
                foreach ($merged['how_it_works_steps'] as $idx => $stepItem) {
                    if (!is_array($stepItem)) {
                        continue;
                    }
                    $stepNum = (int) ($stepItem['step'] ?? 0);
                    $defStep = $defStepsByNum->get($stepNum);
                    if (!is_array($defStep)) {
                        continue;
                    }
                    if ($stepNum === 1) {
                        if (($stepItem['desc_ar'] ?? '') === 'الجزء الأول مجاني، ويمكنك شراء أي جزء بـ $1.67 أو شراء الكورس كاملاً (6 أجزاء دفعة واحدة) بـ $10.') {
                            $merged['how_it_works_steps'][$idx]['desc_ar'] = $defStep['desc_ar'];
                        }
                        if (($stepItem['badge_ar'] ?? '') === '$1.67 للجزء أو $10 للكورس الكامل') {
                            $merged['how_it_works_steps'][$idx]['badge_ar'] = $defStep['badge_ar'];
                        }
                    } elseif ($stepNum === 2) {
                        if (($stepItem['desc_ar'] ?? '') === 'شراء جزء واحد يمنحك تذكرة سحب واحدة، بينما شراء الكورس الكامل (6 أجزاء بـ $10) يمنحك 12 تذكرة سحب بدلاً من 6 تذاكر!') {
                            $merged['how_it_works_steps'][$idx]['desc_ar'] = $defStep['desc_ar'];
                        }
                    } elseif ($stepNum === 3) {
                        if (($stepItem['title_ar'] ?? '') === 'تابع مسارات السحب الثلاثة المباشرة') {
                            $merged['how_it_works_steps'][$idx]['title_ar'] = $defStep['title_ar'];
                        }
                        if (($stepItem['title_en'] ?? '') === 'Watch the 3 Live Programmatic Draw Tracks') {
                            $merged['how_it_works_steps'][$idx]['title_en'] = $defStep['title_en'];
                        }
                        if (($stepItem['desc_ar'] ?? '') === 'تدخل تذاكرك تلقائياً في المسار اليومي ($6,000) والأسبوعي ($30,000) والشهري الكبير ($100,000) مع إعلان آخر 10 فائزين بشفافية.') {
                            $merged['how_it_works_steps'][$idx]['desc_ar'] = $defStep['desc_ar'];
                        }
                        if (($stepItem['desc_en'] ?? '') === 'Your tickets automatically enter the Daily ($6,000), Weekly ($30,000), and Monthly Grand ($100,000) tracks.') {
                            $merged['how_it_works_steps'][$idx]['desc_en'] = $defStep['desc_en'];
                        }
                    }
                }
            }
        }

        if ($section === 'referral_faq' && isset($merged['items']) && is_array($merged['items'])) {
            $defaultFaqById = collect($default['items'] ?? [])->keyBy('id');
            $existingIds = [];
            foreach ($merged['items'] as $idx => $item) {
                if (!is_array($item)) {
                    continue;
                }
                $faqId = (string) ($item['id'] ?? '');
                $existingIds[] = $faqId;

                if ($faqId === 'faq-1' && $defaultFaqById->has('faq-1')) {
                    $defFaq1 = $defaultFaqById->get('faq-1');
                    if (($item['question_en'] ?? '') === 'Am I buying a lottery ticket or a training course?') {
                        $merged['items'][$idx]['question_en'] = $defFaq1['question_en'];
                    }
                    if (($item['answer_en'] ?? '') === 'You are 100% purchasing educational vocational content. Sweepstakes tickets are free promotional gifts attached to motivate learners and have no independent purchase value.') {
                        $merged['items'][$idx]['answer_en'] = $defFaq1['answer_en'];
                    }
                } elseif ($faqId === 'faq-2' && $defaultFaqById->has('faq-2')) {
                    $defFaq2 = $defaultFaqById->get('faq-2');
                    if (($item['answer_ar'] ?? '') === 'يتم الاختيار عبر شريط المسار البرمجي التفاعلي (اليومي والأسبوعي والشهري) حيث يتحرك المؤشر البرمجي ويستقر على رقم التذكرة الفائزة أمام جميع المشتركين.') {
                        $merged['items'][$idx]['answer_ar'] = $defFaq2['answer_ar'];
                    }
                    if (($item['answer_en'] ?? '') === 'Winners are selected via the interactive 3-Track Programmatic Draw Arena (Daily, Weekly, Monthly) where the pointer sweeps active tickets and locks onto the winning serial.') {
                        $merged['items'][$idx]['answer_en'] = $defFaq2['answer_en'];
                    }
                } elseif ($faqId === 'faq-3' && $defaultFaqById->has('faq-3')) {
                    $defFaq3 = $defaultFaqById->get('faq-3');
                    if (($item['question_ar'] ?? '') === 'متى وكيف أستلم أرباحي من برنامج شركاء الـ 40%؟') {
                        $merged['items'][$idx]['question_ar'] = $defFaq3['question_ar'];
                    }
                    if (($item['answer_ar'] ?? '') === 'تُضاف عمولة الـ 40% فور إتمام الطلب ($4.00 للباقة الكاملة و $0.67 للجزء)، ويمكنك طلب السحب اليدوي عبر ويسترن يونيون بمجرد بلوغ رصيدك $15.') {
                        $merged['items'][$idx]['answer_ar'] = $defFaq3['answer_ar'];
                    }
                }
            }

            // Append canonical enrollment/payment FAQ (faq-4) only when untouched default 3-item FAQ list is present.
            if ($existingIds === ['faq-1', 'faq-2', 'faq-3'] && $defaultFaqById->has('faq-4')) {
                $merged['items'][] = $defaultFaqById->get('faq-4');
            }
        }

        if ($section === 'lesson_player') {
            if (isset($merged['paywall_perks_ar']) && is_array($merged['paywall_perks_ar'])) {
                foreach ($merged['paywall_perks_ar'] as $idx => $perk) {
                    if ($perk === 'تذكرة سحب فورية للجزء أو 12 تذكرة للكورس الكامل') {
                        $merged['paywall_perks_ar'][$idx] = $default['paywall_perks_ar'][1] ?? $perk;
                    } elseif ($perk === 'دخول تلقائي في السحوبات اليومية والأسبوعية والشهرية') {
                        $merged['paywall_perks_ar'][$idx] = $default['paywall_perks_ar'][2] ?? $perk;
                    }
                }
            }
            if (isset($merged['paywall_perks_en']) && is_array($merged['paywall_perks_en'])) {
                foreach ($merged['paywall_perks_en'] as $idx => $perk) {
                    if ($perk === 'Automatic entry into Daily, Weekly, and Monthly cash draws') {
                        $merged['paywall_perks_en'][$idx] = $default['paywall_perks_en'][2] ?? $perk;
                    }
                }
            }
        }

        if ($section === 'search_page' && isset($merged['search_tips_items_ar']) && is_array($merged['search_tips_items_ar'])) {
            foreach ($merged['search_tips_items_ar'] as $idx => $tip) {
                if ($tip === 'استخدم أسماء الأعطال الشائعة في السوق العراقي للوصول لأدق الحلول.') {
                    $merged['search_tips_items_ar'][$idx] = $default['search_tips_items_ar'][0] ?? $tip;
                }
            }
        }

        if ($section === 'affiliate_portal') {
            if (isset($merged['onboarding_points_ar']) && is_array($merged['onboarding_points_ar'])) {
                foreach ($merged['onboarding_points_ar'] as $idx => $point) {
                    if (in_array($point, [
                        'عمولة نقدية مباشرة 40% ($4.00 عن كل باقة $10 و $0.80 عن كل جزء $2)',
                        'عمولة نقدية مباشرة 40% ($4.00 عن كل باقة $10 و $0.67 عن كل جزء $1.67)',
                    ], true)) {
                        $merged['onboarding_points_ar'][$idx] = $default['onboarding_points_ar'][0] ?? $point;
                    } elseif ($point === 'كوكيز ذكي محفوظ لمدة 90 يوماً يضمن نسبتك حتى لو اشترى الزائر لاحقاً') {
                        $merged['onboarding_points_ar'][$idx] = $default['onboarding_points_ar'][1]
                            ?? 'حفظ دائم للكود والكوكيز وربط مدى الحياة بالحساب يضمن نسبتك حتى لو اشترى الزائر بعد سنة أو أكثر';
                    }
                }
            }
            if (isset($merged['onboarding_points_en']) && is_array($merged['onboarding_points_en'])) {
                foreach ($merged['onboarding_points_en'] as $idx => $point) {
                    if ($point === 'Direct 40% USD cash commission ($4.00 per $10 bundle, $0.80 per $2 part)') {
                        $merged['onboarding_points_en'][$idx] = $default['onboarding_points_en'][0] ?? $point;
                    } elseif ($point === '90-day smart referral cookie guarantees your commission on delayed purchases') {
                        $merged['onboarding_points_en'][$idx] = $default['onboarding_points_en'][1]
                            ?? 'Permanent code & cookie persistence with lifetime account lock guarantees your commission even a year or more later';
                    }
                }
            }
        }

        return $merged;
    }

    /**
     * Update a specific section inside a transaction with audit logging and sanitization.
     */
    public function updateSection(string $section, array $data, User $actor, AdminAuditContext $auditContext): array
    {
        if (!in_array($section, self::ALL_SECTIONS, true)) {
            throw ValidationException::withMessages([
                'section' => ["Unknown CMS section: '{$section}'"],
            ]);
        }

        $sanitized = $this->sanitizeSectionData($section, $data);

        return DB::transaction(function () use ($section, $sanitized, $actor, $auditContext) {
            $key = "landing.{$section}";
            $existing = PlatformSetting::where('key', $key)->first();
            $beforeState = $existing ? $existing->value : $this->getDefaults($section);

            $merged = array_merge($beforeState, $sanitized);

            $setting = PlatformSetting::updateOrCreate(
                ['key' => $key],
                [
                    'value' => $merged,
                    'description' => "Site-Wide CMS section: {$section}",
                    'updated_by_user_id' => $actor->id,
                ]
            );

            $this->auditWriter->record(
                context: $auditContext,
                action: 'cms.landing_updated',
                targetType: 'cms_section',
                targetId: $key,
                beforeState: $beforeState,
                afterState: $merged,
                outcome: 'success',
                reasonCode: 'CMS_SECTION_UPDATED'
            );

            self::flushCmsCache($section);
            if ($section === 'draw_content') {
                \App\Services\Admin\DrawLifecycleService::flushDrawContentConfigCache();
                \App\Http\Controllers\DrawController::flushDrawsCache();
            }

            return [
                'section' => $section,
                'content' => $merged,
                'updated_at' => $setting->updated_at?->toIso8601String(),
                'updated_by_user_id' => $actor->id,
            ];
        });
    }

    /**
     * Sanitize inputs against script injection and preserve intentionally cleared string fields as ''.
     */
    protected function sanitizeSectionData(string $section, array $data): array
    {
        $defaults = $this->getDefaults($section);
        $sanitized = [];
        foreach ($data as $k => $v) {
            if (is_string($v)) {
                $clean = strip_tags($v);
                $sanitized[$k] = trim($clean);
            } elseif ($v === null && array_key_exists($k, $defaults) && is_string($defaults[$k])) {
                $sanitized[$k] = '';
            } elseif (is_array($v)) {
                $sanitized[$k] = $this->sanitizeRecursive($v);
            } else {
                $sanitized[$k] = $v;
            }
        }

        return $sanitized;
    }

    protected function sanitizeRecursive(array $items): array
    {
        $clean = [];
        foreach ($items as $k => $v) {
            if (is_string($v)) {
                $clean[$k] = trim(strip_tags($v));
            } elseif (is_array($v)) {
                $clean[$k] = $this->sanitizeRecursive($v);
            } else {
                $clean[$k] = $v;
            }
        }
        return $clean;
    }

    /**
     * Synchronize official KNZiN defaults into platform_settings (landing.*) to purge legacy test strings.
     */
    public function syncOfficialDefaultsToDatabase(): void
    {
        foreach (self::ALL_SECTIONS as $section) {
            $key = "landing.{$section}";
            $default = $this->getDefaults($section);
            PlatformSetting::updateOrCreate(
                ['key' => $key],
                [
                    'value' => $default,
                    'description' => "Site-Wide CMS section: {$section}",
                ]
            );
        }

        self::flushCmsCache();
    }

    /**
     * Canonical defaults matching public design specifications and localization.
     */
    public function getDefaults(string $section): array
    {
        return match ($section) {
            'hero' => [
                'is_visible' => true,
                'badge_ar' => 'سحوبات نقدية مرافقة للتعلم التطبيقي',
                'badge_en' => 'Applied Learning & Cash Funding Draws',
                'heading_ar' => 'كنزين: حيث تلتقي خبرة المستشارين الاقتصاديين بفرصة الفوز لتمويل مشروعك الشخصي',
                'heading_en' => 'KNZiN: Where Economic Advisors\' Expertise Meets the Opportunity to Fund Your Venture',
                'subheading_ar' => 'نحن نؤمن بأن الشباب الطموح يحتاجون إلى المهارة ورأس المال معاً. لذلك في كنزين، نمنحك التدريب التطبيقي وندعمك بفرصة ربح تمويل مالي حقيقي لتبدأ رحلتك الخاصة.',
                'subheading_en' => 'We believe ambitious youth need both applied skill and capital. At KNZiN, we give you practical training and back you with a real chance to win cash funding to launch your own venture.',
                'primary_cta_label_ar' => 'تصفح الدورات وابدأ الآن',
                'primary_cta_label_en' => 'Explore Courses & Start',
                'primary_cta_url' => '#catalog',
                'secondary_cta_label_ar' => 'كيف يعمل كنزين؟',
                'secondary_cta_label_en' => 'How It Works',
                'secondary_cta_url' => '#how-it-works',
                'price_display_override_ar' => '',
                'price_display_override_en' => '',
                'timer_active' => true,
                'timer_title_ar' => 'السحب الشهري القادم',
                'timer_title_en' => 'Next Monthly Draw Countdown',
                'countdown_badge_ar' => 'السحوبات النقدية المباشرة',
                'countdown_badge_en' => 'Live Cash Draws',
                'countdown_prize_label_ar' => 'قيمة الجائزة بالدولار',
                'countdown_prize_label_en' => 'Prize Value (USD)',
                'countdown_watch_cta_ar' => 'مشاهدة السحوبات المباشرة',
                'countdown_watch_cta_en' => 'Watch Live Draws',
                'countdown_browse_cta_ar' => 'تصفح الدورات للدخول في السحب',
                'countdown_browse_cta_en' => 'Browse Courses to Enter',
                'latest_winners_visible' => true,
                'latest_winners_title_ar' => 'آخر الفائزين في السحوبات',
                'latest_winners_title_en' => 'Recent Draw Winners',
                'latest_winners_cta_ar' => 'استكشف جميع الفائزين',
                'latest_winners_cta_en' => 'Explore all winners',
                'hero_image_url' => '',
            ],
            'skill_capital' => [
                'title_ar' => 'المهارة هي رأس المال الحقيقي',
                'title_en' => 'Skill Is The Ultimate Capital',
                'quote_ar' => 'نحن نؤمن بأن الشباب يحتاجون إلى المهارة ورأس المال معاً. لذلك في كنزين، نمنحك التدريب التطبيقي وندعمك بفرصة ربح تمويل مالي حقيقي لتبدأ رحلتك الخاصة.',
                'quote_en' => 'We believe youth need both applied skill and capital. At KNZiN, we equip you with practical training and support you with the opportunity to win real cash funding.',
                'author_name_ar' => 'مستشارو كنزين الاقتصاديون',
                'author_name_en' => 'KNZiN Economic Advisors',
                'author_title_ar' => 'منصة كنزين للتدريب والتمويل',
                'author_title_en' => 'KNZiN Platform',
                'is_visible' => true,
            ],
            'courses_display' => [
                'section_badge_ar' => 'المناهج والدورات التدريبية',
                'section_badge_en' => 'Certified Training Curricula',
                'section_title_ar' => 'المناهج والدورات التدريبية المعتمدة',
                'section_title_en' => 'Certified Curricula & Courses',
                'section_subtitle_ar' => 'اختر الدورة المهنية التي تناسب طموحك — الجزء بـ $1.67 أو الدورة الكاملة (6 أجزاء) بـ $10.',
                'section_subtitle_en' => 'Choose the course that fits your ambition — $1.67 per part or $10 for the full 6-part bundle.',
                'featured_course_id' => null,
                'show_bundle_discount_badge' => true,
                'bundle_badge_text_ar' => 'الدورة الكاملة (6 أجزاء) بـ $10',
                'bundle_badge_text_en' => 'Full 6-Part Course for $10',
                'show_category_filter' => true,
                'all_filter_label_ar' => 'جميع الدورات',
                'all_filter_label_en' => 'All Courses',
                'show_more_label_ar' => 'عرض المزيد',
                'show_more_label_en' => 'More',
                'show_less_label_ar' => 'عرض أقل',
                'show_less_label_en' => 'Collapse',
                'custom_categories' => [],
                'is_visible' => true,
            ],
            'promotional_banner' => [
                'is_visible' => true,
                'badge_ar' => 'جوائز نقدية كبرى بالدولار',
                'badge_en' => 'Grand USD Cash Prizes',
                'headline_ar' => 'سحوبات كنزين النقدية: ساعي $100 | يومي $6,000 | أسبوعي $30,000 | شهري $100,000',
                'headline_en' => 'KNZiN Cash Draws: Hourly $100 | Daily $6,000 | Weekly $30,000 | Monthly $100,000',
                'subheadline_ar' => 'كل جزء تدريبي بـ $1.67 يمنحك تذكرة سحب واحدة، وعند شراء الدورة الكاملة (6 أجزاء بـ $10) تحصل على 12 تذكرة سحب!',
                'subheadline_en' => 'Every $1.67 course part grants 1 draw ticket, and buying the full 6-part course ($10) grants 12 draw tickets!',
                'banner_image_url' => '',
                'cta_label_ar' => 'احجز دورتك وادخل السحب',
                'cta_label_en' => 'Enroll Now & Enter Draw',
                'cta_url' => '#catalog',
            ],
            'promotional_referral' => [
                'is_visible' => true,
                'title_ar' => 'شركاء الـ40% — برنامج الإحالة الترويجي',
                'title_en' => '40% Partners — Promotional Referral Program',
                'description_ar' => 'شارك رابط إحالتك واكسب 40% عمولة نقدية فورية بالدولار ($4.00 عن كل باقة $10 و$0.67 عن كل جزء $1.67) مع حفظ دائم للكود والكوكيز!',
                'description_en' => 'Share your referral link and earn 40% instant USD cash commission ($4.00 per $10 bundle and $0.67 per $1.67 part) backed by permanent code & cookie persistence!',
                'commission_badge_ar' => '40% عمولة نقدية فورية',
                'commission_badge_en' => '40% Instant Cash Commission',
                'coprize_badge_ar' => 'حفظ دائم للكود والكوكيز',
                'coprize_badge_en' => 'Permanent Code & Cookie Persistence',
                'cta_label_ar' => 'انضم إلى شركاء الـ40%',
                'cta_label_en' => 'Join 40% Partners',
                'cta_url' => '/affiliate',
            ],
            'free_referral_card' => [
                'is_visible' => true,
                'card_title_ar' => 'تذكرتك المجانية بانتظارك',
                'card_title_en' => 'Your Free Ticket Awaits',
                'card_text_ar' => 'شارك رابط الإحالة الخاص بك؛ عند شراء 3 مستخدمين للدورات عبر رابطك تحصل على تذكرة سحب مجانية إضافية تلقائياً.',
                'card_text_en' => 'Share your referral link; when 3 referred users purchase courses via your link, you automatically receive 1 bonus draw ticket.',
                'badge_text_ar' => 'مكافأة مجانية',
                'badge_text_en' => 'Free Reward',
            ],
            'legal_compliance' => [
                'is_visible' => true,
                'legal_statement_ar' => 'أوافق على الشروط والأحكام وسياسة الخصوصية، وأقر بأنني أقوم بشراء محتوى رقمي تعليمي، وأن تذاكر السحب المرفقة هي هدايا ترويجية مجانية غير مستردة أو قابلة للتبديل.',
                'legal_statement_en' => 'I agree to the Terms, Conditions, and Privacy Policy, acknowledging that I am purchasing educational digital content, and the attached draw tickets are free non-refundable and non-exchangeable promotional gifts.',
                'consumer_protection_law_ar' => 'جميع تذاكر السحب هدايا ترويجية مجانية مرافقة لشراء الدورات التعليمية.',
                'consumer_protection_law_en' => 'All draw tickets are complimentary promotional gifts accompanying educational course purchases.',
                'kyc_notice_ar' => 'لضمان شفافية تسليم الجوائز النقدية، يُطلب من الفائزين استكمال التحقق من الهوية (KYC) عبر تقديم وثيقة هوية رسمية سارية قبل تحويل الجائزة.',
                'kyc_notice_en' => 'To ensure transparent cash prize disbursement, winners are required to complete identity verification (KYC) by submitting a valid government-issued ID before prize transfer.',
            ],
            'referral_faq' => [
                'is_visible' => true,
                'badge_ar' => 'الأسئلة الشائعة',
                'badge_en' => 'FAQ',
                'title_ar' => 'الأسئلة الشائعة حول كنزين',
                'title_en' => 'Frequently Asked Questions About KNZiN',
                'subtitle_ar' => 'إجابات واضحة حول المنصة التعليمية، والوصول للمواد داخل التطبيق، وطرق الاشتراك.',
                'subtitle_en' => 'Clear answers about the learning platform, in-app material access, and enrollment.',
                'items' => [
                    [
                        'id' => 'faq-1',
                        'question_ar' => 'هل أنا أشتري تذكرة سحب أم دورة تدريبية؟',
                        'question_en' => 'Am I buying a promotional draw ticket or a training course?',
                        'answer_ar' => 'أنت تشتري محتوى تعليمياً ومهنياً 100%. تذاكر السحب هي هدية ترويجية مجانية ملحقة بالدورة لتشجيع المتدربين، وليس لها أي قيمة مالية منفصلة.',
                        'answer_en' => 'You are 100% purchasing educational vocational content. Promotional draw tickets are free complimentary gifts attached to motivate learners and have no independent purchase value.',
                    ],
                    [
                        'id' => 'faq-2',
                        'question_ar' => 'كيف يتم تحديد الفائز في السحوبات؟',
                        'question_en' => 'How is the winner determined in promotional draws?',
                        'answer_ar' => 'يتم الاختيار عبر شريط المسارات البرمجية التفاعلية الأربعة (الساعي واليومي والأسبوعي والشهري) حيث يتحرك المؤشر البرمجي ويستقر على رقم التذكرة الفائزة أمام جميع المشتركين.',
                        'answer_en' => 'Winners are selected via the interactive 4-Track Programmatic Draw Arena (Hourly, Daily, Weekly, Monthly) where the pointer sweeps active tickets and locks onto the winning serial.',
                    ],
                    [
                        'id' => 'faq-3',
                        'question_ar' => 'متى وكيف أستلم أرباحي من برنامج شركاء الـ40%؟',
                        'question_en' => 'When and how do I receive my 40% partner earnings?',
                        'answer_ar' => 'تُضاف عمولة الـ40% فور إتمام الطلب ($4.00 للباقة الكاملة و$0.67 للجزء)، ويمكنك طلب السحب اليدوي عبر ويسترن يونيون بمجرد بلوغ رصيدك $15.',
                        'answer_en' => 'Your 40% commission is credited upon order completion ($4.00 per bundle, $0.67 per part), and you can request manual Western Union payout once your balance reaches $15.',
                    ],
                    [
                        'id' => 'faq-4',
                        'question_ar' => 'ما هي طرق الدفع والاشتراك في الدورات التدريبية؟',
                        'question_en' => 'How do I enroll and what payment methods are supported?',
                        'answer_ar' => 'اختر الدورة التدريبية التي تناسبك ثم اختر شراء جزء واحد بـ $1.67 أو الدورة الكاملة (6 أجزاء) بـ $10، وأتمم الدفع بأمان عبر البطاقات البنكية العالمية (Visa / Mastercard) أو Apple Pay وGoogle Pay ليُفتح المحتوى وتصدر تذاكر السحب الترويجية فوراً.',
                        'answer_en' => 'Choose your preferred course, select either a single part ($1.67) or the complete 6-part course ($10), and complete checkout securely via international debit/credit cards (Visa / Mastercard), Apple Pay, or Google Pay for instant access and automatic promotional draw tickets.',
                    ],
                ],
            ],
            'ticket_ladder' => [
                'is_visible' => true,
                'title_ar' => 'سلم التذاكر الترويجية',
                'title_en' => 'Promotional Tickets Ladder',
                'part_rate_text_ar' => 'تذكرة سحب واحدة (1) مع كل جزء تدريبي فردي ($1.67)',
                'part_rate_text_en' => '1 draw ticket with each individual course part ($1.67)',
                'bundle_rate_text_ar' => '12 تذكرة سحب مع الدورة الكاملة (6 أجزاء بـ $10) — مضاعفة الفرص!',
                'bundle_rate_text_en' => '12 draw tickets with the complete 6-part course ($10) — Double Your Chances!',
                'disclaimer_ar' => 'التذاكر هدايا ترويجية قانونية تصدر تلقائياً مع تأكيد الدفع.',
                'disclaimer_en' => 'Tickets are lawful promotional gifts issued automatically upon payment confirmation.',
            ],
            'affiliate_referral' => [
                'hero_title_ar' => 'شركاء الـ40%: شارك المعرفة واكسب بالدولار',
                'hero_title_en' => '40% Partners: Share Knowledge & Earn in USD',
                'hero_subtitle_ar' => 'اربح عمولة نقدية مباشرة 40% عن كل مشترك يشتري عبر رابطك — حتى لو اشترى بعد سنة أو أكثر بفضل الحفظ الدائم للكود والكوكيز والربط مدى الحياة.',
                'hero_subtitle_en' => 'Earn 40% direct USD cash commission on every learner who buys via your link — even a year or more later thanks to permanent code & cookie persistence and lifetime account locking.',
                'how_it_works_ar' => '1. انسخ رابطك الفريد. 2. يزور المشترك الموقع ويُحفظ الكود والكوكيز بشكل دائم ويرتبط بحسابه مدى الحياة. 3. تستلم 40% عمولة نقدية فورية عند شرائه حتى لو بعد سنة.',
                'how_it_works_en' => '1. Copy your unique link. 2. Visitor lands and your code & cookie are saved permanently and locked to their account for life. 3. Earn 40% instant USD commission whenever they buy, even a year later.',
            ],
            'draw_content' => [
                'is_visible' => true,
                'hall_of_fame_badge_ar' => 'سجل الشرف الموثق • آخر 10 فائزين',
                'hall_of_fame_badge_en' => 'Verified Hall of Fame • Last 10 Winners',
                'hall_of_fame_title_ar' => 'صالة الشرف — آخر 10 فائزين بالسحوبات النقدية',
                'hall_of_fame_title_en' => 'Hall of Fame — Last 10 Cash Draw Winners',
                'hall_of_fame_subtitle_ar' => 'قائمة أحدث الفائزين في السحب الساعي ($100) واليومي ($6,000) والأسبوعي ($30,000) والشهري الكبير ($100,000).',
                'hall_of_fame_subtitle_en' => 'Latest verified winners across the Hourly ($100), Daily ($6,000), Weekly ($30,000), and Monthly Grand ($100,000) cash draws.',
                'verified_badge_ar' => 'تم التوثيق والتسليم الرسمي 100%',
                'verified_badge_en' => '100% Officially Verified & Delivered',
                'empty_winners_ar' => 'لا توجد سجلات فائزين منشورة حالياً.',
                'empty_winners_en' => 'No published winners in the Hall of Fame yet.',
                'podcast_title_ar' => 'مسارات السحب البرمجي المباشر داخل المنصة',
                'podcast_title_en' => 'In-Platform 4-Track Programmatic Draw System',
                'podcast_description_ar' => 'تابع حركة المؤشر البرمجي المباشر على المسار البنفسجي الساعي، المسار الأزرق اليومي، المسار الأخضر الأسبوعي، والمسار الذهبي الشهري.',
                'podcast_description_en' => 'Follow the live programmatic pointer across the Hourly Violet Track, Daily Blue Track, Weekly Green Track, and Monthly Gold Track.',
                'live_stream_url' => '',
                'latest_podcast_url' => '',
                'winner_name_format' => 'first_and_starred_rest',
                'virtual_winner_profiles' => [
                    ['id' => 'vwp-1', 'name' => 'أحمد محمد الشمري', 'governorate' => 'SA', 'avatar_url' => ''],
                    ['id' => 'vwp-2', 'name' => 'سارة خالد العتيبي', 'governorate' => 'AE', 'avatar_url' => ''],
                    ['id' => 'vwp-3', 'name' => 'عمر عبد الله الكبيسي', 'governorate' => 'QA', 'avatar_url' => ''],
                    ['id' => 'vwp-4', 'name' => 'فاطمة يوسف الدوسري', 'governorate' => 'KW', 'avatar_url' => ''],
                    ['id' => 'vwp-5', 'name' => 'مروان جاسم العبيدي', 'governorate' => 'IQ', 'avatar_url' => ''],
                    ['id' => 'vwp-6', 'name' => 'ريم حسن الحربي', 'governorate' => 'OM', 'avatar_url' => ''],
                    ['id' => 'vwp-7', 'name' => 'خالد راشد المنصوري', 'governorate' => 'BH', 'avatar_url' => ''],
                    ['id' => 'vwp-8', 'name' => 'نور الهدى محمود', 'governorate' => 'EG', 'avatar_url' => ''],
                ],
            ],

            // Site-Wide Subsystem Sections
            'site_shell' => [
                'ticker_enabled' => true,
                'ticker_speed' => 'normal',
                'ticker_include_live_feed' => true,
                'ticker_announcements' => [
                    [
                        'id' => 'ticker-win-1',
                        'type' => 'winner',
                        'country_code' => 'SA',
                        'highlight_label_ar' => 'فائز بالسحب',
                        'highlight_label_en' => 'Prize Winner',
                        'text_ar' => 'أحمد م. فاز بجائزة $6,000 كاش في السحب اليومي المباشر — تذكرة #KNZ-8492',
                        'text_en' => 'Ahmed M. won the $6,000 Daily Cash Prize — Ticket #KNZ-8492',
                    ],
                    [
                        'id' => 'ticker-enr-1',
                        'type' => 'enrollment',
                        'country_code' => 'AE',
                        'highlight_label_ar' => 'اشتراك بدورة',
                        'highlight_label_en' => 'Course Enrolled',
                        'text_ar' => 'سارة ع. اشتركت في الباقة الكاملة لدورة صيانة الهواتف الذكية وحصلت على 12 تذكرة سحب',
                        'text_en' => 'Sara A. enrolled in the full Smartphones Hardware Repair bundle & received 12 draw tickets',
                    ],
                    [
                        'id' => 'ticker-join-1',
                        'type' => 'joined',
                        'country_code' => 'QA',
                        'highlight_label_ar' => 'انضمام جديد',
                        'highlight_label_en' => 'New Member',
                        'text_ar' => 'انضمام عبد الله ق. إلى مجتمع متدربي كنزين وبدء الجزء المجاني الأول',
                        'text_en' => 'Abdullah Q. joined the KNZiN learner community and started Free Part 1',
                    ],
                    [
                        'id' => 'ticker-win-2',
                        'type' => 'winner',
                        'country_code' => 'KW',
                        'highlight_label_ar' => 'فائز بالسحب',
                        'highlight_label_en' => 'Prize Winner',
                        'text_ar' => 'فاطمة خ. ربحت جائزة $30,000 كاش في السحب الأسبوعي — تذكرة #KNZ-3910',
                        'text_en' => 'Fatima K. won the $30,000 Weekly Cash Draw — Ticket #KNZ-3910',
                    ],
                    [
                        'id' => 'ticker-enr-2',
                        'type' => 'enrollment',
                        'country_code' => 'IQ',
                        'highlight_label_ar' => 'اشتراك بدورة',
                        'highlight_label_en' => 'Course Enrolled',
                        'text_ar' => 'يوسف ن. سجل في دورة العناية المتقدمة بالسيارات وحماية النانو سيراميك (+12 تذكرة سحب)',
                        'text_en' => 'Youssef N. enrolled in Advanced Auto Detailing & Nano-Ceramic Protection (+12 draw tickets)',
                    ],
                    [
                        'id' => 'ticker-join-2',
                        'type' => 'joined',
                        'country_code' => 'JO',
                        'highlight_label_ar' => 'انضمام جديد',
                        'highlight_label_en' => 'New Member',
                        'text_ar' => 'انضمام ريم ح. وتفعيل حسابها في برنامج شركاء الـ40%',
                        'text_en' => 'Reem H. joined KNZiN and activated her 40% Partner referral link',
                    ],
                    [
                        'id' => 'ticker-win-3',
                        'type' => 'winner',
                        'country_code' => 'OM',
                        'highlight_label_ar' => 'فائز بالسحب',
                        'highlight_label_en' => 'Prize Winner',
                        'text_ar' => 'عمر س. فاز بجائزة $6,000 كاش في السحب اليومي — تذكرة #KNZ-6104',
                        'text_en' => 'Omar S. won $6,000 cash in the Daily Draw — Ticket #KNZ-6104',
                    ],
                    [
                        'id' => 'ticker-enr-3',
                        'type' => 'enrollment',
                        'country_code' => 'EG',
                        'highlight_label_ar' => 'اشتراك بدورة',
                        'highlight_label_en' => 'Course Enrolled',
                        'text_ar' => 'نور الهدى م. اشتركت في دورة التصميم الجرافيكي والعمل الحر وحصلت على 12 تذكرة سحب',
                        'text_en' => 'Noor M. enrolled in Freelance Brand & Graphic Design & earned 12 draw tickets',
                    ],
                    [
                        'id' => 'ticker-join-3',
                        'type' => 'joined',
                        'country_code' => 'BH',
                        'highlight_label_ar' => 'انضمام جديد',
                        'highlight_label_en' => 'New Member',
                        'text_ar' => 'حصول طارق ب. على تذكرة سحب إضافية مجانية بعد شراء 3 مستخدمين للدورات عبر رابط إحالته',
                        'text_en' => 'Tariq B. earned a bonus draw ticket after 3 referred learners purchased courses via his link',
                    ],
                    [
                        'id' => 'ticker-enr-4',
                        'type' => 'enrollment',
                        'country_code' => 'SA',
                        'highlight_label_ar' => 'اشتراك بدورة',
                        'highlight_label_en' => 'Course Enrolled',
                        'text_ar' => 'حسن ك. اشترك في الباقة الكاملة لدورة منظومات الطاقة الشمسية والإنفرترات (+12 تذكرة)',
                        'text_en' => 'Hassan K. enrolled in the Hybrid Solar PV Systems & Inverters bundle (+12 tickets)',
                    ],
                    [
                        'id' => 'ticker-win-4',
                        'type' => 'winner',
                        'country_code' => 'AE',
                        'highlight_label_ar' => 'فائز بالسحب الساعي',
                        'highlight_label_en' => 'Hourly Winner',
                        'text_ar' => 'خالد ر. فاز بجائزة $100 كاش في السحب الساعي المباشر — تذكرة #KNZ-8492',
                        'text_en' => 'Khaled R. won the $100 Hourly Cash Prize — Ticket #KNZ-8492',
                    ],
                    [
                        'id' => 'ticker-enr-5',
                        'type' => 'enrollment',
                        'country_code' => 'MA',
                        'highlight_label_ar' => 'اشتراك بدورة',
                        'highlight_label_en' => 'Course Enrolled',
                        'text_ar' => 'مريم د. سجلت في دورة إعداد القهوة المختصة والباريستا الاحترافي (+12 تذكرة سحب)',
                        'text_en' => 'Mariam D. enrolled in Specialty Coffee & Professional Barista Mastery (+12 tickets)',
                    ],
                    [
                        'id' => 'ticker-join-4',
                        'type' => 'joined',
                        'country_code' => 'KW',
                        'highlight_label_ar' => 'انضمامات جديدة',
                        'highlight_label_en' => 'New Members',
                        'text_ar' => 'انضمام ليلى ع. و18 متدرباً جديداً إلى منصة كنزين خلال الساعة الماضية',
                        'text_en' => 'Layla A. and 18 new learners joined KNZiN in the past hour',
                    ],
                    [
                        'id' => 'ticker-win-5',
                        'type' => 'winner',
                        'country_code' => 'IQ',
                        'highlight_label_ar' => 'فائز بالسحب',
                        'highlight_label_en' => 'Prize Winner',
                        'text_ar' => 'مروان ج. فاز بجائزة $6,000 كاش في السحب اليومي — تذكرة #KNZ-5219',
                        'text_en' => 'Marwan J. won $6,000 cash in the Daily Draw — Ticket #KNZ-5219',
                    ],
                    [
                        'id' => 'ticker-enr-6',
                        'type' => 'enrollment',
                        'country_code' => 'QA',
                        'highlight_label_ar' => 'اشتراك بدورة',
                        'highlight_label_en' => 'Course Enrolled',
                        'text_ar' => 'زيد ف. اشترك في دورة التبريد والتكييف المركزي وكشف الأعطال (+12 تذكرة سحب)',
                        'text_en' => 'Zaid F. enrolled in HVAC & Split-Unit Refrigeration Diagnostics (+12 draw tickets)',
                    ],
                ],
                'whatsapp_enabled' => true,
                'whatsapp_url' => '',
                'whatsapp_button_label_ar' => 'تواصل مع الدعم الفني عبر واتساب',
                'whatsapp_button_label_en' => 'Contact Support via WhatsApp',
                'whatsapp_greeting_ar' => 'مرحباً، لدي استفسار بخصوص منصة كنزين والدورات التدريبية المتاحة',
                'whatsapp_greeting_en' => 'Hello, I have an inquiry regarding KNZiN platform and available vocational courses',
                'how_it_works_title_ar' => 'كيف تعمل منصة كنزين؟',
                'how_it_works_title_en' => 'How Does KNZiN Work?',
                'how_it_works_subtitle_ar' => 'أربع خطوات بسيطة لاكتساب مهارة تطبيقية، المنافسة على تمويل مالي حقيقي، وكسب عمولة فورية 40%',
                'how_it_works_subtitle_en' => 'Four simple steps to gain applied skills, compete for real cash funding, and earn 40% instant commission',
                'how_it_works_steps' => [
                    [
                        'step' => 1,
                        'title_ar' => 'اختر دورتك التطبيقية (6 أجزاء)',
                        'title_en' => 'Select Your 6-Part Applied Course',
                        'desc_ar' => 'الجزء الأول مجاني، ويمكنك شراء أي جزء بـ $1.67 أو شراء الدورة الكاملة (6 أجزاء دفعة واحدة) بـ $10.',
                        'desc_en' => 'Part 1 is free; unlock any single part for $1.67 or get all 6 parts at once for $10.',
                        'badge_ar' => '$1.67 للجزء أو $10 للدورة الكاملة',
                        'badge_en' => '$1.67 per part or $10 full course',
                    ],
                    [
                        'step' => 2,
                        'title_ar' => 'استلم 12 تذكرة سحب مع الباقة الكاملة',
                        'title_en' => 'Receive 12 Draw Tickets with Full Bundle',
                        'desc_ar' => 'شراء جزء واحد يمنحك تذكرة سحب واحدة، بينما شراء الدورة الكاملة (6 أجزاء بـ $10) يمنحك 12 تذكرة سحب بدلاً من 6 تذاكر!',
                        'desc_en' => 'Buying 1 part grants 1 ticket, while buying the full 6-part course ($10) grants 12 draw tickets instead of 6!',
                        'badge_ar' => '12 تذكرة سحب مرفقة',
                        'badge_en' => '12 Included Draw Tickets',
                    ],
                    [
                        'step' => 3,
                        'title_ar' => 'تابع مسارات السحب الأربعة المباشرة',
                        'title_en' => 'Watch the 4 Live Programmatic Draw Tracks',
                        'desc_ar' => 'تدخل تذاكرك تلقائياً في المسار الساعي ($100) واليومي ($6,000) والأسبوعي ($30,000) والشهري الكبير ($100,000) مع إعلان آخر 10 فائزين بشفافية.',
                        'desc_en' => 'Your tickets automatically enter the Hourly ($100), Daily ($6,000), Weekly ($30,000), and Monthly Grand ($100,000) tracks.',
                        'badge_ar' => 'سحب برمجي مباشر داخل المنصة',
                        'badge_en' => 'In-Platform Programmatic Draw',
                    ],
                    [
                        'step' => 4,
                        'title_ar' => 'برنامج الشركاء 40% — اربح عمولة نقدية فورية',
                        'title_en' => '40% Partners — Instant Cash Commission',
                        'desc_ar' => 'شارك رابط الإحالة الخاص بك؛ ستحصل على 40% عمولة نقدية فورية ($4.00 عن كل باقة بـ $10 أو $0.67 عن كل جزء بـ $1.67) بالإضافة إلى تذكرة سحب إضافية مجانية.',
                        'desc_en' => 'Share your referral link and earn a 40% instant cash commission ($4.00 per $10 bundle or $0.67 per $1.67 part) plus 1 bonus draw ticket.',
                        'badge_ar' => 'عمولة نقدية فورية 40%',
                        'badge_en' => '40% Instant Cash Commission',
                    ],
                ],
                'footer_copyright_ar' => '© 2026 كنزين للتدريب التطبيقي وتمويل المشاريع. جميع الحقوق محفوظة.',
                'footer_copyright_en' => '© 2026 KNZiN Applied Learning & Venture Funding. All rights reserved.',
                'footer_disclaimer_ar' => 'جميع تذاكر السحب هي هدايا ترويجية مجانية مرافقة لشراء الدورات والبرامج التعليمية ولا تباع بشكل منفصل.',
                'footer_disclaimer_en' => 'All draw tickets are complimentary promotional gifts awarded with educational course purchases and are never sold separately.',
                'header_announcement_badge_ar' => 'سحوبات نقدية مرافقة للتعلم التطبيقي',
                'header_announcement_badge_en' => 'Applied Learning & Cash Funding Draws',
                'header_cta_label_ar' => 'ابدأ الآن',
                'header_cta_label_en' => 'Get Started',
                'header_cta_url' => '/courses',
                'support_email' => 'info@knzin.com',
                'social_facebook_enabled' => true,
                'social_facebook_url' => 'https://facebook.com',
                'social_instagram_enabled' => true,
                'social_instagram_url' => 'https://instagram.com',
                'social_x_enabled' => true,
                'social_x_url' => 'https://x.com',
                'social_tiktok_enabled' => true,
                'social_tiktok_url' => 'https://tiktok.com',
                'social_youtube_enabled' => true,
                'social_youtube_url' => 'https://youtube.com',
                'social_linkedin_enabled' => true,
                'social_linkedin_url' => 'https://linkedin.com',
            ],

            'raffle_arena' => [
                'hero_badge_ar' => 'السحوبات النقدية الترويجية',
                'hero_badge_en' => 'Promotional Cash Draws',
                'hero_title_ar' => 'مسارات السحب البرمجي الأربعة المباشرة في كنزين',
                'hero_title_en' => 'KNZiN 4-Track Programmatic Draw Arena',
                'hero_description_ar' => 'تابع تذكرتك مباشرة داخل مسارات السحب الأربعة: المسار الساعي البنفسجي ($100)، المسار اليومي الأزرق ($6,000)، المسار الأسبوعي الأخضر ($30,000)، والمسار الشهري الذهبي الكبير ($100,000) مع قائمة آخر 10 فائزين.',
                'hero_description_en' => 'Track your ticket live across the 4 Programmatic Draw Tracks: Hourly Violet Track ($100), Daily Blue Track ($6,000), Weekly Green Track ($30,000), and Monthly Gold Track ($100,000) plus the Last 10 Winners.',
                'active_draws_title_ar' => 'السحوبات النقدية المباشرة والعداد التنازلي',
                'active_draws_title_en' => 'Active Cash Draws & Live Countdowns',
                'active_draws_subtitle_ar' => 'جميع تذاكرك الفعالة تدخل تلقائياً في السحوبات المنشورة أدناه حسب توقيتها المباشر.',
                'active_draws_subtitle_en' => 'All your active tickets automatically enter the published draws below.',
                'empty_draws_title_ar' => 'لا توجد سحوبات نشطة حالياً',
                'empty_draws_title_en' => 'No Active Draws Currently',
                'empty_draws_desc_ar' => 'يتم تجهيز دورة السحب القادمة من قبل الإدارة. تصفح الدورات التدريبية لاكتساب مهارة جديدة وتذاكر سحب مجانية.',
                'empty_draws_desc_en' => 'The next draw cycle is being prepared. Explore courses to gain practical skills and complimentary draw tickets.',
                'hourly_badge_ar' => 'سحب ساعي مباشر',
                'hourly_badge_en' => 'Hourly Cash Draw',
                'hourly_description_ar' => 'سحب نقدي ساعي بقيمة $100 لحاملي تذاكر كنزين الفعالة.',
                'hourly_description_en' => 'Hourly $100 USD cash draw for active KNZiN ticket holders.',
                'daily_badge_ar' => 'سحب يومي منتظم',
                'daily_badge_en' => 'Daily Cash Draw',
                'daily_description_ar' => 'سحب نقدي يومي بقيمة $6,000 لحاملي تذاكر كنزين الفعالة.',
                'daily_description_en' => 'Daily $6,000 USD cash draw for active KNZiN ticket holders.',
                'weekly_badge_ar' => 'سحب أسبوعي ممتاز',
                'weekly_badge_en' => 'Weekly Cash Draw',
                'weekly_description_ar' => 'سحب نقدي أسبوعي بقيمة $30,000 لحاملي تذاكر كنزين الفعالة.',
                'weekly_description_en' => 'Weekly $30,000 USD cash draw for active KNZiN ticket holders.',
                'monthly_badge_ar' => 'السحب الشهري الكبير',
                'monthly_badge_en' => 'Monthly Grand Draw',
                'monthly_description_ar' => 'الجائزة النقدية الكبرى الشهرية بقيمة $100,000 لتمويل مشروعك الشخصي.',
                'monthly_description_en' => 'Monthly $100,000 USD Grand Cash Prize to fund your personal venture.',
                'cta_label_ar' => 'تصفح الدورات للدخول في السحب',
                'cta_label_en' => 'Browse Courses to Enter Draw',
                'cta_url' => '/#catalog',
                'next_draw_title_ar' => 'السحب القادم المجدول',
                'next_draw_title_en' => 'Next Scheduled Draw',
                'next_draw_date_text_ar' => 'حسب العداد التنازلي المباشر',
                'next_draw_date_text_en' => 'Live Countdown Schedule',
                'next_draw_note_ar' => 'اختيار برمجي مباشر داخل المنصة',
                'next_draw_note_en' => 'In-Platform Programmatic Selection',
                'single_part_title_ar' => 'شراء جزء فردي من الدورة ($1.67)',
                'single_part_title_en' => 'Single Part Purchase ($1.67)',
                'single_part_desc_ar' => 'تعلم جزءاً متخصصاً واحصل على تذكرة سحب واحدة',
                'single_part_desc_en' => 'Master one targeted skill part with 1 included draw ticket',
                'single_part_perks_ar' => [
                    'تذكرة سحب واحدة (1) فعالة فوراً',
                    'وصول دائم للفيديو والملخص الصوتي وملف PDF',
                    'رقم تسلسلي موثق يظهر في مسار السحب',
                ],
                'single_part_perks_en' => [
                    '1 Active Draw Ticket instantly',
                    'Permanent access to video, audio & PDF summary',
                    'Verified serial displayed on the draw track',
                ],
                'bundle_title_ar' => 'شراء الدورة الكاملة (6 أجزاء بـ $10)',
                'bundle_title_en' => 'Full 6-Part Course Bundle ($10)',
                'bundle_desc_ar' => 'احصل على جميع الأجزاء الستة بـ $10 + 12 تذكرة سحب (بدل 6 تذاكر)',
                'bundle_desc_en' => 'Get all 6 parts for $10 + 12 draw tickets (instead of 6)',
                'bundle_perks_ar' => [
                    '12 تذكرة سحب فعالة فوراً (ضعف عدد التذاكر)',
                    'فتح جميع الأجزاء الستة (فيديو + صوت + PDF)',
                    'مشاركة تلقائية في السحب الساعي واليومي والأسبوعي والشهري',
                ],
                'bundle_perks_en' => [
                    '12 Active Draw Tickets instantly (Double the tickets)',
                    'Unlock all 6 course parts (Video + Audio + PDF)',
                    'Automatic entry into Hourly, Daily, Weekly, and Monthly draws',
                ],
                'bundle_badge_ar' => 'الأكثر توفيراً — 12 تذكرة سحب',
                'bundle_badge_en' => 'Best Value — 12 Draw Tickets',
                'faq_items' => [
                    [
                        'id' => 'rf-1',
                        'question_ar' => 'كم تذكرة أحصل عليها عند شراء الدورة الكاملة مقارنة بالجزء الواحد؟',
                        'question_en' => 'How many tickets do I get with the full course vs a single part?',
                        'answer_ar' => 'تتكون كل دورة من 6 أجزاء: شراء جزء واحد ($1.67) يمنحك تذكرة سحب واحدة (1)، أما شراء الدورة الكاملة (6 أجزاء دفعة واحدة بـ $10) فيمنحك 12 تذكرة سحب بدلاً من 6.',
                        'answer_en' => 'Each course has 6 parts: buying 1 part ($1.67) grants 1 draw ticket, whereas buying all 6 parts at once ($10) grants 12 draw tickets instead of 6.',
                    ],
                    [
                        'id' => 'rf-2',
                        'question_ar' => 'كيف تعمل مسارات السحب الأربعة؟',
                        'question_en' => 'How do the 4 Programmatic Draw Tracks work?',
                        'answer_ar' => 'تضم المنصة 4 مسارات سحب برمجية: المسار الساعي البنفسجي ($100)، المسار الأزرق اليومي ($6,000)، المسار الأخضر الأسبوعي ($30,000)، والمسار الذهبي الشهري الكبير ($100,000) حيث يتحرك المؤشر البرمجي ويستقر على التذكرة الفائزة.',
                        'answer_en' => 'The arena features 4 tracks: Hourly Violet Track ($100), Daily Blue Track ($6,000), Weekly Green Track ($30,000), and Monthly Gold Track ($100,000) where the pointer locks onto the winning ticket.',
                    ],
                    [
                        'id' => 'rf-3',
                        'question_ar' => 'أين يظهر آخر 10 فائزين؟',
                        'question_en' => 'Where can I see the Last 10 Winners?',
                        'answer_ar' => 'تظهر قائمة آخر 10 فائزين مباشرة أسفل مسارات السحب الأربعة في صفحة السحوبات وفي صالة الشرف بالصفحة الرئيسية.',
                        'answer_en' => 'The Last 10 Winners are displayed directly below the 4 draw tracks on the Draws page and in the Home Hall of Fame.',
                    ],
                ],
                'is_visible' => true,
            ],

            'course_detail' => [
                'guarantee_badge_ar' => 'ضمان كنزين المهني المعتمد',
                'guarantee_badge_en' => 'KNZiN Certified Vocational Guarantee',
                'guarantee_headline_ar' => 'تدريب عملي تطبيقي + فرصة تمويل مشروعك الشخصي',
                'guarantee_headline_en' => 'Hands-On Practical Training + Venture Funding Opportunity',
                'guarantee_description_ar' => 'كل دورة مقسمة إلى 6 أجزاء تطبيقية مركزة مع ملخص PDF وشرح صوتي وفيديو عملي.',
                'guarantee_description_en' => 'Every course is structured into 6 focused practical parts with PDF guides, audio lessons, and video walkthroughs.',
                'bundle_promo_badge_ar' => 'العرض الترويجي الشامل',
                'bundle_promo_badge_en' => 'All-Inclusive Bundle Offer',
                'bundle_promo_title_ar' => 'الدورة الكاملة (6 أجزاء) بـ $10 + 12 تذكرة سحب',
                'bundle_promo_title_en' => 'Complete 6-Part Course for $10 + 12 Draw Tickets',
                'bundle_promo_desc_ar' => 'احصل على الأجزاء الستة كاملة بسعر $10 فقط، واستلم 12 تذكرة سحب ترويجية (بدلاً من 6 تذاكر) فوراً.',
                'bundle_promo_desc_en' => 'Acquire all 6 course parts for just $10, and receive 12 promotional draw tickets (instead of 6) instantly.',
                'learning_outcomes_header_ar' => 'ماذا ستتعلم في هذه الدورة المهنية؟',
                'learning_outcomes_header_en' => 'What Practical Skills Will You Master?',
                'is_visible' => true,
            ],

            'lesson_player' => [
                'paywall_headline_ar' => 'هذا الدرس مخصص للمشتركين',
                'paywall_headline_en' => 'This Lesson Part Is Locked',
                'paywall_subheadline_ar' => 'اشترك في هذا الجزء بـ $1.67 فقط، أو احصل على الدورة الكاملة (6 أجزاء) بـ $10.',
                'paywall_subheadline_en' => 'Unlock this part for only $1.67, or get the full 6-part course for $10.',
                'paywall_perks_ar' => [
                    'مشاهدة غير محدودة للفيديو + الشرح الصوتي + ملف PDF',
                    'تذكرة سحب فورية للجزء أو 12 تذكرة للدورة الكاملة',
                    'دخول تلقائي في السحوبات الساعية واليومية والأسبوعية والشهرية',
                ],
                'paywall_perks_en' => [
                    'Unlimited playback of video + audio lesson + PDF guide',
                    '1 instant ticket per part or 12 tickets for the full course',
                    'Automatic entry into Hourly, Daily, Weekly, and Monthly cash draws',
                ],
                'paywall_cta_label_ar' => 'فتح الجزء الآن بـ $1.67',
                'paywall_cta_label_en' => 'Unlock Part for $1.67',
                'completion_banner_title_ar' => 'تهانينا! أتممت هذا الدرس بنجاح',
                'completion_banner_title_en' => 'Congratulations! You Completed This Lesson',
                'completion_banner_desc_ar' => 'واصل تقدمك لإكمال باقي أجزاء المسار التدريبي.',
                'completion_banner_desc_en' => 'Continue to the next part to master the complete course.',
                'is_visible' => true,
            ],

            'affiliate_portal' => [
                'badge_ar' => 'برنامج شركاء كنزين الرسمي',
                'badge_en' => 'Official KNZiN Partners Program',
                'onboarding_title_ar' => 'شركاء الـ40% — بوابة المروجين وصناع المحتوى',
                'onboarding_title_en' => '40% Partners — Promoters & Creators Portal',
                'onboarding_desc_ar' => 'سجّل الدخول للحصول على رابط الإحالة الخاص بك واكسب 40% عمولة نقدية فورية بالدولار عن كل عملية شراء تتم عبر رابطك.',
                'onboarding_desc_en' => 'Sign in to get your unique referral link and earn 40% instant USD cash commission on every purchase made through your link.',
                'onboarding_points_ar' => [
                    'عمولة نقدية مباشرة 40% ($4.00 عن كل باقة $10 و$0.67 عن كل جزء $1.67)',
                    'حفظ دائم للكود والكوكيز وربط مدى الحياة بالحساب يضمن نسبتك حتى لو اشترى الزائر بعد سنة أو أكثر',
                    'سحب أرباح ميسر عبر ويسترن يونيون والتواصل المباشر عند بلوغ $15',
                ],
                'onboarding_points_en' => [
                    'Direct 40% USD cash commission ($4.00 per $10 bundle, $0.67 per $1.67 part)',
                    'Permanent code & cookie persistence with lifetime account lock guarantees your commission even a year or more later',
                    'Easy manual payouts via Western Union / direct contact starting at $15',
                ],
                'banner_title_ar' => 'برنامج شركاء الـ40% الرسمي',
                'banner_title_en' => 'Official 40% Partner Program',
                'banner_subtitle_ar' => 'شارك المعرفة التطبيقية واكسب 40% من قيمة كل دورة أو جزء يشتريه متابعوك مع حفظ دائم للكود والكوكيز مدى الحياة.',
                'banner_subtitle_en' => 'Share applied skills and earn 40% of every course or part purchased by your audience with permanent code & cookie persistence.',
                'referral_card_title_ar' => 'رابط الإحالة الخاص بك',
                'referral_card_title_en' => 'Your Referral Link',
                'referral_card_subtitle_ar' => 'شارك هذا الرابط لتحصل على عمولة نقدية 40% ومكافآت التذاكر',
                'referral_card_subtitle_en' => 'Share this link to earn 40% cash commission and bonus tickets',
                'bonus_progress_title_ar' => 'تقدم مكافأة التذكرة المجانية',
                'bonus_progress_title_en' => 'Free Bonus Ticket Progress',
                'bonus_progress_hint_ar' => 'تحصل تلقائياً على تذكرة سحب إضافية مجانية عند شراء 3 مستخدمين للدورات عبر رابطك.',
                'bonus_progress_hint_en' => 'Automatically receive 1 free bonus draw ticket for every 3 referred users who purchase courses via your link.',
                'policy_notice_title_ar' => 'سياسة السحب والتحويل اليدوي (Western Union)',
                'policy_notice_title_en' => 'Manual Withdrawal Policy (Western Union)',
                'policy_notice_text_ar' => 'الحد الأدنى لطلب السحب هو $15.00. يتم التحويل يدوياً عبر ويسترن يونيون أو التواصل المباشر وتصفير الرصيد فور التحويل.',
                'policy_notice_text_en' => 'The minimum payout threshold is $15.00. Transfers are settled manually via Western Union or direct contact, and your balance is reset to zero upon transfer.',
                'coprize_rules_title_ar' => 'ضمان الحفظ الدائم للكود والكوكيز',
                'coprize_rules_title_en' => 'Permanent Code & Cookie Guarantee',
                'coprize_rules_desc_ar' => 'عند دخول أي زائر عبر رابط الإحالة الخاص بك، يتم حفظ دائم للكود والكوكيز في متصفحه وربطه بحسابه مدى الحياة عند التسجيل أو الشراء لضمان حصولك على نسبة الـ40% حتى لو اشترى بعد سنة أو أكثر!',
                'coprize_rules_desc_en' => 'When a visitor lands via your referral link, your code and cookie are saved permanently in their browser and locked to their account for life on signup or purchase so you earn your 40% commission even if they buy a year or more later!',
                'share_message_template_ar' => "صديقي، لا تفوت هذه الفرصة! منصة \"كنزين\" فتحت أبوابها لتقدم لك كنزين حقيقيين: \"كنز المعرفة\" لتأسيس مشروعك من الصفر، و\"كنز الجائزة\" لتربح تمويلاً لمشروعك بقيمة 100,000 دولار!\nاشترك الآن في الدورة التدريبية واحصل مع شرائك على هدية تذاكر السحب المجانية (تذكرة للجزء و12 تذكرة للدورة الكاملة) عبر هذا الرابط:\n[رابط_الإحالة_هنا]",
                'share_message_template_en' => "My friend, don't miss this opportunity! The \"KNZiN\" platform has opened its doors to offer you two real treasures: the \"Treasure of Knowledge\" to build your business from scratch, and the \"Treasure of the Prize\" to win $100,000 in funding for your project!\nEnroll in a training course now and receive complimentary draw tickets with your purchase (1 ticket per part, or 12 tickets for the full course) via this link:\n{referral_url}",
                'is_visible' => true,
            ],

            'learner_dashboard' => [
                'welcome_title_ar' => 'مرحباً بك في مساحتك المهنية',
                'welcome_title_en' => 'Welcome to Your Vocational Learning Space',
                'welcome_subtitle_ar' => 'تابع دوراتك، راقب تذاكرك الترويجية، وطور مهاراتك اليومية نحو الاستقلال المالي.',
                'welcome_subtitle_en' => 'Track your courses, view your active raffle tickets, and master vocational trades.',
                'empty_headline_ar' => 'لم تشترك في أي دورة مهنية بعد',
                'empty_headline_en' => 'No Enrolled Courses Yet',
                'empty_desc_ar' => 'ابدأ باكتساب مهارات عملية بـ $1.67 فقط للجزء (+ 1 تذكرة) أو $10 للدورة الكاملة (+ 12 تذكرة سحب).',
                'empty_desc_en' => 'Start learning practical skills for $1.67 per part (+ 1 ticket) or $10 for a full bundle (+ 12 draw tickets).',
                'empty_cta_label_ar' => 'تصفح دليل الدورات المتاحة',
                'empty_cta_label_en' => 'Explore Available Trade Courses',
                'unauthenticated_title_ar' => 'تسجيل الدخول إلى لوحة التدريب',
                'unauthenticated_title_en' => 'Sign In to Your Learning Hub',
                'unauthenticated_desc_ar' => 'سجّل الدخول للوصول إلى دوراتك المهنية المشتركة، ومتابعة تقدمك العملي، وتذاكر السحب المكتسبة.',
                'unauthenticated_desc_en' => 'Sign in to access your enrolled vocational courses, continue learning, and view your promotional tickets.',
                'is_visible' => true,
            ],

            'checkout_cart' => [
                'trust_badge_ar' => 'شراء آمن ومحمي 100%',
                'trust_badge_en' => '100% Secure & Protected Purchase',
                'trust_headline_ar' => 'دفع إلكتروني فوري ومضمون بالدولار ($1.67 للجزء | $10 للدورة الكاملة)',
                'trust_headline_en' => 'Instant & Guaranteed USD Checkout ($1.67 per Part | $10 Full Course)',
                'trust_description_ar' => 'تصلك محتويات الدورة فور تأكيد الدفع مع تذاكر السحب الترويجية المجانية مباشرة في حسابك.',
                'trust_description_en' => 'Course access and your free promotional sweepstakes tickets are credited instantly upon payment confirmation.',
                'ticket_gift_notice_ar' => 'تمنحك الباقة الكاملة 12 تذكرة سحب مجانية، والجزء المنفرد تذكرة سحب واحدة.',
                'ticket_gift_notice_en' => 'The full course bundle awards 12 free draw tickets, and a single part awards 1 draw ticket.',
                'order_celebration_title_ar' => 'تم تأكيد طلبك بنجاح! مبروك!',
                'order_celebration_title_en' => 'Order Successfully Confirmed! Congratulations!',
                'order_celebration_desc_ar' => 'تم فتح محتوى الدورة التدريبية وتخصيص تذاكر السحب الترويجية في حسابك بأرقام تسلسلية مشفرة.',
                'order_celebration_desc_en' => 'Your course entitlement is activated and promotional draw tickets are minted with cryptographic serials.',
                'order_ticket_reassurance_ar' => 'يمكنك معاينة تذاكرك ومراقبتها في مسارات السحب الأربعة في أي وقت.',
                'order_ticket_reassurance_en' => 'You can view and track your minted tickets across the 4 Draw Tracks anytime.',
                'is_visible' => true,
            ],

            'search_page' => [
                'hero_headline_ar' => 'البحث الذكي في المهارات والورش المهنية',
                'hero_headline_en' => 'Smart Search Across Trade Skills & Workshops',
                'hero_subtitle_ar' => 'ابحث عن أي عطل، تقنية، أو أداة وتوجه فوراً إلى الجزء التدريبي الدقيق الذي يشرحها بالفيديو.',
                'hero_subtitle_en' => 'Search any defect, technique, or tool and jump directly to the exact video part demonstrating it.',
                'search_placeholder_ar' => 'ابحث بالمهنة، التقنية، أو أداة الورشة (مثلاً: إنفرتر، صبغ سيارات، شورت باور)...',
                'search_placeholder_en' => 'Search by trade, tool, or defect (e.g. Inverter, Auto Paint, Power Rail)...',
                'suggested_queries_ar' => [
                    'علاج خدوش الصبغ بالنانو',
                    'حساب أحمال الطاقة الشمسية والإنفرتر',
                    'تشخيص شورت الباور والـ VDD',
                    'شحن غاز التبريد R410A بالميزان',
                    'برمجة كاميرات المراقبة IP عن بعد',
                    'تدريج السكين فيد ونحت اللحية',
                    'معايرة طاحونة الإسبريسو واللاتيه آرت',
                    'تسعير مشاريع العمل الحر بالدولار',
                ],
                'suggested_queries_en' => [
                    'Nano ceramic paint correction',
                    'Solar PV inverter sizing & battery bank',
                    'Phone board short & VDD power rail',
                    'Inverter AC R410A refrigerant charge',
                    'IP CCTV PoE camera remote viewing',
                    'Skin fade haircut & beard sculpting',
                    'Espresso grinder dialing & latte art',
                    'Freelance project pricing & contracts',
                ],
                'search_tips_title_ar' => 'نصائح للبحث الفعال',
                'search_tips_title_en' => 'Tips for Effective Searching',
                'search_tips_items_ar' => [
                    'استخدم أسماء الأعطال والمصطلحات العملية الشائعة للوصول لأدق الحلول.',
                    'يمكنك البحث بالإنجليزية أو العربية، ومحرك البحث يدعم المصطلحات الفنية.',
                    'اضغط على النتيجة للانتقال المباشر للدقيقة المحددة في الفيديو.',
                ],
                'search_tips_items_en' => [
                    'Use common trade defect names to find the exact video lesson segment.',
                    'Search in English or Arabic; technical jargon is supported in both.',
                    'Click any search result to jump directly to that timestamp in the video.',
                ],
                'empty_title_ar' => 'لم نجد نتائج مطابقة لبحثك',
                'empty_title_en' => 'No Matching Results Found',
                'empty_desc_ar' => 'جرب البحث بكلمات أبسط أو تصفح المناهج حسب المهنة من الصفحة الرئيسية.',
                'empty_desc_en' => 'Try searching with simpler terms or browse trade categories from the home catalog.',
                'is_visible' => true,
            ],

            'system_notices' => [
                'not_found_title_ar' => 'الصفحة غير موجودة (404)',
                'not_found_title_en' => 'Page Not Found (404)',
                'not_found_desc_ar' => 'عذراً، المسار أو المحتوى المهني الذي تبحث عنه غير متاح أو تم تحديثه ضمن مسارات المنصة الجديدة.',
                'not_found_desc_en' => 'Sorry, the page or vocational curriculum you are looking for is unavailable or has been relocated.',
                'not_found_home_btn_ar' => 'الرئيسية والدورات',
                'not_found_home_btn_en' => 'Home & Courses',
                'not_found_search_btn_ar' => 'البحث الذكي',
                'not_found_search_btn_en' => 'Smart Search',
                'error_title_ar' => 'حدث خطأ غير متوقع',
                'error_title_en' => 'Something went wrong',
                'error_desc_ar' => 'نعتذر، واجهت الصفحة مشكلة تقنية غير متوقعة. يرجى إعادة المحاولة أو العودة للصفحة الرئيسية.',
                'error_desc_en' => 'An unexpected runtime error occurred. Please try reloading the view or navigate back home.',
                'error_retry_btn_ar' => 'إعادة المحاولة',
                'error_retry_btn_en' => 'Try Again',
                'error_home_btn_ar' => 'الرئيسية',
                'error_home_btn_en' => 'Go Home',
                'is_visible' => true,
            ],

            // Learner-facing feature visibility switchboard (presentation-only).
            // All flags default false: sections stay hidden until explicitly activated
            // from the admin Features page. Backend machinery is unaffected.
            'feature_toggles' => [
                'draws_section' => false,
                'draws_showcase' => false,
                'last_three_winners' => false,
                'last_ten_winners' => false,
                'referral' => false,
                'tickets' => false,
                'tickets_from_courses' => false,
                'news_belt' => false,
            ],

            default => [],
        };
    }
}

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { AdminGuard } from '@/components/admin/AdminGuard';
import {
  useSlidingTabIndicator,
  AdminSlidingPill,
  AdminAnimatedContent,
} from '@/components/admin/AdminAnimatedTabs';
import {
  Globe,
  Sparkles,
  BookOpen,
  Gift,
  Users,
  ShieldCheck,
  ScrollText,
  ArrowRight,
  ArrowLeft,
  Trophy,
  PlayCircle,
  LayoutDashboard,
  ShoppingCart,
  Search,
  AlertTriangle,
  Sliders,
  Eye,
  EyeOff,
  RotateCw,
  ExternalLink,
} from 'lucide-react';

interface CmsHubSection {
  id: string;
  path: string;
  targetRoute?: string;
  targetLabel?: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  icon: React.ComponentType<{ className?: string }>;
  category: 'page1_home' | 'page2_draws' | 'page3_partners' | 'global' | 'other';
}

const ALL_CMS_SECTIONS: CmsHubSection[] = [
  // =========================================================================
  // PAGE 1: MAIN / COURSES PAGE (/[locale])
  // =========================================================================
  {
    id: 'hero',
    path: '/admin/landing/hero',
    targetRoute: '/#hero',
    targetLabel: '1. الصفحة الرئيسية (/)',
    titleAr: '1. البانر الرئيسي وبطاقة العداد التنازلي وآخر 3 فائزين',
    titleEn: '1. Hero Banner, Live Countdown Card & Last 3 Winners',
    descAr:
      'التحكم الكامل في عنوان ووصف وصورة البانر الرئيسي، أزرار التوجيه، بطاقة العداد التنازلي للسحب، وقسم آخر 3 فائزين في الصفحة الرئيسية.',
    descEn:
      'Full control over hero headline, subheading, background image, CTAs, live draw countdown card labels, and last 3 winners row.',
    icon: Sparkles,
    category: 'page1_home',
  },
  {
    id: 'courses_display',
    path: '/admin/landing/courses-display',
    targetRoute: '/#catalog',
    targetLabel: '1. قسم الدورات (/#catalog)',
    titleAr: '1. قسم عرض الدورات والمناهج وشريط التصنيفات',
    titleEn: '1. Courses Display & Category Filter Tabs',
    descAr:
      'تعديل عنوان ووصف قسم الدورات التدريبية، شارة خصم الباقة الكاملة ($10)، وأزرار فلترة التصنيفات.',
    descEn:
      'Control course catalog title, subtitle, full bundle discount badge, and category filter tabs.',
    icon: BookOpen,
    category: 'page1_home',
  },
  {
    id: 'courses_crud',
    path: '/admin/courses',
    targetRoute: '/#catalog',
    targetLabel: '1. بطاقات الدورات',
    titleAr: '1. إدارة بطاقات الدورات والمناهج والأسعار',
    titleEn: '1. Course Cards, Curricula & Pricing Manager',
    descAr:
      'إضافة أو تعديل أو إخفاء الدورات التدريبية، عناوينها، أوصافها، صورها، وأسعار الأجزاء والباقات.',
    descEn:
      'Create, edit, or hide courses, titles, descriptions, thumbnails, and part/bundle pricing.',
    icon: BookOpen,
    category: 'page1_home',
  },
  {
    id: 'referral_faq',
    path: '/admin/landing/referral-faq',
    targetRoute: '/#faq',
    targetLabel: '1. الأسئلة الشائعة (/#faq)',
    titleAr: '1. قسم الأسئلة الشائعة والشفافية (FAQ Accordion)',
    titleEn: '1. FAQ & Legal Transparency Accordion',
    descAr:
      'تعديل شارة وعنوان ووصف قسم الأسئلة الشائعة، وإضافة أو تعديل أو حذف الأسئلة والأجوبة باللغتين.',
    descEn:
      'Configure FAQ section badge, heading, subtitle, and add/edit/remove bilingual Q&A items.',
    icon: ScrollText,
    category: 'page1_home',
  },

  // =========================================================================
  // PAGE 2: DRAWS & PRIZES PAGE (/[locale]/draws & /[locale]/raffle)
  // =========================================================================
  {
    id: 'draws_switchboard',
    path: '/admin/draws',
    targetRoute: '/draws',
    targetLabel: '2. السحوبات النشطة (/draws)',
    titleAr: '2. لوحة التحكم الحية بالسحوبات والجوائز (إضافة / تعطيل / تبديل)',
    titleEn: '2. Live Draws & Prizes Switchboard (Add / Disable / Alternate)',
    descAr:
      'إضافة سحب جديد وتفعيله فوراً بالعداد، تعطيل أو تفعيل أي سحب بنقرة واحدة، أو تبديل السحب النشط.',
    descEn:
      'Add & activate new draws on the live countdown, disable/enable any draw with 1 click, or alternate active draws.',
    icon: Sparkles,
    category: 'page2_draws',
  },
  {
    id: 'hall_of_fame_winners',
    path: '/admin/draws/hall-of-fame',
    targetRoute: '/draws#hall-of-fame',
    targetLabel: '2. آخر 10 فائزين',
    titleAr: '2. إدارة قائمة آخر 10 فائزين ونصوص لوحة الشرف',
    titleEn: '2. Last 10 Winners Manager & Hall of Fame CMS',
    descAr:
      'إضافة فائز جديد (تلقائياً أو يدوياً)، تعديل بيانات أي فائز، أو حذف فائز من قائمة آخر 10 فائزين + تعديل عناوين القسم.',
    descEn:
      'Add, edit, or remove any winner in the Last 10 Winners list and customize Hall of Fame headings.',
    icon: Trophy,
    category: 'page2_draws',
  },
  {
    id: 'raffle_arena',
    path: '/admin/landing/raffle-arena',
    targetRoute: '/draws',
    targetLabel: '2. نصوص صفحة السحوبات',
    titleAr: '2. عناوين وأوصاف صفحة السحوبات والجوائز (/draws)',
    titleEn: '2. Draws & Prizes Page Headings & Descriptions',
    descAr:
      'تعديل الشارة العلوية، العنوان الرئيسي، الوصف، عنوان قسم السحوبات النشطة، ورسائل الحالة الفارغة في صفحة السحوبات.',
    descEn:
      'Configure top badge, main title, subtitle, active draws section heading, and empty state copy on /draws.',
    icon: Trophy,
    category: 'page2_draws',
  },

  // =========================================================================
  // PAGE 3: 40% PARTNERS PAGE (/[locale]/affiliate)
  // =========================================================================
  {
    id: 'affiliate_portal',
    path: '/admin/landing/affiliate-portal',
    targetRoute: '/affiliate',
    targetLabel: '3. صفحة الشركاء (/affiliate)',
    titleAr: '3. محتوى صفحة الشركاء 40% بالكامل (Affiliate Portal CMS)',
    titleEn: '3. Full 40% Partners Page Content & Share Templates',
    descAr:
      'التحكم في جميع العناوين، الأوصاف، شارة 40%، بطاقة رابط الإحالة، شريط التقدم، سياسة السحب، وقالب رسالة المشاركة الجاهزة.',
    descEn:
      'Control all titles, subtitles, 40% co-prize rules, referral link card copy, signup bonus tracker, and share templates.',
    icon: Users,
    category: 'page3_partners',
  },

  // =========================================================================
  // GLOBAL HEADER, TICKER & FOOTER
  // =========================================================================
  {
    id: 'site_shell',
    path: '/admin/landing/site-shell',
    targetRoute: '/',
    targetLabel: 'Global / All 3 Pages',
    titleAr: 'الهيكل العام: شريط الأخبار العاجلة، نافذة كيف تعمل، والتذييل',
    titleEn: 'Global Site Shell: Live News Belt, How-It-Works & Footer',
    descAr:
      'التحكم في شريط الأخبار المتحرك (Ticker)، نافذة "كيف تعمل كَنزين"، روابط الفوتر، وحقوق الملكية في جميع الصفحات.',
    descEn:
      'Configure the live news ticker, How-It-Works modal steps, footer description, and copyright across all pages.',
    icon: Globe,
    category: 'global',
  },

  // =========================================================================
  // OTHER SURFACES (COURSE DETAIL, PLAYER, CHECKOUT, SEARCH, SYSTEM)
  // =========================================================================
  {
    id: 'course_detail',
    path: '/admin/landing/course-detail',
    targetRoute: '/courses/craft-auto-body-repair-pro',
    targetLabel: '/courses/[slug]',
    titleAr: 'صفحة تفاصيل الدورة (Course Detail)',
    titleEn: 'Course Detail Presentation',
    descAr: 'تعديل شارات الضمان الذهبي، ترويج الباقات الكاملة، وعناوين مخرجات التعلم المكتسبة.',
    descEn: 'Configure guarantee badges, full bundle promotion banners, and learning outcomes copy.',
    icon: BookOpen,
    category: 'other',
  },
  {
    id: 'lesson_player',
    path: '/admin/landing/lesson-player',
    targetRoute: '/courses/craft-auto-body-repair-pro/learn',
    targetLabel: '/courses/[slug]/learn',
    titleAr: 'مشغل الدروس والحجب (Lesson Player)',
    titleEn: 'Lesson Player & Paywall Presentation',
    descAr: 'التحكم في شاشة حجب الدروس المدفوعة (Paywall)، نصوص الترقية، وبانر إتمام الدورة.',
    descEn: 'Manage paywall teaser lock screen, purchase motivation copy, and completion celebration.',
    icon: PlayCircle,
    category: 'other',
  },
  {
    id: 'learner_dashboard',
    path: '/admin/landing/learner-dashboard',
    targetRoute: '/dashboard',
    targetLabel: '/dashboard',
    titleAr: 'لوحة المتدرب (Learner Dashboard)',
    titleEn: 'Learner Dashboard Presentation',
    descAr: 'التحكم في رسالة الترحيب والتحفيز، وحالة الحساب الفارغ للمتدرب الذي لم يشترك بعد.',
    descEn: 'Configure welcome greeting, motivational quotes, and empty enrolled courses states.',
    icon: LayoutDashboard,
    category: 'other',
  },
  {
    id: 'checkout_cart',
    path: '/admin/landing/checkout-cart',
    targetRoute: '/#catalog',
    targetLabel: 'Cart & Checkout',
    titleAr: 'السلة والدفع (Checkout & Cart)',
    titleEn: 'Checkout & Cart Presentation',
    descAr: 'التحكم في شارة الأمان والضمان، رسالة إهداء التذاكر المجانية، ورسائل تأكيد نجاح الطلب.',
    descEn: 'Configure security badges, free ticket gift reassurance notices, and post-order celebration copy.',
    icon: ShoppingCart,
    category: 'other',
  },
  {
    id: 'search_page',
    path: '/admin/landing/search-page',
    targetRoute: '/search',
    targetLabel: '/search',
    titleAr: 'صفحة البحث الذكي (Search Hub)',
    titleEn: 'Smart Search Hub Presentation',
    descAr: 'التحكم في عنوان البحث التوجيهي، وسوم الكلمات المقترحة، نصائح البحث، وحالة البحث دون نتائج.',
    descEn: 'Configure search hub header, suggested query chips, search guidelines, and zero-results empty states.',
    icon: Search,
    category: 'other',
  },
  {
    id: 'system_notices',
    path: '/admin/landing/system-notices',
    targetRoute: '/404-preview',
    targetLabel: '404 & 500 Pages',
    titleAr: 'إشعارات النظام وأخطاء التوجيه (System Notices)',
    titleEn: 'System Notices & Error Presentation',
    descAr: 'التحكم في رسائل وأزرار صفحات الخطأ 404 وحدود معالجة الأخطاء.',
    descEn: 'Configure copy, recovery buttons, and guidance for 404 Not Found and error boundaries.',
    icon: AlertTriangle,
    category: 'other',
  },
];

const CATEGORIES = [
  { id: 'all', labelAr: 'جميع الصفحات (All)', labelEn: 'All Pages' },
  { id: 'page1_home', labelAr: '1. الصفحة الرئيسية والدورات', labelEn: '1. Courses & Home Page' },
  { id: 'page2_draws', labelAr: '2. السحوبات والجوائز وآخر 10 فائزين', labelEn: '2. Draws, Prizes & Last 10 Winners' },
  { id: 'page3_partners', labelAr: '3. صفحة الشركاء 40%', labelEn: '3. 40% Partners Page' },
  { id: 'global', labelAr: 'الهيكل العام والشريط الإخباري', labelEn: 'Global Header & Footer' },
  { id: 'other', labelAr: 'صفحات التعلم والدفع والنظام', labelEn: 'Learning, Checkout & System' },
] as const;

export default function AdminLandingCmsHubPage() {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showLivePreview, setShowLivePreview] = useState<boolean>(false);
  const [previewPath, setPreviewPath] = useState<'/' | '/draws' | '/affiliate'>('/');
  const [previewLocale, setPreviewLocale] = useState<'ar' | 'en'>(isAr ? 'ar' : 'en');
  const [refreshKey, setRefreshKey] = useState(0);

  const categoryIds = CATEGORIES.map((c) => c.id);
  const { trackRef: categoryTrackRef, sliderMetrics: categorySlider } =
    useSlidingTabIndicator<HTMLDivElement>(selectedCategory, isAr);

  const filteredSections =
    selectedCategory === 'all'
      ? ALL_CMS_SECTIONS
      : ALL_CMS_SECTIONS.filter((sec) => sec.category === selectedCategory);

  const livePreviewUrl = `/${previewLocale}${previewPath === '/' ? '' : previewPath}`;

  return (
    <AdminGuard requiredCapability="manage_platform_settings">
      <div className="space-y-6 max-w-6xl mx-auto pb-12" data-testid="admin-landing-cms-hub">
        <div className="border-b border-border-subtle pb-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-content-primary flex items-center gap-3">
                <Globe className="w-7 h-7 text-primary" />
                <span>
                  {isAr
                    ? 'استوديو التحكم الشامل في الصفحات الثلاث (CMS & Live Preview)'
                    : 'Unified 3-Page CMS & Live Operations Studio'}
                </span>
              </h1>
              <p className="text-sm text-content-secondary mt-1">
                {isAr
                  ? 'تحكم كامل في كل عنوان، فقرة، وصف، قسم، سحب نشط، وقائمة آخر 10 فائزين في: (1) الرئيسية والدورات، (2) السحوبات والجوائز، و(3) الشركاء 40%.'
                  : 'Complete control over every title, paragraph, description, section, active draw, and Last 10 Winners across Courses/Home, Draws & Prizes, and 40% Partners.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setShowLivePreview((prev) => !prev)}
                data-testid="hub-toggle-live-preview-btn"
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  showLivePreview
                    ? 'bg-primary text-white border-primary shadow-sm'
                    : 'bg-surface border-border-subtle hover:border-primary/50 text-content-primary'
                }`}
              >
                {showLivePreview ? (
                  <>
                    <EyeOff className="w-4 h-4" />
                    <span>{isAr ? 'إخفاء المعاينة الحية' : 'Hide Live Preview'}</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-4 h-4 text-primary" />
                    <span>{isAr ? 'معاينة الصفحات الثلاث حياً' : 'Preview All 3 Pages Live'}</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-1.5 text-primary text-xs font-semibold px-3 py-2 rounded-xl bg-surface border border-border-subtle">
                <Sliders className="w-4 h-4" />
                <span>
                  {ALL_CMS_SECTIONS.length} {isAr ? 'وحدات تحكم' : 'Control Modules'}
                </span>
              </div>
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div
            ref={categoryTrackRef}
            role="tablist"
            className="relative flex items-center gap-2 mt-5 overflow-x-auto pb-1 scrollbar-none"
            data-testid="cms-hub-category-tabs"
          >
            <AdminSlidingPill
              sliderMetrics={categorySlider}
              variant="primary"
              roundedClassName="rounded-xl"
              data-testid="cms-hub-category-sliding-pill"
            />
            {CATEGORIES.map((cat) => {
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-active-tab={isActive ? 'true' : 'false'}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`relative z-20 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                    isActive
                      ? categorySlider.ready
                        ? 'bg-transparent text-white border border-transparent'
                        : 'bg-primary text-white shadow-xs'
                      : 'bg-surface border border-border-subtle text-content-secondary hover:text-content-primary hover:border-primary/30'
                  }`}
                >
                  {isAr ? cat.labelAr : cat.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive 3-Page Live Preview Dock */}
        {showLivePreview && (
          <div
            data-testid="hub-live-preview-dock"
            className="rounded-2xl bg-surface border-2 border-primary/30 shadow-xl overflow-hidden"
          >
            <div className="p-3.5 bg-surface-elevated border-b border-border-subtle flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewPath('/')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    previewPath === '/'
                      ? 'bg-primary text-white'
                      : 'bg-surface text-content-secondary hover:text-content-primary border border-border-subtle'
                  }`}
                >
                  {isAr ? '1. الرئيسية والدورات (/)' : '1. Courses & Home (/)'}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewPath('/draws')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    previewPath === '/draws'
                      ? 'bg-primary text-white'
                      : 'bg-surface text-content-secondary hover:text-content-primary border border-border-subtle'
                  }`}
                >
                  {isAr ? '2. السحوبات والجوائز (/draws)' : '2. Draws & Prizes (/draws)'}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewPath('/affiliate')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    previewPath === '/affiliate'
                      ? 'bg-primary text-white'
                      : 'bg-surface text-content-secondary hover:text-content-primary border border-border-subtle'
                  }`}
                >
                  {isAr ? '3. الشركاء 40% (/affiliate)' : '3. 40% Partners (/affiliate)'}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex items-center rounded-xl bg-surface border border-border-subtle p-0.5 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setPreviewLocale('ar')}
                    className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      previewLocale === 'ar'
                        ? 'bg-primary text-white'
                        : 'text-content-secondary hover:text-content-primary'
                    }`}
                  >
                    العربية
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewLocale('en')}
                    className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      previewLocale === 'en'
                        ? 'bg-primary text-white'
                        : 'text-content-secondary hover:text-content-primary'
                    }`}
                  >
                    English
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setRefreshKey((k) => k + 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface hover:bg-surface-secondary border border-border-subtle text-xs font-bold text-content-primary cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5 text-primary" />
                  <span>{isAr ? 'تحديث' : 'Refresh'}</span>
                </button>

                <Link
                  href={livePreviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface hover:bg-surface-secondary border border-border-subtle text-xs font-bold text-primary"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{isAr ? 'فتح بنافذة كاملة' : 'Full Tab'}</span>
                </Link>
              </div>
            </div>

            <div className="h-[580px] w-full bg-background">
              <iframe
                key={`${livePreviewUrl}-${refreshKey}`}
                src={livePreviewUrl}
                title="Live Page Preview"
                className="w-full h-full border-0"
              />
            </div>
          </div>
        )}

        <AdminAnimatedContent
          activeKey={selectedCategory}
          orderedKeys={categoryIds}
          isAr={isAr}
          data-testid="cms-hub-animated-grid"
        >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSections.map((sec) => {
            const Icon = sec.icon;
            const title = isAr ? sec.titleAr : sec.titleEn;
            const desc = isAr ? sec.descAr : sec.descEn;

            return (
              <Link
                key={sec.id}
                href={`/${locale}${sec.path}`}
                className="group p-5 rounded-2xl bg-surface border border-border-subtle hover:border-primary/40 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-10 h-10 rounded-xl bg-surface-secondary flex items-center justify-center text-primary group-hover:scale-105 transition-transform">
                      <Icon className="w-5 h-5" />
                    </div>
                    {sec.targetRoute && (
                      <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-surface-secondary text-content-secondary transition-colors">
                        {sec.targetLabel || sec.targetRoute}
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-content-primary text-base group-hover:text-primary transition-colors">
                    {title}
                  </h3>
                  <p className="text-xs text-content-secondary leading-relaxed">{desc}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-border-subtle/60 flex items-center justify-between text-xs font-semibold text-primary">
                  <span>{isAr ? 'فتح وحدة التحكم' : 'Open Control Module'}</span>
                  <Arrow className="w-4 h-4 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
        </AdminAnimatedContent>
      </div>
    </AdminGuard>
  );
}

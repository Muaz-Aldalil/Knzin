'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import CourseCard, { CourseData } from '@/components/catalog/CourseCard';
import CheckoutBottomSheet, { CheckoutItemData } from '@/components/checkout/CheckoutBottomSheet';
import { ResumeHeroCard } from '@/components/course/ResumeHeroCard';
import { HeroGrandPrizeCountdown } from '@/components/draws/HeroGrandPrizeCountdown';
import { TheHookSection } from '@/components/home/TheHookSection';
import { FaqAccordion } from '@/components/faq/FaqAccordion';
import { HowItWorksModal } from '@/components/layout/HowItWorksModal';
import { useCatalog } from '@/hooks/useCatalog';
import { usePublicLandingCms } from '@/hooks/admin/useAdminCms';
import { ContentUpdateNotification } from '@/components/common/ContentUpdateNotification';
import { sanitizeCtaUrl } from '@/lib/safe-url';
import {
  Loader2,
  AlertCircle,
  Sparkles,
  Gift,
  Users,
  BadgeDollarSign,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
  ShieldCheck,
  Award,
  Wallet,
  Ticket,
  FileCheck,
  CheckCircle2,
  BookOpen,
  RotateCw,
} from 'lucide-react';

interface CatalogClientViewProps {
  initialCourses: CourseData[];
}

export default function CatalogClientView({ initialCourses }: CatalogClientViewProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const Arrow = isAr ? ArrowLeft : ArrowRight;

  const t = useTranslations('catalog');
  const tCommon = useTranslations('common');

  const [checkoutItem, setCheckoutItem] = useState<CheckoutItemData | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState(false);

  // 1. Course Catalog Data
  const {
    courses,
    isLoading,
    isError,
    error,
    refetch,
  } = useCatalog(initialCourses);

  // 2. Authoritative Published CMS Content (with instantaneous fallback and Strategy 1 live notifications)
  const { data: cmsData, hasUpdate, applyUpdate, dismissUpdate } = usePublicLandingCms();
  const heroCms = cmsData?.sections?.hero;
  const bannerCms = cmsData?.sections?.promotional_banner;
  const referralCms = cmsData?.sections?.promotional_referral;
  const freeCardCms = cmsData?.sections?.free_referral_card;
  const ladderCms = cmsData?.sections?.ticket_ladder;
  const coursesCms = cmsData?.sections?.courses_display;

  const handleQuickCheckout = (item: CheckoutItemData) => {
    setCheckoutItem(item);
    setIsCheckoutOpen(true);
  };

  const siteShell = cmsData?.sections?.site_shell;
  const rawHeroBadge = isAr
    ? (heroCms?.badge_ar || siteShell?.header_announcement_badge_ar)
    : (heroCms?.badge_en || siteShell?.header_announcement_badge_en);
  const sanitizedHeroBadge =
    rawHeroBadge && !/العراق|iraq/i.test(rawHeroBadge)
      ? rawHeroBadge
      : (isAr ? 'منصة التدريب المهني الرقمي العالمية' : 'Global Digital Vocational Training Platform');
  const defaultHookHeading = isAr
    ? 'المهارة ورأس المال معاً — تعلّم مهارات العمل الحر وادخل السحب لربح تمويل مشروعك'
    : 'Skill & Capital Together — Learn Freelance Skills & Enter the Draw to Win Your Project Funding';
  const defaultHookSubheading = isAr
    ? 'نحن نؤمن بأن الشباب يحتاجون إلى المهارة ورأس المال معاً. لذلك، نحن نعلمك مهارات العمل الحر، ونمنحك فرصة لربح تمويل مشروعك في نفس الوقت. اشترِ أي جزء منفصل بـ $2.00 (تذكرة سحب واحدة) أو الباقة الكاملة بـ $10.00 بدلاً من $12.00 واحصل على 12 تذكرة سحب مرفقة بدلاً من 6!'
    : 'We believe youth need both skill and capital together. Therefore, we teach you freelance skills, while giving you the chance to win funding for your project at the same time. Buy any part for $2.00 (1 draw ticket) or the full 6-part bundle for $10.00 instead of $12.00 and get 12 included draw tickets instead of 6!';
  const heroHeading = (isAr ? heroCms?.heading_ar : heroCms?.heading_en) || defaultHookHeading;
  const heroSubheading = (isAr ? heroCms?.subheading_ar : heroCms?.subheading_en) || defaultHookSubheading;

  return (
    <div className="space-y-10 pb-12 relative" data-testid="catalog-client-view">
      {/* Non-Disruptive Live Content Update Notification (Strategy 1) */}
      <ContentUpdateNotification
        hasUpdate={hasUpdate}
        onApply={applyUpdate}
        onDismiss={dismissUpdate}
      />
      {/* Hero Section (100dvh Viewport Frame) */}
      <div data-tour="public-hero" className="relative text-center w-full max-w-6xl mx-auto px-4 min-h-[calc(100dvh-7rem)] flex flex-col justify-between items-center pt-3 sm:pt-4 pb-3 sm:pb-4">
        {/* Top Hero Body: Authority Inline Text, Headline, Value Prop & CTAs */}
        <div className="w-full max-w-3xl mx-auto flex-1 flex flex-col justify-center items-center space-y-4 sm:space-y-5 my-auto">
          {sanitizedHeroBadge && (
            <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-primary mb-1">
              {sanitizedHeroBadge}
            </span>
          )}

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-content-primary tracking-tight leading-[1.25] sm:leading-[1.2] text-balance">
            {heroHeading}
          </h1>

          <p className="text-sm sm:text-base text-content-secondary max-w-2xl mx-auto leading-relaxed text-balance">
            {heroSubheading}
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <a
              href={sanitizeCtaUrl(heroCms?.primary_cta_url, '#catalog')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary hover:bg-primary-hover text-white font-bold text-sm transition-colors cursor-pointer"
            >
              <span>
                {isAr
                  ? (heroCms?.primary_cta_label_ar || 'تصفح الدورات وابدأ الآن')
                  : (heroCms?.primary_cta_label_en || 'Browse Courses & Start Now')}
              </span>
              <Arrow className="w-4 h-4 rtl:rotate-0" />
            </a>

            <Link
              href={`/${locale}/raffle`}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-brand-gold hover:bg-brand-gold-hover text-brand-navy-dark font-bold text-sm transition-colors cursor-pointer"
            >
              <span className="w-2 h-2 rounded-full bg-brand-navy-dark animate-pulse shrink-0" />
              <span>{isAr ? 'مشاهدة السحوبات المباشرة' : 'Watch Live Draws'}</span>
            </Link>

            <button
              type="button"
              onClick={() => setIsHowItWorksOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-surface-secondary hover:bg-surface-elevated text-content-primary font-bold text-sm transition-colors cursor-pointer"
            >
              <span>{isAr ? (heroCms?.secondary_cta_label_ar || 'كيف يعمل كَنزين؟') : (heroCms?.secondary_cta_label_en || 'How KNZiN Works')}</span>
            </button>
          </div>

          <div className="pt-1">
            <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-semibold text-content-secondary tabular-nums">
              {isAr
                ? (heroCms?.price_display_override_ar || '$2.00 للجزء (تذكرة واحدة) • $10.00 للباقة الكاملة (12 تذكرة سحب مرفقة بدلاً من 6)')
                : (heroCms?.price_display_override_en || '$2.00 / Part (1 Ticket) • $10.00 Full Bundle (12 Included Draw Tickets Instead of 6)')}
            </span>
          </div>
        </div>

        {/* Universal Trust & Global Payment Strip (Borderless Inline Items per Law 1) */}
        <div className="pt-5 sm:pt-6 pb-2 max-w-5xl mx-auto w-full">
          <div className="flex flex-wrap items-center justify-center gap-y-3 gap-x-6 sm:gap-x-9 text-xs sm:text-sm md:text-[15px]">
            <span className="inline-flex items-center bg-transparent border-0 p-0 font-bold text-content-primary/90">
              {isAr ? 'حقائب تطبيقية (PDF + ملخصات صوتية)' : 'Practical Syllabi (PDF + Audio Summaries)'}
            </span>
            <span className="text-content-muted">•</span>
            <span className="inline-flex items-center bg-transparent border-0 p-0 font-bold text-content-primary/90">
              {isAr ? 'تذاكر سحب مرفقة ($2 للجزء • $10 للباقة مع 12 تذكرة)' : 'Included Draw Tickets ($2 Part • $10 Bundle with 12 Tickets)'}
            </span>
            <span className="text-content-muted">•</span>
            <span className="inline-flex items-center bg-transparent border-0 p-0 font-bold text-content-primary/90">
              {isAr ? 'سحوبات موثقة بتشفير SHA-256' : 'SHA-256 Cryptographically Verified Draws'}
            </span>
          </div>

          {/* Universal Payment Channels (Borderless Inline Typography per Law 1) */}
          <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <span className="text-xs sm:text-sm text-content-secondary font-bold">
              {isAr ? 'وسائل الدفع العالمية المتاحة:' : 'Supported Global Payment Channels:'}
            </span>
            <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs sm:text-sm font-semibold text-content-primary">
              Visa / Mastercard
            </span>
            <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs sm:text-sm font-semibold text-content-primary">
              Apple Pay / Google Pay
            </span>
            <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs sm:text-sm font-semibold text-content-primary">
              USDT
            </span>
          </div>

          {/* Subtle Viewport Fold Navigation Indicator */}
          <div className="mt-3.5 flex justify-center">
            <a
              href="#catalog"
              aria-label={isAr ? 'الانتقال إلى الجوائز والمساقات' : 'Scroll to prizes & courses'}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-content-secondary hover:text-primary transition-colors group cursor-pointer font-bold"
            >
              <span>{isAr ? 'استكشف جوائز كَنزين والمساقات' : 'Explore prizes & courses'}</span>
              <ChevronDown className="w-4 h-4 group-hover:translate-y-0.5 transition-transform text-primary" />
            </a>
          </div>
        </div>
      </div>

      {/* Grand Prize Marquee Countdown Hero (Feature 003 / 018 3-Timer Stage) */}
      <HeroGrandPrizeCountdown />

      {/* Scrimba-Style Resume & Continuation Hero Banner */}
      <ResumeHeroCard />

      {/* The Hook / Vision Narrative Experience (Feature 004 - User Story 2) */}
      <TheHookSection />

      {/* Promotional Ticket Ladder (if enabled via CMS) */}
      {ladderCms?.is_visible && (
        <div className="max-w-4xl mx-auto px-4">
          <div className="relative overflow-hidden rounded-2xl bg-surface border border-border-subtle shadow-xs p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-surface-secondary text-brand-gold">
                  <Ticket className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-extrabold text-content-primary text-base sm:text-lg">
                    {isAr ? ladderCms.title_ar : ladderCms.title_en}
                  </h2>
                  <p className="text-xs text-content-secondary">
                    {isAr ? 'سلم تذاكر السحب المرفقة مع المساقات التدريبية' : 'Included draw tickets ladder granted with course enrollment'}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-semibold text-content-secondary">
                {isAr ? 'توزيع تذاكر شفاف 100%' : '100% Transparent Allocation'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Tier 1: Parts */}
              <div className="p-5 rounded-xl bg-surface-secondary/70 space-y-2 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-content-secondary">
                    {isAr ? 'الأجزاء الفردية ($2.00)' : 'Individual Parts ($2.00)'}
                  </span>
                  <span className="text-[11px] font-medium text-content-muted">
                    {isAr ? 'مرونة في التعلم' : 'Flexible Pacing'}
                  </span>
                </div>
                <p className="text-base sm:text-lg font-black text-content-primary">
                  {isAr ? ladderCms.part_rate_text_ar : ladderCms.part_rate_text_en}
                </p>
                <p className="text-xs text-content-muted leading-relaxed">
                  {isAr ? 'كل جزء تشتريه يمنحك تدريباً مركزاً وتذكرة سحب مرفقة رسمية.' : 'Each part provides focused training plus an included official digital draw ticket.'}
                </p>
              </div>

              {/* Tier 2: Complete Bundle */}
              <div className="p-5 rounded-xl bg-surface-secondary space-y-2 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-brand-gold">
                    {isAr ? 'الباقة الكاملة ($10.00 بدلاً من $12.00)' : 'Complete Bundle ($10.00 instead of $12.00)'}
                  </span>
                  <span className="inline-flex items-center bg-transparent border-0 p-0 text-[11px] font-bold text-brand-gold">
                    {isAr ? '12 تذكرة سحب مرفقة' : '12 Included Draw Tickets'}
                  </span>
                </div>
                <p className="text-base sm:text-lg font-black text-content-primary">
                  {isAr ? ladderCms.bundle_rate_text_ar : ladderCms.bundle_rate_text_en}
                </p>
                <p className="text-xs text-content-secondary leading-relaxed">
                  {isAr ? 'شراء الباقة الكاملة بـ $10.00 يمنحك الأجزاء الستة كاملة مع 12 تذكرة سحب مرفقة بدلاً من 6 فوراً!' : 'Enrolling in the $10.00 full bundle grants all 6 parts plus 12 included draw tickets instead of 6 immediately!'}
                </p>
              </div>
            </div>

            <p className="text-xs text-content-muted leading-relaxed pt-1">
              {isAr ? ladderCms.disclaimer_ar : ladderCms.disclaimer_en}
            </p>
          </div>
        </div>
      )}

      {/* Promotional Referral & Invite Bonus Cards (if enabled via CMS) */}
      {(referralCms?.is_visible || freeCardCms?.is_visible) && (
        <div className="max-w-5xl mx-auto px-4 grid grid-cols-1 md:grid-cols-2 gap-6">
          {referralCms?.is_visible && (
            <div className="p-6 sm:p-7 rounded-2xl bg-surface border border-border-subtle shadow-xs flex flex-col justify-between space-y-5 relative overflow-hidden hover:border-border transition-colors">
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-extrabold text-brand-gold">
                    {isAr ? 'شركاء الـ 40% والعمولات' : '40% Partners & Affiliate Program'}
                  </span>
                  <span className="inline-flex items-center bg-transparent border-0 p-0 text-[11px] font-bold text-emerald-400">
                    {isAr ? 'عمولة فورية 40%' : '40% Instant Cash'}
                  </span>
                </div>
                <h3 className="text-xl font-black text-content-primary tracking-tight">
                  {isAr ? referralCms.title_ar : referralCms.title_en}
                </h3>
                <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
                  {isAr ? referralCms.description_ar : referralCms.description_en}
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-semibold text-content-primary">
                    {isAr ? 'عمولة نقدية 40% ($0.80 للجزء / $4.00 للباقة)' : '40% Cash ($0.80 Part / $4.00 Bundle)'}
                  </span>
                  <span className="text-content-muted">•</span>
                  <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-semibold text-content-primary">
                    {isAr ? referralCms.coprize_badge_ar : referralCms.coprize_badge_en}
                  </span>
                </div>
              </div>

              <Link
                href={`/${locale}${sanitizeCtaUrl(referralCms.cta_url, '/affiliate').startsWith('/') ? sanitizeCtaUrl(referralCms.cta_url, '/affiliate') : '/affiliate'}`}
                className="mt-4 inline-flex items-center justify-between w-full py-3 px-5 rounded-xl bg-surface-secondary hover:bg-surface-elevated text-xs sm:text-sm font-bold text-content-primary transition-colors group"
              >
                <span>{isAr ? referralCms.cta_label_ar : referralCms.cta_label_en}</span>
                <Arrow className="w-4 h-4 text-brand-gold group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform" />
              </Link>
            </div>
          )}

          {freeCardCms?.is_visible && (
            <div className="p-6 sm:p-7 rounded-2xl bg-surface border border-border-subtle shadow-xs flex flex-col justify-between space-y-5 relative overflow-hidden hover:border-border transition-colors">
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-extrabold text-primary">
                    {isAr ? 'مكافأة دعوة الأصدقاء' : 'Friend Invite Bonus'}
                  </span>
                  <span className="inline-flex items-center bg-transparent border-0 p-0 text-[11px] font-bold text-primary">
                    {isAr ? 'تذكرة مكافأة لكل 3 مسجلين' : '1 Bonus Ticket / 3 Signups'}
                  </span>
                </div>
                <h3 className="text-xl font-black text-content-primary tracking-tight">
                  {isAr ? freeCardCms.card_title_ar : freeCardCms.card_title_en}
                </h3>
                <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
                  {isAr ? freeCardCms.card_text_ar : freeCardCms.card_text_en}
                </p>

                <div className="pt-2">
                  <div className="p-3 rounded-xl bg-surface-secondary/70 text-xs text-content-muted leading-relaxed">
                    {isAr
                      ? 'شارك رابط دعوتك؛ عن كل 3 أصدقاء يسجلون ويفعلون حساباتهم عبر رابطك تحصل على تذكرة سحب إضافية كـ مكافأة دعوة!'
                      : 'Share your invite link; for every 3 verified signups via your link, you earn 1 Invite Bonus Draw Ticket!'}
                  </div>
                </div>
              </div>

              <Link
                href={`/${locale}/affiliate#referral`}
                className="mt-4 inline-flex items-center justify-between w-full py-3 px-5 rounded-xl bg-surface-secondary hover:bg-surface-elevated text-xs sm:text-sm font-bold text-content-primary transition-colors group"
              >
                <span>{isAr ? 'انسخ وشارك رابطك الآن' : 'Copy & Share Your Link Now'}</span>
                <Arrow className="w-4 h-4 text-primary group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform" />
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Courses Display Title Header (CMS-customizable) */}
      {coursesCms?.is_visible !== false && (
        <div className="text-center max-w-2xl mx-auto pt-4 space-y-2">
          {coursesCms?.section_title_ar && (
            <h2 className="text-2xl font-bold text-content-primary">
              {isAr ? coursesCms.section_title_ar : coursesCms.section_title_en}
            </h2>
          )}
          {coursesCms?.section_subtitle_ar && (
            <p className="text-xs sm:text-sm text-content-secondary">
              {isAr ? coursesCms.section_subtitle_ar : coursesCms.section_subtitle_en}
            </p>
          )}
          {coursesCms?.show_bundle_discount_badge && coursesCms?.bundle_badge_text_ar && (
            <div className="inline-block mt-1">
              <span className="text-xs font-bold text-brand-gold">
                {isAr ? coursesCms.bundle_badge_text_ar : coursesCms.bundle_badge_text_en}
              </span>
            </div>
          )}
        </div>
      )}

      {/* State 1: Loading Skeleton (5-State UI Matrix - Pillar 3) */}
      {isLoading && (
        <div className="max-w-5xl mx-auto py-12 px-4 space-y-6">
          <div className="flex flex-col items-center justify-center text-center space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-xs font-semibold text-content-secondary tracking-wide">
              {tCommon('loading')}...
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((skeletonIdx) => (
              <div
                key={skeletonIdx}
                className="h-80 rounded-2xl bg-surface border border-border-subtle animate-pulse p-4 space-y-4"
              >
                <div className="h-44 rounded-xl bg-surface-secondary/70" />
                <div className="h-4 w-3/4 rounded bg-surface-secondary/70" />
                <div className="h-3 w-1/2 rounded bg-surface-secondary/50" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* State 2: Error (5-State UI Matrix - Pillar 3) */}
      {isError && (
        <div className="max-w-md mx-auto p-6 sm:p-8 rounded-2xl bg-surface border border-border-subtle text-center shadow-xs space-y-3">
          <div className="w-12 h-12 mx-auto rounded-full bg-surface-secondary flex items-center justify-center text-danger">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-content-primary">
            {tCommon('errorOccurred')}
          </h3>
          <p className="text-xs text-content-secondary leading-relaxed max-w-sm mx-auto">
            {(error as any)?.message || (locale === 'ar' ? 'تعذر تحميل قائمة المساقات المهنية. يرجى التحقق من الاتصال وإعادة المحاولة.' : 'Failed to load vocational courses. Please check your connection and retry.')}
          </p>
          <div className="pt-2">
            <button
              onClick={() => refetch()}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all shadow-xs cursor-pointer min-h-[44px]"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>{tCommon('retry')}</span>
            </button>
          </div>
        </div>
      )}

      {/* State 3: Empty State (5-State UI Matrix - Pillar 3) */}
      {!isLoading && !isError && (!courses || courses.length === 0) && (
        <div className="max-w-lg mx-auto py-16 px-6 text-center rounded-2xl bg-surface border border-border-subtle shadow-xs space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-surface-secondary flex items-center justify-center text-primary">
            <BookOpen className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-lg font-bold text-content-primary">
              {isAr ? 'لا توجد مساقات تدريبية متاحة حالياً' : 'No Vocational Courses Available Currently'}
            </h3>
            <p className="text-xs sm:text-sm text-content-secondary leading-relaxed max-w-sm mx-auto">
              {isAr 
                ? 'نعمل حالياً على إعداد وتدقيق حقائب تدريبية مهنية معتمدة جديدة. يرجى إعادة المحاولة لاحقاً.' 
                : 'We are currently preparing newly accredited vocational courses. Please check back soon.'}
            </p>
          </div>
          <div className="pt-2">
            <button
              onClick={() => refetch()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle hover:border-border text-xs sm:text-sm font-bold text-content-primary transition-all cursor-pointer min-h-[44px]"
            >
              <RotateCw className="w-4 h-4 text-primary" />
              <span>{isAr ? 'تحديث القائمة' : 'Refresh List'}</span>
            </button>
          </div>
        </div>
      )}

      {/* State 4: Courses Grid (Instant render from frame 1) */}
      {!isLoading && !isError && courses && courses.length > 0 && (
        <div id="catalog" data-tour="public-catalog" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 scroll-mt-20">
          {courses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              onQuickCheckout={handleQuickCheckout}
            />
          ))}
        </div>
      )}

      {/* Public FAQ & Objection Handling Accordion (US4) */}
      <FaqAccordion />

      {/* Checkout Bottom Sheet */}
      {checkoutItem && (
        <CheckoutBottomSheet
          isOpen={isCheckoutOpen}
          onClose={() => setIsCheckoutOpen(false)}
          item={checkoutItem}
        />
      )}

      {/* How It Works Reusable Interactive Dialog Modal */}
      <HowItWorksModal
        open={isHowItWorksOpen}
        onOpenChange={setIsHowItWorksOpen}
      />
    </div>
  );
}

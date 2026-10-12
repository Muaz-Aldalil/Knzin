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
  const heroBadge =
    (isAr
      ? (heroCms?.badge_ar || siteShell?.header_announcement_badge_ar)
      : (heroCms?.badge_en || siteShell?.header_announcement_badge_en)) ||
    (isAr ? 'منصة التدريب المهني الأولى في العراق' : "Iraq's #1 Vocational Platform");
  const heroHeading = (isAr ? heroCms?.heading_ar : heroCms?.heading_en) || t('heading');
  const heroSubheading = (isAr ? heroCms?.subheading_ar : heroCms?.subheading_en) || t('subheading');

  return (
    <div className="space-y-10 pb-12 relative" data-testid="catalog-client-view">
      {/* Non-Disruptive Live Content Update Notification (Strategy 1) */}
      <ContentUpdateNotification
        hasUpdate={hasUpdate}
        onApply={applyUpdate}
        onDismiss={dismissUpdate}
      />
      {/* Hero Section (100dvh Viewport Frame) */}
      <div data-tour="public-hero" className="relative text-center max-w-4xl mx-auto min-h-[calc(100dvh-6.5rem)] flex flex-col justify-between items-center pt-6 sm:pt-10 pb-4">
        {/* Subtle Ambient Radial Spotlight (Mesopotamian Prestige) */}
        <div className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[350px] bg-primary/10 dark:bg-primary/20 rounded-full blur-[100px] -z-10" />

        {/* Top Hero Body: Authority Badge, Headline, Value Prop & CTAs */}
        <div className="w-full space-y-4 sm:space-y-5">
          {heroBadge && (
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/30 shadow-xs backdrop-blur-md mb-1 animate-in fade-in">
              <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>{heroBadge}</span>
            </div>
          )}

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-content-primary tracking-tight leading-[1.25] sm:leading-[1.2] text-balance">
            {heroHeading}
          </h1>

          <p className="text-sm sm:text-base text-content-secondary max-w-2xl mx-auto leading-relaxed text-balance">
            {heroSubheading}
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3.5">
            {heroCms?.primary_cta_label_ar && (
              <a
                href={sanitizeCtaUrl(heroCms.primary_cta_url, '#catalog')}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <span>{isAr ? heroCms.primary_cta_label_ar : heroCms.primary_cta_label_en}</span>
                <Arrow className="w-4 h-4 rtl:rotate-0" />
              </a>
            )}

            <button
              type="button"
              onClick={() => setIsHowItWorksOpen(true)}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-surface-primary/80 hover:bg-surface-elevated border border-border-subtle hover:border-primary/40 text-content-primary font-bold text-sm shadow-xs backdrop-blur-md transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              <span>{isAr ? (heroCms?.secondary_cta_label_ar || 'كيف يعمل كَنزين؟') : (heroCms?.secondary_cta_label_en || 'How KNZiN Works')}</span>
            </button>
          </div>

          {(isAr ? heroCms?.price_display_override_ar : heroCms?.price_display_override_en) && (
            <div className="pt-1">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold bg-surface-secondary border border-border-subtle text-content-secondary">
                <Ticket className="w-3.5 h-3.5 text-brand-gold" />
                <span>{isAr ? heroCms.price_display_override_ar : heroCms.price_display_override_en}</span>
              </span>
            </div>
          )}
        </div>

        {/* Mesopotamian Prestige Institutional Trust & Iraqi Payment Strip */}
        <div className="pt-4 border-t border-border-subtle/60 max-w-4xl mx-auto w-full mt-auto pb-2">
          <div className="flex flex-wrap items-center justify-center gap-y-3 gap-x-6 text-xs text-content-muted">
            <div className="inline-flex items-center gap-1.5 font-medium text-content-secondary">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{isAr ? 'مناهج تدريب مهني معتمدة وتطبيقية' : 'Accredited Practical Vocational Syllabi'}</span>
            </div>
            <div className="inline-flex items-center gap-1.5 font-medium text-content-secondary">
              <Gift className="w-4 h-4 text-brand-gold shrink-0" />
              <span>{isAr ? 'تذاكر سحب ذهبية مجانية مع كل مساق' : 'Free Promotional Draw Tickets Included'}</span>
            </div>
            <div className="inline-flex items-center gap-1.5 font-medium text-content-secondary">
              <FileCheck className="w-4 h-4 text-primary shrink-0" />
              <span>{isAr ? 'مرخص وخاضع للضوابط الرسمية' : 'Licensed & Regulatory Compliant'}</span>
            </div>
          </div>

          {/* Supported Iraqi Payment Channels with Brand Color Signatures */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <span className="text-[11px] text-content-muted font-medium me-1">
              {isAr ? 'طرق الدفع العراقية المعتمدة:' : 'Supported Iraqi Payment Channels:'}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-bold text-emerald-400 shadow-2xs hover:border-emerald-500/50 transition-colors">
              <Wallet className="w-3.5 h-3.5 text-emerald-400" />
              <span>زين كاش (ZainCash)</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-500/10 border border-rose-500/25 text-[11px] font-bold text-rose-400 shadow-2xs hover:border-rose-500/50 transition-colors">
              <Wallet className="w-3.5 h-3.5 text-rose-400" />
              <span>آسيا حوالة (AsiaHawala)</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-[11px] font-bold text-amber-400 shadow-2xs hover:border-amber-500/50 transition-colors">
              <Wallet className="w-3.5 h-3.5 text-amber-400" />
              <span>كي كارد (Qi Card)</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-[11px] font-bold text-cyan-400 shadow-2xs hover:border-cyan-500/50 transition-colors">
              <Wallet className="w-3.5 h-3.5 text-cyan-400" />
              <span>فاست باي (FastPay)</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800/90 border border-slate-700 text-[11px] font-bold text-slate-200 shadow-2xs hover:border-slate-500 transition-colors">
              <span className="font-mono text-[10px] tracking-wider text-slate-300">VISA / MC</span>
            </span>
          </div>

          {/* Subtle Viewport Fold Navigation Indicator */}
          <div className="mt-3 flex justify-center">
            <a
              href="#catalog"
              aria-label={isAr ? 'الانتقال إلى الجوائز والمساقات' : 'Scroll to prizes & courses'}
              className="inline-flex items-center gap-1.5 text-xs text-content-muted hover:text-primary transition-colors group cursor-pointer"
            >
              <span className="text-[11px] font-medium">{isAr ? 'استكشف جوائز كَنزين والمساقات' : 'Explore prizes & courses'}</span>
              <ChevronDown className="w-3.5 h-3.5 group-hover:translate-y-0.5 transition-transform animate-bounce text-primary" />
            </a>
          </div>
        </div>
      </div>

      {/* Grand Prize Marquee Countdown Hero (Feature 003) */}
      <HeroGrandPrizeCountdown />

      {/* Scrimba-Style Resume & Continuation Hero Banner */}
      <ResumeHeroCard />

      {/* The Hook / Vision Narrative Experience (Feature 004 - User Story 2) */}
      <TheHookSection />

      {/* Promotional Ticket Ladder (if enabled via CMS) */}
      {ladderCms?.is_visible && (
        <div className="max-w-4xl mx-auto px-4">
          <div className="relative overflow-hidden rounded-3xl bg-surface border border-border-subtle shadow-xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand-gold/15 text-brand-gold border border-brand-gold/30">
                  <Ticket className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-extrabold text-content-primary text-base sm:text-lg">
                    {isAr ? ladderCms.title_ar : ladderCms.title_en}
                  </h2>
                  <p className="text-xs text-content-secondary">
                    {isAr ? 'سلم التذاكر الترويجية المجانية الممنوحة مع التدريب المهني' : 'Free promotional draw tickets ladder granted with course enrollment'}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20">
                <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                <span>{isAr ? 'توزيع تذاكر شفاف 100%' : '100% Transparent Allocation'}</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Tier 1: Parts */}
              <div className="p-5 rounded-2xl bg-surface-elevated/70 border border-border-subtle space-y-2 relative overflow-hidden group hover:border-border-strong transition-colors">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-content-secondary uppercase tracking-wider">
                    {isAr ? 'الأجزاء الفردية' : 'Individual Parts'}
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-surface-secondary text-content-muted">
                    {isAr ? 'مرونة في التعلم' : 'Flexible Pacing'}
                  </span>
                </div>
                <p className="text-base sm:text-lg font-black text-content-primary">
                  {isAr ? ladderCms.part_rate_text_ar : ladderCms.part_rate_text_en}
                </p>
                <p className="text-xs text-content-muted leading-relaxed">
                  {isAr ? 'كل جزء تشتريه يمنحك تدريباً مركزاً وتذكرة سحب رقمية رسمية.' : 'Each part provides focused training plus an official digital ticket.'}
                </p>
              </div>

              {/* Tier 2: Complete Bundle (Gold Highlighted) */}
              <div className="p-5 rounded-2xl bg-gradient-to-br from-brand-gold/15 via-surface-elevated to-brand-gold/10 border-2 border-brand-gold/40 space-y-2 relative overflow-hidden shadow-md">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-brand-gold uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isAr ? 'الباقة الكاملة للمساق' : 'Complete Course Bundle'}</span>
                  </span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-brand-gold text-brand-navy-dark shadow-2xs">
                    {isAr ? 'أعلى قيمة + تذكرة بونص' : 'Best Value + Bonus'}
                  </span>
                </div>
                <p className="text-base sm:text-lg font-black text-brand-gold">
                  {isAr ? ladderCms.bundle_rate_text_ar : ladderCms.bundle_rate_text_en}
                </p>
                <p className="text-xs text-content-secondary leading-relaxed">
                  {isAr ? 'شراء كافة الأجزاء دفعة واحدة يمنحك جميع تذاكر الأجزاء وتذكرة ذهبية إضافية مجاناً!' : 'Enrolling in the full course grants all part tickets plus an exclusive bonus draw ticket!'}
                </p>
              </div>
            </div>

            <p className="text-xs text-content-muted leading-relaxed pt-1 border-t border-border-subtle/60">
              {isAr ? ladderCms.disclaimer_ar : ladderCms.disclaimer_en}
            </p>
          </div>
        </div>
      )}

      {/* Promotional Referral & Free Referral Cards (if enabled via CMS) */}
      {(referralCms?.is_visible || freeCardCms?.is_visible) && (
        <div className="max-w-5xl mx-auto px-4 grid grid-cols-1 md:grid-cols-2 gap-6">
          {referralCms?.is_visible && (
            <div className="p-6 sm:p-7 rounded-3xl bg-surface border border-brand-gold/30 shadow-xl flex flex-col justify-between space-y-5 relative overflow-hidden hover:border-brand-gold/50 transition-all">
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-2 text-brand-gold">
                    <Users className="w-5 h-5" />
                    <span className="text-xs font-extrabold uppercase tracking-wider">
                      {isAr ? 'برنامج الشركاء والعمولات' : 'Partner & Affiliate Program'}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-brand-gold/15 text-brand-gold border border-brand-gold/30">
                    {isAr ? 'أرباح نقدية' : 'Cash Payouts'}
                  </span>
                </div>
                <h3 className="text-xl font-black text-content-primary tracking-tight">
                  {isAr ? referralCms.title_ar : referralCms.title_en}
                </h3>
                <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
                  {isAr ? referralCms.description_ar : referralCms.description_en}
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{isAr ? referralCms.commission_badge_ar : referralCms.commission_badge_en}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-gold bg-brand-gold/10 border border-brand-gold/20 px-3 py-1 rounded-full">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isAr ? referralCms.coprize_badge_ar : referralCms.coprize_badge_en}</span>
                  </span>
                </div>
              </div>

              <Link
                href={`/${locale}${sanitizeCtaUrl(referralCms.cta_url, '/affiliate').startsWith('/') ? sanitizeCtaUrl(referralCms.cta_url, '/affiliate') : '/affiliate'}`}
                className="mt-4 inline-flex items-center justify-between w-full py-3 px-5 rounded-xl bg-surface-elevated hover:bg-surface-secondary border border-border-subtle hover:border-brand-gold/40 text-xs sm:text-sm font-bold text-content-primary transition-all shadow-xs group"
              >
                <span>{isAr ? referralCms.cta_label_ar : referralCms.cta_label_en}</span>
                <Arrow className="w-4 h-4 text-brand-gold group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform" />
              </Link>
            </div>
          )}

          {freeCardCms?.is_visible && (
            <div className="p-6 sm:p-7 rounded-3xl bg-surface border border-primary/30 shadow-xl flex flex-col justify-between space-y-5 relative overflow-hidden hover:border-primary/50 transition-all">
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-2 text-primary">
                    <Gift className="w-5 h-5" />
                    <span className="text-xs font-extrabold uppercase tracking-wider">
                      {isAr ? freeCardCms.badge_text_ar : freeCardCms.badge_text_en}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                    {isAr ? 'مجاني 100%' : '100% Free'}
                  </span>
                </div>
                <h3 className="text-xl font-black text-content-primary tracking-tight">
                  {isAr ? freeCardCms.card_title_ar : freeCardCms.card_title_en}
                </h3>
                <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
                  {isAr ? freeCardCms.card_text_ar : freeCardCms.card_text_en}
                </p>

                <div className="pt-2">
                  <div className="p-3 rounded-xl bg-surface-secondary border border-border-subtle/70 text-xs text-content-muted leading-relaxed">
                    {isAr
                      ? 'شارك رابطك التعريفي، وعند تسجيل زملائك في أي مساق مهني، تحصل أنت وهم على تذاكر سحب إضافية مجاناً!'
                      : 'Share your referral link. When friends register for any course, both of you receive extra free draw tickets!'}
                  </div>
                </div>
              </div>

              <Link
                href={`/${locale}/affiliate#referral`}
                className="mt-4 inline-flex items-center justify-between w-full py-3 px-5 rounded-xl bg-primary/10 hover:bg-primary/20 border border-primary/30 text-xs sm:text-sm font-bold text-primary transition-all shadow-xs group"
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
                className="h-80 rounded-2xl bg-surface-primary/60 border border-border-subtle animate-pulse p-4 space-y-4"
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
        <div className="max-w-md mx-auto p-6 sm:p-8 rounded-3xl bg-rose-950/25 border border-rose-500/30 text-center shadow-xl backdrop-blur-xl space-y-3">
          <div className="w-12 h-12 mx-auto rounded-full bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-400">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-content-primary">
            {tCommon('errorOccurred')}
          </h3>
          <p className="text-xs text-rose-300/90 leading-relaxed max-w-sm mx-auto">
            {(error as any)?.message || (locale === 'ar' ? 'تعذر تحميل قائمة المساقات المهنية. يرجى التحقق من الاتصال وإعادة المحاولة.' : 'Failed to load vocational courses. Please check your connection and retry.')}
          </p>
          <div className="pt-2">
            <button
              onClick={() => refetch()}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all shadow-md shadow-rose-900/30 cursor-pointer min-h-[44px]"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>{tCommon('retry')}</span>
            </button>
          </div>
        </div>
      )}

      {/* State 3: Empty State (5-State UI Matrix - Pillar 3) */}
      {!isLoading && !isError && (!courses || courses.length === 0) && (
        <div className="max-w-lg mx-auto py-16 px-6 text-center rounded-3xl bg-surface-primary/70 border border-border-subtle shadow-xl backdrop-blur-xl space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-primary/10 border border-primary/25 flex items-center justify-center text-primary shadow-xs">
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
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-surface-elevated hover:bg-surface-secondary border border-border-subtle hover:border-primary/40 text-xs sm:text-sm font-bold text-content-primary transition-all shadow-xs cursor-pointer min-h-[44px]"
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

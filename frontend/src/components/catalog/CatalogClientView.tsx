'use client';

import React, { useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import CourseCard, { CourseData } from '@/components/catalog/CourseCard';
import CheckoutBottomSheet, { CheckoutItemData } from '@/components/checkout/CheckoutBottomSheet';
import { ResumeHeroCard } from '@/components/course/ResumeHeroCard';
import { HeroGrandPrizeCountdown } from '@/components/draws/HeroGrandPrizeCountdown';
import { LatestThreeWinnersRow } from '@/components/draws/LatestThreeWinnersRow';
import { FaqAccordion } from '@/components/faq/FaqAccordion';
import { ActivityTicker } from '@/components/layout/ActivityTicker';
import { useCatalog } from '@/hooks/useCatalog';
import { useLearnerDashboard } from '@/hooks/useLearnerDashboard';
import { usePublicLandingCms } from '@/hooks/admin/useAdminCms';
import { ContentUpdateNotification } from '@/components/common/ContentUpdateNotification';
import { sanitizeCtaUrl } from '@/lib/safe-url';
import {
  Loader2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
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

  const tCommon = useTranslations('common');
  const tCatalog = useTranslations('catalog');

  const [checkoutItem, setCheckoutItem] = useState<CheckoutItemData | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // 1. Course Catalog Data
  const {
    courses,
    isLoading,
    isError,
    error,
    refetch,
  } = useCatalog(initialCourses);

  const { enrolledCourses } = useLearnerDashboard();
  const enrolledMap = useMemo(() => {
    const map = new Map<string, (typeof enrolledCourses)[number]>();
    for (const ec of enrolledCourses ?? []) {
      if (ec.course_id) map.set(ec.course_id, ec);
      if (ec.slug) map.set(ec.slug, ec);
    }
    return map;
  }, [enrolledCourses]);

  // 2. Authoritative Published CMS Content (with instantaneous fallback and Strategy 1 live notifications)
  const { data: cmsData, hasUpdate, applyUpdate, dismissUpdate } = usePublicLandingCms();
  const heroCms = cmsData?.sections?.hero;
  const coursesCms = cmsData?.sections?.courses_display;
  const promoBannerCms = cmsData?.sections?.promotional_banner;
  const legalCms = cmsData?.sections?.legal_compliance;

  // 3. Dynamic Course Category Filtration Tabs (merges CMS custom categories + course-assigned categories)
  const categoryTabs = useMemo(() => {
    const tabs: Array<{
      key: string;
      label_ar: string;
      label_en: string;
      count: number;
    }> = [];

    const findExistingTab = (nameAr: string, nameEn: string) => {
      const normAr = nameAr.trim().toLowerCase();
      const normEn = nameEn.trim().toLowerCase();
      return tabs.find(
        (tab) =>
          (normEn && tab.label_en.trim().toLowerCase() === normEn) ||
          (normAr && tab.label_ar.trim().toLowerCase() === normAr) ||
          (normEn && tab.key === normEn) ||
          (normAr && tab.key === normAr)
      );
    };

    if (Array.isArray(coursesCms?.custom_categories)) {
      for (const customCat of coursesCms.custom_categories) {
        const nameAr = (customCat?.name_ar || customCat?.name_en || '').trim();
        const nameEn = (customCat?.name_en || customCat?.name_ar || '').trim();
        if (!nameAr && !nameEn) continue;
        if (!findExistingTab(nameAr, nameEn)) {
          tabs.push({
            key: (nameEn || nameAr).toLowerCase(),
            label_ar: nameAr || nameEn,
            label_en: nameEn || nameAr,
            count: 0,
          });
        }
      }
    }

    const getCourseCategories = (course: CourseData): Array<{ name_ar: string; name_en: string }> => {
      if (Array.isArray(course.categories) && course.categories.length > 0) {
        return course.categories
          .map((c) => ({
            name_ar: (c?.name_ar || c?.name_en || '').trim(),
            name_en: (c?.name_en || c?.name_ar || '').trim(),
          }))
          .filter((c) => c.name_ar || c.name_en);
      }
      const catAr = (course.category_ar || course.category_en || '').trim();
      const catEn = (course.category_en || course.category_ar || '').trim();
      return catAr || catEn ? [{ name_ar: catAr || catEn, name_en: catEn || catAr }] : [];
    };

    for (const course of courses ?? []) {
      const courseCategories = getCourseCategories(course);
      const countedTabKeys = new Set<string>();

      for (const cat of courseCategories) {
        const catAr = cat.name_ar;
        const catEn = cat.name_en;
        if (!catAr && !catEn) continue;

        const existing = findExistingTab(catAr, catEn);
        if (existing) {
          if (!countedTabKeys.has(existing.key)) {
            existing.count += 1;
            countedTabKeys.add(existing.key);
          }
        } else {
          const newKey = (catEn || catAr).toLowerCase();
          tabs.push({
            key: newKey,
            label_ar: catAr || catEn,
            label_en: catEn || catAr,
            count: 1,
          });
          countedTabKeys.add(newKey);
        }
      }
    }

    return tabs;
  }, [courses, coursesCms?.custom_categories]);

  const effectiveCategory = useMemo(() => {
    if (selectedCategory === 'all') return 'all';
    const exists = categoryTabs.some((tab) => tab.key === selectedCategory);
    return exists ? selectedCategory : 'all';
  }, [selectedCategory, categoryTabs]);

  const filteredCourses = useMemo(() => {
    if (!courses) return [];
    if (effectiveCategory === 'all') return courses;

    const activeTab = categoryTabs.find((tab) => tab.key === effectiveCategory);
    if (!activeTab) return courses;

    const targetAr = activeTab.label_ar.trim().toLowerCase();
    const targetEn = activeTab.label_en.trim().toLowerCase();

    return courses.filter((course) => {
      const entries: Array<{ name_ar: string; name_en: string }> =
        Array.isArray(course.categories) && course.categories.length > 0
          ? course.categories
          : course.category_ar || course.category_en
          ? [
              {
                name_ar: course.category_ar || course.category_en || '',
                name_en: course.category_en || course.category_ar || '',
              },
            ]
          : [];

      return entries.some((entry) => {
        const catAr = (entry?.name_ar || entry?.name_en || '').trim().toLowerCase();
        const catEn = (entry?.name_en || entry?.name_ar || '').trim().toLowerCase();
        return (
          (catEn && (catEn === targetEn || catEn === activeTab.key)) ||
          (catAr && (catAr === targetAr || catAr === activeTab.key))
        );
      });
    });
  }, [courses, effectiveCategory, categoryTabs]);

  const handleQuickCheckout = (item: CheckoutItemData) => {
    const existingEnrollment = enrolledMap.get(item.courseId);
    if (existingEnrollment?.entitlement_type === 'bundle') {
      return;
    }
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
    ? 'نحن نؤمن بأن الشباب يحتاجون إلى المهارة ورأس المال معاً. لذلك، نحن نعلمك مهارات العمل الحر، ونمنحك فرصة لربح تمويل مشروعك في نفس الوقت.'
    : 'We believe youth need both skill and capital together. Therefore, we teach you freelance skills, while giving you the chance to win funding for your project at the same time.';
  const heroHeading = (isAr ? heroCms?.heading_ar : heroCms?.heading_en) || defaultHookHeading;
  const heroSubheading = (isAr ? heroCms?.subheading_ar : heroCms?.subheading_en) || defaultHookSubheading;
  const defaultHeroImage = '/images/hero/hero-direction-1-architectural-stage.jpg';
  const heroImageUrl = heroCms?.hero_image_url?.trim() || defaultHeroImage;
  const isDefaultHeroImage = heroImageUrl === defaultHeroImage;

  return (
    <div className="space-y-10 pb-12 relative" data-testid="catalog-client-view">
      {/* 1. Unified Full-Width Hero Section (Top Glassy Navigation Bar + Live News Belt + 3D Architectural Hero Stage) */}
      <section
        data-testid="hero-section"
        data-tour="public-hero"
        className="relative overflow-hidden bg-[#0a0d14] text-center w-screen max-w-[100vw] start-1/2 -translate-x-1/2 rtl:translate-x-1/2 -mt-16 pt-16 pb-[calc(4.5rem+env(safe-area-inset-bottom))] sm:pb-16 min-h-[100vh] min-h-[100dvh] flex flex-col justify-between items-center"
      >
        <picture className="contents">
          {isDefaultHeroImage && (
            <source
              media="(max-width: 767px)"
              srcSet="/images/hero/hero-direction-1-architectural-stage-mobile.jpg"
            />
          )}
          <img
            src={heroImageUrl}
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            decoding="async"
            data-testid="hero-stage-backdrop"
            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none opacity-100"
          />
        </picture>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-slate-950/35 via-transparent to-slate-950/75 pointer-events-none"
        />

        {/* Top Navigation Slot (Sticky Glassy HeaderHUD sits directly in this 4rem top band) + Live News Belt Inside Hero Section */}
        <div
          data-testid="hero-top-nav-and-news-belt"
          className="relative z-20 w-full self-stretch"
        >
          <ActivityTicker variant="hero" />
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-3 empty:pt-0">
            <ContentUpdateNotification
              hasUpdate={hasUpdate}
              onApply={applyUpdate}
              onDismiss={dismissUpdate}
            />
          </div>
        </div>

        {/* Centered Full-Container Hero Stage Content */}
        {heroCms?.is_visible !== false && (
          <div className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 flex flex-col justify-center items-center">
            <div className="w-full max-w-3xl mx-auto flex flex-col justify-center items-center space-y-4 sm:space-y-5">
              {sanitizedHeroBadge && (
                <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-amber-400 tracking-wide mb-1 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                  {sanitizedHeroBadge}
                </span>
              )}

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-[1.25] sm:leading-[1.2] text-balance drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
                {heroHeading}
              </h1>

              <p className="text-sm sm:text-base text-slate-100 max-w-2xl mx-auto leading-relaxed text-balance drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
                {heroSubheading}
              </p>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <a
                  href={sanitizeCtaUrl(heroCms?.primary_cta_url, '#catalog')}
                  data-testid="hero-primary-cta"
                  className="inline-flex items-center justify-center gap-2 min-h-11 px-7 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm shadow-lg shadow-primary/30 transition-all cursor-pointer"
                >
                  <span>
                    {isAr
                      ? (heroCms?.primary_cta_label_ar || 'استكشف الدورات المتاحة')
                      : (heroCms?.primary_cta_label_en || 'Explore Available Courses')}
                  </span>
                  <Arrow className="w-4 h-4 rtl:rotate-0" />
                </a>

                {(isAr ? heroCms?.secondary_cta_label_ar : heroCms?.secondary_cta_label_en) && (
                  <a
                    href={sanitizeCtaUrl(heroCms?.secondary_cta_url, '/draws')}
                    data-testid="hero-secondary-cta"
                    className="inline-flex items-center justify-center gap-2 min-h-11 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white font-bold text-sm transition-all cursor-pointer"
                  >
                    <span>
                      {isAr ? heroCms?.secondary_cta_label_ar : heroCms?.secondary_cta_label_en}
                    </span>
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Optional Admin-Controlled Promotional Banner */}
      {promoBannerCms?.is_visible && (
        <section
          id="promotional-banner"
          data-testid="promotional-banner-section"
          className="rounded-2xl bg-surface border border-brand-gold/30 p-5 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs"
        >
          <div className="space-y-1.5 text-start">
            {(isAr ? promoBannerCms.badge_ar : promoBannerCms.badge_en) && (
              <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-brand-gold">
                {isAr ? promoBannerCms.badge_ar : promoBannerCms.badge_en}
              </span>
            )}
            <h2 className="text-lg sm:text-xl font-black text-content-primary">
              {isAr ? promoBannerCms.headline_ar : promoBannerCms.headline_en}
            </h2>
            {(isAr ? promoBannerCms.subheadline_ar : promoBannerCms.subheadline_en) && (
              <p className="text-xs sm:text-sm text-content-secondary max-w-2xl">
                {isAr ? promoBannerCms.subheadline_ar : promoBannerCms.subheadline_en}
              </p>
            )}
          </div>
          {(isAr ? promoBannerCms.cta_label_ar : promoBannerCms.cta_label_en) && (
            <a
              href={sanitizeCtaUrl(promoBannerCms.cta_url, '/draws')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-gold hover:bg-brand-gold-hover text-brand-navy-dark text-xs sm:text-sm font-bold transition-colors shrink-0"
            >
              <span>{isAr ? promoBannerCms.cta_label_ar : promoBannerCms.cta_label_en}</span>
              <Arrow className="w-4 h-4 rtl:rotate-0" />
            </a>
          )}
        </section>
      )}

      {/* 2. Polymarket-Style Split Showcase:
           - Desktop (lg+): Interactive Draw Card on the Left (lg:order-1 lg:col-span-8) + Last 3 Winners on the Right (lg:order-2 lg:col-span-4)
           - When Resizing (< lg): Last 3 Winners First (order-1), then Interactive Draw Card (order-2) */}
      <div
        data-testid="draws-and-winners-showcase"
        dir="ltr"
        className="my-6 pb-8 sm:pb-10 border-b border-border-subtle grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
      >
        <div
          data-testid="showcase-winners-col"
          dir={isAr ? 'rtl' : 'ltr'}
          className="order-1 lg:order-2 lg:col-span-4 w-full"
        >
          <LatestThreeWinnersRow />
        </div>

        <div
          data-testid="showcase-draw-card-col"
          dir={isAr ? 'rtl' : 'ltr'}
          className="order-2 lg:order-1 lg:col-span-8 w-full"
        >
          <HeroGrandPrizeCountdown />
        </div>
      </div>

      {/* 3. Courses / Catalog Section (Starts with ResumeHeroCard for signed-in learners — Req 5) */}
      <section
        id="catalog"
        data-testid="catalog-courses-section"
        data-tour="public-catalog"
        className="pt-2 sm:pt-4 space-y-8 scroll-mt-20"
      >
        {/* Scrimba-Style Resume & Continuation Hero Banner for Authenticated Learners */}
        <ResumeHeroCard />

        {/* Courses Display Title Header (CMS-customizable) */}
        {coursesCms?.is_visible !== false && (
          <div className="text-center max-w-2xl mx-auto pt-2 space-y-2">
            {(isAr ? coursesCms?.section_badge_ar : coursesCms?.section_badge_en) && (
              <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-primary">
                {isAr ? coursesCms?.section_badge_ar : coursesCms?.section_badge_en}
              </span>
            )}
            {(isAr ? coursesCms?.section_title_ar : coursesCms?.section_title_en) && (
              <h2 className="text-2xl font-bold text-content-primary">
                {isAr ? coursesCms?.section_title_ar : coursesCms?.section_title_en}
              </h2>
            )}
            {(isAr ? coursesCms?.section_subtitle_ar : coursesCms?.section_subtitle_en) && (
              <p className="text-xs sm:text-sm text-content-secondary">
                {isAr ? coursesCms?.section_subtitle_ar : coursesCms?.section_subtitle_en}
              </p>
            )}
            {coursesCms?.show_bundle_discount_badge &&
              (isAr ? coursesCms?.bundle_badge_text_ar : coursesCms?.bundle_badge_text_en) && (
              <div className="inline-block mt-1">
                <span className="text-xs font-bold text-brand-gold">
                  {isAr ? coursesCms?.bundle_badge_text_ar : coursesCms?.bundle_badge_text_en}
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

        {/* State 4: Courses Filtration Bar + Courses Grid */}
        {!isLoading && !isError && courses && courses.length > 0 && (
          <div className="space-y-6">
            {coursesCms?.show_category_filter !== false && categoryTabs.length > 0 && (
              <div
                data-testid="catalog-category-filter-bar"
                role="tablist"
                aria-label={isAr ? 'تصفية الدورات حسب التصنيف' : 'Filter courses by category'}
                className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-1 no-scrollbar"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={effectiveCategory === 'all'}
                  data-testid="catalog-filter-tab-all"
                  onClick={() => setSelectedCategory('all')}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer min-h-[40px] ${
                    effectiveCategory === 'all'
                      ? 'bg-primary text-white shadow-xs'
                      : 'bg-surface hover:bg-surface-secondary text-content-secondary hover:text-content-primary border border-border-subtle'
                  }`}
                >
                  <span>
                    {isAr
                      ? (coursesCms?.all_filter_label_ar || tCatalog('allCategories'))
                      : (coursesCms?.all_filter_label_en || tCatalog('allCategories'))}
                  </span>
                  <span
                    className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-md text-[11px] font-extrabold tabular-nums ${
                      effectiveCategory === 'all'
                        ? 'bg-white/20 text-white'
                        : 'bg-surface-secondary text-content-muted'
                    }`}
                  >
                    {courses.length}
                  </span>
                </button>

                {categoryTabs.map((tab) => {
                  const isSelected = effectiveCategory === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      data-testid={`catalog-filter-tab-${tab.key}`}
                      onClick={() => setSelectedCategory(tab.key)}
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer min-h-[40px] ${
                        isSelected
                          ? 'bg-primary text-white shadow-xs'
                          : 'bg-surface hover:bg-surface-secondary text-content-secondary hover:text-content-primary border border-border-subtle'
                      }`}
                    >
                      <span>{isAr ? tab.label_ar : tab.label_en}</span>
                      <span
                        className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-md text-[11px] font-extrabold tabular-nums ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-surface-secondary text-content-muted'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {filteredCourses.length > 0 ? (
              <div id="catalog-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredCourses.map((course) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    onQuickCheckout={handleQuickCheckout}
                    enrolledCourse={enrolledMap.get(course.id) ?? enrolledMap.get(course.slug) ?? null}
                  />
                ))}
              </div>
            ) : (
              <div
                data-testid="catalog-category-empty-state"
                className="max-w-md mx-auto py-12 px-6 text-center rounded-2xl bg-surface border border-border-subtle space-y-3"
              >
                <p className="text-sm font-semibold text-content-secondary">
                  {tCatalog('noCoursesInCategory')}
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer min-h-[40px]"
                >
                  {tCatalog('resetCategoryFilter')}
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Public FAQ & Objection Handling Accordion */}
      <FaqAccordion />

      {/* Legal & Consumer Protection Shield (CMS Controlled) */}
      {legalCms && legalCms.is_visible !== false && (
        (isAr ? legalCms.legal_statement_ar : legalCms.legal_statement_en) ||
        (isAr ? legalCms.consumer_protection_law_ar : legalCms.consumer_protection_law_en) ||
        (isAr ? legalCms.kyc_notice_ar : legalCms.kyc_notice_en)
      ) && (
        <section
          id="legal-compliance-shield"
          data-testid="legal-compliance-shield"
          className="rounded-2xl bg-surface border border-border-subtle p-4 sm:p-5 space-y-2 text-start"
        >
          {(isAr ? legalCms.legal_statement_ar : legalCms.legal_statement_en) && (
            <p className="text-xs sm:text-sm font-semibold text-content-primary leading-relaxed">
              {isAr ? legalCms.legal_statement_ar : legalCms.legal_statement_en}
            </p>
          )}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 text-[11px] sm:text-xs text-content-secondary">
            {(isAr ? legalCms.consumer_protection_law_ar : legalCms.consumer_protection_law_en) && (
              <span>
                {isAr ? legalCms.consumer_protection_law_ar : legalCms.consumer_protection_law_en}
              </span>
            )}
            {(isAr ? legalCms.kyc_notice_ar : legalCms.kyc_notice_en) && (
              <span>{isAr ? legalCms.kyc_notice_ar : legalCms.kyc_notice_en}</span>
            )}
          </div>
        </section>
      )}

      {/* Checkout Bottom Sheet */}
      {checkoutItem && (
        <CheckoutBottomSheet
          isOpen={isCheckoutOpen}
          onClose={() => setIsCheckoutOpen(false)}
          item={checkoutItem}
        />
      )}
    </div>
  );
}

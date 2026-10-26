'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { rankCoursesForCatalogSearch } from '@/lib/search/ground';
import {
  Loader2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  BookOpen,
  RotateCw,
  Search,
  X,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export const INITIAL_VISIBLE_COURSES = 20;
export const COURSES_MORE_STEP = 5;

export interface CatalogPaginationState {
  visibleCount: number;
  showButton: boolean;
  hasMore: boolean;
  isFullyExpanded: boolean;
  buttonLabel: string;
  nextVisibleCount: number;
}

export function getCatalogPaginationState(
  totalCourses: number,
  currentVisibleCount: number,
  isAr: boolean
): CatalogPaginationState {
  const safeTotal = Math.max(0, totalCourses);
  const clampedVisible = Math.min(
    Math.max(currentVisibleCount, INITIAL_VISIBLE_COURSES),
    safeTotal
  );
  const showButton = safeTotal > INITIAL_VISIBLE_COURSES;
  const hasMore = showButton && clampedVisible < safeTotal;
  const isFullyExpanded = showButton && clampedVisible >= safeTotal;
  const buttonLabel = hasMore
    ? isAr
      ? 'عرض المزيد'
      : 'More'
    : isAr
    ? 'عرض أقل'
    : 'Collapse';
  const nextVisibleCount = hasMore
    ? Math.min(clampedVisible + COURSES_MORE_STEP, safeTotal)
    : INITIAL_VISIBLE_COURSES;

  return {
    visibleCount: clampedVisible,
    showButton,
    hasMore,
    isFullyExpanded,
    buttonLabel,
    nextVisibleCount,
  };
}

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
  const [catalogSearchQuery, setCatalogSearchQuery] = useState<string>('');
  const [visibleCoursesCount, setVisibleCoursesCount] = useState<number>(INITIAL_VISIBLE_COURSES);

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

  // Pure DOM/CSS Apple-style sliding tab pill + directional panel transition (zero external libraries)
  const tabTrackRef = useRef<HTMLDivElement | null>(null);
  const tabButtonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const hasUserSwitchedTabRef = useRef<boolean>(false);
  const [tabSlideDirection, setTabSlideDirection] = useState<'forward' | 'backward' | 'none'>('none');
  const [sliderMetrics, setSliderMetrics] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
    ready: boolean;
    animate: boolean;
  }>({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    ready: false,
    animate: false,
  });

  const orderedTabKeys = useMemo(
    () => ['all', ...categoryTabs.map((tab) => tab.key)],
    [categoryTabs]
  );

  const registerTabButtonRef = useCallback(
    (tabKey: string) => (node: HTMLButtonElement | null) => {
      if (node) {
        tabButtonRefs.current.set(tabKey, node);
      } else {
        tabButtonRefs.current.delete(tabKey);
      }
    },
    []
  );

  const handleSelectCategory = useCallback(
    (nextCategoryKey: string) => {
      const targetBtn = tabButtonRefs.current.get(nextCategoryKey);
      if (targetBtn && typeof targetBtn.scrollIntoView === 'function') {
        targetBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
      if (nextCategoryKey === effectiveCategory) {
        return;
      }
      const prevIdx = orderedTabKeys.indexOf(effectiveCategory);
      const nextIdx = orderedTabKeys.indexOf(nextCategoryKey);
      hasUserSwitchedTabRef.current = true;
      if (prevIdx !== -1 && nextIdx !== -1 && prevIdx !== nextIdx) {
        setTabSlideDirection(nextIdx > prevIdx ? 'forward' : 'backward');
      }
      setSelectedCategory(nextCategoryKey);
    },
    [effectiveCategory, orderedTabKeys]
  );

  const measureActiveTab = useCallback(() => {
    const trackEl = tabTrackRef.current;
    const activeBtn =
      tabButtonRefs.current.get(effectiveCategory) ?? tabButtonRefs.current.get('all');
    if (!trackEl || !activeBtn) return;

    const trackWidth = trackEl.offsetWidth;
    const btnOffsetLeft = activeBtn.offsetLeft;
    const btnOffsetTop = activeBtn.offsetTop;
    const btnWidth = activeBtn.offsetWidth;
    const btnHeight = activeBtn.offsetHeight;

    if (btnWidth <= 0 || btnHeight <= 0) return;

    // Logical start-0 anchor calculation:
    // - In LTR (!isAr), start-0 is the left edge (x = 0), so translation is +btnOffsetLeft.
    // - In RTL (isAr), start-0 is the right edge (x = trackWidth), so translation from right edge is (btnOffsetLeft + btnWidth) - trackWidth (<= 0).
    const x = isAr ? btnOffsetLeft + btnWidth - trackWidth : btnOffsetLeft;
    const y = btnOffsetTop;

    setSliderMetrics((prev) => {
      const shouldAnimate = hasUserSwitchedTabRef.current && prev.ready;
      if (
        prev.ready &&
        prev.x === x &&
        prev.y === y &&
        prev.width === btnWidth &&
        prev.height === btnHeight &&
        prev.animate === shouldAnimate
      ) {
        return prev;
      }
      return {
        x,
        y,
        width: btnWidth,
        height: btnHeight,
        ready: true,
        animate: shouldAnimate,
      };
    });
  }, [effectiveCategory, isAr]);

  useEffect(() => {
    measureActiveTab();

    const handleResize = () => {
      measureActiveTab();
    };
    window.addEventListener('resize', handleResize);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        measureActiveTab();
      });
      if (tabTrackRef.current) {
        resizeObserver.observe(tabTrackRef.current);
      }
      const activeBtn =
        tabButtonRefs.current.get(effectiveCategory) ?? tabButtonRefs.current.get('all');
      if (activeBtn) {
        resizeObserver.observe(activeBtn);
      }
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
    };
  }, [measureActiveTab, effectiveCategory, categoryTabs, courses?.length]);

  const categoryFilteredCourses = useMemo(() => {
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

  // 4. Shared 3-Tier Relevance + Predictions + Zero-Dead-End Related Courses Engine
  const catalogSearchState = useMemo(() => {
    return rankCoursesForCatalogSearch(
      categoryFilteredCourses,
      catalogSearchQuery,
      isAr ? 'ar' : 'en'
    );
  }, [categoryFilteredCourses, catalogSearchQuery, isAr]);

  const filteredCourses = useMemo(() => {
    if (!catalogSearchQuery.trim()) return categoryFilteredCourses;
    return catalogSearchState.directMatches.map((entry) => entry.course);
  }, [categoryFilteredCourses, catalogSearchQuery, catalogSearchState]);

  useEffect(() => {
    setVisibleCoursesCount(INITIAL_VISIBLE_COURSES);
  }, [effectiveCategory, catalogSearchQuery]);

  const paginationState = useMemo(
    () => getCatalogPaginationState(filteredCourses.length, visibleCoursesCount, isAr),
    [filteredCourses.length, visibleCoursesCount, isAr]
  );

  const matchedReasonBySlug = useMemo(() => {
    const map = new Map<string, { matchedTopic?: string; reason: string }>();
    for (const item of catalogSearchState.directMatches) {
      map.set(item.course.slug, {
        matchedTopic: item.matchedTopic,
        reason: item.reason,
      });
    }
    return map;
  }, [catalogSearchState.directMatches]);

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
              </div>
            </div>
          </div>
        )}
      </section>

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

        {/* State 4: Inline Catalog Search + Courses Filtration Bar + Courses Grid */}
        {!isLoading && !isError && courses && courses.length > 0 && (
          <div className="space-y-6">
            {/* Inline Catalog Search Bar (Most Relevant + Predicted Searches + Zero-Dead-End Related Courses) */}
            <div
              data-testid="catalog-inline-search-bar"
              className="max-w-2xl mx-auto w-full space-y-2.5"
            >
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-content-muted absolute start-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={catalogSearchQuery}
                  onChange={(e) => setCatalogSearchQuery(e.target.value)}
                  data-testid="catalog-inline-search-input"
                  placeholder={
                    isAr
                      ? 'ابحث عن دورة أو مهارة (مثال: JavaScript، تصميم، صيانة الهواتف، نانو سيراميك)...'
                      : 'Search for a course or skill (e.g., JavaScript, UI/UX, mobile repair, nano ceramic)...'
                  }
                  aria-label={isAr ? 'بحث في الدورات' : 'Search courses'}
                  className="w-full h-11 ps-10 pe-10 rounded-xl bg-surface border border-border-subtle focus:border-primary text-xs sm:text-sm font-medium text-content-primary placeholder:text-content-muted outline-none transition-colors shadow-xs"
                />
                {catalogSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setCatalogSearchQuery('')}
                    aria-label={isAr ? 'مسح البحث' : 'Clear search'}
                    className="absolute end-3 p-1 rounded-lg text-content-muted hover:text-content-primary transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Predicted Search Chips */}
              {catalogSearchQuery.trim() && catalogSearchState.predictions.length > 0 && (
                <div
                  data-testid="catalog-search-predictions"
                  className="flex flex-wrap items-center gap-1.5 px-1"
                >
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-content-muted me-1">
                    <Sparkles className="w-3 h-3 text-primary" />
                    <span>{isAr ? 'مقترحات البحث:' : 'Predicted:'}</span>
                  </span>
                  {catalogSearchState.predictions.map((pred, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCatalogSearchQuery(pred)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface hover:bg-primary/15 border border-border-subtle hover:border-primary/40 text-[11px] font-bold text-content-secondary hover:text-primary transition-colors cursor-pointer"
                    >
                      <span>{pred}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {coursesCms?.show_category_filter !== false && categoryTabs.length > 0 && (
              <div
                data-testid="catalog-category-filter-bar"
                role="tablist"
                aria-label={isAr ? 'تصفية الدورات حسب التصنيف' : 'Filter courses by category'}
                className="flex items-center justify-start sm:justify-center overflow-x-auto pb-1 no-scrollbar"
              >
                <div
                  ref={tabTrackRef}
                  data-testid="catalog-category-slider-track"
                  className="relative inline-flex items-center gap-2 min-w-max"
                >
                  <div
                    data-testid="catalog-category-slider-pill"
                    aria-hidden="true"
                    style={{
                      transform: `translate3d(${sliderMetrics.x}px, ${sliderMetrics.y}px, 0)`,
                      width: `${sliderMetrics.width}px`,
                      height: `${sliderMetrics.height}px`,
                      opacity: sliderMetrics.ready ? 1 : 0,
                      transition: sliderMetrics.animate
                        ? 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1), width 380ms cubic-bezier(0.22, 1, 0.36, 1), height 380ms cubic-bezier(0.22, 1, 0.36, 1)'
                        : 'none',
                    }}
                    className="absolute start-0 top-0 z-10 rounded-xl bg-primary shadow-xs pointer-events-none motion-reduce:transition-none"
                  />

                  <button
                    ref={registerTabButtonRef('all')}
                    type="button"
                    role="tab"
                    aria-selected={effectiveCategory === 'all'}
                    data-testid="catalog-filter-tab-all"
                    onClick={() => handleSelectCategory('all')}
                    className={`relative inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-colors duration-300 cursor-pointer min-h-[40px] ${
                      effectiveCategory === 'all'
                        ? sliderMetrics.ready
                          ? 'bg-surface text-white border border-transparent'
                          : 'bg-primary text-white shadow-xs border border-transparent'
                        : 'bg-surface hover:bg-surface-secondary text-content-secondary hover:text-content-primary border border-border-subtle'
                    }`}
                  >
                    <span className="relative z-20">
                      {isAr
                        ? (coursesCms?.all_filter_label_ar || tCatalog('allCategories'))
                        : (coursesCms?.all_filter_label_en || tCatalog('allCategories'))}
                    </span>
                    <span
                      className={`relative z-20 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-md text-[11px] font-extrabold tabular-nums transition-colors duration-300 ${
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
                        ref={registerTabButtonRef(tab.key)}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        data-testid={`catalog-filter-tab-${tab.key}`}
                        onClick={() => handleSelectCategory(tab.key)}
                        className={`relative inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-colors duration-300 cursor-pointer min-h-[40px] ${
                          isSelected
                            ? sliderMetrics.ready
                              ? 'bg-surface text-white border border-transparent'
                              : 'bg-primary text-white shadow-xs border border-transparent'
                            : 'bg-surface hover:bg-surface-secondary text-content-secondary hover:text-content-primary border border-border-subtle'
                        }`}
                      >
                        <span className="relative z-20">{isAr ? tab.label_ar : tab.label_en}</span>
                        <span
                          className={`relative z-20 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-md text-[11px] font-extrabold tabular-nums transition-colors duration-300 ${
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
              </div>
            )}

            <div
              key={effectiveCategory}
              data-testid="catalog-category-tab-panel"
              data-slide-direction={tabSlideDirection}
              style={
                tabSlideDirection !== 'none'
                  ? ({
                      '--tw-enter-translate-x':
                        tabSlideDirection === 'forward'
                          ? isAr
                            ? '-28px'
                            : '28px'
                          : isAr
                          ? '28px'
                          : '-28px',
                      '--tw-duration': '360ms',
                    } as React.CSSProperties)
                  : undefined
              }
              className={
                tabSlideDirection !== 'none'
                  ? 'animate-in fade-in motion-reduce:animate-none'
                  : undefined
              }
            >
              {filteredCourses.length > 0 ? (
                <div className="space-y-8">
                  <div id="catalog-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredCourses.slice(0, paginationState.visibleCount).map((course) => {
                      const matchMeta = matchedReasonBySlug.get(course.slug);
                      return (
                        <div key={course.id} className="space-y-2">
                          {catalogSearchQuery.trim() && matchMeta?.matchedTopic && (
                            <div
                              data-testid="catalog-course-topic-match-badge"
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 text-[11px] font-bold"
                            >
                              <Sparkles className="w-3 h-3 shrink-0" />
                              <span>
                                {isAr ? 'يتضمن موضوع ذو صلة:' : 'Covers related topic:'}{' '}
                                {matchMeta.matchedTopic}
                              </span>
                            </div>
                          )}
                          <CourseCard
                            course={course}
                            onQuickCheckout={handleQuickCheckout}
                            enrolledCourse={enrolledMap.get(course.id) ?? enrolledMap.get(course.slug) ?? null}
                          />
                        </div>
                      );
                    })}
                  </div>

                  {paginationState.showButton && (
                    <div
                      data-testid="catalog-courses-more-container"
                      className="flex justify-center pt-2"
                    >
                      <button
                        type="button"
                        data-testid="catalog-courses-more-toggle"
                        data-state={paginationState.hasMore ? 'more' : 'collapse'}
                        aria-expanded={paginationState.isFullyExpanded}
                        aria-controls="catalog-grid"
                        onClick={() => {
                          const collapsing = !paginationState.hasMore;
                          setVisibleCoursesCount(paginationState.nextVisibleCount);
                          if (collapsing && typeof document !== 'undefined') {
                            const catalogEl = document.getElementById('catalog');
                            if (catalogEl && typeof catalogEl.scrollIntoView === 'function') {
                              catalogEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }
                          }
                        }}
                        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-7 py-2.5 rounded-xl bg-surface hover:bg-surface-secondary border border-border-subtle hover:border-primary/40 text-content-primary hover:text-primary text-xs sm:text-sm font-bold shadow-xs transition-all cursor-pointer"
                      >
                        <span>{paginationState.buttonLabel}</span>
                        {paginationState.hasMore ? (
                          <ChevronDown className="w-4 h-4 shrink-0" />
                        ) : (
                          <ChevronUp className="w-4 h-4 shrink-0" />
                        )}
                      </button>
                    </div>
                  )}

                  {/* Additional Related Courses when a specific search query is active */}
                  {catalogSearchQuery.trim() && catalogSearchState.relatedMatches.length > 0 && (
                    <div
                      data-testid="catalog-related-courses-grid"
                      className="pt-6 border-t border-border-subtle space-y-4"
                    >
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-amber-400" />
                        <h3 className="text-sm sm:text-base font-extrabold text-content-primary">
                          {isAr ? 'دورات أخرى ذات صلة قد تهمك' : 'Other Related Courses You May Like'}
                        </h3>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {catalogSearchState.relatedMatches.map((course) => (
                          <CourseCard
                            key={course.id}
                            course={course}
                            onQuickCheckout={handleQuickCheckout}
                            enrolledCourse={enrolledMap.get(course.id) ?? enrolledMap.get(course.slug) ?? null}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : catalogSearchQuery.trim() ? (
                /* Zero-Dead-End Search Fallback: When searched course does not exist on the platform yet */
                <div
                  data-testid="catalog-search-fallback-suggestions"
                  className="space-y-6"
                >
                  <div className="max-w-2xl mx-auto p-5 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-center space-y-2">
                    <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold text-amber-400">
                      <Sparkles className="w-4 h-4" />
                      <span>
                        {isAr
                          ? `لم نضف دورة مستقلة لـ «${catalogSearchQuery}» بعد`
                          : `We haven't added a dedicated "${catalogSearchQuery}" course yet`}
                      </span>
                    </div>
                    <p className="text-xs text-content-secondary leading-relaxed">
                      {isAr
                        ? 'استكشف أقرب الدورات المهنية المعتمدة المتاحة حالياً على المنصة والتي تؤهلك لسحب الجائزة الكبرى:'
                        : 'Explore our closest accredited vocational courses currently available on the platform:'}
                    </p>
                  </div>

                  {catalogSearchState.relatedMatches.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {catalogSearchState.relatedMatches.map((course) => (
                        <CourseCard
                          key={course.id}
                          course={course}
                          onQuickCheckout={handleQuickCheckout}
                          enrolledCourse={enrolledMap.get(course.id) ?? enrolledMap.get(course.slug) ?? null}
                        />
                      ))}
                    </div>
                  )}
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
                    onClick={() => handleSelectCategory('all')}
                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer min-h-[40px]"
                  >
                    {tCatalog('resetCategoryFilter')}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Public FAQ & Objection Handling Accordion */}
      <FaqAccordion />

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

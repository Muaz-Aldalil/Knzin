'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import CourseCard, { CourseData } from '@/components/catalog/CourseCard';
import CheckoutBottomSheet, { CheckoutItemData } from '@/components/checkout/CheckoutBottomSheet';
import { ResumeHeroCard } from '@/components/course/ResumeHeroCard';
import { HeroGrandPrizeCountdown } from '@/components/draws/HeroGrandPrizeCountdown';
import { LatestThreeWinnersRow } from '@/components/draws/LatestThreeWinnersRow';
import { FaqAccordion } from '@/components/faq/FaqAccordion';
import { PartnerPromoDarkCard } from '@/components/affiliate/PartnerPromoDarkCard';
import { useCatalog } from '@/hooks/useCatalog';
import { useLearnerDashboard } from '@/hooks/useLearnerDashboard';
import { usePublicLandingCms } from '@/hooks/admin/useAdminCms';
import { ContentUpdateNotification } from '@/components/common/ContentUpdateNotification';
import { rankCoursesForCatalogSearch } from '@/lib/search/ground';
import {
  Loader2,
  AlertCircle,
  BookOpen,
  RotateCw,
  Search,
  X,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export const INITIAL_VISIBLE_COURSES = 5;
export const COURSES_MORE_STEP = 5;

export interface CatalogPaginationState {
  visibleCount: number;
  remainingCount: number;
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
  const remainingCount = Math.max(0, safeTotal - clampedVisible);
  const showButton = safeTotal > INITIAL_VISIBLE_COURSES;
  const hasMore = showButton && clampedVisible < safeTotal;
  const isFullyExpanded = showButton && clampedVisible >= safeTotal;
  const buttonLabel = hasMore
    ? isAr
      ? `عرض المزيد (${remainingCount})`
      : `More (${remainingCount})`
    : isAr
    ? `عرض أقل (${INITIAL_VISIBLE_COURSES})`
    : `Collapse (${INITIAL_VISIBLE_COURSES})`;
  const nextVisibleCount = hasMore
    ? Math.min(clampedVisible + COURSES_MORE_STEP, safeTotal)
    : INITIAL_VISIBLE_COURSES;

  return {
    visibleCount: clampedVisible,
    remainingCount,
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
    const sortedCourses = [...courses].sort((a, b) => {
      const aFree = (a.bundle_price_cents ?? 1000) === 0 ? 0 : 1;
      const bFree = (b.bundle_price_cents ?? 1000) === 0 ? 0 : 1;
      if (aFree !== bFree) return aFree - bFree;
      const aSort = typeof (a as any).sort_order === 'number' ? (a as any).sort_order : 9999;
      const bSort = typeof (b as any).sort_order === 'number' ? (b as any).sort_order : 9999;
      return aSort - bSort;
    });
    if (effectiveCategory === 'all') return sortedCourses;

    const activeTab = categoryTabs.find((tab) => tab.key === effectiveCategory);
    if (!activeTab) return sortedCourses;

    const targetAr = activeTab.label_ar.trim().toLowerCase();
    const targetEn = activeTab.label_en.trim().toLowerCase();

    return sortedCourses.filter((course) => {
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

  return (
    <div className="space-y-8 pb-12 relative" data-testid="catalog-client-view">
      <ContentUpdateNotification
        hasUpdate={hasUpdate}
        onApply={applyUpdate}
        onDismiss={dismissUpdate}
      />

      {/* 1. Hero 2-Column Showcase Grid:
           - Mobile: Stacked (1. Last 3 Winners in compact small cards -> 2. 3 Draws Accordion with down arrow timer)
           - Desktop (lg): 2-Column Grid (Div 1: Last 3 Winners | Div 2: 3 Draws Accordion)
           - Directly underneath: All Courses (#catalog) */}
      <div
        data-testid="draws-and-winners-showcase"
        className="my-2 pb-6 sm:pb-8 border-b border-border-subtle grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6 items-start"
      >
        <div
          data-testid="showcase-winners-col"
          dir={isAr ? 'rtl' : 'ltr'}
          className="w-full min-w-0"
        >
          <LatestThreeWinnersRow />
        </div>

        <div
          data-testid="showcase-draw-card-col"
          dir={isAr ? 'rtl' : 'ltr'}
          className="w-full min-w-0"
        >
          <HeroGrandPrizeCountdown />
        </div>
      </div>

      {/* 2. Courses / Catalog Section (Starts with ResumeHeroCard for signed-in learners — Req 5) */}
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

      {/* Duplicated Partner 40% Card Above FAQ (Req 5) */}
      <PartnerPromoDarkCard variant="landing" />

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

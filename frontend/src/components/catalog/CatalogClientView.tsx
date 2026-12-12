'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';
import CourseCard, { CourseData } from '@/components/catalog/CourseCard';
import {
  buildCatalogCategoryOptions,
  CatalogFilterControl,
  CatalogSortOption,
  filterCoursesByCategory,
  SORT_TRANSLATION_KEY_MAP,
  sortCatalogCourses,
} from '@/components/catalog/CatalogFilterControl';
import type { CheckoutItemData } from '@/components/checkout/CheckoutBottomSheet';

const CheckoutBottomSheet = dynamic(
  () => import('@/components/checkout/CheckoutBottomSheet'),
  { ssr: false }
);
import { ResumeHeroCard } from '@/components/course/ResumeHeroCard';
import { HeroGrandPrizeCountdown } from '@/components/draws/HeroGrandPrizeCountdown';
import { LatestThreeWinnersRow } from '@/components/draws/LatestThreeWinnersRow';
import { FaqAccordion } from '@/components/faq/FaqAccordion';
import { PartnerPromoDarkCard } from '@/components/affiliate/PartnerPromoDarkCard';
import { useCatalog } from '@/hooks/useCatalog';
import { useLearnerDashboard } from '@/hooks/useLearnerDashboard';
import { useSavedCourses } from '@/hooks/useSavedCourses';
import { usePublicLandingCms } from '@/hooks/admin/useAdminCms';
import { useFeatureFlags } from '@/components/layout/FeatureFlagsProvider';
import { ContentUpdateNotification } from '@/components/common/ContentUpdateNotification';
import { rankCoursesForCatalogSearch } from '@/lib/search/ground';
import { getUserErrorMessage } from '@/lib/user-error';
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

export const INITIAL_VISIBLE_COURSES = 6;
export const COURSES_MORE_STEP = 6;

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
  const nextBatchCount = Math.min(COURSES_MORE_STEP, remainingCount);
  const arBatchPhrase =
    nextBatchCount === 1
      ? 'دورة واحدة أخرى'
      : nextBatchCount === 2
        ? 'دورتين أخريين'
        : nextBatchCount <= 10
          ? `${nextBatchCount} دورات أخرى`
          : `${nextBatchCount} دورة أخرى`;
  const buttonLabel = hasMore
    ? isAr
      ? remainingCount > nextBatchCount
        ? `عرض ${arBatchPhrase} (${remainingCount} متبقية)`
        : `عرض ${arBatchPhrase}`
      : remainingCount > nextBatchCount
        ? `Show ${nextBatchCount} More (${remainingCount} left)`
        : `Show ${nextBatchCount} More`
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
  initialCourses?: CourseData[];
}

export default function CatalogClientView({ initialCourses }: CatalogClientViewProps = {}) {
  const locale = useLocale();
  const isAr = locale === 'ar';

  // Presentation-level visibility switchboard (hidden-by-default; strict === true).
  const featureFlags = useFeatureFlags();

  const tCommon = useTranslations('common');
  const tCatalog = useTranslations('catalog');

  const [checkoutItem, setCheckoutItem] = useState<CheckoutItemData | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [catalogSearchQuery, setCatalogSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<CatalogSortOption>('featured');
  const [savedOnly, setSavedOnly] = useState<boolean>(false);
  const [visibleCoursesCount, setVisibleCoursesCount] = useState<number>(INITIAL_VISIBLE_COURSES);

  const { isCourseSaved } = useSavedCourses();

  const handleResetAllFilters = useCallback(() => {
    setSelectedCategory('all');
    setSortBy('featured');
    setSavedOnly(false);
  }, []);

  // 1. Course Catalog Data
  const {
    courses,
    isLoading,
    isError,
    error,
    refetch,
  } = useCatalog(initialCourses);

  const savedCatalogCount = useMemo(
    () => (courses ?? []).filter((course) => isCourseSaved(course.slug)).length,
    [courses, isCourseSaved]
  );

  const baseCourses = useMemo(
    () =>
      savedOnly
        ? (courses ?? []).filter((course) => isCourseSaved(course.slug))
        : (courses ?? []),
    [courses, savedOnly, isCourseSaved]
  );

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
  const coursesCms = cmsData?.sections?.courses_display;
  const showCategoryFilter = coursesCms?.show_category_filter !== false;

  // 3. Dynamic Course Category Options inside Cone Select Dropdown (merges Admin CMS custom_categories + course-assigned categories)
  const categoryOptions = useMemo(
    () => buildCatalogCategoryOptions(courses ?? [], baseCourses, coursesCms?.custom_categories),
    [courses, baseCourses, coursesCms?.custom_categories]
  );

  const effectiveCategory = useMemo(() => {
    if (!showCategoryFilter || selectedCategory === 'all') return 'all';
    const exists = categoryOptions.some((opt) => opt.key === selectedCategory);
    return exists ? selectedCategory : 'all';
  }, [showCategoryFilter, selectedCategory, categoryOptions]);

  const activeCategoryOption = useMemo(
    () =>
      effectiveCategory === 'all'
        ? null
        : categoryOptions.find((opt) => opt.key === effectiveCategory) ?? null,
    [effectiveCategory, categoryOptions]
  );

  const categoryFilteredCourses = useMemo(() => {
    if (!baseCourses || baseCourses.length === 0) return [];
    const sortedCourses = sortCatalogCourses(baseCourses, sortBy);
    return filterCoursesByCategory(sortedCourses, effectiveCategory, categoryOptions);
  }, [baseCourses, sortBy, effectiveCategory, categoryOptions]);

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
    const directMatched = catalogSearchState.directMatches.map((entry) => entry.course);
    return sortBy === 'featured'
      ? directMatched
      : sortCatalogCourses(directMatched, sortBy);
  }, [categoryFilteredCourses, catalogSearchQuery, catalogSearchState, sortBy]);

  useEffect(() => {
    setVisibleCoursesCount(INITIAL_VISIBLE_COURSES);
  }, [effectiveCategory, catalogSearchQuery, sortBy, savedOnly]);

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

      {/* 1. Hero 2-Column Showcase Grid (collapses entirely while BOTH the last-3
           winners strip and the landing draws-showcase are deactivated):
           - Mobile: Stacked (1. Last 3 Winners in compact small cards -> 2. 3 Draws Accordion with down arrow timer)
           - Desktop (lg): 2-Column Grid (Div 1: Last 3 Winners | Div 2: 3 Draws Accordion)
           - Directly underneath: All Courses (#catalog) */}
      {(featureFlags.last_three_winners || featureFlags.draws_showcase) && (
        <div
          data-testid="draws-and-winners-showcase"
          className="my-2 pb-6 sm:pb-8 border-b border-border-subtle grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6 items-start"
        >
          {featureFlags.last_three_winners && (
            <div
              data-testid="showcase-winners-col"
              dir={isAr ? 'rtl' : 'ltr'}
              className="w-full min-w-0"
            >
              <LatestThreeWinnersRow />
            </div>
          )}

          {featureFlags.draws_showcase && (
            <div
              data-testid="showcase-draw-card-col"
              dir={isAr ? 'rtl' : 'ltr'}
              className="w-full min-w-0"
            >
              <HeroGrandPrizeCountdown />
            </div>
          )}
        </div>
      )}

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

        {/* State 2: Error (5-State UI Matrix - Pillar 3) — only blocks when zero courses are available */}
        {isError && (!courses || courses.length === 0) && (
          <div className="max-w-md mx-auto p-6 sm:p-8 rounded-2xl bg-surface border border-border-subtle text-center shadow-xs space-y-3">
            <div className="w-12 h-12 mx-auto rounded-full bg-surface-secondary flex items-center justify-center text-danger">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-content-primary">
              {tCommon('errorOccurred')}
            </h3>
            <p className="text-xs text-content-secondary leading-relaxed max-w-sm mx-auto">
              {getUserErrorMessage(
                error,
                locale,
                'تعذر تحميل قائمة المساقات المهنية. يرجى التحقق من الاتصال وإعادة المحاولة.',
                'Failed to load vocational courses. Please check your connection and retry.',
                'load'
              )}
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
        {!isLoading && courses && courses.length > 0 && (
          <div className="space-y-6">
            {/* Inline Catalog Search Bar + Unified Funnel Sort & Quick-Filter Control */}
            <div
              data-testid="catalog-inline-search-bar"
              className="max-w-2xl mx-auto w-full space-y-2.5"
            >
              <div className="flex items-center gap-2.5">
                <div className="relative flex-1 min-w-0 flex items-center">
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

                <CatalogFilterControl
                  selectedCategory={effectiveCategory}
                  onCategoryChange={setSelectedCategory}
                  categoryOptions={categoryOptions}
                  totalBaseCoursesCount={baseCourses.length}
                  showCategoryFilter={showCategoryFilter}
                  allCategoriesLabel={
                    isAr
                      ? coursesCms?.all_filter_label_ar || tCatalog('allCategories')
                      : coursesCms?.all_filter_label_en || tCatalog('allCategories')
                  }
                  sortBy={sortBy}
                  onSortChange={setSortBy}
                  savedOnly={savedOnly}
                  onSavedOnlyChange={setSavedOnly}
                  savedCatalogCount={savedCatalogCount}
                  onResetAll={handleResetAllFilters}
                />
              </div>

              {/* Active Cone Dropdown Filters Summary Strip (Law 1 borderless inline typography) */}
              {(activeCategoryOption !== null || sortBy !== 'featured' || savedOnly) && (
                <div
                  data-testid="catalog-active-filters-bar"
                  className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs"
                >
                  <div className="inline-flex flex-wrap items-center gap-2 bg-transparent border-0 p-0">
                    {activeCategoryOption && (
                      <span className="inline-flex items-center gap-1 bg-transparent border-0 p-0 text-content-secondary font-semibold">
                        <span>{tCatalog('activeCategoryPrefix')}</span>
                        <span className="text-content-primary font-bold">
                          {isAr ? activeCategoryOption.label_ar : activeCategoryOption.label_en}
                        </span>
                      </span>
                    )}
                    {activeCategoryOption && (sortBy !== 'featured' || savedOnly) && (
                      <span aria-hidden="true" className="text-content-muted font-bold">
                        •
                      </span>
                    )}
                    {sortBy !== 'featured' && (
                      <span className="inline-flex items-center gap-1 bg-transparent border-0 p-0 text-content-secondary font-semibold">
                        <span>{tCatalog('activeSortPrefix')}</span>
                        <span className="text-content-primary font-bold">
                          {tCatalog(SORT_TRANSLATION_KEY_MAP[sortBy])}
                        </span>
                      </span>
                    )}
                    {sortBy !== 'featured' && savedOnly && (
                      <span aria-hidden="true" className="text-content-muted font-bold">
                        •
                      </span>
                    )}
                    {savedOnly && (
                      <span className="inline-flex items-center bg-transparent border-0 p-0 text-primary font-bold">
                        {tCatalog('savedCoursesFilter')}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    data-testid="catalog-reset-all-filters"
                    onClick={handleResetAllFilters}
                    className="inline-flex items-center bg-transparent border-0 p-0 text-primary hover:underline font-bold cursor-pointer"
                  >
                    {tCatalog('resetAllFilters')}
                  </button>
                </div>
              )}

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

            <div data-testid="catalog-filtered-results-panel">
              {filteredCourses.length > 0 ? (
                <div className="space-y-8">
                  <div id="catalog-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredCourses.slice(0, paginationState.visibleCount).map((course, idx) => {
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
                            priority={idx < 3}
                            fetchPriority={idx === 0 ? 'high' : undefined}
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
                    {savedOnly
                      ? effectiveCategory === 'all'
                        ? tCatalog('noSavedCourses')
                        : tCatalog('noSavedCoursesInCategory')
                      : tCatalog('noCoursesInCategory')}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (savedOnly) {
                        setSavedOnly(false);
                      }
                      if (effectiveCategory !== 'all') {
                        setSelectedCategory('all');
                      }
                    }}
                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer min-h-[40px]"
                  >
                    {savedOnly ? tCatalog('resetAllFilters') : tCatalog('resetCategoryFilter')}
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

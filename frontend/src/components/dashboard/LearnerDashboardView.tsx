'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import {
  BookOpen,
  CheckCircle,
  Ticket,
  Sparkles,
  AlertCircle,
  ArrowUpRight,
  Bookmark,
  Trash2,
} from 'lucide-react';
import { useLearnerDashboard, EnrolledCourseItem } from '@/hooks/useLearnerDashboard';
import { useSavedCourses } from '@/hooks/useSavedCourses';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import { JumpBackInHero } from './JumpBackInHero';
import { EnrolledCourseCard } from './EnrolledCourseCard';
import CheckoutBottomSheet, { CheckoutItemData } from '@/components/checkout/CheckoutBottomSheet';
import { FirstPurchaseInterestModal } from '@/components/checkout/FirstPurchaseInterestModal';
import { TicketLedgerDrawer } from '@/components/layout/TicketLedgerDrawer';
import { formatUsd } from '@/lib/admin/format';
import { getUserErrorMessage } from '@/lib/user-error';
import { useFeatureFlags } from '@/components/layout/FeatureFlagsProvider';

export function LearnerDashboardView() {
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const isAr = locale === 'ar';

  const { data: cmsData } = useSiteWideCms();
  const learnerCms = cmsData?.sections?.learner_dashboard;

  // Presentation-level visibility switchboard (hidden-by-default; strict === true).
  const featureFlags = useFeatureFlags();

  const {
    summary,
    activeLearning,
    enrolledCourses,
    isEmpty,
    isLoading,
    isError,
    error,
    isUnauthenticated,
    refetch,
  } = useLearnerDashboard();

  // Ensure fresh authoritative enrollments on every mount of the dashboard
  React.useEffect(() => {
    refetch();
  }, [refetch]);

  const [checkoutItem, setCheckoutItem] = useState<CheckoutItemData | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isTicketsDrawerOpen, setIsTicketsDrawerOpen] = useState(false);
  const { savedItems, removeSavedCourse } = useSavedCourses();

  const handleUpgradeClick = (course: EnrolledCourseItem) => {
    const bundleCents = course.bundle_price_cents ?? 0;
    const bundleTickets = course.bundle_promotional_tickets ?? 0;
    setCheckoutItem({
      courseId: course.course_id,
      courseTitle: isRtl ? course.title_ar : course.title_en,
      itemType: 'bundle',
      priceCents: bundleCents,
      promotionalTickets: bundleTickets,
      displayPriceLabel: formatUsd(bundleCents),
    });
    setIsCheckoutOpen(true);
  };

  const renderSavedCoursesSection = () => (
    <section
      aria-labelledby="saved-courses-heading"
      data-testid="dashboard-saved-courses-section"
      className="space-y-4"
    >
      <div className="flex items-center justify-between">
        <h2
          id="saved-courses-heading"
          className="text-lg sm:text-xl font-bold text-content-primary tracking-tight flex items-center gap-2"
        >
          <Bookmark className="w-5 h-5 text-primary" />
          <span>{isRtl ? 'الدورات والأجزاء المحفوظة' : 'Saved Courses & Parts'}</span>
        </h2>
        <span className="text-xs text-content-muted font-medium tabular-nums">
          {isRtl ? `${savedItems.length} محفوظة` : `${savedItems.length} Saved`}
        </span>
      </div>

      {savedItems.length === 0 ? (
        <div
          data-testid="dashboard-saved-courses-empty"
          className="p-6 rounded-2xl bg-surface border border-dashed border-border-subtle text-center"
        >
          <p className="text-xs sm:text-sm text-content-secondary">
            {isRtl
              ? 'لم تقم بحفظ أي دورة أو جزء بعد. اضغط على أيقونة الحفظ (Bookmark) في أي دورة للرجوع إليها سريعاً هنا.'
              : 'No saved courses or parts yet. Click the Bookmark icon on any course or part to save it here.'}
          </p>
        </div>
      ) : (
        <div
          data-testid="dashboard-saved-courses-grid"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {savedItems.map((item) => {
            const itemTitle = isRtl ? item.title_ar : item.title_en;
            const partLabel =
              typeof item.part_number === 'number' && item.part_number > 0
                ? isRtl
                  ? `الجزء ${item.part_number}${item.part_title_ar ? `: ${item.part_title_ar}` : ''}`
                  : `Part ${item.part_number}${item.part_title_en ? `: ${item.part_title_en}` : ''}`
                : isRtl
                ? 'الدورة الكاملة'
                : 'Full Course';
            const targetHref =
              typeof item.part_number === 'number' && item.part_number > 0
                ? `/courses/${item.slug}?part=${item.part_number}`
                : `/courses/${item.slug}`;

            return (
              <div
                key={item.id}
                data-testid={`saved-course-item-${item.id}`}
                className="p-4 rounded-2xl bg-surface border border-border-subtle hover:border-border flex items-start justify-between gap-3 transition-colors"
              >
                <Link href={targetHref as any} className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm font-bold text-content-primary hover:text-primary transition-colors truncate">
                    {itemTitle}
                  </p>
                  <p className="text-xs font-semibold text-primary truncate">{partLabel}</p>
                </Link>
                <button
                  type="button"
                  onClick={() => removeSavedCourse(item.id)}
                  aria-label={isRtl ? 'إزالة من المحفوظات' : 'Remove from saved'}
                  data-testid={`remove-saved-course-${item.id}`}
                  className="p-1.5 rounded-lg text-content-muted hover:text-rose-500 hover:bg-surface-secondary transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );

  // State 1: Unauthenticated
  if (isUnauthenticated) {
    const unauthTitle =
      (isAr ? learnerCms?.unauthenticated_title_ar : learnerCms?.unauthenticated_title_en) ||
      (isRtl ? 'تسجيل الدخول إلى لوحة التدريب' : 'Sign In to Your Learning Hub');

    const unauthDesc =
      (isAr ? learnerCms?.unauthenticated_desc_ar : learnerCms?.unauthenticated_desc_en) ||
      (isRtl
        ? 'سجّل الدخول للوصول إلى دوراتك المهنية المشتركة، ومتابعة تقدمك العملي، وتذاكر السحب المكتسبة.'
        : 'Sign in to access your enrolled vocational courses, continue learning, and view your promotional tickets.');

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 my-12 space-y-10">
        {renderSavedCoursesSection()}
        <div className="max-w-2xl mx-auto p-8 rounded-3xl bg-surface border border-border-subtle text-center shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-surface-secondary text-primary flex items-center justify-center mx-auto mb-4">
            <BookOpen className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-content-primary">{unauthTitle}</h2>
          <p className="mt-2 text-sm text-content-secondary max-w-md mx-auto">{unauthDesc}</p>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/auth/login?redirect=/dashboard"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold transition-all shadow-xs"
            >
              <span>{isRtl ? 'تسجيل الدخول إلى حسابك' : 'Sign in to Your Account'}</span>
            </Link>
            <Link
              href="/"
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 rounded-xl bg-surface-secondary hover:bg-surface-elevated text-content-secondary text-sm font-semibold transition-colors border border-border-subtle"
            >
              {isRtl ? 'تصفح الدورات' : 'Browse Courses'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // State 2: Loading Skeleton
  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-pulse">
        <div className="h-10 w-64 bg-surface-secondary rounded-xl" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="h-28 bg-surface-secondary rounded-2xl" />
          <div className="h-28 bg-surface-secondary rounded-2xl" />
          <div className="h-28 bg-surface-secondary rounded-2xl" />
        </div>
        <div className="h-64 bg-surface-secondary rounded-3xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="h-80 bg-surface-secondary rounded-2xl" />
          <div className="h-80 bg-surface-secondary rounded-2xl" />
        </div>
      </div>
    );
  }

  // State 3: Error
  if (isError) {
    return (
      <div className="max-w-md mx-auto my-16 p-6 rounded-2xl bg-surface border border-border-subtle text-center shadow-xs space-y-3">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-surface-secondary border border-border-subtle flex items-center justify-center text-rose-500">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h3 className="font-bold text-base text-content-primary">
          {isRtl ? 'تعذر تحميل لوحة التدريب' : 'Unable to Load Learning Hub'}
        </h3>
        <p className="text-xs text-content-secondary leading-relaxed">
          {getUserErrorMessage(
            error,
            locale,
            'تعذّر تحميل بيانات لوحة التدريب حالياً. يرجى التحقق من الاتصال والمحاولة مرة أخرى.',
            'We could not load your learning hub right now. Please check your connection and try again.',
            'load'
          )}
        </p>
        <div className="pt-1">
          <button
            type="button"
            onClick={() => refetch()}
            className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer"
          >
            {isRtl ? 'إعادة المحاولة' : 'Try Again'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      <FirstPurchaseInterestModal
        isCompletedOrder={
          summary.enrolled_courses_count > 0 && summary.has_completed_interest_quiz === false
        }
      />

      {/* Dashboard Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-content-primary tracking-tight">
            {(isAr ? learnerCms?.welcome_title_ar : learnerCms?.welcome_title_en) ||
              (isRtl ? 'لوحة تدريبي ودوراتي' : 'My Learning Hub')}
          </h1>
          <p className="mt-1 text-sm text-content-secondary font-medium">
            {(isAr ? learnerCms?.welcome_subtitle_ar : learnerCms?.welcome_subtitle_en) ||
              (isRtl
                ? 'متابعة مسارك المهني، إنجاز الورش، والتذاكر الترويجية المكتسبة'
                : 'Track your vocational curriculum, workshop completions, and earned raffle tickets')}
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-secondary hover:bg-surface-elevated text-content-secondary hover:text-content-primary text-xs font-semibold transition-colors border border-border-subtle shrink-0"
        >
          <span>{isRtl ? 'دليل الدورات المهنية' : 'Browse Catalog'}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Metrics Summary Strip (ticket metric hides with the switchboard) */}
      <div className={`grid grid-cols-1 ${featureFlags.tickets ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-4`}>
        {/* Metric 1: Enrolled Courses */}
        <div className="p-5 rounded-2xl bg-surface border border-border-subtle shadow-2xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-surface-secondary text-primary flex items-center justify-center shrink-0">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <span className="text-2xl font-black text-content-primary block leading-none tabular-nums">
              <bdi dir="ltr">{summary.enrolled_courses_count}</bdi>
            </span>
            <span className="text-xs text-content-muted font-medium mt-1 block">
              {isRtl ? 'دورات مهنية مشترك بها' : 'Enrolled Courses'}
            </span>
          </div>
        </div>

        {/* Metric 2: Completed Courses */}
        <div className="p-5 rounded-2xl bg-surface border border-border-subtle shadow-2xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-surface-secondary text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-2xl font-black text-content-primary block leading-none tabular-nums">
              <bdi dir="ltr">{summary.completed_courses_count}</bdi>
            </span>
            <span className="text-xs text-content-muted font-medium mt-1 block">
              {isRtl ? 'دورات مكتملة بالكامل' : 'Completed Courses'}
            </span>
          </div>
        </div>

        {/* Metric 3: Total Tickets (Interactive — Opens TicketLedgerDrawer)
            (hidden while the tickets ledger is deactivated) */}
        {featureFlags.tickets && (
          <button
            type="button"
            onClick={() => setIsTicketsDrawerOpen(true)}
            className="w-full p-5 rounded-2xl bg-surface hover:bg-surface-secondary/70 border border-border-subtle shadow-2xs flex items-center justify-between gap-4 text-start transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-surface-secondary text-accent flex items-center justify-center shrink-0">
                <Ticket className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <span className="text-2xl font-black text-content-primary block leading-none tabular-nums">
                  <bdi dir="ltr">{summary.total_tickets_count}</bdi>
                </span>
                <span className="text-xs text-content-muted font-medium mt-1 block truncate">
                  {isRtl ? 'تذاكر سحب ترويجية نشطة' : 'Active Raffle Tickets'}
                </span>
              </div>
            </div>
            <span className="text-xs font-semibold text-content-secondary group-hover:text-primary transition-colors shrink-0">
              {isRtl ? 'عرض التذاكر' : 'View Tickets'}
            </span>
          </button>
        )}
      </div>

      {/* Jump Back In Continuation Hero */}
      {activeLearning && (
        <section aria-labelledby="jump-back-in-heading">
          <JumpBackInHero item={activeLearning} />
        </section>
      )}

      {/* Dedicated Saved Courses Section (Local Storage — works for any user, admin, or influencer) */}
      {renderSavedCoursesSection()}

      {/* Enrolled Courses Section */}
      <section aria-labelledby="enrolled-courses-heading" className="space-y-6">
        <div className="flex items-center justify-between">
          <h2
            id="enrolled-courses-heading"
            className="text-lg sm:text-xl font-bold text-content-primary tracking-tight"
          >
            {isRtl ? 'مناهجي التدريبية' : 'My Courses'}
          </h2>
          <span className="text-xs text-content-muted font-medium">
            {isRtl ? `${enrolledCourses.length} دورات` : `${enrolledCourses.length} Courses`}
          </span>
        </div>

        {isEmpty ? (
          /* Empty State */
          <div className="p-10 rounded-3xl bg-surface border border-dashed border-border-subtle text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-surface-secondary text-primary flex items-center justify-center mx-auto">
              <Sparkles className="w-7 h-7" />
            </div>
            <div className="max-w-md mx-auto">
              <h3 className="text-base font-bold text-content-primary">
                {(isAr ? learnerCms?.empty_headline_ar : learnerCms?.empty_headline_en) ||
                  (isRtl ? 'لم تشترك في أي دورة مهنية بعد' : 'No Enrolled Courses Yet')}
              </h3>
              <p className="mt-1 text-xs text-content-secondary">
                {(isAr ? learnerCms?.empty_desc_ar : learnerCms?.empty_desc_en) ||
                  (isRtl
                    ? 'ابدأ باكتساب مهارات عملية من سوق العمل عبر شراء أي جزء تدريبي أو الباقة الكاملة واحصل على تذاكر سحب ترويجية مرفقة.'
                    : 'Start learning practical trade skills by purchasing individual course parts or a complete bundle with included draw tickets.')}
              </p>
            </div>
            <div>
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all shadow-xs"
              >
                <span>
                  {(isAr ? learnerCms?.empty_cta_label_ar : learnerCms?.empty_cta_label_en) ||
                    (isRtl ? 'استكشف دليل الدورات' : 'Explore Courses')}
                </span>
              </Link>
            </div>
          </div>
        ) : (
          /* Grid of Enrolled Courses */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {enrolledCourses.map((c) => (
              <EnrolledCourseCard
                key={c.course_id}
                course={c}
                onUpgradeClick={handleUpgradeClick}
              />
            ))}
          </div>
        )}
      </section>

      {/* Upgrade Checkout Bottom Sheet */}
      {checkoutItem && (
        <CheckoutBottomSheet
          isOpen={isCheckoutOpen}
          onClose={() => {
            setIsCheckoutOpen(false);
            refetch();
          }}
          item={checkoutItem}
        />
      )}

      {/* Promotional Ticket Ledger Drawer */}
      <TicketLedgerDrawer
        isOpen={isTicketsDrawerOpen}
        onClose={() => setIsTicketsDrawerOpen(false)}
      />
    </div>
  );
}

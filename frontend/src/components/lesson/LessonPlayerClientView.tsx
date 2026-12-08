'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { DetailedCourse, isCourseDetailBlockingError, useCourseDetail } from '@/hooks/useCatalog';
import { getLessonContent } from '@/lib/course-content';
import { resolveLessonSections } from '@/lib/lesson-sections';
import { LessonHeader } from '@/components/lesson/LessonHeader';
import { LessonVideoPlayer } from '@/components/lesson/LessonVideoPlayer';
import { LessonAudioPdfStage } from '@/components/lesson/LessonAudioPdfStage';
import { LessonUnavailableStage } from '@/components/lesson/LessonUnavailableStage';
import { LessonTabs } from '@/components/lesson/LessonTabs';
import { LessonSidebar, SidebarPartItem } from '@/components/lesson/LessonSidebar';
import { LessonFooterNav } from '@/components/lesson/LessonFooterNav';
import CheckoutBottomSheet, { CheckoutItemData } from '@/components/checkout/CheckoutBottomSheet';
import { Loader2, AlertCircle } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { useLessonPlayback, PaywallPricing } from '@/hooks/useLessonPlayback';
import { formatUsd } from '@/lib/admin/format';
import { useLearnerDashboard } from '@/hooks/useLearnerDashboard';
import { useAuth } from '@/hooks/useAuth';
import { useAdminAccess } from '@/hooks/admin/useAdminAccess';
import { useCourseProgress } from '@/lib/progress';

interface LessonPlayerClientViewProps {
  slug: string;
  initialCourse: DetailedCourse | null;
}

function LessonPlayerContent({ slug, initialCourse }: LessonPlayerClientViewProps) {
  const searchParams = useSearchParams();
  const locale = useLocale();
  const tCommon = useTranslations('common');

  // URL state
  const partNumber = parseInt(searchParams.get('part') || '1', 10);
  const startSeconds = parseInt(searchParams.get('t') || '0', 10);

  // Checkout modal state
  const [checkoutItem, setCheckoutItem] = useState<CheckoutItemData | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  // Authoritative Playback & Entitlement Hook (eliminating DEF-05B)
  const {
    authData,
    streamUrl,
    watermark,
    isLocked,
    pricing,
    isLoading: isPlaybackLoading,
    refreshAuth,
  } = useLessonPlayback(slug, partNumber);

  const { enrolledCourses, refetch: refetchDashboard } = useLearnerDashboard();
  const currentEnrolled = enrolledCourses.find((c) => c.slug === slug);
  const { user, token } = useAuth();
  const { isAdmin: hasAdminAccess } = useAdminAccess(token);
  const canExploreAll = Boolean(
    user?.is_admin ||
      user?.isAdmin ||
      hasAdminAccess ||
      user?.is_influencer ||
      user?.isInfluencer ||
      user?.can_explore_all_courses ||
      user?.canExploreAllCourses
  );

  const { data: course, isLoading, isError, error } = useCourseDetail(
    slug,
    initialCourse || undefined
  );

  // Fetch server-persisted progress for all parts of this course via shared React Query cache (staleTime: 30_000)
  const { data: coursePartsProgress = {} } = useCourseProgress(slug, Boolean(token));

  const serverSavedSeconds = coursePartsProgress[partNumber]?.watch_seconds || 0;
  const effectiveStartSeconds = startSeconds > 0 ? startSeconds : serverSavedSeconds;

  // Restore pending checkout after returning from login
  React.useEffect(() => {
    try {
      if (typeof window !== 'undefined' && course?.id) {
        const pending = sessionStorage.getItem('knzin_pending_checkout');
        if (pending) {
          const item = JSON.parse(pending);
          if (item.courseId === course.id) {
            sessionStorage.removeItem('knzin_pending_checkout');
            setCheckoutItem(item);
            setIsCheckoutOpen(true);
          }
        }
      }
    } catch {}
  }, [course?.id]);

  // State 1: Loading (only when no initialCourse is present)
  if (isLoading && !course) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-primary mb-3" />
        <p className="text-sm font-semibold">{tCommon('loading')}</p>
      </div>
    );
  }

  // State 2: Error (keep SSR-loaded course visible on transient 5xx/network refresh errors)
  if (!course || isCourseDetailBlockingError({ course, isError, error })) {
    return (
      <div className="max-w-md mx-auto my-12 p-6 rounded-2xl bg-surface border border-border-subtle text-center">
        <AlertCircle className="w-10 h-10 text-danger mx-auto mb-3" />
        <h2 className="text-base font-bold text-content-primary">
          {locale === 'ar' ? 'لم يتم العثور على الدرس المطلوب' : 'Lesson Not Found'}
        </h2>
        <p className="mt-1 text-xs text-content-secondary">
          {(error as any)?.message || (locale === 'ar' ? 'تأكد من صحة الرابط أو تصفح باقي الدورات المتاحة.' : 'Please verify the link or browse our catalog.')}
        </p>
        <div className="mt-5">
          <Link
            href="/"
            className="inline-flex items-center px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover transition-colors"
          >
            {locale === 'ar' ? 'تصفح دليل الدورات' : 'Browse Course Catalog'}
          </Link>
        </div>
      </div>
    );
  }

  const courseTitle = locale === 'ar' ? course.title_ar : course.title_en;
  const currentPartData = course.parts?.find((p) => p.part_number === partNumber) || course.parts?.[0];
  const extendedContent = getLessonContent(slug, partNumber);

  const partTitle = currentPartData
    ? locale === 'ar'
      ? currentPartData.title_ar
      : currentPartData.title_en
    : `الجزء ${partNumber}`;

  const isAr = locale === 'ar';
  const rawResourceTypes = Array.isArray(currentPartData?.resource_types)
    ? currentPartData.resource_types
    : ['video', 'pdf'];

  const videoModalityEnabled = Boolean(
    authData?.has_video ??
      currentPartData?.has_video ??
      rawResourceTypes.includes('video')
  );
  const audioModalityEnabled = Boolean(
    authData?.has_audio ??
      currentPartData?.has_audio ??
      rawResourceTypes.includes('audio')
  );
  const pdfModalityEnabled = Boolean(
    authData?.has_pdf ??
      currentPartData?.has_pdf ??
      rawResourceTypes.includes('pdf')
  );

  const resolvedAudioUrl = audioModalityEnabled
    ? (authData?.audio_url ?? currentPartData?.audio_url ?? null)
    : null;
  const resolvedPdfUrl = pdfModalityEnabled
    ? (authData?.pdf_url ?? currentPartData?.pdf_url ?? null)
    : null;
  const resolvedVideoUrl = videoModalityEnabled
    ? (streamUrl || authData?.stream?.stream_url || currentPartData?.video_url || '')
    : '';
  const resolvedVideoOrientation =
    authData?.video_orientation || currentPartData?.video_orientation || 'landscape';
  const resolvedVideoPosterUrl =
    authData?.video_poster_url ?? currentPartData?.video_poster_url ?? null;

  const hasVideo = videoModalityEnabled;
  const hasAudio = audioModalityEnabled && Boolean(resolvedAudioUrl);
  const hasPdf = pdfModalityEnabled && Boolean(resolvedPdfUrl);
  const pdfUrl = resolvedPdfUrl;
  const pdfTitle =
    (locale === 'ar'
      ? authData?.pdf_title_ar || currentPartData?.pdf_title_ar
      : authData?.pdf_title_en || currentPartData?.pdf_title_en) ||
    authData?.pdf_title_ar ||
    currentPartData?.pdf_title_ar ||
    authData?.pdf_title_en ||
    currentPartData?.pdf_title_en ||
    (isAr ? 'الحقيبة التطبيقية ودليل الدرس (PDF)' : 'Lesson Practical Study Guide (PDF)');

  const resolvedSections = resolveLessonSections({
    sectionSettings: course.section_settings,
    partLessonSections: currentPartData?.lesson_sections,
    partSyllabusAr: currentPartData?.syllabus_ar,
    partSyllabusEn: currentPartData?.syllabus_en,
    legacyExtended: extendedContent,
    locale,
  });

  const summary = resolvedSections.summary.text;
  const keyPoints = resolvedSections.summary.keyPoints;
  const proTip = resolvedSections.summary.proTip;

  const isFreeCourse = Boolean(course.bundle_price_cents === 0);
  const isBundleEnrolled = Boolean(
    currentEnrolled?.entitlement_type === 'bundle' || isFreeCourse || canExploreAll
  );
  const ownedPartIds = currentEnrolled?.owned_part_ids || [];
  const ownedPartNumbers = currentEnrolled?.owned_part_numbers || [];

  const isCurrentPartOwned =
    partNumber === 1 ||
    !!currentPartData?.is_free ||
    isBundleEnrolled ||
    (!!currentPartData && ownedPartIds.includes(currentPartData.id)) ||
    ownedPartNumbers.includes(partNumber);

  const isUnlocked =
    isCurrentPartOwned ||
    (!isLocked && !isPlaybackLoading && (!!authData || !!streamUrl));

  const effectivePricing: PaywallPricing = {
    part_price_cents: pricing?.part_price_cents ?? currentPartData?.part_price_cents ?? 0,
    part_promotional_tickets:
      pricing?.part_promotional_tickets ?? currentPartData?.part_promotional_tickets ?? 1,
    bundle_price_cents: pricing?.bundle_price_cents ?? course.bundle_price_cents,
    bundle_promotional_tickets:
      pricing?.bundle_promotional_tickets ?? course.bundle_promotional_tickets,
  };

  // Checkout Handlers
  const handleBuyPart = () => {
    if (!currentPartData) return;
    setCheckoutItem({
      courseId: course.id,
      courseTitle,
      itemType: 'part',
      partId: currentPartData.id,
      partNumber: currentPartData.part_number,
      partTitle,
      priceCents: currentPartData.part_price_cents,
      promotionalTickets: currentPartData.part_promotional_tickets,
      displayPriceLabel: `$${(currentPartData.part_price_cents / 100).toFixed(2)}`,
    });
    setIsCheckoutOpen(true);
  };

  const handleBuyBundle = () => {
    setCheckoutItem({
      courseId: course.id,
      courseTitle,
      itemType: 'bundle',
      priceCents: course.bundle_price_cents,
      promotionalTickets: course.bundle_promotional_tickets,
      displayPriceLabel: `$${(course.bundle_price_cents / 100).toFixed(2)}`,
    });
    setIsCheckoutOpen(true);
  };

  // Build sidebar items
  const sidebarParts: SidebarPartItem[] = (course.parts || []).map((p) => {
    const isThisPartUnlocked =
      p.part_number === 1 ||
      !!p.is_free ||
      isBundleEnrolled ||
      ownedPartIds.includes(p.id) ||
      ownedPartNumbers.includes(p.part_number) ||
      (p.part_number === partNumber && isUnlocked);

    return {
      id: p.id,
      part_number: p.part_number,
      title: locale === 'ar' ? p.title_ar : p.title_en,
      promotional_tickets: p.part_promotional_tickets,
      isUnlocked: isThisPartUnlocked,
      isCompleted: Boolean(coursePartsProgress[p.part_number]?.is_completed) || p.part_number < partNumber,
    };
  });

  // Build Previous/Next navigation metadata
  const totalParts = course.parts?.length || 6;
  const previousPart =
    partNumber > 1
      ? {
          part_number: partNumber - 1,
          title:
            course.parts?.find((p) => p.part_number === partNumber - 1)
              ? locale === 'ar'
                ? course.parts.find((p) => p.part_number === partNumber - 1)!.title_ar
                : course.parts.find((p) => p.part_number === partNumber - 1)!.title_en
              : `الجزء ${partNumber - 1}`,
        }
      : null;

  const nextPart =
    partNumber < totalParts
      ? {
          part_number: partNumber + 1,
          title:
            course.parts?.find((p) => p.part_number === partNumber + 1)
              ? locale === 'ar'
                ? course.parts.find((p) => p.part_number === partNumber + 1)!.title_ar
                : course.parts.find((p) => p.part_number === partNumber + 1)!.title_en
              : `الجزء ${partNumber + 1}`,
        }
      : null;

  return (
    <div className="space-y-8 pb-16">
      {/* Top Header */}
      <LessonHeader
        courseTitle={courseTitle}
        courseTitleAr={course.title_ar}
        courseTitleEn={course.title_en}
        courseSlug={slug}
        partNumber={partNumber}
        partTitle={partTitle}
        partTitleAr={currentPartData?.title_ar}
        partTitleEn={currentPartData?.title_en}
        summary={summary}
        promotionalTickets={currentPartData?.part_promotional_tickets || 1}
        isUnlocked={isUnlocked}
      />

      {!isUnlocked && (
        <div className="rounded-xl bg-surface border border-border-subtle p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <p className="text-xs text-content-secondary font-medium">
            {isAr
              ? `الجزء ${partNumber} مقفل حالياً — يمكنك شراء هذا الجزء منفرداً أو فتح الباقة الكاملة.`
              : `Part ${partNumber} is currently locked — you can buy this part individually or unlock the full bundle.`}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href={`/courses/${course.slug}?buyPart=${partNumber}`}
              data-testid="locked-lesson-buy-part-cta"
              className="px-3.5 py-2 rounded-lg bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-content-primary text-xs font-bold transition-colors font-mono tabular-nums"
            >
              {isAr
                ? `شراء هذا الجزء فقط (${formatUsd(effectivePricing.part_price_cents)})`
                : `Buy This Part Only (${formatUsd(effectivePricing.part_price_cents)})`}
            </Link>
          </div>
        </div>
      )}

      {/* Main Two-Column Layout */}
      <div className="flex flex-col lg:flex-row items-start gap-8">
        {/* Left Column (Main Stage: All Enabled Modalities + Tabs) */}
        <div className="flex-1 w-full space-y-6">
          {!isUnlocked ? (
            hasVideo ? (
              <LessonVideoPlayer
                videoUrl=""
                videoOrientation={resolvedVideoOrientation}
                videoPosterUrl={resolvedVideoPosterUrl}
                durationSeconds={extendedContent?.duration_seconds || 1800}
                partNumber={partNumber}
                partTitle={partTitle}
                courseTitle={courseTitle}
                courseSlug={slug}
                isUnlocked={false}
                startSeconds={startSeconds}
                watermarkData={watermark}
                pricing={effectivePricing}
                nextPart={nextPart}
                onBuyPart={handleBuyPart}
                onBuyBundle={handleBuyBundle}
              />
            ) : (audioModalityEnabled || pdfModalityEnabled) ? (
              <LessonAudioPdfStage
                audioUrl={resolvedAudioUrl}
                audioDurationSeconds={currentPartData?.audio_duration_seconds}
                pdfUrl={pdfUrl}
                pdfPageCount={currentPartData?.pdf_page_count}
                pdfTitle={pdfTitle}
                partNumber={partNumber}
                partTitle={partTitle}
                courseTitle={courseTitle}
                courseSlug={slug}
                isUnlocked={false}
                pricing={effectivePricing}
                partPriceCents={effectivePricing.part_price_cents}
                partTickets={effectivePricing.part_promotional_tickets}
                bundlePriceCents={effectivePricing.bundle_price_cents}
                bundleTickets={effectivePricing.bundle_promotional_tickets}
                onBuyPart={handleBuyPart}
                onBuyBundle={handleBuyBundle}
              />
            ) : (
              <LessonUnavailableStage
                partNumber={partNumber}
                partTitle={partTitle}
                courseTitle={courseTitle}
                courseSlug={slug}
                nextPart={nextPart}
                previousPart={previousPart}
              />
            )
          ) : (
            <>
              {hasVideo && (
                <LessonVideoPlayer
                  videoUrl={resolvedVideoUrl}
                  videoOrientation={resolvedVideoOrientation}
                  videoPosterUrl={resolvedVideoPosterUrl}
                  durationSeconds={extendedContent?.duration_seconds || 1800}
                  partNumber={partNumber}
                  partTitle={partTitle}
                  courseTitle={courseTitle}
                  courseSlug={slug}
                  isUnlocked={true}
                  startSeconds={effectiveStartSeconds}
                  watermarkData={watermark}
                  pricing={effectivePricing}
                  nextPart={nextPart}
                  onBuyPart={handleBuyPart}
                  onBuyBundle={handleBuyBundle}
                  onTokenExpired={() => void refreshAuth()}
                />
              )}

              {(hasAudio || hasPdf) && (
                <LessonAudioPdfStage
                  audioUrl={resolvedAudioUrl}
                  audioDurationSeconds={currentPartData?.audio_duration_seconds}
                  pdfUrl={pdfUrl}
                  pdfPageCount={currentPartData?.pdf_page_count}
                  pdfTitle={pdfTitle}
                  partNumber={partNumber}
                  partTitle={partTitle}
                  courseTitle={courseTitle}
                  courseSlug={slug}
                  isUnlocked={true}
                  pricing={effectivePricing}
                  partPriceCents={effectivePricing.part_price_cents}
                  partTickets={effectivePricing.part_promotional_tickets}
                  bundlePriceCents={effectivePricing.bundle_price_cents}
                  bundleTickets={effectivePricing.bundle_promotional_tickets}
                  onBuyPart={handleBuyPart}
                  onBuyBundle={handleBuyBundle}
                />
              )}

              {!hasVideo && !hasAudio && !hasPdf && (
                <LessonUnavailableStage
                  partNumber={partNumber}
                  partTitle={partTitle}
                  courseTitle={courseTitle}
                  courseSlug={slug}
                  nextPart={nextPart}
                  previousPart={previousPart}
                />
              )}
            </>
          )}

          <LessonTabs
            summary={summary}
            keyPoints={keyPoints}
            proTip={proTip}
            resources={resolvedSections.resources.items}
            resolvedSections={resolvedSections}
            courseSlug={slug}
            partNumber={partNumber}
            isUnlocked={isUnlocked}
          />

          <LessonFooterNav
            courseSlug={slug}
            previousPart={previousPart}
            nextPart={nextPart}
          />
        </div>

        {/* Right Column (Curriculum Sidebar) */}
        <LessonSidebar
          courseTitle={courseTitle}
          courseSlug={slug}
          parts={sidebarParts}
          activePartNumber={partNumber}
          bundlePriceCents={course.bundle_price_cents}
          bundlePromotionalTickets={course.bundle_promotional_tickets}
          isBundleEnrolled={isBundleEnrolled}
          onBuyBundle={handleBuyBundle}
        />
      </div>

      {/* Checkout Bottom Sheet (Preserves Legal Shield & Anti-Piracy Quiz) */}
      {checkoutItem && (
        <CheckoutBottomSheet
          isOpen={isCheckoutOpen}
          onClose={() => {
            setIsCheckoutOpen(false);
            refreshAuth();
            refetchDashboard();
          }}
          item={checkoutItem}
        />
      )}
    </div>
  );
}

export default function LessonPlayerClientView({ slug, initialCourse }: LessonPlayerClientViewProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      }
    >
      <LessonPlayerContent slug={slug} initialCourse={initialCourse} />
    </Suspense>
  );
}

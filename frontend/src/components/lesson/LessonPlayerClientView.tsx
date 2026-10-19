'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { DetailedCourse, useCourseDetail } from '@/hooks/useCatalog';
import { getLessonContent } from '@/lib/course-content';
import { LessonHeader } from '@/components/lesson/LessonHeader';
import { LessonVideoPlayer } from '@/components/lesson/LessonVideoPlayer';
import { LessonPdfStage } from '@/components/lesson/LessonPdfStage';
import { LessonAudioPdfStage } from '@/components/lesson/LessonAudioPdfStage';
import { LessonUnavailableStage } from '@/components/lesson/LessonUnavailableStage';
import { LessonTabs } from '@/components/lesson/LessonTabs';
import { LessonSidebar, SidebarPartItem } from '@/components/lesson/LessonSidebar';
import { LessonFooterNav } from '@/components/lesson/LessonFooterNav';
import CheckoutBottomSheet, { CheckoutItemData } from '@/components/checkout/CheckoutBottomSheet';
import { Loader2, AlertCircle } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { useLessonPlayback } from '@/hooks/useLessonPlayback';
import { useLearnerDashboard } from '@/hooks/useLearnerDashboard';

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

  const { data: course, isLoading, isError, error } = useCourseDetail(
    slug,
    initialCourse || undefined
  );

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

  // State 2: Error
  if (isError || !course) {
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
  const rawResourceTypes = currentPartData?.resource_types ?? ['pdf', 'audio'];
  const resolvedAudioUrl = authData?.audio_url ?? currentPartData?.audio_url ?? null;
  const resolvedPdfUrl = authData?.pdf_url ?? currentPartData?.pdf_url ?? '';
  const hasAudio =
    authData?.has_audio ??
    currentPartData?.has_audio ??
    (rawResourceTypes.includes('audio') || !!resolvedAudioUrl);
  const hasVideo =
    authData?.has_video ??
    currentPartData?.has_video ??
    (rawResourceTypes.includes('video') && !!currentPartData?.video_url);
  const hasPdf =
    authData?.has_pdf ??
    currentPartData?.has_pdf ??
    (rawResourceTypes.includes('pdf') || !!resolvedPdfUrl);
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

  const summary = extendedContent
    ? locale === 'ar'
      ? extendedContent.summary_ar
      : extendedContent.summary_en
    : currentPartData
    ? locale === 'ar'
      ? currentPartData.syllabus_ar
      : currentPartData.syllabus_en
    : '';

  const keyPoints = extendedContent
    ? locale === 'ar'
      ? extendedContent.keyPoints_ar
      : extendedContent.keyPoints_en
    : [
        'إتقان المهارة التطبيقية الأساسية لهذا الجزء',
        'تطبيق القوالب العملية وخطوات التنفيذ المباشرة',
        'مراجعة الملخص الصوتي ودليل التطبيق العملي (PDF)',
      ];

  const proTip = extendedContent
    ? locale === 'ar'
      ? extendedContent.proTip_ar
    : extendedContent.proTip_en
    : {
        title: 'نصيحة تطبيقية',
        content: 'استمع إلى الملخص الصوتي أولاً ثم طبق الخطوات مباشرة من ملف الـ PDF المرفق.',
      };

  const isUnlocked =
    partNumber === 1 ||
    currentEnrolled?.entitlement_type === 'bundle' ||
    (!isLocked && !isPlaybackLoading && (!!authData || !!streamUrl));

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
      currentEnrolled?.entitlement_type === 'bundle' ||
      (p.part_number === partNumber && isUnlocked);

    return {
      id: p.id,
      part_number: p.part_number,
      title: locale === 'ar' ? p.title_ar : p.title_en,
      duration_minutes: p.duration_minutes,
      isUnlocked: isThisPartUnlocked,
      isCompleted: p.part_number < partNumber,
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
          duration_minutes:
            course.parts?.find((p) => p.part_number === partNumber - 1)?.duration_minutes || 45,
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
          duration_minutes:
            course.parts?.find((p) => p.part_number === partNumber + 1)?.duration_minutes || 45,
        }
      : null;

  return (
    <div className="space-y-8 pb-16">
      {/* Top Header */}
      <LessonHeader
        courseTitle={courseTitle}
        courseSlug={slug}
        partNumber={partNumber}
        partTitle={partTitle}
        summary={summary}
        durationMinutes={currentPartData?.duration_minutes || 45}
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
              {isAr ? 'شراء هذا الجزء فقط ($2)' : 'Buy This Part Only ($2)'}
            </Link>
          </div>
        </div>
      )}

      {/* Main Two-Column Layout */}
      <div className="flex flex-col lg:flex-row items-start gap-8">
        {/* Left Column (Main Stage: Audio + PDF or Video + Tabs) */}
        <div className="flex-1 w-full space-y-6">
          {hasAudio || hasPdf ? (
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
              isUnlocked={isUnlocked}
              onBuyPart={handleBuyPart}
              onBuyBundle={handleBuyBundle}
            />
          ) : hasVideo ? (
            <LessonVideoPlayer
              videoUrl={isUnlocked ? (streamUrl || currentPartData?.video_url || '') : ''}
              durationSeconds={extendedContent?.duration_seconds || (currentPartData?.duration_minutes || 45) * 60}
              partNumber={partNumber}
              partTitle={partTitle}
              courseTitle={courseTitle}
              courseSlug={slug}
              isUnlocked={isUnlocked}
              startSeconds={startSeconds}
              watermarkData={watermark}
              pricing={pricing}
              nextPart={nextPart}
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
          )}

          <LessonTabs
            summary={summary}
            keyPoints={keyPoints}
            proTip={proTip}
            resources={extendedContent?.resources || []}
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

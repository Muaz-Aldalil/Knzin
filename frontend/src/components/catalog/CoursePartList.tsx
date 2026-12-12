'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import {
  PlayCircle,
  Ticket,
  Lock,
  BookOpen,
  Bookmark,
  Share2,
  Check,
  FileText,
  Headphones,
  Video,
} from 'lucide-react';
import { CheckoutItemData } from '@/components/checkout/CheckoutBottomSheet';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { useSavedCourses } from '@/hooks/useSavedCourses';
import { useAuth } from '@/hooks/useAuth';
import { useFeatureFlags } from '@/components/layout/FeatureFlagsProvider';
import { shareOrCopyAffiliateUrl } from '@/lib/affiliate-share';
import { parseVideoUrl } from '@/lib/video';
import type { PartLessonSections, VideoOrientation } from '@/types/course-sections';
import { toast } from 'sonner';

const InAppPdfReader = dynamic(
  () => import('@/components/lesson/InAppPdfReader').then((m) => m.InAppPdfReader),
  { ssr: false }
);

const DirectVideoPlayer = dynamic(
  () => import('@/components/lesson/DirectVideoPlayer').then((m) => m.DirectVideoPlayer),
  { ssr: false }
);

const DirectAudioPlayer = dynamic(
  () => import('@/components/lesson/DirectAudioPlayer').then((m) => m.DirectAudioPlayer),
  { ssr: false }
);

/**
 * Defers heavy inline media engines (1.37 MB PDF.js worker + YouTube iframe) until the
 * stage enters near-viewport (or the learner taps to load), preventing >10s initial onload
 * blocking on /courses/[slug] while keeping in-app reading seamless on scroll.
 */
function DeferredMediaStage({
  minHeightClass,
  label,
  children,
}: {
  minHeightClass: string;
  label: string;
  children: React.ReactNode;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [activated, setActivated] = useState(false);

  useEffect(() => {
    if (activated) return;
    const node = hostRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setActivated(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setActivated(true);
          observer.disconnect();
        }
      },
      { rootMargin: '150px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [activated]);

  if (activated) {
    return <>{children}</>;
  }

  return (
    <div
      ref={hostRef}
      className={`w-full ${minHeightClass} bg-surface-secondary/40 flex items-center justify-center p-6`}
    >
      <button
        type="button"
        onClick={() => setActivated(true)}
        className="inline-flex items-center gap-2 px-4 py-2.5 min-h-11 rounded-xl bg-surface border border-border-subtle hover:border-primary/40 text-xs font-bold text-content-primary hover:text-primary transition-colors cursor-pointer"
      >
        <span>{label}</span>
      </button>
    </div>
  );
}

export interface CoursePartData {
  id: string;
  part_number: number;
  title_ar: string;
  title_en: string;
  syllabus_ar: string;
  syllabus_en: string;
  part_price_cents: number;
  part_promotional_tickets: number;
  display_price_label: string;
  resource_types: string[];
  is_free?: boolean;
  is_unlocked?: boolean;
  video_url?: string | null;
  video_preview_url?: string | null;
  video_orientation?: VideoOrientation;
  video_poster_url?: string | null;
  audio_url?: string | null;
  audio_duration_seconds?: number | null;
  pdf_url?: string | null;
  pdf_page_count?: number | null;
  pdf_title_ar?: string | null;
  pdf_title_en?: string | null;
  has_video?: boolean;
  has_audio?: boolean;
  has_pdf?: boolean;
  lesson_sections?: PartLessonSections | null;
}

interface CoursePartListProps {
  courseId: string;
  courseTitle: string;
  courseTitleAr?: string;
  courseTitleEn?: string;
  courseSlug?: string;
  parts: CoursePartData[];
  onSelectPart: (item: CheckoutItemData) => void;
  isCourseEnrolled?: boolean;
  canExploreAll?: boolean;
  ownedPartIds?: string[];
  ownedPartNumbers?: number[];
  resumePartNumber?: number;
}

function resolveMediaUrl(rawUrl?: string | null): string {
  const raw = (rawUrl || '').trim();
  if (!raw) return '';
  if (raw.startsWith('blob:')) return raw;

  if (typeof window !== 'undefined') {
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/(storage|api\/v1\/media)\//i.test(raw)) {
      try {
        const parsed = new URL(raw);
        return `${window.location.origin}${parsed.pathname}${parsed.search}`;
      } catch {}
    }

    if (raw.startsWith('/storage/') || raw.startsWith('/api/v1/media/')) {
      return `${window.location.origin}${raw}`;
    }

    const isRemoteBrowser =
      window.location?.hostname &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1';

    if (
      isRemoteBrowser &&
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/i.test(raw)
    ) {
      try {
        const parsed = new URL(raw);
        return `${window.location.origin}${parsed.pathname}${parsed.search}`;
      } catch {}
    }

    if (raw.startsWith('http://') || raw.startsWith('https://')) {
      return raw;
    }

    const configuredApi = process.env.NEXT_PUBLIC_API_URL || '';
    const useSameOrigin =
      !configuredApi ||
      configuredApi.startsWith('/') ||
      (isRemoteBrowser && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(configuredApi));

    const apiHost = useSameOrigin
      ? window.location.origin
      : configuredApi.replace(/\/api\/v1\/?$/, '');
    return raw.startsWith('/') ? `${apiHost}${raw}` : `${apiHost}/${raw}`;
  }

  return raw;
}

export default function CoursePartList({
  courseId,
  courseTitle,
  courseTitleAr,
  courseTitleEn,
  courseSlug,
  parts,
  onSelectPart,
  isCourseEnrolled = false,
  canExploreAll = false,
  ownedPartIds = [],
  ownedPartNumbers = [],
  resumePartNumber,
}: CoursePartListProps) {
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const t = useTranslations('catalog');
  const { user } = useAuth();
  const { isSaved, toggleSave } = useSavedCourses();
  // Feature 042: course-attached ticket mentions hide while the flag is off.
  const featureFlags = useFeatureFlags();
  const showPartTickets = featureFlags.tickets_from_courses === true;
  const [sharedPartNum, setSharedPartNum] = useState<number | null>(null);

  const hasExplorerAccess = Boolean(
    canExploreAll ||
      user?.can_explore_all_courses ||
      user?.canExploreAllCourses ||
      user?.is_admin ||
      user?.isAdmin ||
      user?.is_influencer ||
      user?.isInfluencer
  );

  const handleToggleSavePart = (e: React.MouseEvent, part: CoursePartData) => {
    e.stopPropagation();
    const added = toggleSave({
      slug: courseSlug || 'course',
      title_ar: courseTitleAr || courseTitle,
      title_en: courseTitleEn || courseTitle,
      partNumber: part.part_number,
      partTitle_ar: part.title_ar,
      partTitle_en: part.title_en,
      priceUsd: Number((part.part_price_cents / 100).toFixed(2)),
      tickets: part.part_promotional_tickets,
      itemType: 'part',
    });

    toast.success(
      added
        ? isRtl
          ? `تم حفظ الجزء ${part.part_number} في المحفوظات`
          : `Part ${part.part_number} saved to My Learning Hub`
        : isRtl
          ? `تمت إزالة الجزء ${part.part_number} من المحفوظات`
          : `Part ${part.part_number} removed from Saved`
    );
  };

  const handleSharePart = async (e: React.MouseEvent, part: CoursePartData) => {
    e.stopPropagation();
    const partTitle = isRtl ? part.title_ar : part.title_en;
    await shareOrCopyAffiliateUrl({
      pathOrUrl: `/${locale}/courses/${courseSlug || 'course'}?part=${part.part_number}`,
      title: `${courseTitle} - ${partTitle}`,
      user,
      locale,
    });
    setSharedPartNum(part.part_number);
    setTimeout(() => setSharedPartNum(null), 2000);
    toast.success(
      isRtl
        ? 'تم نسخ رابط إحالة هذا الجزء (عمولة الشريك 40%)!'
        : 'Part affiliate link copied (40% partner commission)!'
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
        <div>
          <h3 className="text-lg font-black text-content-primary flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary" />
            <span>{t('partsTitle', { parts: parts.length })}</span>
          </h3>
          <p className="text-xs text-content-secondary mt-0.5">
            {isRtl
              ? 'اختر أي جزء لعرض الوصف وملف الـ PDF والشرح الصوتي أو المرئي مباشرة داخل التطبيق'
              : 'Select any part to view its description, in-app PDF reader, and audio/video directly inside the app'}
          </p>
        </div>
        <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs text-content-muted font-bold tabular-nums">
          {parts.length} {isRtl ? 'أجزاء' : 'Parts'}
        </span>
      </div>

      {/* Flat Full-Width Parts List (Edge-to-Edge on Mobile, Single Clean Frame on Desktop — Zero Card-in-Card Nesting) */}
      <div className="relative -mx-4 sm:mx-0 border-y sm:border border-border-subtle sm:rounded-2xl bg-surface shadow-xs sm:overflow-hidden divide-y divide-border-subtle">
        <Accordion type="multiple" defaultValue={['part-1']} className="w-full">
          {parts.map((part) => {
            const partTitle = isRtl ? part.title_ar : part.title_en;
            const syllabus = (isRtl ? part.syllabus_ar : part.syllabus_en || part.syllabus_ar || '').trim();
            const hasSyllabus = syllabus.length > 0;
            const cleanPdfTitleEn =
              part.pdf_title_en && !/[\u0600-\u06FF]/.test(part.pdf_title_en)
                ? part.pdf_title_en.replace(/_/g, ' ')
                : `Practical PDF Guide — Part ${part.part_number}`;
            const cleanPdfTitleAr = part.pdf_title_ar
              ? part.pdf_title_ar.replace(/_/g, ' ')
              : `ملف الـ PDF التطبيقي — الجزء ${part.part_number}`;
            const isFirstFree = part.is_free !== undefined ? part.is_free : part.part_number === 1;
            const isOwnedPart =
              isCourseEnrolled ||
              hasExplorerAccess ||
              ownedPartIds.includes(part.id) ||
              ownedPartNumbers.includes(part.part_number);
            const isPartAccessible = isOwnedPart || isFirstFree || part.part_price_cents === 0;
            const isResumedPart = resumePartNumber !== undefined && resumePartNumber === part.part_number;
            const lessonHref = `/courses/${courseSlug || 'course'}/learn?part=${part.part_number}`;
            const partSaved = isSaved(courseSlug || 'course', part.part_number);
            const partPriceFormatted = `$${(part.part_price_cents / 100).toFixed(2)}`;

            const resolvedPdf = resolveMediaUrl(part.pdf_url);
            const resolvedAudio = resolveMediaUrl(part.audio_url);
            const resolvedVideo = resolveMediaUrl(part.video_url);
            const parsedInlineVideo = parseVideoUrl(resolvedVideo);

            return (
              <AccordionItem
                key={part.id}
                value={`part-${part.part_number}`}
                data-testid={`course-part-item-${part.part_number}`}
                className="border-b border-border-subtle last:border-b-0 hover:bg-surface-secondary/20 transition-colors"
              >
                <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* Start: Part Number, Title & Price = Ticket */}
                  <div className="flex items-start gap-3.5 flex-1 min-w-0">
                    <div className="relative flex flex-col items-center shrink-0">
                      <span
                        className={`flex size-9 items-center justify-center rounded-xl text-xs font-black font-mono tabular-nums bg-surface-secondary ${
                          isPartAccessible ? 'text-emerald-400' : 'text-content-secondary'
                        }`}
                      >
                        {part.part_number}
                      </span>
                    </div>

                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="text-xs font-extrabold text-primary">
                          {isRtl ? `الجزء ${part.part_number}` : `Part ${part.part_number}`}
                        </span>

                        {showPartTickets && part.part_price_cents !== 0 && !isFirstFree ? (
                          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-brand-gold font-mono tabular-nums">
                            <Ticket className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {isRtl
                                ? `(${partPriceFormatted} = ${part.part_promotional_tickets} تذكرة)`
                                : `(${partPriceFormatted} = ${part.part_promotional_tickets} Ticket)`}
                            </span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center text-xs font-extrabold text-brand-gold font-mono tabular-nums">
                            <span>
                              {part.part_price_cents === 0 || isFirstFree
                                ? isRtl
                                  ? 'مجاني'
                                  : 'Free'
                                : isRtl
                                  ? `(${partPriceFormatted})`
                                  : `(${partPriceFormatted})`}
                            </span>
                          </span>
                        )}

                        {isPartAccessible ? (
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold text-[11px]">
                            <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />
                            <span>
                              {isOwnedPart
                                ? isRtl
                                  ? 'مفتوح بالكامل'
                                  : 'Unlocked'
                                : isRtl
                                  ? 'معاينة مفتوحة'
                                  : 'Free Preview'}
                            </span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-content-muted">
                            <Lock className="w-3 h-3 text-content-muted shrink-0" />
                            <span>{isRtl ? 'مغلق' : 'Locked'}</span>
                          </span>
                        )}
                      </div>

                      <h4 className="text-sm sm:text-base font-bold text-content-primary leading-snug">
                        {partTitle}
                      </h4>
                    </div>
                  </div>

                  {/* End: Save Part, Share Part Affiliate Link & Unlock/Open Button */}
                  <div className="flex items-center justify-between md:justify-end gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-border-subtle">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => handleToggleSavePart(e, part)}
                        data-testid={`part-save-btn-${part.part_number}`}
                        aria-label={isRtl ? 'حفظ هذا الجزء' : 'Save this part'}
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                          partSaved
                            ? 'bg-brand-gold/15 border-brand-gold/40 text-brand-gold'
                            : 'bg-surface-secondary border-border-subtle text-content-secondary hover:text-content-primary'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 ${partSaved ? 'fill-brand-gold' : ''}`} />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => void handleSharePart(e, part)}
                        data-testid={`part-share-btn-${part.part_number}`}
                        aria-label={isRtl ? 'مشاركة رابط الإحالة لهذا الجزء' : 'Share affiliate link for this part'}
                        className="w-9 h-9 rounded-lg border border-border-subtle bg-surface-secondary text-content-secondary hover:text-brand-gold flex items-center justify-center transition-colors cursor-pointer"
                      >
                        {sharedPartNum === part.part_number ? (
                          <Check className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Share2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    {isPartAccessible ? (
                      <Link
                        href={lessonHref as any}
                        data-testid={`start-part-btn-${part.part_number}`}
                        className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors flex items-center gap-1.5"
                      >
                        <PlayCircle className="w-4 h-4" />
                        <span>
                          {isResumedPart
                            ? isRtl
                              ? 'متابعة الدرس'
                              : 'Continue Lesson'
                            : isRtl
                              ? 'فتح صفحة الدرس'
                              : 'Open Lesson'}
                        </span>
                      </Link>
                    ) : (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        data-testid={`buy-part-btn-${part.part_number}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectPart({
                            courseId,
                            courseTitle,
                            itemType: 'part',
                            partId: part.id,
                            partNumber: part.part_number,
                            partTitle,
                            priceCents: part.part_price_cents,
                            promotionalTickets: part.part_promotional_tickets,
                            displayPriceLabel: partPriceFormatted,
                          });
                        }}
                        className="font-bold text-xs rounded-lg font-mono tabular-nums"
                      >
                        {isRtl
                          ? showPartTickets
                            ? `شراء الجزء (${partPriceFormatted} = ${part.part_promotional_tickets} تذكرة)`
                            : `شراء الجزء (${partPriceFormatted})`
                          : showPartTickets
                            ? `Buy Part (${partPriceFormatted} = ${part.part_promotional_tickets} Ticket)`
                            : `Buy Part (${partPriceFormatted})`}
                      </Button>
                    )}
                  </div>
                </div>

                {/* Expandable Part Description & Direct Page-Mounted Media Stage (Zero Card-in-Card Nesting) */}
                <AccordionTrigger className="px-4 sm:px-5 py-2.5 text-xs font-bold text-content-secondary hover:text-content-primary hover:bg-transparent">
                  <span>
                    {isPartAccessible
                      ? hasSyllabus
                        ? isRtl
                          ? 'عرض وصف الجزء والمحتوى (PDF / صوت / فيديو داخل التطبيق)'
                          : 'View Part Description & In-App Content (PDF / Audio / Video)'
                        : isRtl
                          ? 'فتح محتوى هذا الجزء (فيديو / صوت / PDF داخل التطبيق)'
                          : 'Open In-App Part Content (Video / Audio / PDF)'
                      : hasSyllabus
                        ? isRtl
                          ? 'عرض وصف هذا الجزء'
                          : 'View Part Description'
                        : isRtl
                          ? 'عرض محتويات هذا الجزء وخيار الاشتراك'
                          : 'View Part Contents & Unlock Options'}
                  </span>
                </AccordionTrigger>

                <AccordionContent className="px-0 pt-0 pb-0 text-xs sm:text-sm text-content-secondary leading-relaxed">
                  <div
                    onContextMenu={(e) => e.preventDefault()}
                    data-testid={`part-expanded-stage-${part.part_number}`}
                    className="border-t border-border-subtle divide-y divide-border-subtle select-none"
                  >
                    {/* 1. Admin Part Description (Flat Hairline Band — only rendered when syllabus content exists) */}
                    {hasSyllabus && (
                      <div className="px-4 sm:px-6 py-4 bg-surface-secondary/40 space-y-1.5">
                        <span className="inline-flex items-center bg-transparent border-0 p-0 text-[11px] font-extrabold text-primary">
                          {isRtl ? 'وصف ومحتوى هذا الجزء:' : 'Part Description & Overview:'}
                        </span>
                        <p className="font-medium text-content-primary leading-relaxed whitespace-pre-line">
                          {syllabus}
                        </p>
                      </div>
                    )}

                    {/* 2. Direct Full-Width Protected Media Viewers (When Unlocked / Free / Admin / Influencer) */}
                    {isPartAccessible ? (
                      <>
                        {/* Audio Player (Flat Full-Width Band, Zero Card-in-Card) */}
                        {resolvedAudio && (
                          <div
                            data-testid={`inline-part-audio-${part.part_number}`}
                            className="px-4 sm:px-6 py-4 bg-surface space-y-2.5"
                          >
                            <div className="flex items-center gap-2 text-xs font-extrabold text-primary">
                              <Headphones className="w-4 h-4 shrink-0" />
                              <span>
                                {isRtl
                                  ? 'الملخص الصوتي (استماع داخل التطبيق فقط - غير قابل للتحميل)'
                                  : 'Audio Summary (In-App Stream Only - Non-Downloadable)'}
                              </span>
                            </div>
                            <DirectAudioPlayer
                              src={resolvedAudio}
                              title={partTitle}
                              showInlineSpeed
                              compact
                              embedded
                            />
                          </div>
                        )}

                        {/* Video Player (Mounted Directly Edge-to-Edge on Mobile, Clean Theater Band on Desktop) */}
                        {resolvedVideo && (
                          <div
                            data-testid={`inline-part-video-${part.part_number}`}
                            className="bg-surface"
                          >
                            <div className="px-4 sm:px-6 py-2.5 flex items-center gap-2 text-xs font-extrabold text-primary">
                              <Video className="w-4 h-4 shrink-0" />
                              <span>
                                {isRtl
                                  ? 'الفيديو التطبيقي (مشاهدة داخل التطبيق فقط - غير قابل للتحميل)'
                                  : 'Training Video (In-App View Only - Non-Downloadable)'}
                              </span>
                            </div>
                            {parsedInlineVideo.provider !== 'direct' && parsedInlineVideo.embedUrl ? (
                              <DeferredMediaStage
                                minHeightClass="aspect-video max-w-4xl mx-auto"
                                label={isRtl ? 'تحميل الفيديو التطبيقي' : 'Load Training Video'}
                              >
                                <div className="w-full bg-black flex justify-center sm:py-3">
                                  <iframe
                                    src={parsedInlineVideo.embedUrl.replace('autoplay=1', 'autoplay=0')}
                                    title={partTitle}
                                    loading="lazy"
                                    className={
                                      part.video_orientation === 'portrait'
                                        ? 'w-full md:max-w-[390px] aspect-[9/16] max-h-[82dvh] md:rounded-xl bg-black border-0 touch-manipulation'
                                        : 'w-full max-w-4xl aspect-video sm:rounded-xl bg-black border-0 touch-manipulation'
                                    }
                                    allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                    allowFullScreen
                                  />
                                </div>
                              </DeferredMediaStage>
                            ) : (
                              <div className="w-full bg-black flex justify-center">
                                <div className="w-full max-w-4xl">
                                  <DirectVideoPlayer
                                    src={resolvedVideo}
                                    posterUrl={part.video_poster_url}
                                    orientation={part.video_orientation || 'landscape'}
                                    title={partTitle}
                                    compact
                                    flush
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* PDF Reader (Mounted Directly Edge-to-Edge, Zero Nested Cards) */}
                        {resolvedPdf ? (
                          <div
                            data-testid={`inline-part-pdf-${part.part_number}`}
                            className="bg-surface"
                          >
                            <div className="px-4 sm:px-6 py-3 bg-surface-secondary border-b border-border-subtle flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 text-xs font-extrabold text-brand-gold min-w-0">
                                <FileText className="w-4 h-4 shrink-0" />
                                <span className="truncate">
                                  {isRtl
                                    ? `${cleanPdfTitleAr} (قراءة داخل التطبيق فقط)`
                                    : `${cleanPdfTitleEn} (In-App Reading Only)`}
                                </span>
                              </div>
                            </div>
                            <DeferredMediaStage
                              minHeightClass="h-[460px] sm:h-[560px]"
                              label={isRtl ? 'فتح قارئ الـ PDF داخل التطبيق' : 'Open In-App PDF Reader'}
                            >
                              <InAppPdfReader
                                src={`${resolvedPdf}#toolbar=0&navpanes=0&scrollbar=1`}
                                title={partTitle}
                                heightClassName="h-[460px] sm:h-[560px]"
                              />
                            </DeferredMediaStage>
                          </div>
                        ) : (
                          <div className="px-4 sm:px-6 py-3.5 bg-surface flex items-center justify-between flex-wrap gap-3">
                            <span className="text-xs text-content-secondary">
                              {isRtl
                                ? 'افتح مشغل الدرس لعرض الحقيبة التطبيقية التفاعلية الكاملة (PDF + الصوت داخل التطبيق).'
                                : 'Open the lesson player to view the full interactive study guide (in-app PDF & Audio).'}
                            </span>
                            <Link
                              href={lessonHref as any}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors"
                            >
                              <PlayCircle className="w-3.5 h-3.5" />
                              <span>{isRtl ? 'فتح محتوى الجزء داخل التطبيق' : 'Open In-App Part Content'}</span>
                            </Link>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="px-4 sm:px-6 py-4 bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <span className="text-xs text-content-muted">
                          {isRtl
                            ? 'ملف الـ PDF والمقطع الصوتي/المرئي متاحان للفتح داخل التطبيق فور شراء هذا الجزء أو الباقة الكاملة.'
                            : 'The in-app PDF and audio/video stream unlock immediately upon purchasing this part or the full bundle.'}
                        </span>
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          onClick={() =>
                            onSelectPart({
                              courseId,
                              courseTitle,
                              itemType: 'part',
                              partId: part.id,
                              partNumber: part.part_number,
                              partTitle,
                              priceCents: part.part_price_cents,
                              promotionalTickets: part.part_promotional_tickets,
                              displayPriceLabel: partPriceFormatted,
                            })
                          }
                          className="font-bold text-xs rounded-lg shrink-0 font-mono tabular-nums"
                        >
                          {isRtl
                            ? showPartTickets
                              ? `شراء هذا الجزء (${partPriceFormatted} = ${part.part_promotional_tickets} تذكرة)`
                              : `شراء هذا الجزء (${partPriceFormatted})`
                            : showPartTickets
                              ? `Buy Part (${partPriceFormatted} = ${part.part_promotional_tickets} Ticket)`
                              : `Buy Part (${partPriceFormatted})`}
                        </Button>
                      </div>
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </div>
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { Ticket, PlayCircle, Bookmark, Share2, Check } from 'lucide-react';
import { CheckoutItemData } from '@/components/checkout/CheckoutBottomSheet';
import { EnrolledCourseItem } from '@/hooks/useLearnerDashboard';
import { useSavedCourses } from '@/hooks/useSavedCourses';
import { formatUsd } from '@/lib/admin/format';
import { useFeatureFlags } from '@/components/layout/FeatureFlagsProvider';
import { buildAffiliateShareUrl } from '@/lib/affiliate-share';
import { AppImage } from '@/components/ui/AppImage';
import { toast } from 'sonner';

export interface CourseData {
  id: string;
  slug: string;
  title_ar: string;
  title_en: string;
  description_ar: string;
  description_en: string;
  cover_image_url: string;
  bundle_price_cents: number;
  part_price_cents?: number | null;
  original_bundle_price_cents?: number | null;
  purchase_count?: number;
  bundle_promotional_tickets: number;
  display_price_label: string;
  parts_count: number;
  sort_order?: number;
  is_free_course?: boolean;
  created_at?: string | null;
  completed_purchases_count?: number;
  category_ar?: string | null;
  category_en?: string | null;
  categories?: Array<{ name_ar: string; name_en: string }> | null;
}

interface CourseCardProps {
  course: CourseData;
  onQuickCheckout?: (item: CheckoutItemData) => void;
  enrolledCourse?: EnrolledCourseItem | null;
  priority?: boolean;
  fetchPriority?: 'high' | 'low' | 'auto';
}

export default function CourseCard({
  course,
  onQuickCheckout,
  enrolledCourse,
  priority = false,
  fetchPriority,
}: CourseCardProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';

  // Presentation-level visibility switchboard (hidden-by-default; strict === true).
  const featureFlags = useFeatureFlags();
  const t = useTranslations('catalog');
  const tCommon = useTranslations('common');

  const title = isAr ? course.title_ar : course.title_en;
  const description = isAr ? course.description_ar : course.description_en;
  const purchaseCount = course.purchase_count ?? 2397;
  const originalBundleCents = course.original_bundle_price_cents ?? null;
  const partPriceLabel =
    course.part_price_cents == null
      ? ''
      : course.part_price_cents === 0
        ? isAr ? '(مجاني)' : '(Free)'
        : `(${formatUsd(course.part_price_cents)})`;

  const isBundleOwned = enrolledCourse?.entitlement_type === 'bundle';
  const isPartOwned = enrolledCourse?.entitlement_type === 'part';
  const isFreeCourse = course.bundle_price_cents === 0 || Boolean(course.is_free_course);
  const resumePart = enrolledCourse?.resume_part_number || 1;
  const progressPct = enrolledCourse?.overall_progress_percentage ?? 0;

  const { isCourseSaved, toggleSaveCourse } = useSavedCourses();
  const isSaved = isCourseSaved(course.slug);
  const [copiedShare, setCopiedShare] = useState(false);

  const handleToggleSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleSaveCourse({
      course_id: course.id,
      slug: course.slug,
      title_ar: course.title_ar,
      title_en: course.title_en,
      cover_image_url: course.cover_image_url,
      bundle_price_cents: course.bundle_price_cents,
    });
    toast.success(
      added
        ? isAr
          ? 'تم حفظ الدورة في قائمة المحفوظات'
          : 'Course saved to your favorites'
        : isAr
        ? 'تمت إزالة الدورة من المحفوظات'
        : 'Course removed from favorites'
    );
  };

  const handleShareCourse = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const shareUrl = buildAffiliateShareUrl(`/${locale}/courses/${course.slug}`);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      toast.success(
        isAr
          ? 'تم نسخ رابط الدورة مع كود الإحالة الخاص بك (40% عمولة)'
          : 'Course affiliate link copied (40% commission)!'
      );
      setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      toast.error(isAr ? 'تعذر نسخ الرابط' : 'Failed to copy link');
    }
  };

  const handleBundleClick = (e: React.MouseEvent) => {
    if (isBundleOwned || isFreeCourse) return;
    if (onQuickCheckout) {
      e.preventDefault();
      onQuickCheckout({
        courseId: course.id,
        courseTitle: title,
        itemType: 'bundle',
        priceCents: course.bundle_price_cents,
        promotionalTickets: course.bundle_promotional_tickets,
        displayPriceLabel: `$${(course.bundle_price_cents / 100).toFixed(2)}`,
      });
    }
  };

  return (
    <div className="group flex flex-col h-full bg-surface border border-border-subtle hover:border-border rounded-xl overflow-hidden transition-colors duration-150">
      {/* Full-bleed descending cover image fading smoothly behind the course title */}
      <div className="relative w-full min-h-[240px] flex flex-col justify-end overflow-hidden bg-surface-secondary">
        {/* Floating Save & Share actions at top-end corner */}
        <div className="absolute top-3 end-3 z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleSave}
            data-testid={`course-card-save-${course.slug}`}
            aria-label={isAr ? 'حفظ الدورة' : 'Save course'}
            className={`w-8 h-8 rounded-lg inline-flex items-center justify-center backdrop-blur-md border transition-colors cursor-pointer ${
              isSaved
                ? 'bg-primary border-primary text-white'
                : 'bg-[#0a0d14]/72 border-white/20 text-white hover:bg-[#0a0d14]/90'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
          </button>

          <button
            type="button"
            onClick={handleShareCourse}
            data-testid={`course-card-share-${course.slug}`}
            aria-label={isAr ? 'مشاركة رابط الإحالة للدورة' : 'Share course affiliate link'}
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center backdrop-blur-md bg-[#0a0d14]/72 border border-white/20 text-white hover:bg-[#0a0d14]/90 transition-colors cursor-pointer"
          >
            {copiedShare ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Share2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        <Link
          href={`/courses/${course.slug}`}
          className="group/link relative flex-1 flex flex-col justify-end cursor-pointer focus:outline-hidden"
        >
          <AppImage
            src={course.cover_image_url}
            alt={title}
            loading={priority ? 'eager' : 'lazy'}
            decoding={priority ? 'sync' : 'async'}
            fetchPriority={fetchPriority}
            width={640}
            height={360}
            fill
            className="object-cover object-[center_35%] transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transform-none"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/45 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 knzin-course-cover-fade"
          />
          <div className="relative z-[2] px-4 sm:px-5 pt-16 pb-3">
            <h2 className="text-[15px] sm:text-base font-bold text-content-primary leading-snug group-hover/link:text-primary transition-colors line-clamp-2">
              {title}
            </h2>
            <span className="inline-flex items-center gap-1 bg-transparent border-0 p-0 text-[11px] text-content-muted font-medium mt-0.5">
              {course.parts_count || 6} {isAr ? 'أجزاء تطبيقية (PDF + صوت)' : 'parts (PDF + Audio)'}
            </span>
          </div>
        </Link>
      </div>

      <div className="flex-1 flex flex-col justify-between px-4 sm:px-5 pt-2.5 pb-4 sm:pb-5">
        <div>
          {/* Metadata Row — Borderless inline typography per Law 1 (NO-TEXT-BADGES).
              When the user has already purchased the course (bundle or part), hide "Purchased X+ times" and keep only the tickets. */}
          <div className="flex items-center justify-between gap-2 mb-2 text-xs min-h-[18px]">
            {isFreeCourse ? (
              <span
                data-testid="course-card-free-badge"
                className="inline-flex items-center gap-1 bg-transparent border-0 p-0 text-emerald-400 font-extrabold"
              >
                <span>{isAr ? 'دورة مجانية بالكامل' : 'Free Course'}</span>
              </span>
            ) : !isBundleOwned && !isPartOwned ? (
              <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-content-secondary font-semibold tabular-nums">
                <span>{t('purchasedCount', { count: purchaseCount.toLocaleString() })}</span>
              </span>
            ) : (
              <span />
            )}

            {/* Ticket inclusion chip (hidden while tickets-from-courses is deactivated) */}
            {featureFlags.tickets_from_courses && (
              <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-brand-gold font-bold tabular-nums">
                <Ticket className="w-3.5 h-3.5 shrink-0" />
                <span>{course.bundle_promotional_tickets} {tCommon('ticket')}</span>
              </span>
            )}
          </div>

          <Link
            href={`/courses/${course.slug}`}
            className="block cursor-pointer focus:outline-hidden"
          >
            <p className="text-xs text-content-secondary line-clamp-2 leading-relaxed">
              {description}
            </p>
          </Link>
        </div>

        {/* Pricing & Actions Section (Polymarket-style Dual Action Bar + Entitlement-Aware CTA) */}
        <div className="mt-4 pt-3.5 border-t border-border-subtle/70 space-y-3">
          {isBundleOwned ? (
            <>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-emerald-400 font-bold">
                  {isAr ? 'مملوكة بالكامل' : 'Full Bundle Owned'}
                </span>
                <span className="text-content-secondary font-semibold tabular-nums">
                  {progressPct}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-surface-secondary rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }}
                />
              </div>
              <Link
                href={`/courses/${course.slug}/learn?part=${resumePart}` as any}
                data-testid="course-card-continue-cta"
                className="w-full py-2.5 px-3 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold text-center transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {progressPct > 0
                    ? (isAr ? `متابعة التعلم (${progressPct}%)` : `Continue Learning (${progressPct}%)`)
                    : (isAr ? 'ابدأ التعلم الآن' : 'Start Learning Now')}
                </span>
              </Link>
            </>
          ) : (
            <>
              {/* Price Tag Row */}
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <span className="text-[11px] text-content-muted font-medium block">
                    {t('bundleOffer', { parts: course.parts_count })}
                  </span>
                  <div className="flex items-baseline gap-2 tabular-nums">
                    <bdi dir="ltr" className="text-lg font-extrabold text-content-primary font-mono">
                      ${(course.bundle_price_cents / 100).toFixed(2)}
                    </bdi>
                    {originalBundleCents != null && originalBundleCents > course.bundle_price_cents && (
                      <bdi dir="ltr" className="text-xs text-content-muted line-through font-mono">
                        ${(originalBundleCents / 100).toFixed(2)}
                      </bdi>
                    )}
                  </div>
                </div>

                {/* Bundle value note mentions included tickets — hidden while
                    tickets-from-courses is deactivated */}
                {featureFlags.tickets_from_courses && (
                  <div className="text-start sm:text-end text-[11px] font-semibold text-emerald-400">
                    {originalBundleCents != null && originalBundleCents > course.bundle_price_cents
                      ? t('bundleValueWithOriginal', {
                          price: formatUsd(course.bundle_price_cents),
                          originalPrice: formatUsd(originalBundleCents),
                          tickets: course.bundle_promotional_tickets,
                        })
                      : t('bundleValueNote', { tickets: course.bundle_promotional_tickets })}
                  </div>
                )}
              </div>

              {/* Polymarket-Style Dual Action Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-0.5">
                {isPartOwned && enrolledCourse ? (
                  <Link
                    href={`/courses/${course.slug}` as any}
                    data-testid="course-card-continue-part-cta"
                    className="w-full py-2 px-3 rounded-lg bg-surface-secondary hover:bg-surface-elevated text-emerald-400 text-xs font-bold text-center transition-colors tabular-nums flex items-center justify-center gap-1"
                  >
                    <span>
                      {isAr
                        ? `متابعة التعلم (${enrolledCourse.owned_parts_count}/${enrolledCourse.total_active_parts})`
                        : `Continue Learning (${enrolledCourse.owned_parts_count}/${enrolledCourse.total_active_parts})`}
                    </span>
                  </Link>
                ) : (
                  <Link
                    href={`/courses/${course.slug}`}
                    className="w-full py-2 px-3 rounded-lg bg-surface-secondary hover:bg-surface-elevated text-content-primary text-xs font-semibold text-center transition-colors tabular-nums"
                  >
                    {isAr ? `الجزء ${partPriceLabel}` : `Part ${partPriceLabel}`}
                  </Link>
                )}

                <button
                  onClick={handleBundleClick}
                  className="w-full py-2 px-3 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  {t('buyBundle', { price: formatUsd(course.bundle_price_cents) })}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

'use client';

/**
 * Purpose: Dismissible sticky bottom course progress & quick-enroll bar on course detail pages.
 * Reused In: CourseDetailClientView.tsx (Course Detail pages across AR/EN viewports).
 * Key Inputs: courseTitle, courseSlug, percentComplete, bundlePriceUsd, isEnrolled, ownedPartsCount, onBuyBundle.
 */

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Button } from '@/components/ui/button';
import { Sparkles, PlayCircle, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useFeatureFlags } from '@/components/layout/FeatureFlagsProvider';

export const COURSE_PROGRESS_BAR_DISMISSED_KEY = 'knzin_course_progress_bar_dismissed_v1';

interface CourseProgressBarProps {
  courseTitle: string;
  courseSlug?: string;
  percentComplete?: number;
  bundlePriceUsd: number;
  promotionalTickets: number;
  onBuyBundle: () => void;
  isEnrolled?: boolean;
  resumePartNumber?: number;
  ownedPartsCount?: number;
  totalActiveParts?: number;
  className?: string;
}

export function CourseProgressBar({
  courseTitle,
  courseSlug,
  percentComplete = 0,
  bundlePriceUsd,
  promotionalTickets,
  onBuyBundle,
  isEnrolled = false,
  resumePartNumber = 1,
  ownedPartsCount = 0,
  totalActiveParts = 0,
  className,
}: CourseProgressBarProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';

  // Presentation-level visibility switchboard (hidden-by-default; strict === true).
  const featureFlags = useFeatureFlags();

  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage.getItem(COURSE_PROGRESS_BAR_DISMISSED_KEY) === '1') {
        setIsDismissed(true);
      }
    } catch {
      // Ignore restricted storage environments
    }
  }, []);

  const handleDismiss = () => {
    setIsDismissed(true);
    try {
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(COURSE_PROGRESS_BAR_DISMISSED_KEY, '1');
      }
    } catch {
      // Ignore restricted storage environments
    }
  };

  if (isDismissed) {
    return null;
  }

  const learnHref = `/courses/${courseSlug || 'course'}/learn?part=${resumePartNumber || 1}`;
  const hasPartialParts = !isEnrolled && ownedPartsCount > 0;

  return (
    <aside
      data-testid="course-progress-bar"
      aria-label={isAr ? 'شريط التقدم والشراء السريع' : 'Progress and Quick Purchase Bar'}
      className={cn(
        'fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] lg:bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-md border-t border-border-subtle py-3 px-4 shadow-lg transition-all animate-in slide-in-from-bottom duration-300',
        className
      )}
    >
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-5">
        {/* Progress & Course Info (includes mobile dismiss button at logical end) */}
        <div className="w-full sm:w-auto flex-1 flex items-center gap-3 sm:gap-4 min-w-0">
          <div className="hidden md:block max-w-xs truncate">
            <span className="text-xs font-bold text-content-primary block truncate">
              {courseTitle}
            </span>
            <span className="text-[11px] text-content-muted font-medium">
              {hasPartialParts && totalActiveParts > 0
                ? (isAr ? `تمتلك ${ownedPartsCount} من ${totalActiveParts} أجزاء` : `${ownedPartsCount} of ${totalActiveParts} parts owned`)
                : (isAr ? 'مسار مهني تدريبي معتمد' : 'Accredited Vocational Track')}
            </span>
          </div>

          <div className="flex-1 max-w-md min-w-0">
            <ProgressBar
              value={percentComplete}
              label={
                percentComplete > 0
                  ? (isAr ? `${percentComplete}% مكتمل` : `${percentComplete}% complete`)
                  : (isAr ? 'جاهز للبدء' : 'Ready to start')
              }
              showPercentage
              size="sm"
            />
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            data-testid="course-progress-bar-dismiss-btn-mobile"
            aria-label={isAr ? 'إخفاء شريط التقدم' : 'Dismiss progress bar'}
            title={isAr ? 'إخفاء' : 'Dismiss'}
            className="sm:hidden min-h-9 min-w-9 h-9 w-9 shrink-0 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-content-secondary hover:text-content-primary inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4 shrink-0" />
          </button>
        </div>

        {/* Action Controls + Desktop Dismiss Button */}
        <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-3 shrink-0">
          {isEnrolled ? (
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hidden sm:inline">
                {isAr ? 'أنت مشترك في الحقيبة الكاملة ✓' : 'Full Bundle Enrolled ✓'}
              </span>
              <Link
                href={learnHref as any}
                data-testid="course-progress-bar-continue-link"
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Sparkles className="w-4 h-4 text-accent" />
                <span>
                  {percentComplete > 0
                    ? (isAr ? 'متابعة التعلم' : 'Continue Learning')
                    : (isAr ? 'ابدأ التعلم الآن' : 'Start Learning Now')}
                </span>
              </Link>
            </div>
          ) : (
            <>
              {hasPartialParts && (
                <Link
                  href={learnHref as any}
                  data-testid="course-progress-bar-resume-part-link"
                  className="px-3.5 py-2.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-emerald-400 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <PlayCircle className="w-4 h-4" />
                  <span>
                    {percentComplete > 0
                      ? (isAr ? 'متابعة التعلم' : 'Continue Learning')
                      : (isAr ? 'ابدأ التعلم الآن' : 'Start Learning Now')}
                  </span>
                </Link>
              )}

              <div className="text-start sm:text-end">
                <div className="flex items-center gap-2 text-xs font-bold text-content-primary tabular-nums">
                  <bdi dir="ltr">${bundlePriceUsd.toFixed(2)}</bdi>
                  {/* Ticket count (hidden while tickets-from-courses is deactivated) */}
                  {featureFlags.tickets_from_courses && (
                    <span className="inline-flex items-center bg-transparent border-0 p-0 text-accent text-[11px] font-bold">
                      <span>{promotionalTickets} {isAr ? 'تذكرة' : 'Tickets'}</span>
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-success font-semibold hidden sm:inline">
                  {isAr ? 'وفر 17% مع الحقيبة الكاملة' : 'Save 17% with Full Bundle'}
                </span>
              </div>

              <Button
                variant="primary"
                size="md"
                onClick={onBuyBundle}
                leftIcon={<Sparkles className="w-4 h-4 text-accent" />}
                className="w-full sm:w-auto"
              >
                <span>{isAr ? 'شراء الحقيبة كاملة' : 'Buy Full Bundle'}</span>
              </Button>
            </>
          )}

          <button
            type="button"
            onClick={handleDismiss}
            data-testid="course-progress-bar-dismiss-btn"
            aria-label={isAr ? 'إخفاء شريط التقدم' : 'Dismiss progress bar'}
            title={isAr ? 'إخفاء' : 'Dismiss'}
            className="hidden sm:inline-flex min-h-9 min-w-9 h-9 w-9 shrink-0 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-content-secondary hover:text-content-primary items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>
    </aside>
  );
}

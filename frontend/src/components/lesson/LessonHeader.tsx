'use client';

import { useState } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { Badge } from '@/components/ui/badge';
import {
  Bookmark,
  ChevronRight,
  Share2,
  Check,
  Ticket,
} from 'lucide-react';
import { useSavedCourses } from '@/hooks/useSavedCourses';
import { useAuth } from '@/hooks/useAuth';
import { shareOrCopyAffiliateUrl } from '@/lib/affiliate-share';
import { toast } from 'sonner';

interface LessonHeaderProps {
  courseTitle: string;
  courseTitleAr?: string;
  courseTitleEn?: string;
  courseSlug: string;
  partNumber: number;
  partTitle: string;
  partTitleAr?: string;
  partTitleEn?: string;
  summary: string;
  promotionalTickets: number;
  isUnlocked?: boolean;
}

export function LessonHeader({
  courseTitle,
  courseTitleAr,
  courseTitleEn,
  courseSlug,
  partNumber,
  partTitle,
  partTitleAr,
  partTitleEn,
  summary,
  promotionalTickets,
  isUnlocked = false,
}: LessonHeaderProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { user } = useAuth();
  const { isSaved, toggleSave } = useSavedCourses();
  const [copied, setCopied] = useState(false);

  const isBookmarked = isSaved(courseSlug, partNumber);

  const handleToggleBookmark = () => {
    const added = toggleSave({
      slug: courseSlug,
      title_ar: courseTitleAr || courseTitle,
      title_en: courseTitleEn || courseTitle,
      partNumber,
      partTitle_ar: partTitleAr || partTitle,
      partTitle_en: partTitleEn || partTitle,
      tickets: promotionalTickets,
      itemType: 'part',
    });

    toast.success(
      added
        ? isAr
          ? `تم حفظ الجزء ${partNumber} في المحفوظات`
          : `Part ${partNumber} saved to My Learning Hub`
        : isAr
          ? `تمت إزالة الجزء ${partNumber} من المحفوظات`
          : `Part ${partNumber} removed from Saved`
    );
  };

  const handleShare = async () => {
    await shareOrCopyAffiliateUrl({
      pathOrUrl: `/${locale}/courses/${courseSlug}/learn?part=${partNumber}`,
      title: `${courseTitle} - ${partTitle}`,
      user,
      locale,
    });
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success(
      isAr
        ? 'تم نسخ رابط الإحالة لهذا الجزء (عمولة الشريك 40%)!'
        : 'Part affiliate link copied (40% partner commission)!'
    );
  };

  return (
    <div className="space-y-4">
      {/* Breadcrumbs */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-xs text-content-muted flex-wrap"
      >
        <Link href="/" className="hover:text-primary transition-colors">
          {isAr ? 'الرئيسية' : 'Home'}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
        <Link href={`/courses/${courseSlug}`} className="hover:text-primary transition-colors truncate max-w-[200px]">
          {courseTitle}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
        <span className="text-content-primary font-bold">
          {isAr ? `الجزء ${partNumber}` : `Part ${partNumber}`}
        </span>
      </nav>

      {/* Main Title Row & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-2 flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <Badge variant="video">
              {isAr ? `الجزء ${partNumber}` : `Part ${partNumber}`}
            </Badge>

            <Badge variant={isUnlocked ? 'success' : 'ticket'}>
              {isUnlocked
                ? (isAr ? 'متاح للمشاهدة' : 'Unlocked')
                : partNumber === 1
                  ? (isAr ? 'معاينة مجانية' : 'Free Preview')
                  : (isAr ? 'مغلق • يتطلب الشراء' : 'Locked')}
            </Badge>

            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-brand-gold tabular-nums">
              <Ticket className="w-3.5 h-3.5" />
              <span>{promotionalTickets} {isAr ? 'تذكرة' : 'Ticket'}</span>
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-content-primary leading-tight">
            {partTitle}
          </h1>

          <p className="text-sm text-content-secondary leading-relaxed max-w-3xl">
            {summary}
          </p>
        </div>

        {/* Quick Actions (Bookmark & Share Affiliate Link) */}
        <div className="flex items-center gap-2 self-start shrink-0">
          <button
            type="button"
            onClick={handleToggleBookmark}
            data-testid="lesson-header-save-btn"
            aria-label="Bookmark lesson"
            className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
              isBookmarked
                ? 'bg-brand-gold/15 border-brand-gold/40 text-brand-gold'
                : 'border-border-subtle text-content-secondary hover:text-content-primary hover:bg-surface-secondary bg-surface'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-brand-gold' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => void handleShare()}
            data-testid="lesson-header-share-btn"
            aria-label="Share lesson affiliate link"
            className="p-2.5 rounded-xl border border-border-subtle text-content-secondary hover:text-brand-gold hover:bg-surface-secondary bg-surface transition-all flex items-center gap-1 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-success" /> : <Share2 className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}

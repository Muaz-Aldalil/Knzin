'use client';

import { useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { ArrowLeft, ArrowRight } from 'lucide-react';

interface FooterPartMeta {
  part_number: number;
  title: string;
}

interface LessonFooterNavProps {
  courseSlug: string;
  previousPart?: FooterPartMeta | null;
  nextPart?: FooterPartMeta | null;
}

export function LessonFooterNav({
  courseSlug,
  previousPart,
  nextPart,
}: LessonFooterNavProps) {
  const locale = useLocale();

  return (
    <div className="pt-8 border-t border-border-subtle flex flex-col sm:flex-row items-center justify-between gap-4">
      {/* Previous Part */}
      {previousPart ? (
        <Link
          href={`/courses/${courseSlug}/learn?part=${previousPart.part_number}` as any}
          className="w-full sm:w-auto p-4 rounded-xl border border-border-subtle bg-surface hover:border-border hover:bg-surface-secondary/50 transition-all flex items-center gap-3 text-start group"
        >
          <div className="w-9 h-9 rounded-lg bg-surface-secondary text-content-secondary group-hover:text-primary flex items-center justify-center shrink-0 transition-colors">
            <ArrowRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-content-muted block">
              {locale === 'ar' ? `الجزء السابق (${previousPart.part_number})` : `Previous Part (${previousPart.part_number})`}
            </span>
            <span className="text-xs font-bold text-content-primary group-hover:text-primary transition-colors truncate max-w-[200px] block">
              {previousPart.title}
            </span>
          </div>
        </Link>
      ) : (
        <div className="hidden sm:block" />
      )}

      {/* Next Part */}
      {nextPart ? (
        <Link
          href={`/courses/${courseSlug}/learn?part=${nextPart.part_number}` as any}
          className="w-full sm:w-auto p-4 rounded-xl border border-border-subtle bg-surface hover:border-border hover:bg-surface-secondary/50 transition-all flex items-center justify-between sm:justify-end gap-3 text-end group ms-auto"
        >
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-content-muted block">
              {locale === 'ar' ? `الجزء التالي (${nextPart.part_number})` : `Next Part (${nextPart.part_number})`}
            </span>
            <span className="text-xs font-bold text-content-primary group-hover:text-primary transition-colors truncate max-w-[200px] block">
              {nextPart.title}
            </span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-primary text-white flex items-center justify-center shrink-0 shadow-2xs transition-transform group-hover:scale-105">
            <ArrowLeft className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
          </div>
        </Link>
      ) : (
        <div className="hidden sm:block" />
      )}
    </div>
  );
}

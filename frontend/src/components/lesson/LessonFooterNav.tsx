'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { ArrowLeft, ArrowRight, Clock } from 'lucide-react';

interface FooterPartMeta {
  part_number: number;
  title: string;
  duration_minutes: number;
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
              {locale === 'ar' ? 'الجزء السابق' : 'Previous Part'}
            </span>
            <span className="text-xs font-bold text-content-primary group-hover:text-primary transition-colors truncate max-w-[200px] block">
              {previousPart.title}
            </span>
            <span className="text-[10px] text-content-muted flex items-center gap-1 mt-0.5 tabular-nums">
              <Clock className="w-3 h-3" />
              <span>{previousPart.duration_minutes} {locale === 'ar' ? 'دقيقة' : 'min'}</span>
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
              {locale === 'ar' ? 'الجزء التالي' : 'Next Part'}
            </span>
            <span className="text-xs font-bold text-content-primary group-hover:text-primary transition-colors truncate max-w-[200px] block">
              {nextPart.title}
            </span>
            <span className="text-[10px] text-content-muted flex items-center gap-1 mt-0.5 justify-end tabular-nums">
              <Clock className="w-3 h-3" />
              <span>{nextPart.duration_minutes} {locale === 'ar' ? 'دقيقة' : 'min'}</span>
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

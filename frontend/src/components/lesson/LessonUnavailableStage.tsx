'use client';

import React from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import {
  Layers,
  ArrowRight,
  ArrowLeft,
  BookOpen,
  Info,
  Clock,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

interface LessonUnavailableStageProps {
  partNumber: number;
  partTitle: string;
  courseTitle: string;
  courseSlug: string;
  nextPart?: {
    part_number: number;
    title: string;
  } | null;
  previousPart?: {
    part_number: number;
    title: string;
  } | null;
}

export function LessonUnavailableStage({
  partNumber,
  partTitle,
  courseTitle,
  courseSlug,
  nextPart,
  previousPart,
}: LessonUnavailableStageProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const NextArrow = isAr ? ArrowLeft : ArrowRight;
  const PrevArrow = isAr ? ArrowRight : ArrowLeft;

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-border-subtle bg-surface-card shadow-xl p-8 sm:p-12 text-center min-h-[460px] flex flex-col items-center justify-center space-y-6">
      <div className="relative">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mx-auto shadow-inner">
          <Layers className="w-8 h-8" />
        </div>
        <div className="absolute -bottom-1 -end-1 p-1 bg-surface-card rounded-full border border-border-subtle">
          <Clock className="w-4 h-4 text-amber-400" />
        </div>
      </div>

      <div className="max-w-md space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-[11px] font-bold text-amber-400 mb-1">
          <Info className="w-3.5 h-3.5" />
          <span>{isAr ? 'المادة التدريبية قيد التجهيز' : 'Lesson Content In Preparation'}</span>
        </div>
        <h3 className="text-lg font-bold text-content-primary">
          {partTitle}
        </h3>
        <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
          {isAr
            ? 'تم تعطيل عرض الفيديو لهذا الجزء التدريبي ولم يُرفق ملف مستند بعد. يرجى متابعة الأجزاء الأخرى أو مراجعة المدرب لاحقاً.'
            : 'Video playback is disabled for this part and no PDF study material is attached yet. Please continue to other course parts or check back soon.'}
        </p>
      </div>

      {/* Navigation Options */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        {previousPart && (
          <Link
            href={`/${locale}/courses/${courseSlug}/lessons/${previousPart.part_number}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-bold text-content-secondary hover:text-content-primary transition-colors"
          >
            <PrevArrow className="w-4 h-4" />
            <span>{isAr ? `الجزء السابق (${previousPart.part_number})` : `Previous (${previousPart.part_number})`}</span>
          </Link>
        )}

        {nextPart && (
          <Link
            href={`/${locale}/courses/${courseSlug}/lessons/${nextPart.part_number}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white hover:bg-primary-hover text-xs font-bold transition-colors shadow-xs"
          >
            <span>{isAr ? `الانتقال للجزء التالي (${nextPart.part_number})` : `Next Part (${nextPart.part_number})`}</span>
            <NextArrow className="w-4 h-4" />
          </Link>
        )}

        <Link
          href={`/${locale}/courses/${courseSlug}`}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-card hover:bg-surface-elevated border border-border-subtle text-xs font-semibold text-content-muted hover:text-content-secondary transition-colors"
        >
          <BookOpen className="w-4 h-4" />
          <span>{isAr ? 'دليل المنهاج الكامل' : 'Course Overview'}</span>
        </Link>
      </div>
    </div>
  );
}

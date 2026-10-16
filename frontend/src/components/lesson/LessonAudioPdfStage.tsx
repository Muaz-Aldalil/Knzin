'use client';

import React, { useState, useRef } from 'react';
import { useLocale } from 'next-intl';
import {
  Headphones,
  FileText,
  Download,
  Lock,
  Sparkles,
  Ticket,
  ExternalLink,
} from 'lucide-react';

interface LessonAudioPdfStageProps {
  audioUrl?: string | null;
  audioDurationSeconds?: number | null;
  pdfUrl?: string | null;
  pdfPageCount?: number | null;
  pdfTitle?: string;
  partNumber: number;
  partTitle: string;
  courseTitle: string;
  isUnlocked: boolean;
  onBuyPart: () => void;
  onBuyBundle: () => void;
}

const PLAYBACK_RATES = [1, 1.25, 1.5, 2] as const;

export function LessonAudioPdfStage({
  audioUrl,
  audioDurationSeconds,
  pdfUrl,
  pdfPageCount,
  pdfTitle,
  partNumber,
  partTitle,
  courseTitle,
  isUnlocked,
  onBuyPart,
  onBuyBundle,
}: LessonAudioPdfStageProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playbackRate, setPlaybackRate] = useState<number>(1);

  const handleRateChange = (rate: number) => {
    setPlaybackRate(rate);
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  };

  const formattedDuration = audioDurationSeconds
    ? `${Math.floor(audioDurationSeconds / 60)}:${(audioDurationSeconds % 60).toString().padStart(2, '0')}`
    : '15:00';

  if (!isUnlocked) {
    return (
      <div className="rounded-2xl bg-surface border border-border-subtle p-6 sm:p-8 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-surface-secondary text-brand-gold flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>

        <div className="space-y-2 max-w-lg mx-auto">
          <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-xs font-bold text-primary">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isAr ? `الجزء ${partNumber} — محتوى تطبيقي وصوتي مقفل` : `Part ${partNumber} — Locked Audio & PDF Module`}</span>
          </span>
          <h3 className="text-lg sm:text-xl font-black text-content-primary">
            {partTitle}
          </h3>
          <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
            {isAr
              ? 'افتح هذا الجزء بـ $2.00 فقط (مع تذكرة سحب مرفقة)، أو اشترك في الباقة الكاملة ($10.00 بدلاً من $12.00) للحصول على الأجزاء الـ 6 كاملة و6 تذاكر سحب مرفقة.'
              : 'Unlock this part for $2.00 (includes 1 draw ticket), or get the full 6-part bundle ($10.00 instead of $12.00) with 6 included draw tickets.'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onBuyPart}
            className="w-full sm:w-auto px-5 py-3 rounded-xl bg-surface-secondary hover:bg-surface-elevated text-content-primary text-xs sm:text-sm font-bold transition-colors cursor-pointer font-mono tabular-nums"
          >
            {isAr ? 'فتح هذا الجزء ($2.00 + تذكرة)' : 'Unlock Part ($2.00 + 1 Ticket)'}
          </button>

          <button
            type="button"
            onClick={onBuyBundle}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-extrabold transition-colors cursor-pointer font-mono tabular-nums"
          >
            <Ticket className="w-4 h-4" />
            <span>{isAr ? 'شراء الباقة الكاملة ($10.00 + 6 تذاكر)' : 'Buy Full Bundle ($10.00 + 6 Tickets)'}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* 1. Audio Summary Player Card */}
      <div className="rounded-2xl bg-surface border border-border-subtle p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-surface-secondary text-primary flex items-center justify-center shrink-0">
              <Headphones className="w-5 h-5" />
            </div>
            <div className="text-start">
              <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-xs font-bold text-primary">
                {isAr ? 'مشغل الملخص الصوتي المركّز (MP3)' : 'Focused Audio Summary Player (MP3)'}
              </span>
              <h3 className="text-sm sm:text-base font-extrabold text-content-primary">
                {partTitle}
              </h3>
            </div>
          </div>

          {/* Playback Speed Controls (Borderless/Neutral Surface per Law 1 & Law 2) */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-content-muted font-medium me-1">
              {isAr ? 'السرعة:' : 'Speed:'}
            </span>
            {PLAYBACK_RATES.map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => handleRateChange(rate)}
                className={`px-2 py-1 rounded-md text-xs font-mono font-bold tabular-nums transition-colors cursor-pointer ${
                  playbackRate === rate
                    ? 'bg-primary text-white'
                    : 'bg-surface-secondary text-content-secondary hover:text-content-primary'
                }`}
              >
                {rate}x
              </button>
            ))}
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-surface-secondary space-y-2">
          <audio
            ref={audioRef}
            controls
            preload="metadata"
            src={audioUrl || '/storage/courses/audio/sample-part-1.mp3'}
            className="w-full h-10"
          >
            {isAr ? 'متصفحك لا يدعم تشغيل الملفات الصوتية.' : 'Your browser does not support the audio element.'}
          </audio>
          <div className="flex items-center justify-between text-[11px] text-content-muted font-mono tabular-nums">
            <span>{courseTitle}</span>
            <span>{isAr ? `المدة التقريبية: ${formattedDuration}` : `Duration: ${formattedDuration}`}</span>
          </div>
        </div>
      </div>

      {/* 2. Practical PDF Guide & Workbook Stage */}
      <div className="rounded-2xl bg-surface border border-border-subtle p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-surface-secondary text-brand-gold flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="text-start">
              <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-xs font-bold text-brand-gold">
                {isAr ? 'الحقيبة التطبيقية ودليل العمل (PDF)' : 'Practical Study Guide & Workbook (PDF)'}
              </span>
              <h3 className="text-sm sm:text-base font-extrabold text-content-primary">
                {pdfTitle || partTitle}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {pdfPageCount && (
              <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs text-content-muted font-mono tabular-nums me-2">
                {pdfPageCount} {isAr ? 'صفحة' : 'pages'}
              </span>
            )}
            <a
              href={pdfUrl || '/storage/courses/pdfs/sample-guide.pdf'}
              target="_blank"
              rel="noopener noreferrer"
              download
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isAr ? 'تحميل ملف PDF' : 'Download PDF'}</span>
            </a>
            <a
              href={pdfUrl || '/storage/courses/pdfs/sample-guide.pdf'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-secondary hover:bg-surface-elevated text-content-primary text-xs font-semibold transition-colors"
            >
              <span>{isAr ? 'فتح في نافذة' : 'Open'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

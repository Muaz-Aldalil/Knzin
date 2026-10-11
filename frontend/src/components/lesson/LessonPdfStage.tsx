'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import {
  FileText,
  Download,
  ExternalLink,
  Lock,
  Sparkles,
  Ticket,
  DollarSign,
  ShieldCheck,
  AlertCircle,
  Eye,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PaywallPricing } from '@/hooks/useLessonPlayback';

interface LessonPdfStageProps {
  pdfUrl: string;
  pdfTitle: string;
  partNumber: number;
  partTitle: string;
  courseTitle: string;
  courseSlug: string;
  isUnlocked: boolean;
  pricing?: PaywallPricing | null;
  onBuyPart?: () => void;
  onBuyBundle?: () => void;
}

export function LessonPdfStage({
  pdfUrl,
  pdfTitle,
  partNumber,
  partTitle,
  courseTitle,
  courseSlug,
  isUnlocked,
  pricing,
  onBuyPart,
  onBuyBundle,
}: LessonPdfStageProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const [loadError, setLoadError] = useState(false);

  // Normalize relative /storage URLs to full origin URL if running in browser
  const resolvedPdfUrl = React.useMemo(() => {
    if (!pdfUrl) return '';
    if (pdfUrl.startsWith('http://') || pdfUrl.startsWith('https://')) {
      return pdfUrl;
    }
    if (typeof window !== 'undefined') {
      const apiHost = process.env.NEXT_PUBLIC_API_URL?.replace('/api/v1', '') || window.location.origin;
      return pdfUrl.startsWith('/') ? `${apiHost}${pdfUrl}` : `${apiHost}/${pdfUrl}`;
    }
    return pdfUrl;
  }, [pdfUrl]);

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-border-subtle bg-surface-card shadow-xl transition-all">
      {/* Top Action Bar */}
      <div className="p-4 bg-surface-elevated/70 border-b border-border-subtle flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                {isAr ? 'المادة التعليمية الأساسية (PDF)' : 'Primary Lesson Material (PDF)'}
              </span>
              <span className="text-xs text-content-muted">
                {isAr ? `الجزء ${partNumber}` : `Part ${partNumber}`}
              </span>
            </div>
            <h3 className="text-sm font-bold text-content-primary truncate mt-0.5" title={pdfTitle}>
              {pdfTitle || (isAr ? 'دليل ومنهاج الدرس التدريبي' : 'Lesson Study Guide & Curriculum')}
            </h3>
          </div>
        </div>

        {/* Actions (Only when unlocked) */}
        {isUnlocked && resolvedPdfUrl && (
          <div className="flex items-center gap-2">
            <a
              href={resolvedPdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-card hover:bg-surface-elevated border border-border-subtle text-xs font-semibold text-content-secondary hover:text-content-primary transition-colors shadow-xs"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{isAr ? 'معاينة بملء الشاشة' : 'Full Screen Preview'}</span>
            </a>

            <a
              href={resolvedPdfUrl}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary text-white hover:bg-primary-hover text-xs font-bold transition-colors shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isAr ? 'تحميل المستند' : 'Download Guide'}</span>
            </a>
          </div>
        )}
      </div>

      {/* Main Viewport */}
      <div className="relative w-full h-[650px] min-h-[500px] bg-slate-950 flex flex-col items-center justify-center">
        {/* State 1: Locked Paywall Overlay */}
        {!isUnlocked && (
          <div className="absolute inset-0 z-20 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-6 text-center">
            <div className="max-w-md w-full p-6 sm:p-8 rounded-2xl bg-surface-card border border-border-subtle shadow-2xl space-y-6">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 mx-auto flex items-center justify-center">
                <Lock className="w-7 h-7" />
              </div>

              <div className="space-y-2">
                <h4 className="text-base sm:text-lg font-bold text-content-primary">
                  {isAr ? 'مستند هذا الدرس محمي' : 'Lesson Document Protected'}
                </h4>
                <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
                  {isAr
                    ? 'هذا الدليل التدريبي المعتمد متاح حصرياً للمتدربين المشتركين في هذا الجزء أو في باقة الدورة التدريبية الكاملة.'
                    : 'This certified training guide is exclusively available to learners enrolled in this part or the complete course bundle.'}
                </p>
              </div>

              {/* Pricing Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {/* Single Part Purchase */}
                {pricing && onBuyPart && (
                  <div className="p-3.5 rounded-xl bg-surface-elevated/60 border border-border-subtle flex flex-col justify-between text-start space-y-2">
                    <div>
                      <span className="text-[10px] font-bold text-content-muted block uppercase tracking-wider">
                        {isAr ? 'شراء هذا الجزء' : 'Single Part'}
                      </span>
                      <div className="flex items-baseline gap-1 mt-1">
                        <span className="text-lg font-black text-content-primary">
                          ${((pricing.part_price_cents || 200) / 100).toFixed(2)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] font-bold text-amber-400 mt-0.5">
                        <Ticket className="w-3 h-3" />
                        <span>+{pricing.part_promotional_tickets || 1} {isAr ? 'تذكرة سحب' : 'Ticket'}</span>
                      </div>
                    </div>
                    <Button
                      onClick={onBuyPart}
                      className="w-full text-xs font-bold py-1.5 h-auto bg-surface-card hover:bg-surface-card/80 border border-border-subtle text-content-primary"
                    >
                      {isAr ? 'شراء الجزء' : 'Unlock Part'}
                    </Button>
                  </div>
                )}

                {/* Bundle Purchase */}
                {pricing && onBuyBundle && (
                  <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/30 flex flex-col justify-between text-start space-y-2">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-primary block uppercase tracking-wider">
                          {isAr ? 'الدورة الكاملة' : 'Full Course'}
                        </span>
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-primary text-white">
                          {isAr ? 'أفضل قيمة' : 'Best Value'}
                        </span>
                      </div>
                      <div className="flex items-baseline gap-1 mt-1">
                        <span className="text-lg font-black text-content-primary">
                          ${((pricing.bundle_price_cents || 1000) / 100).toFixed(2)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] font-bold text-amber-400 mt-0.5">
                        <Ticket className="w-3 h-3" />
                        <span>+{pricing.bundle_promotional_tickets || 15} {isAr ? 'تذكرة سحب' : 'Tickets'}</span>
                      </div>
                    </div>
                    <Button
                      onClick={onBuyBundle}
                      className="w-full text-xs font-bold py-1.5 h-auto bg-primary hover:bg-primary-hover text-white shadow-xs"
                    >
                      {isAr ? 'اشتراك بالدورة' : 'Enroll Course'}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* State 2: Unlocked Active PDF Viewport */}
        {isUnlocked && resolvedPdfUrl ? (
          <div className="w-full h-full relative">
            {!loadError ? (
              <iframe
                src={`${resolvedPdfUrl}#toolbar=1&navpanes=0`}
                className="w-full h-full border-0 bg-slate-900"
                title={pdfTitle}
                onError={() => setLoadError(true)}
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center space-y-4">
                <AlertCircle className="w-10 h-10 text-amber-400" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-200">
                    {isAr ? 'تعذر تحميل المعاينة المباشرة للـ PDF في المتصفح' : 'Could not embed inline PDF preview'}
                  </h4>
                  <p className="text-xs text-slate-400 max-w-sm">
                    {isAr
                      ? 'يمكنك فتح المستند مباشرة في نافذة جديدة أو تحميله لقراءته دون اتصال.'
                      : 'You can open the document directly in a new tab or download it for offline reading.'}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <a
                    href={resolvedPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>{isAr ? 'فتح في نافذة جديدة' : 'Open in New Tab'}</span>
                  </a>
                  <a
                    href={resolvedPdfUrl}
                    download
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold hover:bg-slate-700 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isAr ? 'تحميل الملف' : 'Download File'}</span>
                  </a>
                </div>
              </div>
            )}
          </div>
        ) : (
          !isUnlocked ? null : (
            <div className="text-center p-6 space-y-2">
              <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
              <p className="text-xs text-content-muted">
                {isAr ? 'رابط ملف الـ PDF غير محدد.' : 'PDF URL is missing.'}
              </p>
            </div>
          )
        )}
      </div>

      {/* Footer Meta */}
      <div className="p-3 bg-surface-elevated/40 border-t border-border-subtle flex items-center justify-between text-[11px] text-content-muted px-4">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>{isAr ? 'مستند تدريبي معتمد وحصري لمنصة كنزين' : 'Certified training material on KNZiN'}</span>
        </div>
        <span>{courseTitle}</span>
      </div>
    </div>
  );
}

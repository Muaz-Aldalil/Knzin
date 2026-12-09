'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useLocale } from 'next-intl';
import {
  FileText,
  Lock,
  Ticket,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PaywallPricing } from '@/hooks/useLessonPlayback';
import { InAppPdfReader } from '@/components/lesson/InAppPdfReader';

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
  courseTitle,
  isUnlocked,
  pricing,
  onBuyPart,
  onBuyBundle,
}: LessonPdfStageProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const [loadError, setLoadError] = useState(false);
  const [viewerKey, setViewerKey] = useState(0);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [isBlobLoading, setIsBlobLoading] = useState(false);
  const [isCanvasLoading, setIsCanvasLoading] = useState(false);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    };
  }, []);

  const handleRefreshViewer = () => {
    setLoadError(false);
    setIsManualRefreshing(true);
    setViewerKey((prev) => prev + 1);
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = setTimeout(() => {
      setIsManualRefreshing(false);
    }, 550);
  };

  const isRefreshing = isBlobLoading || isCanvasLoading || isManualRefreshing;

  // Normalize relative /storage URLs to full origin URL if running in browser
  const resolvedPdfUrl = React.useMemo(() => {
    const raw = (pdfUrl || '').trim();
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
      if (isRemoteBrowser && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/i.test(raw)) {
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
  }, [pdfUrl]);

  useEffect(() => {
    if (!isUnlocked || !resolvedPdfUrl) {
      setPdfBlobUrl(null);
      return;
    }

    if (typeof window === 'undefined' || typeof fetch === 'undefined' || typeof URL.createObjectURL !== 'function') {
      setPdfBlobUrl(null);
      return;
    }

    let isCancelled = false;
    let objectUrl: string | null = null;
    setIsBlobLoading(true);
    const token = localStorage.getItem('knzin_auth_token');
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    fetch(resolvedPdfUrl, {
      method: 'GET',
      headers,
      credentials: 'include',
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.blob();
      })
      .then((blob) => {
        if (isCancelled) return;
        const pdfBlob = blob.type === 'application/pdf' ? blob : new Blob([blob], { type: 'application/pdf' });
        objectUrl = URL.createObjectURL(pdfBlob);
        setPdfBlobUrl(objectUrl);
      })
      .catch(() => {
        if (!isCancelled) {
          setPdfBlobUrl(null);
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsBlobLoading(false);
        }
      });

    return () => {
      isCancelled = true;
      setIsBlobLoading(false);
      if (objectUrl && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [isUnlocked, resolvedPdfUrl, viewerKey]);

  const effectivePdfSrc = pdfBlobUrl || resolvedPdfUrl;

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className="relative w-full rounded-2xl overflow-hidden border border-border-subtle bg-surface-card shadow-xl transition-all select-none"
    >
      {/* Top Action Bar */}
      <div className="p-4 bg-surface-secondary/60 border-b border-border-subtle flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-surface text-emerald-600 dark:text-emerald-400 shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                {isAr ? 'المادة التعليمية الأساسية (PDF)' : 'Primary Lesson Material (PDF)'}
              </span>
              <span className="text-xs text-content-muted">
                • {isAr ? `الجزء ${partNumber}` : `Part ${partNumber}`}
              </span>
            </div>
            <h3 className="text-sm font-bold text-content-primary truncate mt-0.5" title={pdfTitle}>
              {pdfTitle || (isAr ? 'دليل ومنهاج الدرس التدريبي' : 'Lesson Study Guide & Curriculum')}
            </h3>
          </div>
        </div>

        {/* In-App Refresh Action Only (Zero Download/External Links per Law 6) */}
        {isUnlocked && resolvedPdfUrl && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="pdf-refresh-inline-viewer-btn"
              disabled={isRefreshing}
              aria-busy={isRefreshing}
              onClick={handleRefreshViewer}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface hover:bg-surface-elevated border border-border-subtle text-xs font-semibold text-content-secondary hover:text-content-primary disabled:opacity-75 transition-colors shadow-xs cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isRefreshing ? 'animate-spin text-primary' : ''}`} />
              <span>{isAr ? 'تحديث العارض المدمج' : 'Refresh Inline Viewer'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Viewport */}
      <div className="relative w-full min-h-[65dvh] sm:min-h-[680px] bg-slate-950 flex flex-col items-center justify-center">
        {/* State 1: Locked Paywall Overlay */}
        {!isUnlocked && (
          <div className="absolute inset-0 z-20 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-6 text-center">
            <div className="max-w-md w-full p-6 sm:p-8 rounded-2xl bg-surface border border-border-subtle shadow-2xl space-y-6">
              <div className="w-14 h-14 rounded-2xl bg-surface-secondary text-amber-500 mx-auto flex items-center justify-center">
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
                  <div className="p-3.5 rounded-xl bg-surface-secondary/70 flex flex-col justify-between text-start space-y-2">
                    <div>
                      <span className="text-[10px] font-bold text-content-muted block uppercase tracking-wider">
                        {isAr ? 'شراء هذا الجزء' : 'Single Part'}
                      </span>
                      <div className="flex items-baseline gap-1 mt-1 font-mono tabular-nums">
                        <span className="text-lg font-black text-content-primary">
                          ${((pricing.part_price_cents ?? 0) / 100).toFixed(2)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] font-bold text-accent mt-0.5 font-mono tabular-nums">
                        <Ticket className="w-3 h-3" />
                        <span>+{pricing.part_promotional_tickets ?? 1} {isAr ? 'تذكرة سحب' : 'Ticket'}</span>
                      </div>
                    </div>
                    <Button
                      onClick={onBuyPart}
                      className="w-full text-xs font-bold py-1.5 h-auto bg-surface hover:bg-surface-elevated border border-border-subtle text-content-primary"
                    >
                      {isAr ? 'شراء الجزء' : 'Unlock Part'}
                    </Button>
                  </div>
                )}

                {/* Bundle Purchase */}
                {pricing && onBuyBundle && (
                  <div className="p-3.5 rounded-xl bg-surface-secondary border border-border-subtle flex flex-col justify-between text-start space-y-2">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-primary block uppercase tracking-wider">
                          {isAr ? 'الدورة الكاملة' : 'Full Course'}
                        </span>
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-surface text-content-primary">
                          {isAr ? 'أفضل قيمة' : 'Best Value'}
                        </span>
                      </div>
                      <div className="flex items-baseline gap-1 mt-1 font-mono tabular-nums">
                        <span className="text-lg font-black text-content-primary">
                          ${((pricing.bundle_price_cents ?? 0) / 100).toFixed(2)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] font-bold text-accent mt-0.5 font-mono tabular-nums">
                        <Ticket className="w-3 h-3" />
                        <span>+{pricing.bundle_promotional_tickets ?? 12} {isAr ? 'تذكرة سحب' : 'Tickets'}</span>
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
          <div className="w-full min-h-[65dvh] sm:min-h-[680px] relative">
            {!loadError ? (
              <InAppPdfReader
                viewerKey={viewerKey}
                src={`${effectivePdfSrc}#toolbar=0&navpanes=0&scrollbar=1`}
                heightClassName="h-[65dvh] sm:h-[680px]"
                title={pdfTitle}
                onError={() => setLoadError(true)}
                onLoadingChange={setIsCanvasLoading}
              />
            ) : (
              <div className="w-full min-h-[65dvh] sm:min-h-[680px] flex flex-col items-center justify-center p-8 text-center space-y-4">
                <AlertCircle className="w-10 h-10 text-amber-400" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-200">
                    {isAr ? 'عارض المستندات المدمج داخل المنصة' : 'In-App Embedded Document Reader'}
                  </h4>
                  <p className="text-xs text-slate-400 max-w-sm">
                    {isAr
                      ? 'المستند متاح للقراءة المباشرة داخل تطبيق كنزين فقط دون تحميل خارجي.'
                      : 'This document is protected for inline reading inside KNZiN only.'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isRefreshing}
                  aria-busy={isRefreshing}
                  onClick={handleRefreshViewer}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover disabled:opacity-75 transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 shrink-0 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span>{isAr ? 'إعادة تحميل العارض المدمج' : 'Reload Inline Reader'}</span>
                </button>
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

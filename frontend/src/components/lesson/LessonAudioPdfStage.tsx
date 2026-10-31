'use client';

import { useState, useRef, useMemo, useEffect } from 'react';
import { useLocale } from 'next-intl';
import {
  Headphones,
  FileText,
  Lock,
  Ticket,
  Share2,
  Copy,
  Check,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import {
  getLocalMediaResume,
  saveLessonProgress,
  saveLocalMediaResume,
} from '@/lib/progress';
import {
  buildReferralShareMessage,
  copyTextToClipboard,
  shareOrCopyReferralMessage,
} from '@/lib/referral-share';
import { formatUsd } from '@/lib/admin/format';
import { PaywallPricing } from '@/hooks/useLessonPlayback';
import { InAppPdfReader } from '@/components/lesson/InAppPdfReader';

interface LessonAudioPdfStageProps {
  hasAudio?: boolean;
  hasPdf?: boolean;
  audioUrl?: string | null;
  audioTitle?: string | null;
  audioDurationSeconds?: number | null;
  pdfUrl?: string | null;
  pdfPageCount?: number | null;
  pdfTitle?: string;
  partNumber: number;
  partTitle: string;
  courseTitle: string;
  courseSlug?: string;
  isUnlocked: boolean;
  pricing?: PaywallPricing | null;
  partPriceCents?: number;
  partTickets?: number;
  bundlePriceCents?: number;
  bundleTickets?: number;
  onBuyPart: () => void;
  onBuyBundle: () => void;
}

const PLAYBACK_RATES = [1, 1.25, 1.5, 2] as const;

export function LessonAudioPdfStage({
  hasAudio,
  hasPdf,
  audioUrl,
  audioTitle,
  audioDurationSeconds,
  pdfUrl,
  pdfPageCount,
  pdfTitle,
  partNumber,
  partTitle,
  courseTitle,
  courseSlug,
  isUnlocked,
  pricing,
  partPriceCents,
  partTickets,
  bundlePriceCents,
  bundleTickets,
  onBuyPart,
  onBuyBundle,
}: LessonAudioPdfStageProps) {
  const locale = useLocale() as 'ar' | 'en';
  const isAr = locale === 'ar';
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hasRestoredAudioRef = useRef<boolean>(false);
  const lastSavedAudioSecRef = useRef<number>(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isShareCopied, setIsShareCopied] = useState(false);
  const [showSharePreview, setShowSharePreview] = useState(false);
  const [pdfViewerKey, setPdfViewerKey] = useState<number>(0);
  const [pdfLoadError, setPdfLoadError] = useState<boolean>(false);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);

  const { user } = useAuth();
  const { data: cmsData } = useSiteWideCms();
  const affiliatePortalCms = cmsData?.sections?.affiliate_portal;

  const learnerCode =
    (user as unknown as { learner_code?: string; learnerCode?: string } | null)?.learner_code ??
    (user as unknown as { learner_code?: string; learnerCode?: string } | null)?.learnerCode ??
    null;

  const resolvedAudioUrl = useMemo(() => {
    const raw = (audioUrl || '').trim();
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
      if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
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
  }, [audioUrl]);

  const resolvedPdfUrl = useMemo(() => {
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
      if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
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

  const showAudio = (hasAudio !== undefined ? hasAudio : Boolean(resolvedAudioUrl)) && Boolean(resolvedAudioUrl);
  const showPdf = (hasPdf !== undefined ? hasPdf : Boolean(resolvedPdfUrl)) && Boolean(resolvedPdfUrl);

  const handleRateChange = (rate: number) => {
    setPlaybackRate(rate);
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  };

  useEffect(() => {
    hasRestoredAudioRef.current = false;
    lastSavedAudioSecRef.current = 0;
  }, [courseSlug, partNumber, resolvedAudioUrl]);

  const persistCurrentAudioPosition = (el: HTMLAudioElement | null, forceServerSync = false) => {
    if (!el || !courseSlug || !partNumber) return;
    const current = Math.floor(el.currentTime || 0);
    const total =
      Number.isFinite(el.duration) && el.duration > 0
        ? el.duration
        : audioDurationSeconds || 900;
    saveLocalMediaResume(courseSlug, partNumber, 'audio', current, total);

    if (total > 0 && (forceServerSync || Math.abs(current - lastSavedAudioSecRef.current) >= 5)) {
      lastSavedAudioSecRef.current = current;
      const pct = Math.min(100, Math.max(0, Math.round((current / total) * 100)));
      saveLessonProgress(courseSlug, partNumber, current, pct);
    }
  };

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, resolvedAudioUrl]);

  // Fetch PDF via authenticated request into an in-memory Blob URL so raw links cannot be shared in Incognito
  useEffect(() => {
    if (!isUnlocked || !showPdf || !resolvedPdfUrl) {
      setPdfBlobUrl(null);
      return;
    }

    if (typeof window === 'undefined' || typeof fetch === 'undefined' || typeof URL.createObjectURL !== 'function') {
      setPdfBlobUrl(null);
      return;
    }

    let isCancelled = false;
    let objectUrl: string | null = null;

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
      });

    return () => {
      isCancelled = true;
      if (objectUrl && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [isUnlocked, showPdf, resolvedPdfUrl, pdfViewerKey]);

  const formattedDuration = audioDurationSeconds
    ? `${Math.floor(audioDurationSeconds / 60)}:${(audioDurationSeconds % 60).toString().padStart(2, '0')}`
    : '15:00';

  const referralShareUrl = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://knzin.com';
    const basePath = courseSlug ? `/${locale}/courses/${courseSlug}` : `/${locale}`;
    const refParam = learnerCode
      ? `?ref=${encodeURIComponent(learnerCode)}`
      : '';
    return `${origin}${basePath}${refParam}`;
  }, [learnerCode, courseSlug, locale]);

  const shareTemplate = isAr
    ? affiliatePortalCms?.share_message_template_ar
    : affiliatePortalCms?.share_message_template_en;

  const preparedShareMessage = useMemo(
    () => buildReferralShareMessage(referralShareUrl, locale, shareTemplate),
    [shareTemplate, referralShareUrl, locale]
  );

  const handleCopyShareMessage = async () => {
    const ok = await copyTextToClipboard(preparedShareMessage);
    if (ok) {
      setIsShareCopied(true);
      toast.success(
        isAr
          ? 'تم نسخ رسالة المشاركة مع رابط إحالتك!'
          : 'Referral message and link copied!'
      );
      setTimeout(() => setIsShareCopied(false), 2500);
    }
  };

  const handleNativeShare = async () => {
    const result = await shareOrCopyReferralMessage(preparedShareMessage, true);
    if (result === 'copied') {
      setIsShareCopied(true);
      toast.success(
        isAr
          ? 'تم نسخ رسالة المشاركة مع رابط إحالتك!'
          : 'Referral message and link copied!'
      );
      setTimeout(() => setIsShareCopied(false), 2500);
    }
  };

  if (!isUnlocked) {
    const resolvedPartCents = partPriceCents ?? pricing?.part_price_cents ?? null;
    const resolvedPartTickets = partTickets ?? pricing?.part_promotional_tickets ?? 1;
    const resolvedBundleCents = bundlePriceCents ?? pricing?.bundle_price_cents ?? null;
    const resolvedBundleTickets = bundleTickets ?? pricing?.bundle_promotional_tickets ?? null;
    const partPriceFormatted = resolvedPartCents != null ? formatUsd(resolvedPartCents) : null;
    const bundlePriceFormatted = resolvedBundleCents != null ? formatUsd(resolvedBundleCents) : null;

    return (
      <div
        onContextMenu={(e) => e.preventDefault()}
        className="rounded-2xl bg-surface border border-border-subtle p-6 sm:p-8 text-center space-y-5"
      >
        <div className="w-14 h-14 rounded-2xl bg-surface-secondary text-brand-gold flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>

        <div className="space-y-2 max-w-lg mx-auto">
          <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-primary">
            {isAr
              ? `الجزء ${partNumber} : محتوى تطبيقي وصوتي مقفل`
              : `Part ${partNumber} : Locked Audio & PDF Module`}
          </span>
          <h3 className="text-lg sm:text-xl font-black text-content-primary">
            {partTitle}
          </h3>
          <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
            {isAr
              ? `افتح هذا الجزء منفرداً${partPriceFormatted ? ` بـ ${partPriceFormatted}` : ''} (مع ${resolvedPartTickets} تذكرة سحب مرفقة)، أو اشترك في الباقة الكاملة${bundlePriceFormatted ? ` (${bundlePriceFormatted})` : ''} للحصول على جميع أجزاء الدورة${resolvedBundleTickets != null ? ` و${resolvedBundleTickets} تذكرة سحب مرفقة` : ''}.`
              : `Get access to this part${partPriceFormatted ? ` for ${partPriceFormatted}` : ''} (includes ${resolvedPartTickets} draw ticket${resolvedPartTickets === 1 ? '' : 's'}), or unlock the full bundle${bundlePriceFormatted ? ` (${bundlePriceFormatted})` : ''} with all course parts${resolvedBundleTickets != null ? ` and ${resolvedBundleTickets} included draw tickets` : ''}.`}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onBuyPart}
            className="w-full sm:w-auto px-5 py-3 rounded-xl bg-surface-secondary hover:border-border border border-border-subtle text-content-primary text-xs sm:text-sm font-bold transition-colors cursor-pointer font-mono tabular-nums"
          >
            {isAr
              ? `فتح هذا الجزء (${partPriceFormatted ? `${partPriceFormatted} + ` : ''}${resolvedPartTickets} تذكرة)`
              : `Buy Part (${partPriceFormatted ? `${partPriceFormatted} + ` : ''}${resolvedPartTickets} Ticket${resolvedPartTickets === 1 ? '' : 's'})`}
          </button>

          <button
            type="button"
            onClick={onBuyBundle}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-extrabold transition-colors cursor-pointer font-mono tabular-nums"
          >
            <Ticket className="w-4 h-4" />
            <span>
              {isAr
                ? `شراء الباقة الكاملة (${bundlePriceFormatted ? `${bundlePriceFormatted}` : ''}${resolvedBundleTickets != null ? ` + ${resolvedBundleTickets} تذكرة` : ''})`
                : `Buy Full Bundle (${bundlePriceFormatted ? `${bundlePriceFormatted}` : ''}${resolvedBundleTickets != null ? ` + ${resolvedBundleTickets} Tickets` : ''})`}
            </span>
          </button>
        </div>
      </div>
    );
  }

  const effectivePdfSrc = pdfBlobUrl || resolvedPdfUrl;

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className="space-y-4 select-none"
    >
      {/* 1. Compact Static Audio Bar — Rendered ONLY when Audio modality is enabled & non-empty */}
      {showAudio && (
        <div
          data-testid="lesson-audio-stage"
          className="relative rounded-2xl bg-surface border border-border-subtle p-3.5 sm:p-4 shadow-lg space-y-3"
        >
          <div className="flex items-center justify-between flex-wrap gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-surface-secondary text-primary flex items-center justify-center shrink-0">
                <Headphones className="w-4 h-4" />
              </div>
              <div className="text-start min-w-0">
                <span className="inline-flex items-center bg-transparent border-0 p-0 text-[11px] font-bold text-primary">
                  {isAr ? 'الشرح الصوتي المركّز (استماع داخل المنصة)' : 'In-App Audio Summary Stream'}
                </span>
                <h3 className="text-xs sm:text-sm font-extrabold text-content-primary truncate">
                  {audioTitle || partTitle}
                </h3>
              </div>
            </div>

            {/* Playback Speed Controls (1x, 1.25x, 1.5x, 2x) */}
            <div data-testid="audio-speed-controls" className="flex items-center gap-1">
              <span className="text-[11px] text-content-muted font-medium me-1">
                {isAr ? 'السرعة:' : 'Speed:'}
              </span>
              {PLAYBACK_RATES.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  data-testid={`audio-speed-btn-${rate}`}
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

          <div className="p-2.5 rounded-xl bg-surface-secondary space-y-1.5">
            <audio
              ref={audioRef}
              controls
              controlsList="nodownload noplaybackrate"
              onContextMenu={(e) => e.preventDefault()}
              preload="metadata"
              src={resolvedAudioUrl}
              onLoadedMetadata={() => {
                if (audioRef.current) {
                  audioRef.current.playbackRate = playbackRate;
                  if (!hasRestoredAudioRef.current) {
                    const savedAudioSec = getLocalMediaResume(courseSlug, partNumber, 'audio');
                    if (savedAudioSec > 0) {
                      const maxSeek =
                        Number.isFinite(audioRef.current.duration) && audioRef.current.duration > 2
                          ? Math.max(0, audioRef.current.duration - 2)
                          : savedAudioSec;
                      audioRef.current.currentTime = Math.min(savedAudioSec, maxSeek);
                    }
                    hasRestoredAudioRef.current = true;
                  }
                }
              }}
              onTimeUpdate={() => {
                persistCurrentAudioPosition(audioRef.current, false);
              }}
              onPlay={() => {
                if (audioRef.current) {
                  audioRef.current.playbackRate = playbackRate;
                }
              }}
              onPause={() => {
                persistCurrentAudioPosition(audioRef.current, true);
              }}
              onEnded={() => {
                const total =
                  audioRef.current && Number.isFinite(audioRef.current.duration) && audioRef.current.duration > 0
                    ? Math.round(audioRef.current.duration)
                    : audioDurationSeconds || 900;
                if (courseSlug && partNumber) {
                  saveLocalMediaResume(courseSlug, partNumber, 'audio', total, total);
                  saveLessonProgress(courseSlug, partNumber, total, 100);
                }
              }}
              className="w-full h-9"
            >
              {isAr ? 'متصفحك لا يدعم تشغيل الملفات الصوتية.' : 'Your browser does not support the audio element.'}
            </audio>
            <div className="flex items-center justify-between text-[11px] text-content-muted font-mono tabular-nums px-1">
              <span className="truncate max-w-[65%]">{courseTitle}</span>
              <span>{isAr ? `المدة: ${formattedDuration}` : `Duration: ${formattedDuration}`}</span>
            </div>
          </div>
        </div>
      )}

      {/* 2. Inline 1-Row "شارك الكورس واكسب 40%" Strip */}
      <div className="rounded-2xl border border-border-subtle bg-surface-secondary px-4 py-3 space-y-2.5">
        <div className="min-h-11 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-start">
            <div className="w-8 h-8 rounded-lg bg-surface text-brand-gold flex items-center justify-center shrink-0">
              <Share2 className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-extrabold text-content-primary">
                {isAr ? (
                  <>
                    شارك الكورس واكسب <span className="font-mono tabular-nums text-brand-gold">40%</span> عمولة مباشرة
                  </>
                ) : (
                  <>
                    Share this course &amp; earn <span className="font-mono tabular-nums text-brand-gold">40%</span> direct commission
                  </>
                )}
              </p>
              <p className="text-[11px] text-content-secondary">
                {isAr
                  ? 'رسالة تسويقية جاهزة مع رابط إحالتك بضغطة واحدة'
                  : 'Pre-written promotional message with your referral link in one tap'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 ms-auto">
            <button
              type="button"
              onClick={() => setShowSharePreview((prev) => !prev)}
              className="px-2.5 py-1.5 rounded-lg bg-surface hover:border-border border border-transparent text-content-secondary hover:text-content-primary text-[11px] font-bold transition-colors cursor-pointer"
            >
              {isAr ? 'معاينة الرسالة' : 'Preview Message'}
            </button>
            <button
              type="button"
              onClick={handleCopyShareMessage}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface hover:border-border border border-border-subtle text-content-primary text-xs font-bold transition-colors cursor-pointer"
            >
              {isShareCopied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{isAr ? 'نسخ الرسالة' : 'Copy Message'}</span>
            </button>
            <button
              type="button"
              onClick={handleNativeShare}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-extrabold transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{isAr ? 'مشاركة فورية' : 'Share Now'}</span>
            </button>
          </div>
        </div>

        {showSharePreview && (
          <div className="p-3 rounded-xl bg-surface border border-border-subtle text-start">
            <p className="text-xs text-content-secondary whitespace-pre-line leading-relaxed select-text">
              {preparedShareMessage}
            </p>
          </div>
        )}
      </div>

      {/* 3. Full-Viewport Embedded In-App PDF Stage — Rendered ONLY when PDF modality is enabled & non-empty */}
      {showPdf && (
        <div
          data-testid="lesson-pdf-stage"
          className="rounded-2xl bg-surface border border-border-subtle overflow-hidden"
        >
          <div className="p-4 bg-surface-secondary border-b border-border-subtle flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-surface text-brand-gold flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="text-start min-w-0">
                <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-brand-gold">
                  {isAr ? 'الحقيبة التطبيقية ودليل العمل (قراءة داخل المنصة)' : 'In-App Practical Study Guide (PDF)'}
                </span>
                <h3 className="text-sm sm:text-base font-extrabold text-content-primary truncate">
                  {pdfTitle || partTitle}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {pdfPageCount && (
                <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs text-content-muted font-mono tabular-nums me-1">
                  {pdfPageCount} {isAr ? 'صفحة' : 'pages'}
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  setPdfLoadError(false);
                  setPdfViewerKey((prev) => prev + 1);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface hover:border-border border border-border-subtle text-content-secondary hover:text-content-primary text-xs font-semibold transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{isAr ? 'تحديث العارض' : 'Refresh Viewer'}</span>
              </button>
            </div>
          </div>

          <div
            onContextMenu={(e) => e.preventDefault()}
            className="relative w-full min-h-[65dvh] sm:min-h-[680px] bg-surface-secondary flex flex-col"
          >
            {!pdfLoadError ? (
              <InAppPdfReader
                viewerKey={pdfViewerKey}
                src={`${effectivePdfSrc}#toolbar=0&navpanes=0&scrollbar=1`}
                title={pdfTitle || partTitle}
                heightClassName="h-[65dvh] sm:h-[680px]"
                onError={() => setPdfLoadError(true)}
              />
            ) : (
              <div className="flex-1 min-h-[65dvh] sm:min-h-[680px] flex flex-col items-center justify-center p-6 text-center space-y-4">
                <FileText className="w-10 h-10 text-brand-gold" />
                <div className="space-y-1 max-w-md">
                  <h4 className="text-sm font-bold text-content-primary">
                    {isAr
                      ? 'عارض المستندات المدمج داخل المنصة'
                      : 'In-App Embedded Document Reader'}
                  </h4>
                  <p className="text-xs text-content-secondary leading-relaxed">
                    {isAr
                      ? 'المحتوى محمي للعرض المباشر داخل تطبيق كنزين فقط دون تحميل خارجي. اضغط لإعادة تنشيط العارض المدمج.'
                      : 'This document is protected for direct viewing inside KNZiN without external download. Tap to reload the embedded viewer.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPdfLoadError(false);
                    setPdfViewerKey((prev) => prev + 1);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إعادة تحميل العارض' : 'Reload Viewer'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

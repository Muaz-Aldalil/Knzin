'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { useLocale } from 'next-intl';
import { parseVideoUrl, formatTimestamp } from '@/lib/video';
import { Play, Lock, Sparkles, Ticket, RefreshCw, CheckCircle2, ArrowLeft, ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useWatchDepth } from '@/components/analytics/use-watch-depth';
import {
  getLocalMediaResume,
  saveLessonProgress,
  saveLocalMediaResume,
} from '@/lib/progress';
import { Link } from '@/i18n/routing';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import { LessonWatermarkOverlay } from './LessonWatermarkOverlay';
import { AppImage } from '@/components/ui/AppImage';
import { DirectVideoPlayer, normalizeDirectMediaUrl } from './DirectVideoPlayer';
import { WatermarkData, PaywallPricing } from '@/hooks/useLessonPlayback';
import type { VideoOrientation } from '@/types/course-sections';

const VIDEO_PLAYBACK_RATES = [1, 1.25, 1.5, 2] as const;

interface LessonVideoPlayerProps {
  videoUrl: string;
  videoOrientation?: VideoOrientation;
  videoPosterUrl?: string | null;
  durationSeconds: number;
  partNumber: number;
  partTitle: string;
  courseTitle: string;
  courseSlug?: string;
  isUnlocked: boolean;
  startSeconds?: number;
  watermarkText?: string;
  watermarkData?: WatermarkData | null;
  pricing?: PaywallPricing | null;
  nextPart?: { part_number: number; title: string } | null;
  onBuyPart: () => void;
  onBuyBundle: () => void;
  onVideoStart?: (startSeconds: number) => void;
  onTokenExpired?: () => void;
}

export function LessonVideoPlayer({
  videoUrl,
  videoOrientation = 'landscape',
  videoPosterUrl,
  durationSeconds,
  partNumber,
  partTitle,
  courseTitle,
  courseSlug,
  isUnlocked,
  startSeconds = 0,
  watermarkText = 'KNZIN-LEARNER',
  watermarkData,
  pricing,
  nextPart,
  onBuyPart,
  onBuyBundle,
  onVideoStart,
  onTokenExpired,
}: LessonVideoPlayerProps) {
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const isAr = locale === 'ar';
  const { data: cmsData } = useSiteWideCms();
  const lessonCms = cmsData?.sections?.lesson_player;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hasRestoredPositionRef = useRef<boolean>(false);
  const lastSavedVideoSecRef = useRef<number>(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [savedResumeSeconds, setSavedResumeSeconds] = useState<number>(0);
  const effectiveStartSeconds = startSeconds > 0 ? startSeconds : savedResumeSeconds;
  const [hasActivatedVideo, setHasActivatedVideo] = useState<boolean>(startSeconds > 0 && isUnlocked);
  const [isPlaying, setIsPlaying] = useState<boolean>(startSeconds > 0 && isUnlocked);
  const [dismissCompletionCard, setDismissCompletionCard] = useState(false);

  const normalizedVideoUrl = useMemo(() => normalizeDirectMediaUrl(videoUrl), [videoUrl]);
  const normalizedPosterUrl = useMemo(() => normalizeDirectMediaUrl(videoPosterUrl), [videoPosterUrl]);
  const isPortrait = videoOrientation === 'portrait';

  const parsedVideo = parseVideoUrl(normalizedVideoUrl, effectiveStartSeconds);

  // Watch depth tracking & MySQL database persistence
  const { depth, isCompleted } = useWatchDepth({
    durationSeconds,
    isPlaying: isPlaying && isUnlocked,
    startSeconds: effectiveStartSeconds,
    courseSlug,
    partNumber,
  });

  // Load saved resume position when courseSlug or partNumber changes
  useEffect(() => {
    hasRestoredPositionRef.current = false;
    lastSavedVideoSecRef.current = 0;
    const localResume = getLocalMediaResume(courseSlug, partNumber, 'video');
    setSavedResumeSeconds(localResume);
  }, [courseSlug, partNumber]);

  const persistDirectProgress = (current: number, total: number, forceServerSync: boolean) => {
    if (!courseSlug || !partNumber) return;
    const effectiveTotal = total > 0 ? total : durationSeconds;
    saveLocalMediaResume(courseSlug, partNumber, 'video', current, effectiveTotal);
    setSavedResumeSeconds(current);

    if (effectiveTotal > 0 && (forceServerSync || Math.abs(current - lastSavedVideoSecRef.current) >= 5)) {
      lastSavedVideoSecRef.current = current;
      const pct = Math.min(100, Math.max(0, Math.round((current / effectiveTotal) * 100)));
      saveLessonProgress(courseSlug, partNumber, current, pct);
    }
  };

  const handleRateChange = (rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
  };

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, videoUrl, isPlaying]);

  const handleStartPlay = () => {
    setHasActivatedVideo(true);
    setIsPlaying(true);
    onVideoStart?.(effectiveStartSeconds);
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
      void videoRef.current.play().catch(() => {});
    }
  };

  // Autoplay if startSeconds was provided, and reset completion card on part switch
  useEffect(() => {
    setDismissCompletionCard(false);
    if (startSeconds > 0 && isUnlocked) {
      setHasActivatedVideo(true);
      setIsPlaying(true);
    } else {
      setHasActivatedVideo(false);
      setIsPlaying(false);
    }
  }, [partNumber, startSeconds, isUnlocked]);

  // Locked State
  if (!isUnlocked) {
    const paywallHeadline =
      (isAr ? lessonCms?.paywall_headline_ar : lessonCms?.paywall_headline_en) ||
      (locale === 'ar'
        ? `هذا الجزء التدريبي (#${partNumber}) محمي`
        : `This Training Part (#${partNumber}) is Protected`);

    const paywallSubheadline =
      (isAr ? lessonCms?.paywall_subheadline_ar : lessonCms?.paywall_subheadline_en) ||
      (locale === 'ar'
        ? `احصل على المحتوى الكامل، الفيديو بدقة عالية، والدليل التطبيقي داخل التطبيق بـ ${((pricing?.part_price_cents ?? 167) / 100).toFixed(2)}$ فقط بدون أي اشتراكات دورية.`
        : `Get full in-app access to high-definition video, audio summary, and study guide for only $${((pricing?.part_price_cents ?? 167) / 100).toFixed(2)} with lifetime access.`);

    const unlockButtonLabel =
      (isAr ? lessonCms?.paywall_cta_label_ar : lessonCms?.paywall_cta_label_en) ||
      (locale === 'ar'
        ? `فتح هذا الجزء (${((pricing?.part_price_cents ?? 167) / 100).toFixed(2)}$)`
        : `Unlock This Part ($${((pricing?.part_price_cents ?? 167) / 100).toFixed(2)})`);

    return (
      <div
        onContextMenu={(e) => e.preventDefault()}
        className="relative w-full aspect-video rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 shadow-2xl flex flex-col items-center justify-center p-6 text-center select-none"
      >
        {/* Subtle background ambient graphic */}
        <div className="absolute inset-0 bg-gradient-to-tr from-secondary/80 via-slate-950/90 to-primary/20 pointer-events-none" />

        {/* Content */}
        <div className="relative z-10 max-w-md space-y-4">
          <div className="text-amber-500 flex items-center justify-center mx-auto">
            <Lock className="w-12 h-12" />
          </div>

          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-accent text-xs font-black">
              <Ticket className="w-3.5 h-3.5" />
              <span>{pricing?.part_promotional_tickets ?? 1} {locale === 'ar' ? 'تذكرة سحب ترويجية مجانية' : 'Promotional Ticket'}</span>
            </span>

            <h3 className="text-lg sm:text-xl font-black text-white">
              {paywallHeadline}
            </h3>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {paywallSubheadline}
            </p>
          </div>

          {/* Dynamic CMS Paywall Perks */}
          {((isAr ? lessonCms?.paywall_perks_ar : lessonCms?.paywall_perks_en) || []).length > 0 && (
            <div className="py-1 flex flex-wrap items-center justify-center gap-2 text-[11px] text-slate-300">
              {((isAr ? lessonCms?.paywall_perks_ar : lessonCms?.paywall_perks_en) || []).map((perk, idx) => (
                <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span>{perk}</span>
                </span>
              ))}
            </div>
          )}

          {/* Action CTAs */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={onBuyPart}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-black shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{unlockButtonLabel}</span>
            </button>

            <button
              type="button"
              onClick={onBuyBundle}
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-accent" />
              <span>
                {locale === 'ar'
                  ? `الباقة كاملة ${((pricing?.bundle_price_cents ?? 1000) / 100).toFixed(2)}$ (${pricing?.bundle_promotional_tickets ?? 15} تذكرة)`
                  : `Full Bundle $${((pricing?.bundle_price_cents ?? 1000) / 100).toFixed(2)} (${pricing?.bundle_promotional_tickets ?? 15} Tickets)`}
              </span>
            </button>
          </div>

          <p className="text-[11px] text-slate-400">
            {locale === 'ar'
              ? 'مشمول بدرع الحماية القانوني وضمان الوصول الفوري'
              : 'Backed by the Canonical Legal Shield & Instant Access'}
          </p>
        </div>
      </div>
    );
  }

  const watermarkElement = (
    <>
      <LessonWatermarkOverlay watermark={watermarkData ?? null} />
      {!watermarkData && (
        <div className="absolute top-4 start-4 z-20 pointer-events-none opacity-30 select-none text-[10px] font-mono text-white/70 bg-black/40 px-2 py-0.5 rounded backdrop-blur-xs">
          {watermarkText} • {new Date().toISOString().slice(0, 10)}
        </div>
      )}
    </>
  );

  const completionElement =
    (isCompleted || depth >= 95) && !dismissCompletionCard ? (
      <div className="absolute inset-0 z-35 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-in fade-in-0 duration-300">
        <div className="text-success mb-3 flex items-center justify-center">
          <CheckCircle2 className="w-12 h-12" />
        </div>

        <Badge variant="accent" size="sm" className="mb-2 font-black">
          {isRtl ? 'اكتمل هذا الجزء بنجاح!' : 'Part Completed!'}
        </Badge>

        <h3 className="text-lg sm:text-xl font-black text-white max-w-md">{partTitle}</h3>

        {nextPart ? (
          <div className="mt-4 p-4 rounded-xl bg-slate-900/80 border border-slate-800 max-w-sm w-full">
            <span className="text-xs text-slate-400 block mb-1">
              {isRtl ? 'الدرس التالي مباشرة:' : 'Next Up:'}
            </span>
            <p className="text-sm font-bold text-white line-clamp-1">{nextPart.title}</p>
            <div className="mt-3 flex items-center justify-center gap-2">
              <Link
                href={`/courses/${courseSlug || ''}/learn?part=${nextPart.part_number}` as any}
                className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-black transition-all flex items-center gap-2 shadow-sm"
              >
                <span>{isRtl ? 'الانتقال للدرس التالي' : 'Continue to Next Lesson'}</span>
                {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
              </Link>
              <button
                type="button"
                onClick={() => setDismissCompletionCard(true)}
                className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors cursor-pointer"
                title={isRtl ? 'إعادة المشاهدة' : 'Replay'}
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            <h4 className="text-base font-bold text-accent">
              {(isAr ? lessonCms?.completion_banner_title_ar : lessonCms?.completion_banner_title_en) ||
                (isRtl
                  ? 'تهانينا! لقد أنهيت جميع أجزاء هذه الدورة المهنية بنجاح.'
                  : 'Congratulations! You have completed all parts of this course.')}
            </h4>
            <p className="text-xs sm:text-sm text-slate-300">
              {(isAr ? lessonCms?.completion_banner_desc_ar : lessonCms?.completion_banner_desc_en) ||
                (isRtl
                  ? 'تم توثيق تقدمك وإصدار تذاكر السحب المؤهلة في محفظتك.'
                  : 'Your progress has been certified and tickets recorded in your ledger.')}
            </p>
            <button
              type="button"
              onClick={() => setDismissCompletionCard(true)}
              className="mt-3 px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {isRtl ? 'إغلاق' : 'Close'}
            </button>
          </div>
        )}
      </div>
    ) : null;

  const isExternalEmbed = parsedVideo.provider !== 'direct' && Boolean(parsedVideo.embedUrl);

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className="space-y-2.5 select-none"
    >
      <div className="-mx-4 sm:mx-0">
        {!isExternalEmbed ? (
          <DirectVideoPlayer
            src={normalizedVideoUrl}
            posterUrl={normalizedPosterUrl}
            orientation={videoOrientation}
            title={partTitle}
            initialSeconds={effectiveStartSeconds}
            durationFallback={durationSeconds}
            playbackRate={playbackRate}
            onPlaybackRateChange={handleRateChange}
            onPlayStateChange={(playing) => {
              setIsPlaying(playing);
              if (playing) {
                setHasActivatedVideo(true);
                onVideoStart?.(effectiveStartSeconds);
              }
            }}
            onTimeProgress={persistDirectProgress}
            onEnded={(total) => {
              const finalSec = total > 0 ? total : durationSeconds;
              if (courseSlug && partNumber) {
                saveLocalMediaResume(courseSlug, partNumber, 'video', finalSec, finalSec);
                saveLessonProgress(courseSlug, partNumber, finalSec, 100);
              }
              setSavedResumeSeconds(0);
              setIsPlaying(false);
            }}
            onTokenExpired={onTokenExpired}
            watermarkSlot={watermarkElement}
            completionSlot={completionElement}
            edgeToEdge
          />
        ) : (
          <div
            className={
              isPortrait
                ? 'w-full bg-black sm:rounded-2xl sm:border sm:border-border-subtle md:py-4 flex items-center justify-center'
                : 'w-full'
            }
          >
            <div
              data-orientation={videoOrientation}
              className={
                isPortrait
                  ? 'relative w-full aspect-[9/16] max-h-[82dvh] md:max-w-[390px] md:max-h-[80dvh] rounded-none md:rounded-2xl overflow-hidden bg-black md:border md:border-slate-800 md:shadow-2xl group'
                  : 'relative w-full aspect-video rounded-none sm:rounded-2xl overflow-hidden bg-black sm:border sm:border-slate-800 sm:shadow-2xl group'
              }
            >
            {watermarkElement}

            {hasActivatedVideo ? (
              <iframe
                src={parsedVideo.embedUrl}
                title={partTitle}
                className="relative z-10 w-full h-full border-0 touch-manipulation"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            ) : (
              <div
                className="absolute inset-0 z-15 w-full h-full bg-slate-900 flex items-center justify-center cursor-pointer select-none touch-manipulation"
                onClick={handleStartPlay}
              >
                {normalizedPosterUrl ? (
                  <AppImage
                    src={normalizedPosterUrl}
                    alt={partTitle}
                    className="absolute inset-0 w-full h-full object-contain bg-black"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-slate-900/80 to-slate-950" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />

                <button
                  type="button"
                  aria-label="Play video"
                  className="relative z-10 w-20 h-20 rounded-full bg-primary hover:bg-primary-hover text-white flex items-center justify-center shadow-xl transition-all transform group-hover:scale-105 active:scale-95 cursor-pointer"
                >
                  <Play className="w-9 h-9 fill-current ms-0.5" />
                </button>

                <div className="absolute bottom-4 inset-x-4 z-10 flex items-center justify-between text-xs text-white">
                  <span className="font-bold drop-shadow-md truncate max-w-[70%]">{partTitle}</span>
                  <bdi dir="ltr" className="px-2.5 py-1 rounded-md bg-black/80 font-mono text-xs tabular-nums">
                    {formatTimestamp(durationSeconds)}
                  </bdi>
                </div>

                {effectiveStartSeconds > 0 && (
                  <div className="absolute top-4 end-4 z-10 px-3 py-1 rounded-full bg-accent text-secondary text-xs font-black shadow-lg">
                    {locale === 'ar'
                      ? `الاستئناف من ${formatTimestamp(effectiveStartSeconds)}`
                      : `Resumes at ${formatTimestamp(effectiveStartSeconds)}`}
                  </div>
                )}
              </div>
            )}

            {completionElement}
          </div>
        </div>
        )}
      </div>

      {/* Video Playback Speed Controls Bar (1x, 1.25x, 1.5x, 2x) */}
      <div
        data-testid="video-speed-controls"
        className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-surface border border-border-subtle text-xs"
      >
        <span className="text-content-secondary font-semibold truncate me-2">
          {courseTitle}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-[11px] text-content-muted font-medium me-1">
            {isAr ? 'سرعة الفيديو:' : 'Video Speed:'}
          </span>
          {VIDEO_PLAYBACK_RATES.map((rate) => (
            <button
              key={rate}
              type="button"
              data-testid={`video-speed-btn-${rate}`}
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
    </div>
  );
}

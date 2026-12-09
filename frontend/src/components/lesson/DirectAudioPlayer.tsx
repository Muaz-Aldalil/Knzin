'use client';

/**
 * Purpose: Unified HTML5 draggable audio player with -10s/+10s skip, seekable progress scrubber,
 *          buffered range indicator, speed control, resume restoration, and anti-download protection.
 * Reused In: LessonAudioPdfStage.tsx (Lesson Player stage) and CoursePartList.tsx (Course Detail accordion).
 * Key Inputs: src, title, subtitle, initialSeconds, durationFallback, playbackRate, progress callbacks.
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useLocale } from 'next-intl';
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { formatTimestamp, normalizeDirectMediaUrl } from '@/lib/video';

const PLAYBACK_RATES = [1, 1.25, 1.5, 2] as const;

export interface DirectAudioPlayerProps {
  src: string;
  title?: string;
  subtitle?: string;
  initialSeconds?: number;
  durationFallback?: number;
  playbackRate?: number;
  onPlaybackRateChange?: (rate: number) => void;
  onTimeUpdate?: (currentSeconds: number, totalSeconds: number) => void;
  onPause?: (currentSeconds: number, totalSeconds: number) => void;
  onEnded?: (totalSeconds: number) => void;
  showInlineSpeed?: boolean;
  compact?: boolean;
  embedded?: boolean;
}

export function DirectAudioPlayer({
  src,
  title,
  subtitle,
  initialSeconds = 0,
  durationFallback = 0,
  playbackRate: externalRate,
  onPlaybackRateChange,
  onTimeUpdate,
  onPause,
  onEnded,
  showInlineSpeed = false,
  compact = false,
  embedded = false,
}: DirectAudioPlayerProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hasRestoredRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [currentTime, setCurrentTime] = useState(initialSeconds);
  const [duration, setDuration] = useState(durationFallback);
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [internalRate, setInternalRate] = useState(1);
  const [hasError, setHasError] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  const activeRate = externalRate ?? internalRate;
  const resolvedSrc = normalizeDirectMediaUrl(src);

  useEffect(() => {
    hasRestoredRef.current = false;
    setHasError(false);
    setIsPlaying(false);
    setCurrentTime(initialSeconds);
    setBufferedPercent(0);
  }, [resolvedSrc, initialSeconds]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = activeRate;
    }
  }, [activeRate, resolvedSrc]);

  const updateBuffered = useCallback(() => {
    const el = audioRef.current;
    if (!el || !Number.isFinite(el.duration) || el.duration <= 0 || el.buffered.length === 0) return;
    const end = el.buffered.end(el.buffered.length - 1);
    setBufferedPercent(Math.min(100, Math.round((end / el.duration) * 100)));
  }, []);

  const effectiveDuration = duration > 0 ? duration : durationFallback;
  const playedPercent = effectiveDuration > 0 ? Math.min(100, (currentTime / effectiveDuration) * 100) : 0;

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    setHasError(false);
    if (el.paused) {
      el.playbackRate = activeRate;
      void el.play().catch(() => {});
    } else {
      el.pause();
    }
  };

  const seekTo = (targetSeconds: number) => {
    const el = audioRef.current;
    if (!el) return;
    const total = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : effectiveDuration;
    const clamped = Math.max(0, Math.min(total > 0 ? total : targetSeconds, targetSeconds));
    el.currentTime = clamped;
    setCurrentTime(clamped);
    onTimeUpdate?.(Math.floor(clamped), Math.floor(total));
  };

  const skipBy = (delta: number) => {
    const el = audioRef.current;
    const base = el ? el.currentTime : currentTime;
    seekTo(base + delta);
  };

  const toggleMute = () => {
    const el = audioRef.current;
    if (!el) return;
    const nextMuted = !isMuted;
    el.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && volume === 0) {
      el.volume = 0.8;
      setVolume(0.8);
    }
  };

  const handleVolumeChange = (val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    setVolume(clamped);
    setIsMuted(clamped === 0);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
      audioRef.current.muted = clamped === 0;
    }
  };

  const cycleRate = () => {
    const idx = PLAYBACK_RATES.indexOf(activeRate as (typeof PLAYBACK_RATES)[number]);
    const next = PLAYBACK_RATES[(idx + 1) % PLAYBACK_RATES.length];
    setInternalRate(next);
    onPlaybackRateChange?.(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  };

  return (
    <div
      data-testid="direct-audio-player"
      data-protected-media="true"
      onContextMenu={(e) => e.preventDefault()}
      className={
        embedded
          ? 'space-y-2 select-none'
          : 'rounded-xl bg-surface-secondary border border-border-subtle p-3 space-y-2 select-none'
      }
    >
      <audio
        key={`${resolvedSrc}-${reloadNonce}`}
        ref={(node) => {
          audioRef.current = node;
          if (node) {
            (node as HTMLAudioElement & { disableRemotePlayback?: boolean }).disableRemotePlayback = true;
          }
        }}
        src={resolvedSrc}
        preload="metadata"
        controls={false}
        controlsList="nodownload noplaybackrate"
        onContextMenu={(e) => e.preventDefault()}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          el.playbackRate = activeRate;
          if (Number.isFinite(el.duration) && el.duration > 0) {
            setDuration(el.duration);
          }
          if (!hasRestoredRef.current && initialSeconds > 0) {
            const maxSeek =
              Number.isFinite(el.duration) && el.duration > 2
                ? Math.max(0, el.duration - 2)
                : initialSeconds;
            el.currentTime = Math.min(initialSeconds, maxSeek);
            setCurrentTime(el.currentTime);
            hasRestoredRef.current = true;
          }
          updateBuffered();
        }}
        onProgress={updateBuffered}
        onWaiting={() => setIsBuffering(true)}
        onPlaying={() => {
          setIsBuffering(false);
          setIsPlaying(true);
        }}
        onPlay={() => {
          if (audioRef.current) audioRef.current.playbackRate = activeRate;
          setIsPlaying(true);
        }}
        onPause={(e) => {
          setIsPlaying(false);
          const el = e.currentTarget;
          const total = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : effectiveDuration;
          onPause?.(Math.floor(el.currentTime || 0), Math.floor(total));
        }}
        onTimeUpdate={(e) => {
          if (isScrubbing) return;
          const el = e.currentTarget;
          setCurrentTime(el.currentTime || 0);
          updateBuffered();
          const total = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : effectiveDuration;
          onTimeUpdate?.(Math.floor(el.currentTime || 0), Math.floor(total));
        }}
        onEnded={(e) => {
          setIsPlaying(false);
          const el = e.currentTarget;
          const total =
            Number.isFinite(el.duration) && el.duration > 0
              ? Math.round(el.duration)
              : Math.round(effectiveDuration);
          onEnded?.(total);
        }}
        onError={() => {
          setIsBuffering(false);
          setIsPlaying(false);
          setHasError(true);
        }}
        className="hidden"
      />

      {hasError ? (
        <div className="flex items-center justify-between gap-3 py-1">
          <div className="flex items-center gap-2 text-xs text-amber-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'تعذّر تحميل الصوت مؤقتاً.' : 'Unable to load audio right now.'}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setHasError(false);
              setReloadNonce((n) => n + 1);
            }}
            className="min-h-10 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isAr ? 'إعادة المحاولة' : 'Retry'}</span>
          </button>
        </div>
      ) : (
        <>
          {/* Draggable Progress Scrubber (Universal Left -> Right timeline) */}
          <div dir="ltr" className="relative flex items-center h-8 w-full">
            <div className="relative w-full h-2 rounded-full bg-surface-secondary border border-border-subtle overflow-hidden">
              <div
                className="absolute inset-y-0 start-0 bg-content-muted/30 transition-[width] duration-150"
                style={{ width: `${bufferedPercent}%` }}
              />
              <div
                className="absolute inset-y-0 start-0 bg-primary"
                style={{ width: `${playedPercent}%` }}
              />
            </div>
            <div
              className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-primary ring-2 ring-white shadow-md pointer-events-none"
              style={{ insetInlineStart: `calc(${playedPercent}% - 8px)` }}
            />
            <input
              type="range"
              min={0}
              max={Math.max(effectiveDuration, 1)}
              step={0.1}
              value={Math.min(currentTime, Math.max(effectiveDuration, 1))}
              aria-label={isAr ? 'شريط التقدم الصوتي' : 'Audio seek progress'}
              data-testid="audio-progress-scrubber"
              onPointerDown={() => setIsScrubbing(true)}
              onPointerUp={() => setIsScrubbing(false)}
              onChange={(e) => seekTo(Number(e.target.value))}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer touch-manipulation"
            />
          </div>

          {/* Controls Row (Universal Left -> Right Media Transport Geometry) */}
          <div dir="ltr" className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={togglePlay}
                data-testid="audio-play-pause-btn"
                aria-label={isPlaying ? (isAr ? 'إيقاف مؤقت' : 'Pause') : isAr ? 'تشغيل' : 'Play'}
                className="min-h-11 min-w-11 flex items-center justify-center rounded-xl bg-primary hover:bg-primary-hover text-white transition-colors cursor-pointer touch-manipulation"
              >
                {isBuffering ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current translate-x-[1px]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => skipBy(-10)}
                data-testid="audio-skip-back-btn"
                aria-label={isAr ? 'ترجيع 10 ثوانٍ' : 'Rewind 10 seconds'}
                className="min-h-11 min-w-11 flex items-center justify-center gap-0.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-content-primary text-[11px] font-mono font-bold transition-colors cursor-pointer touch-manipulation"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <bdi dir="ltr">10</bdi>
              </button>

              <button
                type="button"
                onClick={() => skipBy(10)}
                data-testid="audio-skip-forward-btn"
                aria-label={isAr ? 'تقديم 10 ثوانٍ' : 'Forward 10 seconds'}
                className="min-h-11 min-w-11 flex items-center justify-center gap-0.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-content-primary text-[11px] font-mono font-bold transition-colors cursor-pointer touch-manipulation"
              >
                <RotateCw className="w-3.5 h-3.5 shrink-0" />
                <bdi dir="ltr">10</bdi>
              </button>

              <bdi
                dir="ltr"
                data-testid="audio-time-display"
                className="ms-1.5 text-xs font-mono font-bold tabular-nums whitespace-nowrap shrink-0 text-content-primary"
              >
                {formatTimestamp(currentTime)} / {formatTimestamp(effectiveDuration)}
              </bdi>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? (isAr ? 'إلغاء الكتم' : 'Unmute') : isAr ? 'كتم الصوت' : 'Mute'}
                className="min-h-11 min-w-11 flex items-center justify-center rounded-xl bg-surface-secondary border border-border-subtle text-content-secondary hover:text-content-primary transition-colors cursor-pointer touch-manipulation"
              >
                {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              {!compact && (
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  aria-label={isAr ? 'مستوى الصوت' : 'Volume'}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  className="hidden sm:block w-16 accent-primary cursor-pointer"
                />
              )}

              {showInlineSpeed && (
                <button
                  type="button"
                  onClick={cycleRate}
                  data-testid="audio-inline-speed-btn"
                  className="min-h-11 px-2.5 rounded-xl bg-surface-secondary border border-border-subtle font-mono text-xs font-bold tabular-nums whitespace-nowrap shrink-0 text-content-primary hover:border-primary cursor-pointer touch-manipulation"
                >
                  <bdi dir="ltr">{activeRate}x</bdi>
                </button>
              )}
            </div>
          </div>

          {(subtitle || title) && (
            <div className="flex items-center justify-between text-[11px] text-content-muted px-0.5 pt-0.5">
              <span className="truncate max-w-[70%]">{subtitle || title}</span>
              {effectiveDuration > 0 && (
                <bdi dir="ltr" className="font-mono tabular-nums">
                  {formatTimestamp(effectiveDuration)}
                </bdi>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

'use client';

/**
 * Purpose: YouTube-grade pointer-scrubbable bottom controls bar, center transport cluster, and poster overlay for DirectVideoPlayer.
 * Reused In: DirectVideoPlayer.tsx (Horizontal 16:9 and Vertical Reel 9:16 modes).
 * Key Inputs: playback state, 60fps progressFillRef/progressThumbRef, displaySeconds, duration, bufferedPercent, and interaction callbacks.
 */

import React, { useRef, useState } from 'react';
import {
  Play, Pause, RotateCcw, RotateCw, Volume2, VolumeX,
  Maximize2, Minimize2, Loader2, AlertCircle, RefreshCw,
} from 'lucide-react';
import { AppImage } from '@/components/ui/AppImage';
import { formatTimestamp } from '@/lib/video';

interface DirectVideoPosterOverlayProps {
  title: string;
  posterUrl: string;
  effectiveDuration: number;
  initialSeconds: number;
  isAr: boolean;
  onPlay: () => void;
}

export function DirectVideoPosterOverlay({
  title,
  posterUrl,
  effectiveDuration,
  initialSeconds,
  isAr,
  onPlay,
}: DirectVideoPosterOverlayProps) {
  return (
    <div
      data-testid="video-poster-overlay"
      onClick={onPlay}
      className="absolute inset-0 z-25 bg-black flex items-center justify-center cursor-pointer touch-manipulation"
    >
      {posterUrl ? (
        <AppImage
          src={posterUrl}
          alt={title}
          data-testid="video-poster-image"
          className="absolute inset-0 w-full h-full object-contain bg-black"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-t from-black via-slate-900/80 to-slate-950" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/30 pointer-events-none" />

      <button
        type="button"
        aria-label={isAr ? 'تشغيل الفيديو' : 'Play video'}
        className="relative z-10 w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-primary hover:bg-primary-hover text-white flex items-center justify-center shadow-2xl transition-transform group-hover:scale-105 active:scale-95 cursor-pointer"
      >
        <Play className="w-8 h-8 sm:w-9 sm:h-9 fill-current ms-0.5" />
      </button>

      <div className="absolute bottom-4 inset-x-4 z-10 flex items-center justify-between gap-2 text-xs text-white pointer-events-none">
        <span className="font-bold drop-shadow-md truncate max-w-[72%]">{title}</span>
        {effectiveDuration > 0 && (
          <bdi
            dir="ltr"
            className="px-2 py-0.5 rounded-md bg-black/80 font-mono text-xs tabular-nums shrink-0"
          >
            {formatTimestamp(effectiveDuration)}
          </bdi>
        )}
      </div>

      {initialSeconds > 0 && (
        <div className="absolute top-4 end-4 z-10 px-3 py-1 rounded-full bg-accent text-secondary text-xs font-extrabold shadow-lg pointer-events-none">
          {isAr
            ? `الاستئناف من ${formatTimestamp(initialSeconds)}`
            : `Resumes at ${formatTimestamp(initialSeconds)}`}
        </div>
      )}
    </div>
  );
}

export function DirectVideoStatusOverlays({
  isAr,
  isBuffering,
  hasActivated,
  hasError,
  controlsVisible,
  isPlaying,
  skipFeedback,
  actionFeedback,
  onRetry,
}: {
  isAr: boolean;
  isBuffering: boolean;
  hasActivated: boolean;
  hasError: boolean;
  controlsVisible?: boolean;
  isPlaying?: boolean;
  skipFeedback: '-10s' | '+10s' | null;
  actionFeedback?: 'play' | 'pause' | null;
  onRetry: () => void;
}) {
  const showControlsOverlay = Boolean(controlsVisible || !isPlaying);
  return (
    <>
      {isBuffering && hasActivated && !hasError && !showControlsOverlay && (
        <div className="absolute inset-0 z-25 flex items-center justify-center pointer-events-none">
          <div className="p-3 rounded-full bg-black/70 text-white">
            <Loader2 className="w-7 h-7 animate-spin text-primary" />
          </div>
        </div>
      )}

      {actionFeedback && hasActivated && !hasError && !showControlsOverlay && (
        <div className="absolute inset-0 z-25 flex items-center justify-center pointer-events-none animate-in fade-in zoom-in-95 duration-150">
          <div className="w-14 h-14 rounded-full bg-black/65 backdrop-blur-xs ring-1 ring-white/20 text-white flex items-center justify-center shadow-lg">
            {actionFeedback === 'play' ? (
              <Play className="w-6 h-6 fill-current translate-x-[1px]" />
            ) : (
              <Pause className="w-6 h-6 fill-current" />
            )}
          </div>
        </div>
      )}

      {skipFeedback && (
        <div className="absolute top-4 inset-x-0 z-35 flex items-center justify-center pointer-events-none">
          <bdi
            dir="ltr"
            className="px-4 py-1.5 rounded-full bg-black/80 text-white font-mono text-sm font-extrabold tabular-nums shadow-lg ring-1 ring-white/15"
          >
            {skipFeedback}
          </bdi>
        </div>
      )}

      {hasError && (
        <div className="absolute inset-0 z-30 bg-black/90 flex flex-col items-center justify-center p-6 text-center gap-3">
          <AlertCircle className="w-9 h-9 text-amber-400" />
          <p className="text-xs sm:text-sm font-bold text-white max-w-xs">
            {isAr
              ? 'تعذّر تحميل بث الفيديو مؤقتاً. اضغط لإعادة المحاولة.'
              : 'Unable to load the video stream right now. Tap to retry.'}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{isAr ? 'إعادة المحاولة' : 'Retry Video'}</span>
          </button>
        </div>
      )}
    </>
  );
}

interface DirectVideoControlsProps {
  isAr: boolean;
  isPlaying: boolean;
  isBuffering?: boolean;
  controlsVisible: boolean;
  displaySeconds: number;
  effectiveDuration: number;
  bufferedPercent: number;
  initialPlayedRatio: number;
  progressFillRef: React.RefObject<HTMLDivElement | null>;
  progressThumbRef: React.RefObject<HTMLDivElement | null>;
  volume: number;
  isMuted: boolean;
  activeRate: number;
  isFullscreen: boolean;
  compact: boolean;
  isPortrait: boolean;
  onScrubStart: () => void;
  onScrubPreview: (seconds: number) => void;
  onScrubEnd: (finalSeconds: number) => void;
  onTogglePlay: () => void;
  onSkipBy: (delta: number) => void;
  onToggleMute: () => void;
  onVolumeChange: (val: number) => void;
  onRateCycle: () => void;
  onToggleFullscreen: () => void;
  onControlsMouseEnter: () => void;
  onControlsMouseLeave: () => void;
}

export function DirectVideoControls(props: DirectVideoControlsProps) {
  const {
    isAr, isPlaying, isBuffering = false, controlsVisible, displaySeconds, effectiveDuration,
    bufferedPercent, initialPlayedRatio, progressFillRef, progressThumbRef, volume, isMuted,
    activeRate, isFullscreen, compact, isPortrait, onScrubStart, onScrubPreview, onScrubEnd,
    onTogglePlay, onSkipBy, onToggleMute, onVolumeChange, onRateCycle, onToggleFullscreen,
    onControlsMouseEnter, onControlsMouseLeave,
  } = props;
  const showControls = controlsVisible || !isPlaying;
  const trackRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hoverPreview, setHoverPreview] = useState<{ percent: number; seconds: number } | null>(null);

  const computeRatioFromClientX = (clientX: number): number => {
    const track = trackRef.current;
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const el = trackRef.current;
    if (!el || effectiveDuration <= 0) return;
    try {
      el.setPointerCapture(e.pointerId);
    } catch {}
    activePointerIdRef.current = e.pointerId;
    setIsDragging(true);
    onScrubStart();
    const ratio = computeRatioFromClientX(e.clientX);
    const targetSec = ratio * effectiveDuration;
    setHoverPreview({ percent: ratio * 100, seconds: targetSec });
    onScrubPreview(targetSec);
  };

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (effectiveDuration <= 0) return;
    const ratio = computeRatioFromClientX(e.clientX);
    const targetSec = ratio * effectiveDuration;
    setHoverPreview({ percent: ratio * 100, seconds: targetSec });
    if (activePointerIdRef.current === e.pointerId) {
      e.stopPropagation();
      onScrubPreview(targetSec);
    }
  };

  const finishScrub = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    activePointerIdRef.current = null;
    try {
      trackRef.current?.releasePointerCapture(e.pointerId);
    } catch {}
    const ratio = computeRatioFromClientX(e.clientX);
    const targetSec = ratio * effectiveDuration;
    setIsDragging(false);
    setHoverPreview(null);
    onScrubEnd(targetSec);
  };

  const handleSliderKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (effectiveDuration <= 0) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); onSkipBy(-5); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); onSkipBy(5); }
    else if (e.key === 'Home') { e.preventDefault(); e.stopPropagation(); onScrubEnd(0); }
    else if (e.key === 'End') { e.preventDefault(); e.stopPropagation(); onScrubEnd(effectiveDuration); }
  };

  const shownSeconds = isDragging && hoverPreview ? hoverPreview.seconds : displaySeconds;

  return (
    <div
      data-testid="direct-video-controls"
      dir="ltr"
      className={`absolute inset-0 z-30 flex flex-col justify-between pointer-events-none transition-opacity duration-200 ${
        showControls ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Center Transport Cluster (Rewind 10s / Play-Pause / Forward 10s) — fades out cleanly after 2s */}
      <div className="flex-1 flex items-center justify-center px-3 pt-4">
        <div
          data-testid="video-center-transport"
          onClick={(e) => e.stopPropagation()}
          className={`flex items-center justify-center gap-5 sm:gap-8 transition-transform duration-200 ${
            showControls ? 'pointer-events-auto scale-100' : 'pointer-events-none scale-95'
          }`}
        >
          <button
            type="button"
            tabIndex={showControls ? 0 : -1}
            onClick={() => onSkipBy(-10)}
            data-testid="video-skip-back-btn"
            aria-label={isAr ? 'ترجيع 10 ثوانٍ' : 'Rewind 10 seconds'}
            className="min-h-11 min-w-11 h-11 w-11 sm:h-12 sm:w-12 rounded-full bg-black/60 hover:bg-black/80 active:scale-95 backdrop-blur-xs ring-1 ring-white/15 text-white flex items-center justify-center gap-0.5 transition-all cursor-pointer touch-manipulation"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <bdi dir="ltr" className="text-[11px] font-mono font-bold tabular-nums">
              10
            </bdi>
          </button>

          <button
            type="button"
            tabIndex={showControls ? 0 : -1}
            onClick={onTogglePlay}
            data-testid="video-play-pause-btn"
            aria-label={isPlaying ? (isAr ? 'إيقاف مؤقت' : 'Pause') : isAr ? 'تشغيل' : 'Play'}
            className="min-h-14 min-w-14 h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-black/70 hover:bg-primary/90 active:scale-95 backdrop-blur-xs ring-1 ring-white/20 text-white flex items-center justify-center shadow-xl transition-all cursor-pointer touch-manipulation"
          >
            {isBuffering ? (
              <Loader2 className="w-6 h-6 sm:w-7 sm:h-7 animate-spin text-primary" />
            ) : isPlaying ? (
              <Pause className="w-6 h-6 sm:w-7 sm:h-7 fill-current" />
            ) : (
              <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-current translate-x-[1px]" />
            )}
          </button>

          <button
            type="button"
            tabIndex={showControls ? 0 : -1}
            onClick={() => onSkipBy(10)}
            data-testid="video-skip-forward-btn"
            aria-label={isAr ? 'تقديم 10 ثوانٍ' : 'Forward 10 seconds'}
            className="min-h-11 min-w-11 h-11 w-11 sm:h-12 sm:w-12 rounded-full bg-black/60 hover:bg-black/80 active:scale-95 backdrop-blur-xs ring-1 ring-white/15 text-white flex items-center justify-center gap-0.5 transition-all cursor-pointer touch-manipulation"
          >
            <RotateCw className="w-4 h-4 shrink-0" />
            <bdi dir="ltr" className="text-[11px] font-mono font-bold tabular-nums">
              10
            </bdi>
          </button>
        </div>
      </div>

      {/* Bottom Utility Bar: 60fps Smooth Pointer Scrubber + Single-Line Time / Volume / Speed / Fullscreen */}
      <div
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={onControlsMouseEnter}
        onMouseLeave={onControlsMouseLeave}
        className={`w-full bg-gradient-to-t from-black/95 via-black/75 to-transparent pt-5 pb-1.5 px-3 sm:px-4 ${
          showControls ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        {/* 60fps GPU-Composited Pointer Scrubber (Universal Left -> Right timeline) */}
        <div
          ref={trackRef}
          dir="ltr"
          role="slider"
          tabIndex={showControls ? 0 : -1}
          aria-label={isAr ? 'شريط التقدم' : 'Seek progress'}
          aria-valuemin={0}
          aria-valuemax={Math.max(Math.floor(effectiveDuration), 0)}
          aria-valuenow={Math.floor(shownSeconds)}
          aria-valuetext={formatTimestamp(shownSeconds)}
          data-testid="video-progress-scrubber"
          onPointerDown={handleTrackPointerDown}
          onPointerMove={handleTrackPointerMove}
          onPointerUp={finishScrub}
          onPointerCancel={finishScrub}
          onPointerLeave={() => {
            if (!isDragging) setHoverPreview(null);
          }}
          onKeyDown={handleSliderKeyDown}
          className="group/scrubber relative flex items-center h-7 w-full cursor-pointer touch-none select-none focus:outline-hidden"
        >
          {/* Floating Timestamp Preview Pill on Hover / Drag */}
          {hoverPreview && effectiveDuration > 0 && (
            <div
              className="absolute -top-7 -translate-x-1/2 px-2 py-0.5 rounded-md bg-black/90 ring-1 ring-white/15 text-white font-mono text-[11px] font-bold tabular-nums pointer-events-none shadow-md"
              style={{ insetInlineStart: `${Math.max(6, Math.min(94, hoverPreview.percent))}%` }}
            >
              {formatTimestamp(hoverPreview.seconds)}
            </div>
          )}

          {/* Track Rail */}
          <div
            className={`relative w-full rounded-full bg-white/25 overflow-hidden transition-[height] duration-150 ${
              isDragging ? 'h-2' : 'h-1.5 group-hover/scrubber:h-2'
            }`}
          >
            <div
              className="absolute inset-y-0 start-0 bg-white/40 transition-[width] duration-150"
              style={{ width: `${bufferedPercent}%` }}
            />
            <div
              ref={progressFillRef}
              className="absolute inset-0 bg-primary will-change-transform"
              style={{ transformOrigin: 'left center', transform: `scaleX(${initialPlayedRatio})` }}
            />
          </div>

          {/* Smooth 60fps Scrubber Thumb */}
          <div
            ref={progressThumbRef}
            className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full bg-primary ring-2 ring-white shadow-md pointer-events-none transition-[width,height] duration-150 ${
              isDragging ? 'w-4 h-4' : 'w-3.5 h-3.5 group-hover/scrubber:w-4 group-hover/scrubber:h-4'
            }`}
            style={{ insetInlineStart: `${initialPlayedRatio * 100}%` }}
          />
        </div>

        {/* Clean Single-Line Utility Row */}
        <div className="flex items-center justify-between gap-2 text-white">
          <bdi
            dir="ltr"
            data-testid="video-time-display"
            className="text-xs font-mono font-semibold tabular-nums whitespace-nowrap shrink-0 text-white/95"
          >
            {formatTimestamp(shownSeconds)} / {formatTimestamp(effectiveDuration)}
          </bdi>

          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            <div className="flex items-center gap-1">
              <button
                type="button"
                tabIndex={showControls ? 0 : -1}
                onClick={onToggleMute}
                aria-label={isMuted ? (isAr ? 'إلغاء كتم الصوت' : 'Unmute') : isAr ? 'كتم الصوت' : 'Mute'}
                className="min-h-11 min-w-11 flex items-center justify-center rounded-xl hover:bg-white/15 transition-colors cursor-pointer touch-manipulation"
              >
                {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              {!compact && !isPortrait && (
                <input
                  type="range"
                  tabIndex={showControls ? 0 : -1}
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  aria-label={isAr ? 'مستوى الصوت' : 'Volume'}
                  onChange={(e) => onVolumeChange(Number(e.target.value))}
                  className="hidden sm:block w-16 accent-primary cursor-pointer"
                />
              )}
            </div>

            <button
              type="button"
              tabIndex={showControls ? 0 : -1}
              onClick={onRateCycle}
              data-testid="video-inline-speed-btn"
              aria-label={isAr ? 'سرعة التشغيل' : 'Playback speed'}
              className="min-h-11 min-w-11 px-2 flex items-center justify-center rounded-xl hover:bg-white/15 font-mono text-xs font-bold tabular-nums whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
            >
              <bdi dir="ltr">{activeRate}x</bdi>
            </button>

            <button
              type="button"
              tabIndex={showControls ? 0 : -1}
              onClick={onToggleFullscreen}
              data-testid="video-fullscreen-btn"
              aria-label={isFullscreen ? (isAr ? 'إنهاء ملء الشاشة' : 'Exit fullscreen') : isAr ? 'ملء الشاشة' : 'Fullscreen'}
              className="min-h-11 min-w-11 flex items-center justify-center rounded-xl hover:bg-white/15 transition-colors cursor-pointer touch-manipulation"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

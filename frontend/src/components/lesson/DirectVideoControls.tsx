'use client';

/**
 * Purpose: Seekable bottom controls bar and pre-play poster overlay for DirectVideoPlayer.
 * Reused In: DirectVideoPlayer.tsx (Horizontal 16:9 and Vertical Reel 9:16 modes).
 * Key Inputs: playback state, currentTime/duration, bufferedPercent, callbacks for seek/skip/volume/speed/fullscreen.
 */

import React from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Loader2,
  AlertCircle,
  RefreshCw,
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
  skipFeedback,
  onRetry,
}: {
  isAr: boolean;
  isBuffering: boolean;
  hasActivated: boolean;
  hasError: boolean;
  skipFeedback: '-10s' | '+10s' | null;
  onRetry: () => void;
}) {
  return (
    <>
      {isBuffering && hasActivated && !hasError && (
        <div className="absolute inset-0 z-25 flex items-center justify-center pointer-events-none">
          <div className="p-3 rounded-full bg-black/70 text-white">
            <Loader2 className="w-7 h-7 animate-spin text-primary" />
          </div>
        </div>
      )}

      {skipFeedback && (
        <div className="absolute inset-0 z-25 flex items-center justify-center pointer-events-none">
          <bdi
            dir="ltr"
            className="px-4 py-2 rounded-full bg-black/80 text-white font-mono text-sm font-extrabold tabular-nums shadow-lg"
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
  controlsVisible: boolean;
  currentTime: number;
  effectiveDuration: number;
  bufferedPercent: number;
  playedPercent: number;
  volume: number;
  isMuted: boolean;
  activeRate: number;
  isFullscreen: boolean;
  compact: boolean;
  isPortrait: boolean;
  onScrubStart: () => void;
  onScrubEnd: () => void;
  onSeekTo: (seconds: number) => void;
  onTogglePlay: () => void;
  onSkipBy: (delta: number) => void;
  onToggleMute: () => void;
  onVolumeChange: (val: number) => void;
  onRateCycle: () => void;
  onToggleFullscreen: () => void;
}

export function DirectVideoControls({
  isAr,
  isPlaying,
  controlsVisible,
  currentTime,
  effectiveDuration,
  bufferedPercent,
  playedPercent,
  volume,
  isMuted,
  activeRate,
  isFullscreen,
  compact,
  isPortrait,
  onScrubStart,
  onScrubEnd,
  onSeekTo,
  onTogglePlay,
  onSkipBy,
  onToggleMute,
  onVolumeChange,
  onRateCycle,
  onToggleFullscreen,
}: DirectVideoControlsProps) {
  return (
    <div
      data-testid="direct-video-controls"
      onClick={(e) => e.stopPropagation()}
      className={`absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/95 via-black/75 to-transparent pt-8 pb-2.5 px-3 sm:px-4 transition-opacity duration-200 ${
        controlsVisible || !isPlaying ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
    >
      {/* Draggable Progress Scrubber (Universal Left -> Right timeline) */}
      <div dir="ltr" className="relative flex items-center h-9 w-full">
        <div className="relative w-full h-1.5 rounded-full bg-white/25 overflow-hidden">
          <div
            className="absolute inset-y-0 left-0 bg-white/35 transition-[width] duration-150"
            style={{ width: `${bufferedPercent}%` }}
          />
          <div
            className="absolute inset-y-0 left-0 bg-primary"
            style={{ width: `${playedPercent}%` }}
          />
        </div>
        <div
          className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-primary ring-2 ring-white shadow-md pointer-events-none"
          style={{ left: `calc(${playedPercent}% - 7px)` }}
        />
        <input
          type="range"
          min={0}
          max={Math.max(effectiveDuration, 1)}
          step={0.1}
          value={Math.min(currentTime, Math.max(effectiveDuration, 1))}
          aria-label={isAr ? 'شريط التقدم' : 'Seek progress'}
          data-testid="video-progress-scrubber"
          onPointerDown={onScrubStart}
          onPointerUp={onScrubEnd}
          onChange={(e) => onSeekTo(Number(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer touch-manipulation"
        />
      </div>

      {/* Control Buttons Row */}
      <div className="flex items-center justify-between gap-1.5 text-white">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onTogglePlay}
            data-testid="video-play-pause-btn"
            aria-label={isPlaying ? (isAr ? 'إيقاف مؤقت' : 'Pause') : (isAr ? 'تشغيل' : 'Play')}
            className="min-h-11 min-w-11 flex items-center justify-center rounded-xl hover:bg-white/15 transition-colors cursor-pointer"
          >
            {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
          </button>

          <button
            type="button"
            onClick={() => onSkipBy(-10)}
            data-testid="video-skip-back-btn"
            aria-label={isAr ? 'ترجيع 10 ثوانٍ' : 'Rewind 10 seconds'}
            className="min-h-11 min-w-11 flex items-center justify-center gap-0.5 rounded-xl hover:bg-white/15 transition-colors cursor-pointer text-[11px] font-mono font-bold"
          >
            <RotateCcw className="w-4 h-4" />
            <bdi dir="ltr">10</bdi>
          </button>

          <button
            type="button"
            onClick={() => onSkipBy(10)}
            data-testid="video-skip-forward-btn"
            aria-label={isAr ? 'تقديم 10 ثوانٍ' : 'Forward 10 seconds'}
            className="min-h-11 min-w-11 flex items-center justify-center gap-0.5 rounded-xl hover:bg-white/15 transition-colors cursor-pointer text-[11px] font-mono font-bold"
          >
            <RotateCw className="w-4 h-4" />
            <bdi dir="ltr">10</bdi>
          </button>

          <bdi
            dir="ltr"
            data-testid="video-time-display"
            className="ms-1 text-[11px] sm:text-xs font-mono font-semibold tabular-nums text-white/90"
          >
            {formatTimestamp(currentTime)} / {formatTimestamp(effectiveDuration)}
          </bdi>
        </div>

        <div className="flex items-center gap-1">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? (isAr ? 'إلغاء كتم الصوت' : 'Unmute') : (isAr ? 'كتم الصوت' : 'Mute')}
              className="min-h-11 min-w-11 flex items-center justify-center rounded-xl hover:bg-white/15 transition-colors cursor-pointer"
            >
              {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            {!compact && !isPortrait && (
              <input
                type="range"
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
            onClick={onRateCycle}
            data-testid="video-inline-speed-btn"
            aria-label={isAr ? 'سرعة التشغيل' : 'Playback speed'}
            className="min-h-11 px-2.5 flex items-center justify-center rounded-xl hover:bg-white/15 font-mono text-xs font-bold tabular-nums cursor-pointer"
          >
            <bdi dir="ltr">{activeRate}x</bdi>
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            data-testid="video-fullscreen-btn"
            aria-label={isFullscreen ? (isAr ? 'إنهاء ملء الشاشة' : 'Exit fullscreen') : (isAr ? 'ملء الشاشة' : 'Fullscreen')}
            className="min-h-11 min-w-11 flex items-center justify-center rounded-xl hover:bg-white/15 transition-colors cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}

'use client';

/**
 * Purpose: Unified HTML5 direct video player for local uploaded videos supporting Horizontal (16:9) & Vertical Reel (9:16),
 *          custom seekable controls (-10s/+10s, draggable scrubber, volume, speed, fullscreen portal fallback), and poster frames.
 * Reused In: LessonVideoPlayer.tsx (Lesson Player stage) and CoursePartList.tsx (Course Detail inline accordion).
 * Key Inputs: src, posterUrl, orientation ('landscape' | 'portrait'), title, initialSeconds, playbackRate, watermark/completion slots.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from 'next-intl';
import { normalizeDirectMediaUrl } from '@/lib/video';
import { DirectVideoControls, DirectVideoPosterOverlay, DirectVideoStatusOverlays } from './DirectVideoControls';
import type { VideoOrientation } from '@/types/course-sections';

export { normalizeDirectMediaUrl };

const PLAYBACK_RATES = [1, 1.25, 1.5, 2] as const;

export interface DirectVideoPlayerProps {
  src: string;
  posterUrl?: string | null;
  orientation?: VideoOrientation;
  title: string;
  initialSeconds?: number;
  durationFallback?: number;
  playbackRate?: number;
  onPlaybackRateChange?: (rate: number) => void;
  onPlayStateChange?: (playing: boolean) => void;
  onTimeProgress?: (currentSeconds: number, totalSeconds: number, forceSync: boolean) => void;
  onEnded?: (totalSeconds: number) => void;
  onTokenExpired?: () => void;
  watermarkSlot?: React.ReactNode;
  completionSlot?: React.ReactNode;
  compact?: boolean;
  edgeToEdge?: boolean;
  flush?: boolean;
}

export function DirectVideoPlayer({
  src,
  posterUrl,
  orientation = 'landscape',
  title,
  initialSeconds = 0,
  durationFallback = 0,
  playbackRate: externalRate,
  onPlaybackRateChange,
  onPlayStateChange,
  onTimeProgress,
  onEnded,
  onTokenExpired,
  watermarkSlot,
  completionSlot,
  compact = false,
  edgeToEdge = false,
  flush = false,
}: DirectVideoPlayerProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';

  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTapRef = useRef<{ time: number; side: 'left' | 'right' } | null>(null);
  const hasRestoredRef = useRef(false);
  const retriedAuthRef = useRef(false);
  const portalResumeRef = useRef<{ time: number; wasPlaying: boolean } | null>(null);

  const [detectedPortrait, setDetectedPortrait] = useState(false);
  const [hasActivated, setHasActivated] = useState(initialSeconds > 0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [currentTime, setCurrentTime] = useState(initialSeconds);
  const [duration, setDuration] = useState(durationFallback);
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [internalRate, setInternalRate] = useState(1);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isPortalFullscreen, setIsPortalFullscreen] = useState(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [skipFeedback, setSkipFeedback] = useState<'-10s' | '+10s' | null>(null);
  const [hasError, setHasError] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  const isPortrait = orientation === 'portrait' || detectedPortrait;
  const effectiveOrientation: VideoOrientation = isPortrait ? 'portrait' : 'landscape';
  const activeRate = externalRate ?? internalRate;
  const isFullscreen = isNativeFullscreen || isPortalFullscreen;
  const resolvedSrc = normalizeDirectMediaUrl(src);
  const resolvedPoster = normalizeDirectMediaUrl(posterUrl);

  const scheduleControlsHide = useCallback(() => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    setControlsVisible(true);
    if (isPlaying && !isScrubbing) {
      hideTimerRef.current = setTimeout(() => setControlsVisible(false), 3000);
    }
  }, [isPlaying, isScrubbing]);

  useEffect(() => {
    hasRestoredRef.current = false;
    retriedAuthRef.current = false;
    setDetectedPortrait(false);
    setHasError(false);
    setCurrentTime(initialSeconds);
    setHasActivated(initialSeconds > 0);
    setIsPlaying(false);
  }, [resolvedSrc, initialSeconds]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = activeRate;
  }, [activeRate, resolvedSrc]);

  useEffect(() => {
    if (isPlaying && !isScrubbing) scheduleControlsHide();
    else {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      setControlsVisible(true);
    }
    return () => { if (hideTimerRef.current) clearTimeout(hideTimerRef.current); };
  }, [isPlaying, isScrubbing, scheduleControlsHide]);

  useEffect(() => {
    const onFsChange = () => setIsNativeFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (!isPortalFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsPortalFullscreen(false); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prevOverflow; window.removeEventListener('keydown', onKey); };
  }, [isPortalFullscreen]);

  const togglePlay = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    setHasActivated(true);
    setHasError(false);
    if (el.paused) {
      el.playbackRate = activeRate;
      void el.play().catch(() => {});
    } else {
      el.pause();
    }
    scheduleControlsHide();
  }, [activeRate, scheduleControlsHide]);

  const seekTo = useCallback(
    (targetSeconds: number) => {
      const el = videoRef.current;
      if (!el) return;
      const total = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : duration;
      const clamped = Math.max(0, Math.min(total > 0 ? total : targetSeconds, targetSeconds));
      el.currentTime = clamped;
      setCurrentTime(clamped);
      onTimeProgress?.(Math.floor(clamped), Math.floor(total), true);
      scheduleControlsHide();
    },
    [duration, onTimeProgress, scheduleControlsHide]
  );

  const skipBy = useCallback(
    (delta: number) => {
      const el = videoRef.current;
      const base = el ? el.currentTime : currentTime;
      seekTo(base + delta);
      setSkipFeedback(delta > 0 ? '+10s' : '-10s');
      setTimeout(() => setSkipFeedback(null), 650);
    },
    [currentTime, seekTo]
  );

  const handleRateCycle = () => {
    const idx = PLAYBACK_RATES.indexOf(activeRate as (typeof PLAYBACK_RATES)[number]);
    const next = PLAYBACK_RATES[(idx + 1) % PLAYBACK_RATES.length];
    setInternalRate(next);
    onPlaybackRateChange?.(next);
    if (videoRef.current) videoRef.current.playbackRate = next;
    scheduleControlsHide();
  };

  const toggleMute = () => {
    const el = videoRef.current;
    if (!el) return;
    const nextMuted = !isMuted;
    el.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && volume === 0) {
      el.volume = 0.8;
      setVolume(0.8);
    }
    scheduleControlsHide();
  };

  const handleVolumeChange = (val: number) => {
    const el = videoRef.current;
    const clamped = Math.max(0, Math.min(1, val));
    setVolume(clamped);
    setIsMuted(clamped === 0);
    if (el) {
      el.volume = clamped;
      el.muted = clamped === 0;
    }
  };

  const toggleFullscreen = async () => {
    const el = videoRef.current;
    if (isPortalFullscreen) {
      if (el) portalResumeRef.current = { time: el.currentTime || 0, wasPlaying: !el.paused };
      setIsPortalFullscreen(false);
      return;
    }
    if (document.fullscreenElement) {
      try { await document.exitFullscreen(); } catch {}
      return;
    }
    const container = containerRef.current;
    if (container && typeof container.requestFullscreen === 'function' && !isPortrait) {
      try { await container.requestFullscreen(); return; } catch {}
    }
    if (el) portalResumeRef.current = { time: el.currentTime || 0, wasPlaying: !el.paused };
    setIsPortalFullscreen(true);
  };

  const handleStageTap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!hasActivated) { togglePlay(); return; }
    const rect = e.currentTarget.getBoundingClientRect();
    const ratioX = (e.clientX - rect.left) / Math.max(1, rect.width);
    const now = Date.now();
    if (ratioX < 0.3 || ratioX > 0.7) {
      const side: 'left' | 'right' = ratioX < 0.3 ? 'left' : 'right';
      if (lastTapRef.current && lastTapRef.current.side === side && now - lastTapRef.current.time < 300) {
        lastTapRef.current = null;
        skipBy(side === 'left' ? -10 : 10);
        return;
      }
      lastTapRef.current = { time: now, side };
    }
    if (isPlaying) {
      if (controlsVisible) {
        if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
        setControlsVisible(false);
      } else {
        scheduleControlsHide();
      }
      return;
    }
    togglePlay();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const key = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && ['s', 'p', 'u'].includes(key)) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (key === ' ' || key === 'k') { e.preventDefault(); togglePlay(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); skipBy(-10); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); skipBy(10); }
    else if (key === 'm') { e.preventDefault(); toggleMute(); }
    else if (key === 'f') { e.preventDefault(); void toggleFullscreen(); }
  };

  const updateBuffered = () => {
    const el = videoRef.current;
    if (!el || !Number.isFinite(el.duration) || el.duration <= 0 || el.buffered.length === 0) return;
    const end = el.buffered.end(el.buffered.length - 1);
    setBufferedPercent(Math.min(100, Math.round((end / el.duration) * 100)));
  };

  const effectiveDuration = duration > 0 ? duration : durationFallback;
  const playedPercent = effectiveDuration > 0 ? Math.min(100, (currentTime / effectiveDuration) * 100) : 0;

  const viewportFrameClasses = isPortalFullscreen
    ? 'relative w-full h-full flex items-center justify-center bg-black'
    : isPortrait
      ? flush || edgeToEdge
        ? 'relative w-full aspect-[9/16] max-h-[82dvh] md:max-w-[390px] md:max-h-[80dvh] rounded-none md:rounded-xl overflow-hidden bg-black'
        : 'relative w-full aspect-[9/16] max-h-[85dvh] md:max-w-[390px] md:max-h-[80dvh] rounded-2xl overflow-hidden bg-black shadow-2xl'
      : flush
        ? 'relative w-full aspect-video rounded-none overflow-hidden bg-black'
        : edgeToEdge
          ? 'relative w-full aspect-video rounded-none sm:rounded-2xl overflow-hidden bg-black sm:border sm:border-border-subtle sm:shadow-xl'
          : 'relative w-full aspect-video rounded-2xl overflow-hidden bg-black border border-border-subtle shadow-2xl';

  const playerCore = (
    <div
      ref={containerRef}
      tabIndex={0}
      role="region"
      aria-label={title}
      data-testid="direct-video-player"
      data-protected-media="true"
      data-orientation={effectiveOrientation}
      onKeyDown={handleKeyDown}
      onMouseMove={scheduleControlsHide}
      onContextMenu={(e) => e.preventDefault()}
      className={`${viewportFrameClasses} group select-none focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary`}
    >
      {/* Watermark Overlay (z-20 pointer-events-none) */}
      {watermarkSlot}

      {/* Native HTML5 Video Element (Custom Chrome; Zero Download) */}
      <video
        key={`${resolvedSrc}-${reloadNonce}`}
        ref={videoRef}
        src={resolvedSrc}
        poster={resolvedPoster || undefined}
        playsInline
        preload="metadata"
        controls={false}
        controlsList="nodownload"
        disablePictureInPicture
        disableRemotePlayback
        onContextMenu={(e) => e.preventDefault()}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          el.playbackRate = activeRate;
          if (el.videoWidth > 0 && el.videoHeight > 0) setDetectedPortrait(el.videoHeight > el.videoWidth * 1.15);
          if (Number.isFinite(el.duration) && el.duration > 0) setDuration(el.duration);
          if (portalResumeRef.current) {
            const { time, wasPlaying } = portalResumeRef.current;
            portalResumeRef.current = null;
            el.currentTime = time;
            setCurrentTime(time);
            if (wasPlaying) void el.play().catch(() => {});
          } else if (!hasRestoredRef.current && initialSeconds > 0) {
            const maxSeek = Number.isFinite(el.duration) && el.duration > 2 ? Math.max(0, el.duration - 2) : initialSeconds;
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
          onPlayStateChange?.(true);
        }}
        onPlay={() => {
          setHasActivated(true);
          setIsPlaying(true);
          onPlayStateChange?.(true);
        }}
        onPause={() => {
          setIsPlaying(false);
          onPlayStateChange?.(false);
          if (videoRef.current) {
            const total = Number.isFinite(videoRef.current.duration) ? videoRef.current.duration : effectiveDuration;
            onTimeProgress?.(Math.floor(videoRef.current.currentTime || 0), Math.floor(total), true);
          }
        }}
        onTimeUpdate={(e) => {
          if (isScrubbing) return;
          const el = e.currentTarget;
          setCurrentTime(el.currentTime || 0);
          updateBuffered();
          const total = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : effectiveDuration;
          onTimeProgress?.(Math.floor(el.currentTime || 0), Math.floor(total), false);
        }}
        onEnded={(e) => {
          const total =
            Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0
              ? Math.floor(e.currentTarget.duration)
              : Math.floor(effectiveDuration);
          setIsPlaying(false);
          onPlayStateChange?.(false);
          onEnded?.(total);
        }}
        onError={() => {
          setIsBuffering(false);
          setIsPlaying(false);
          if (!retriedAuthRef.current && onTokenExpired) {
            retriedAuthRef.current = true;
            onTokenExpired();
            return;
          }
          setHasError(true);
        }}
        className="relative z-10 w-full h-full object-contain bg-black touch-manipulation"
      />

      {/* Interactive Tap Area (Play/Pause & Double-Tap Skip) */}
      <div
        onClick={handleStageTap}
        className="absolute inset-0 z-15 cursor-pointer"
        aria-hidden="true"
      />

      {/* Pre-Play Poster Frame Overlay */}
      {!hasActivated && !hasError && (
        <DirectVideoPosterOverlay
          title={title}
          posterUrl={resolvedPoster}
          effectiveDuration={effectiveDuration}
          initialSeconds={initialSeconds}
          isAr={isAr}
          onPlay={togglePlay}
        />
      )}

      <DirectVideoStatusOverlays
        isAr={isAr}
        isBuffering={isBuffering}
        hasActivated={hasActivated}
        hasError={hasError}
        controlsVisible={controlsVisible}
        isPlaying={isPlaying}
        skipFeedback={skipFeedback}
        onRetry={() => {
          setHasError(false);
          setReloadNonce((n) => n + 1);
        }}
      />

      {/* Custom Seekable Controls Bar (z-30, auto-hides while playing) */}
      {hasActivated && !hasError && (
        <DirectVideoControls
          isAr={isAr}
          isPlaying={isPlaying}
          isBuffering={isBuffering}
          controlsVisible={controlsVisible}
          currentTime={currentTime}
          effectiveDuration={effectiveDuration}
          bufferedPercent={bufferedPercent}
          playedPercent={playedPercent}
          volume={volume}
          isMuted={isMuted}
          activeRate={activeRate}
          isFullscreen={isFullscreen}
          compact={compact}
          isPortrait={isPortrait}
          onScrubStart={() => setIsScrubbing(true)}
          onScrubEnd={() => setIsScrubbing(false)}
          onSeekTo={seekTo}
          onTogglePlay={togglePlay}
          onSkipBy={skipBy}
          onToggleMute={toggleMute}
          onVolumeChange={handleVolumeChange}
          onRateCycle={handleRateCycle}
          onToggleFullscreen={() => void toggleFullscreen()}
        />
      )}

      {/* Celebratory Up-Next Completion Slot */}
      {completionSlot}
    </div>
  );

  if (isPortalFullscreen && typeof document !== 'undefined') {
    return createPortal(
      <div
        data-testid="video-fullscreen-portal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="fixed inset-0 z-[100] w-screen h-dvh bg-black flex items-center justify-center"
      >
        {playerCore}
      </div>,
      document.body
    );
  }

  if (isPortrait) {
    return (
      <div
        data-testid="reel-video-stage"
        className={
          flush
            ? 'w-full bg-black md:py-3 flex items-center justify-center'
            : edgeToEdge
              ? 'w-full bg-black sm:rounded-2xl sm:border sm:border-border-subtle md:py-4 flex items-center justify-center'
              : 'w-full md:rounded-2xl md:bg-black md:border md:border-border-subtle md:py-4 flex items-center justify-center'
        }
      >
        {playerCore}
      </div>
    );
  }

  return playerCore;
}

'use client';

/**
 * Purpose: Unified HTML5 direct video player shell supporting Horizontal (16:9) & Vertical Reel (9:16),
 *          60fps smooth scrubbing, 2-second auto-hide controls, portal fullscreen fallback, and anti-download hardening.
 * Reused In: LessonVideoPlayer.tsx (Lesson Player stage) and CoursePartList.tsx (Course Detail inline accordion).
 * Key Inputs: src, posterUrl, orientation ('landscape' | 'portrait'), title, initialSeconds, playbackRate, completionSlot.
 */

import React from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from 'next-intl';
import { normalizeDirectMediaUrl } from '@/lib/video';
import {
  CONTROLS_AUTO_HIDE_MS,
  useDirectVideoController,
} from '@/hooks/useDirectVideoController';
import {
  DirectVideoControls,
  DirectVideoPosterOverlay,
  DirectVideoStatusOverlays,
} from './DirectVideoControls';
import type { VideoOrientation } from '@/types/course-sections';

export { normalizeDirectMediaUrl, CONTROLS_AUTO_HIDE_MS };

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

  const resolvedSrc = normalizeDirectMediaUrl(src);
  const resolvedPoster = normalizeDirectMediaUrl(posterUrl);

  const ctrl = useDirectVideoController({
    resolvedSrc,
    initialSeconds,
    durationFallback,
    externalRate,
    isPortrait: orientation === 'portrait',
    onPlaybackRateChange,
    onPlayStateChange,
    onTimeProgress,
    onEnded,
    onTokenExpired,
  });

  const { refs, state, setters, actions } = ctrl;
  const isPortrait = orientation === 'portrait' || state.detectedPortrait;
  const effectiveOrientation: VideoOrientation = isPortrait ? 'portrait' : 'landscape';
  const initialPlayedRatio =
    state.effectiveDuration > 0
      ? Math.max(0, Math.min(1, state.displaySeconds / state.effectiveDuration))
      : 0;

  const viewportFrameClasses = state.isPortalFullscreen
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
      ref={refs.containerRef}
      tabIndex={0}
      role="region"
      aria-label={title}
      data-testid="direct-video-player"
      data-protected-media="true"
      data-orientation={effectiveOrientation}
      onKeyDown={actions.handleKeyDown}
      onPointerDown={(e) => { refs.pointerTypeRef.current = e.pointerType || 'mouse'; }}
      onPointerMove={(e) => {
        if (e.pointerType === 'mouse' && state.hasActivated && refs.isPlayingRef.current) {
          actions.scheduleControlsHide(CONTROLS_AUTO_HIDE_MS);
        }
      }}
      onMouseLeave={actions.handleContainerMouseLeave}
      onContextMenu={(e) => e.preventDefault()}
      className={`${viewportFrameClasses} group select-none focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary`}
    >
      {watermarkSlot}

      <video
        key={`${resolvedSrc}-${state.reloadNonce}`}
        ref={refs.videoRef}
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
          el.playbackRate = state.activeRate;
          if (el.videoWidth > 0 && el.videoHeight > 0) setters.setDetectedPortrait(el.videoHeight > el.videoWidth * 1.15);
          if (Number.isFinite(el.duration) && el.duration > 0) setters.setDuration(el.duration);
          if (refs.portalResumeRef.current) {
            const { time, wasPlaying } = refs.portalResumeRef.current;
            refs.portalResumeRef.current = null;
            el.currentTime = time;
            actions.syncProgressBarDom(time, el.duration || refs.effectiveDurationRef.current);
            if (wasPlaying) void el.play().catch(() => {});
          } else if (!refs.hasRestoredRef.current && refs.initialSecondsRef.current > 0) {
            const maxSeek =
              Number.isFinite(el.duration) && el.duration > 2
                ? Math.max(0, el.duration - 2)
                : refs.initialSecondsRef.current;
            el.currentTime = Math.min(refs.initialSecondsRef.current, maxSeek);
            actions.syncProgressBarDom(el.currentTime, el.duration || refs.effectiveDurationRef.current);
            refs.hasRestoredRef.current = true;
          }
          actions.updateBuffered();
        }}
        onProgress={actions.updateBuffered}
        onWaiting={() => setters.setIsBuffering(true)}
        onPlaying={() => {
          setters.setIsBuffering(false);
          refs.isPlayingRef.current = true;
          setters.setIsPlaying(true);
          onPlayStateChange?.(true);
          actions.startRafLoop();
          if (refs.controlsVisibleRef.current && !refs.hideTimerRef.current) {
            actions.scheduleControlsHide(CONTROLS_AUTO_HIDE_MS);
          }
        }}
        onPlay={() => {
          setters.setHasActivated(true);
          refs.isPlayingRef.current = true;
          setters.setIsPlaying(true);
          onPlayStateChange?.(true);
          actions.startRafLoop();
        }}
        onPause={() => {
          refs.isPlayingRef.current = false;
          setters.setIsPlaying(false);
          actions.stopRafLoop();
          actions.clearHideTimer();
          actions.setControlsShown(true);
          onPlayStateChange?.(false);
          if (refs.videoRef.current) {
            const total = Number.isFinite(refs.videoRef.current.duration)
              ? refs.videoRef.current.duration
              : refs.effectiveDurationRef.current;
            actions.syncProgressBarDom(refs.videoRef.current.currentTime || 0, total);
            onTimeProgress?.(Math.floor(refs.videoRef.current.currentTime || 0), Math.floor(total), true);
          }
        }}
        onTimeUpdate={(e) => {
          if (refs.isScrubbingRef.current) return;
          const el = e.currentTarget;
          const total = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : refs.effectiveDurationRef.current;
          actions.syncProgressBarDom(el.currentTime || 0, total);
          actions.updateBuffered();
          const sec = Math.floor(el.currentTime || 0);
          if (sec !== refs.lastReportedSecRef.current) {
            refs.lastReportedSecRef.current = sec;
            onTimeProgress?.(sec, Math.floor(total), false);
          }
        }}
        onEnded={(e) => {
          const total =
            Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0
              ? Math.floor(e.currentTarget.duration)
              : Math.floor(refs.effectiveDurationRef.current);
          refs.isPlayingRef.current = false;
          setters.setIsPlaying(false);
          actions.stopRafLoop();
          actions.clearHideTimer();
          actions.setControlsShown(true);
          actions.syncProgressBarDom(total, total);
          onPlayStateChange?.(false);
          onEnded?.(total);
        }}
        onError={() => {
          setters.setIsBuffering(false);
          refs.isPlayingRef.current = false;
          setters.setIsPlaying(false);
          actions.stopRafLoop();
          if (!refs.retriedAuthRef.current && onTokenExpired) {
            refs.retriedAuthRef.current = true;
            onTokenExpired();
            return;
          }
          setters.setHasError(true);
        }}
        className="relative z-10 w-full h-full object-contain bg-black touch-manipulation"
      />

      <div onClick={actions.handleStageTap} className="absolute inset-0 z-15 cursor-pointer" aria-hidden="true" />

      {!state.hasActivated && !state.hasError && (
        <DirectVideoPosterOverlay
          title={title}
          posterUrl={resolvedPoster}
          effectiveDuration={state.effectiveDuration}
          initialSeconds={initialSeconds}
          isAr={isAr}
          onPlay={() => actions.togglePlay(false)}
        />
      )}

      <DirectVideoStatusOverlays
        isAr={isAr}
        isBuffering={state.isBuffering}
        hasActivated={state.hasActivated}
        hasError={state.hasError}
        controlsVisible={state.controlsVisible}
        isPlaying={state.isPlaying}
        skipFeedback={state.skipFeedback}
        actionFeedback={state.actionFeedback}
        onRetry={() => {
          setters.setHasError(false);
          setters.setReloadNonce((n) => n + 1);
        }}
      />

      {state.hasActivated && !state.hasError && (
        <DirectVideoControls
          isAr={isAr}
          isPlaying={state.isPlaying}
          isBuffering={state.isBuffering}
          controlsVisible={state.controlsVisible}
          displaySeconds={state.displaySeconds}
          effectiveDuration={state.effectiveDuration}
          bufferedPercent={state.bufferedPercent}
          initialPlayedRatio={initialPlayedRatio}
          progressFillRef={refs.progressFillRef}
          progressThumbRef={refs.progressThumbRef}
          volume={state.volume}
          isMuted={state.isMuted}
          activeRate={state.activeRate}
          isFullscreen={state.isFullscreen}
          compact={compact}
          isPortrait={isPortrait}
          onScrubStart={() => {
            refs.isScrubbingRef.current = true;
            actions.clearHideTimer();
            actions.setControlsShown(true);
          }}
          onScrubPreview={(sec) => {
            actions.syncProgressBarDom(sec, refs.effectiveDurationRef.current);
          }}
          onScrubEnd={(finalSec) => {
            refs.isScrubbingRef.current = false;
            actions.commitSeek(finalSec);
            if (refs.isPlayingRef.current) actions.startRafLoop();
          }}
          onTogglePlay={() => actions.togglePlay(false)}
          onSkipBy={actions.skipBy}
          onToggleMute={actions.toggleMute}
          onVolumeChange={actions.handleVolumeChange}
          onRateCycle={actions.handleRateCycle}
          onToggleFullscreen={() => void actions.toggleFullscreen()}
          onControlsMouseEnter={() => {
            refs.isHoveringControlsRef.current = true;
            actions.clearHideTimer();
          }}
          onControlsMouseLeave={() => {
            refs.isHoveringControlsRef.current = false;
            if (refs.isPlayingRef.current && !refs.isScrubbingRef.current) {
              actions.scheduleControlsHide(CONTROLS_AUTO_HIDE_MS);
            }
          }}
        />
      )}

      {completionSlot}
    </div>
  );

  if (state.isPortalFullscreen && typeof document !== 'undefined') {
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

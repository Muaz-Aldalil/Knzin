'use client';

/**
 * Purpose: Reusable YouTube-grade HTML5 video controller hook with 60fps requestAnimationFrame progress sync,
 *          strict 2-second auto-hide controls state machine, smooth seeking, and keyboard/fullscreen handlers.
 * Reused In: DirectVideoPlayer.tsx (Course Detail inline videos & Lesson Player stages).
 * Key Inputs: resolvedSrc, initialSeconds, durationFallback, activeRate, isPortrait, callbacks.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

export const PLAYBACK_RATES = [1, 1.25, 1.5, 2] as const;
export const CONTROLS_AUTO_HIDE_MS = 2000;

export interface UseDirectVideoControllerOptions {
  resolvedSrc: string;
  initialSeconds: number;
  durationFallback: number;
  externalRate?: number;
  isPortrait: boolean;
  onPlaybackRateChange?: (rate: number) => void;
  onPlayStateChange?: (playing: boolean) => void;
  onTimeProgress?: (currentSeconds: number, totalSeconds: number, forceSync: boolean) => void;
  onEnded?: (totalSeconds: number) => void;
  onTokenExpired?: () => void;
}

export function useDirectVideoController({
  resolvedSrc,
  initialSeconds,
  durationFallback,
  externalRate,
  isPortrait,
  onPlaybackRateChange,
  onPlayStateChange,
  onTimeProgress,
  onEnded,
  onTokenExpired,
}: UseDirectVideoControllerOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const progressThumbRef = useRef<HTMLDivElement | null>(null);

  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const actionFeedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipFeedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const lastTapRef = useRef<{ time: number; side: 'left' | 'right' } | null>(null);
  const pointerTypeRef = useRef<string>('mouse');
  const initialSecondsRef = useRef<number>(initialSeconds);
  initialSecondsRef.current = initialSeconds;

  const hasRestoredRef = useRef(false);
  const retriedAuthRef = useRef(false);
  const portalResumeRef = useRef<{ time: number; wasPlaying: boolean } | null>(null);
  const isPlayingRef = useRef(false);
  const isScrubbingRef = useRef(false);
  const isHoveringControlsRef = useRef(false);
  const controlsVisibleRef = useRef(true);
  const lastDisplaySecRef = useRef<number>(Math.floor(initialSeconds));
  const lastReportedSecRef = useRef<number>(-1);

  const [detectedPortrait, setDetectedPortrait] = useState(false);
  const [hasActivated, setHasActivated] = useState(initialSeconds > 0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [displaySeconds, setDisplaySeconds] = useState(Math.floor(initialSeconds));
  const [duration, setDuration] = useState(durationFallback);
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [internalRate, setInternalRate] = useState(1);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isPortalFullscreen, setIsPortalFullscreen] = useState(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [skipFeedback, setSkipFeedback] = useState<'-10s' | '+10s' | null>(null);
  const [actionFeedback, setActionFeedback] = useState<'play' | 'pause' | null>(null);
  const [hasError, setHasError] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  const activeRate = externalRate ?? internalRate;
  const isFullscreen = isNativeFullscreen || isPortalFullscreen;
  const effectiveDuration = duration > 0 ? duration : durationFallback;
  const effectiveDurationRef = useRef(effectiveDuration);
  effectiveDurationRef.current = effectiveDuration;

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const setControlsShown = useCallback((visible: boolean) => {
    controlsVisibleRef.current = visible;
    setControlsVisible(visible);
  }, []);

  const scheduleControlsHide = useCallback(
    (delayMs: number = CONTROLS_AUTO_HIDE_MS) => {
      clearHideTimer();
      setControlsShown(true);
      if (isPlayingRef.current && !isScrubbingRef.current && !isHoveringControlsRef.current) {
        hideTimerRef.current = setTimeout(() => {
          if (isPlayingRef.current && !isScrubbingRef.current && !isHoveringControlsRef.current) {
            setControlsShown(false);
          }
        }, delayMs);
      }
    },
    [clearHideTimer, setControlsShown]
  );

  const flashActionFeedback = useCallback((kind: 'play' | 'pause') => {
    if (actionFeedbackTimerRef.current) clearTimeout(actionFeedbackTimerRef.current);
    setActionFeedback(kind);
    actionFeedbackTimerRef.current = setTimeout(() => setActionFeedback(null), 500);
  }, []);

  const syncProgressBarDom = useCallback((timeSec: number, totalSec: number) => {
    const safeTotal = totalSec > 0 ? totalSec : effectiveDurationRef.current;
    const ratio = safeTotal > 0 ? Math.max(0, Math.min(1, timeSec / safeTotal)) : 0;
    if (progressFillRef.current) {
      progressFillRef.current.style.transform = `scaleX(${ratio})`;
    }
    if (progressThumbRef.current) {
      progressThumbRef.current.style.insetInlineStart = `${ratio * 100}%`;
    }
    const floored = Math.floor(Math.max(0, timeSec));
    if (floored !== lastDisplaySecRef.current) {
      lastDisplaySecRef.current = floored;
      setDisplaySeconds(floored);
    }
  }, []);

  const stopRafLoop = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  const startRafLoop = useCallback(() => {
    stopRafLoop();
    const tick = () => {
      const el = videoRef.current;
      if (!el || el.paused || el.ended) {
        rafIdRef.current = null;
        return;
      }
      if (!isScrubbingRef.current) {
        const total = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : effectiveDurationRef.current;
        syncProgressBarDom(el.currentTime || 0, total);
      }
      rafIdRef.current = requestAnimationFrame(tick);
    };
    rafIdRef.current = requestAnimationFrame(tick);
  }, [stopRafLoop, syncProgressBarDom]);

  // Reset player state ONLY when media source changes — NEVER on initialSeconds ticks
  useEffect(() => {
    stopRafLoop();
    clearHideTimer();
    hasRestoredRef.current = false;
    retriedAuthRef.current = false;
    isPlayingRef.current = false;
    isScrubbingRef.current = false;
    lastReportedSecRef.current = -1;
    const startSec = initialSecondsRef.current;
    lastDisplaySecRef.current = Math.floor(startSec);
    setDetectedPortrait(false);
    setHasError(false);
    setDisplaySeconds(Math.floor(startSec));
    setHasActivated(startSec > 0);
    setIsPlaying(false);
    setControlsShown(true);
    syncProgressBarDom(startSec, effectiveDurationRef.current);
  }, [resolvedSrc, stopRafLoop, clearHideTimer, setControlsShown, syncProgressBarDom]);

  useEffect(() => {
    return () => {
      stopRafLoop();
      clearHideTimer();
      if (actionFeedbackTimerRef.current) clearTimeout(actionFeedbackTimerRef.current);
      if (skipFeedbackTimerRef.current) clearTimeout(skipFeedbackTimerRef.current);
    };
  }, [stopRafLoop, clearHideTimer]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = activeRate;
  }, [activeRate, resolvedSrc]);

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

  const togglePlay = useCallback((showFlash = false) => {
    const el = videoRef.current;
    if (!el) return;
    setHasActivated(true);
    setHasError(false);
    if (el.paused || el.ended) {
      el.playbackRate = activeRate;
      isPlayingRef.current = true;
      isHoveringControlsRef.current = false;
      setIsPlaying(true);
      if (showFlash) flashActionFeedback('play');
      scheduleControlsHide(CONTROLS_AUTO_HIDE_MS);
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          isPlayingRef.current = false;
          setIsPlaying(false);
          clearHideTimer();
          setControlsShown(true);
        });
      }
    } else {
      el.pause();
      isPlayingRef.current = false;
      setIsPlaying(false);
      stopRafLoop();
      clearHideTimer();
      setControlsShown(true);
      if (showFlash) flashActionFeedback('pause');
    }
  }, [activeRate, clearHideTimer, flashActionFeedback, scheduleControlsHide, setControlsShown, stopRafLoop]);

  const commitSeek = useCallback(
    (targetSeconds: number) => {
      const el = videoRef.current;
      if (!el) return;
      const total = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : effectiveDurationRef.current;
      const clamped = Math.max(0, Math.min(total > 0 ? total : targetSeconds, targetSeconds));
      el.currentTime = clamped;
      syncProgressBarDom(clamped, total);
      onTimeProgress?.(Math.floor(clamped), Math.floor(total), true);
      scheduleControlsHide(CONTROLS_AUTO_HIDE_MS);
    },
    [onTimeProgress, scheduleControlsHide, syncProgressBarDom]
  );

  const skipBy = useCallback(
    (delta: number) => {
      const el = videoRef.current;
      const base = el ? el.currentTime : lastDisplaySecRef.current;
      commitSeek(base + delta);
      if (skipFeedbackTimerRef.current) clearTimeout(skipFeedbackTimerRef.current);
      setSkipFeedback(delta > 0 ? '+10s' : '-10s');
      skipFeedbackTimerRef.current = setTimeout(() => setSkipFeedback(null), 650);
    },
    [commitSeek]
  );

  const handleRateCycle = useCallback(() => {
    const idx = PLAYBACK_RATES.indexOf(activeRate as (typeof PLAYBACK_RATES)[number]);
    const next = PLAYBACK_RATES[(idx + 1) % PLAYBACK_RATES.length];
    setInternalRate(next);
    onPlaybackRateChange?.(next);
    if (videoRef.current) videoRef.current.playbackRate = next;
    scheduleControlsHide(CONTROLS_AUTO_HIDE_MS);
  }, [activeRate, onPlaybackRateChange, scheduleControlsHide]);

  const toggleMute = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    const nextMuted = !isMuted;
    el.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && volume === 0) {
      el.volume = 0.8;
      setVolume(0.8);
    }
    scheduleControlsHide(CONTROLS_AUTO_HIDE_MS);
  }, [isMuted, volume, scheduleControlsHide]);

  const handleVolumeChange = useCallback((val: number) => {
    const el = videoRef.current;
    const clamped = Math.max(0, Math.min(1, val));
    setVolume(clamped);
    setIsMuted(clamped === 0);
    if (el) {
      el.volume = clamped;
      el.muted = clamped === 0;
    }
    scheduleControlsHide(CONTROLS_AUTO_HIDE_MS);
  }, [scheduleControlsHide]);

  const toggleFullscreen = useCallback(async () => {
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
  }, [isPortalFullscreen, isPortrait]);

  const handleStageTap = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!hasActivated) { togglePlay(true); return; }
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
    if (pointerTypeRef.current === 'touch') {
      if (isPlayingRef.current) {
        if (controlsVisibleRef.current) {
          clearHideTimer();
          setControlsShown(false);
        } else {
          scheduleControlsHide(CONTROLS_AUTO_HIDE_MS);
        }
      } else {
        scheduleControlsHide(CONTROLS_AUTO_HIDE_MS);
      }
      return;
    }
    togglePlay(true);
  }, [clearHideTimer, hasActivated, scheduleControlsHide, setControlsShown, skipBy, togglePlay]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
    const key = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && ['s', 'p', 'u'].includes(key)) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (key === ' ' || key === 'k') { e.preventDefault(); togglePlay(true); }
    else if (key === 'j' || e.key === 'ArrowLeft') { e.preventDefault(); skipBy(-10); }
    else if (key === 'l' || e.key === 'ArrowRight') { e.preventDefault(); skipBy(10); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); handleVolumeChange(volume + 0.1); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); handleVolumeChange(volume - 0.1); }
    else if (key === 'm') { e.preventDefault(); toggleMute(); }
    else if (key === 'f') { e.preventDefault(); void toggleFullscreen(); }
    else if (/^[0-9]$/.test(key) && effectiveDurationRef.current > 0) {
      e.preventDefault();
      commitSeek((Number(key) / 10) * effectiveDurationRef.current);
    }
  }, [commitSeek, handleVolumeChange, skipBy, toggleFullscreen, toggleMute, togglePlay, volume]);

  const updateBuffered = useCallback(() => {
    const el = videoRef.current;
    if (!el || !Number.isFinite(el.duration) || el.duration <= 0 || el.buffered.length === 0) return;
    const end = el.buffered.end(el.buffered.length - 1);
    setBufferedPercent(Math.min(100, Math.round((end / el.duration) * 100)));
  }, []);

  const handleContainerMouseLeave = useCallback(() => {
    isHoveringControlsRef.current = false;
    if (isPlayingRef.current && !isScrubbingRef.current) {
      clearHideTimer();
      hideTimerRef.current = setTimeout(() => {
        if (isPlayingRef.current && !isScrubbingRef.current && !isHoveringControlsRef.current) {
          setControlsShown(false);
        }
      }, 250);
    }
  }, [clearHideTimer, setControlsShown]);

  return {
    refs: {
      containerRef,
      videoRef,
      progressFillRef,
      progressThumbRef,
      pointerTypeRef,
      initialSecondsRef,
      hasRestoredRef,
      retriedAuthRef,
      portalResumeRef,
      isPlayingRef,
      isScrubbingRef,
      isHoveringControlsRef,
      controlsVisibleRef,
      hideTimerRef,
      lastReportedSecRef,
      effectiveDurationRef,
    },
    state: {
      detectedPortrait,
      hasActivated,
      isPlaying,
      isBuffering,
      displaySeconds,
      effectiveDuration,
      bufferedPercent,
      volume,
      isMuted,
      activeRate,
      controlsVisible,
      isPortalFullscreen,
      isFullscreen,
      skipFeedback,
      actionFeedback,
      hasError,
      reloadNonce,
    },
    setters: {
      setDetectedPortrait,
      setHasActivated,
      setIsPlaying,
      setIsBuffering,
      setDuration,
      setHasError,
      setReloadNonce,
    },
    actions: {
      clearHideTimer,
      setControlsShown,
      scheduleControlsHide,
      syncProgressBarDom,
      startRafLoop,
      stopRafLoop,
      togglePlay,
      commitSeek,
      skipBy,
      handleRateCycle,
      toggleMute,
      handleVolumeChange,
      toggleFullscreen,
      handleStageTap,
      handleKeyDown,
      updateBuffered,
      handleContainerMouseLeave,
    },
    callbacks: { onPlayStateChange, onTimeProgress, onEnded, onTokenExpired },
  };
}

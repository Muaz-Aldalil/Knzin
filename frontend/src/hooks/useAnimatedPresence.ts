'use client';

import { useState, useEffect } from 'react';

export interface AnimatedPresenceState {
  /** Whether the component should remain mounted in the DOM */
  shouldRender: boolean;
  /** Radix-compatible state attribute ('open' | 'closed') for CSS enter/exit animations */
  dataState: 'open' | 'closed';
}

/**
 * Lightweight closing-lifecycle hook for custom portals, drawers, and modals.
 * Ensures `isOpen = true` renders immediately (0ms delay) while `isOpen = false`
 * transitions `data-state="closed"` and waits for the exit animation before unmounting.
 * Respects `prefers-reduced-motion: reduce`.
 */
export function useAnimatedPresence(
  isOpen: boolean,
  exitDurationMs = 180
): AnimatedPresenceState {
  const [shouldRender, setShouldRender] = useState<boolean>(isOpen);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      return;
    }

    if (!shouldRender) {
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || exitDurationMs <= 0) {
      setShouldRender(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setShouldRender(false);
    }, exitDurationMs);

    return () => window.clearTimeout(timer);
  }, [isOpen, shouldRender, exitDurationMs]);

  return {
    shouldRender: isOpen || shouldRender,
    dataState: isOpen ? 'open' : 'closed',
  };
}

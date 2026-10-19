'use client';

import { useState, useEffect } from 'react';

/**
 * SSR-safe hook to evaluate a CSS media query (e.g. '(min-width: 768px)').
 * Defaults to true on SSR so desktop layouts hydrate cleanly, then syncs on mount.
 */
export function useMediaQuery(query: string, defaultState = true): boolean {
  const [matches, setMatches] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia(query).matches;
    }
    return defaultState;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia(query);
    setMatches(media.matches);

    const listener = (event: MediaQueryListEvent) => {
      setMatches(event.matches);
    };

    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [query]);

  return matches;
}

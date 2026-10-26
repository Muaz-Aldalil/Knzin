'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useLocale } from 'next-intl';
import { getApiBaseUrl } from '@/lib/api-client';

const SESSION_STORAGE_KEY = 'knzin_analytics_session_id';

function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return '';
  try {
    const existing = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && /^[0-9a-f-]{36}$/i.test(existing)) {
      return existing;
    }
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
            const r = (Math.random() * 16) | 0;
            const v = c === 'x' ? r : (r & 0x3) | 0x8;
            return v.toString(16);
          });
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, created);
    return created;
  } catch {
    return '';
  }
}

/**
 * Lightweight, privacy-first pageview telemetry tracker for public routes.
 * Automatically skips `/admin` back-office routes so operator activity never
 * inflates learner traffic metrics.
 */
export function AnalyticsTracker() {
  const pathname = usePathname();
  const locale = useLocale();
  const pageEnterTimeRef = useRef<number>(Date.now());
  const lastTrackedPathRef = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname) return;

    // Never track admin back-office routes in public visitor telemetry
    if (pathname.includes('/admin')) {
      return;
    }

    if (lastTrackedPathRef.current === pathname) {
      return;
    }

    const now = Date.now();
    const durationMs =
      lastTrackedPathRef.current !== null ? Math.max(0, now - pageEnterTimeRef.current) : 0;
    pageEnterTimeRef.current = now;
    lastTrackedPathRef.current = pathname;

    const sessionId = getOrCreateSessionId();
    if (!sessionId) return;

    const urlParams =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const utmSource = urlParams?.get('utm_source') || urlParams?.get('ref') || undefined;

    const payload = {
      session_id: sessionId,
      path: pathname,
      locale: locale === 'en' ? 'en' : 'ar',
      referrer: typeof document !== 'undefined' ? document.referrer || undefined : undefined,
      utm_source: utmSource,
      duration_ms: durationMs,
    };

    const endpoint = `${getApiBaseUrl()}/analytics/event`;
    fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {
      // Silently ignore network errors so telemetry never impacts learner UX
    });
  }, [pathname, locale]);

  return null;
}

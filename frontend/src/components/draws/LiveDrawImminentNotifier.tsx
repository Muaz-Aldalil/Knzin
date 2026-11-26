'use client';

import React, { useEffect, useCallback, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { useRouter, usePathname } from '@/i18n/routing';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Radio, Sparkles } from 'lucide-react';
import { useActiveDraws } from '@/hooks/useDraws';
import { getAuthoritativeNowMs } from '@/hooks/useCountdown';
import { apiClient } from '@/lib/api-client';
import type { DrawTier } from '@/types/draws';

export const IMMINENT_DRAW_WINDOW_SECONDS = 60;
export const FAST_SYNC_COUNTDOWN_WINDOW_SECONDS = 300;
export const FAST_LIVE_BELT_POLL_MS = 4000;
export const IDLE_LIVE_BELT_POLL_MS = 30000;

export interface LiveBeltPollIntervalInput {
  pathname?: string | null;
  activeDraws?: Array<{ ends_at?: string | null; status?: string | null }> | null;
  nowMs: number;
  isVisible: boolean;
  isOnline: boolean;
  hasActiveLiveSpin?: boolean;
}

/**
 * Smart Adaptive Live-Draw Sync Policy (Locked Owner Decision A2):
 * - Hidden tab or offline browser -> paused (`null`, 0 background requests).
 * - `/draws` or `/raffle` routes, active live belt spin, or any active draw within <= 5 minutes (300s) -> fast `4000ms` (4s) sync.
 * - All other visible pages when no draw is imminent -> lightweight `30000ms` (30s) sync.
 */
export function resolveLiveBeltPollIntervalMs({
  pathname,
  activeDraws,
  nowMs,
  isVisible,
  isOnline,
  hasActiveLiveSpin = false,
}: LiveBeltPollIntervalInput): number | null {
  if (!isVisible || !isOnline) {
    return null;
  }

  if (hasActiveLiveSpin) {
    return FAST_LIVE_BELT_POLL_MS;
  }

  const cleanPath = (pathname || '').toLowerCase();
  if (
    cleanPath === '/draws' ||
    cleanPath.startsWith('/draws/') ||
    cleanPath.endsWith('/draws') ||
    cleanPath.includes('/draws?') ||
    cleanPath === '/raffle' ||
    cleanPath.startsWith('/raffle/') ||
    cleanPath.endsWith('/raffle')
  ) {
    return FAST_LIVE_BELT_POLL_MS;
  }

  if (Array.isArray(activeDraws)) {
    for (const draw of activeDraws) {
      if (!draw?.ends_at || draw.status === 'completed') continue;
      const targetMs = Date.parse(draw.ends_at);
      if (Number.isNaN(targetMs)) continue;
      const diffMs = targetMs - nowMs;
      if (diffMs > -60_000 && diffMs <= FAST_SYNC_COUNTDOWN_WINDOW_SECONDS * 1000) {
        return FAST_LIVE_BELT_POLL_MS;
      }
    }
  }

  return IDLE_LIVE_BELT_POLL_MS;
}
const ALERTED_STORAGE_KEY = 'knzin_imminent_draw_alerts_v1';
const inMemoryAlertedKeys = new Set<string>();

function hasBeenAlerted(key: string): boolean {
  if (inMemoryAlertedKeys.has(key)) return true;
  if (typeof window === 'undefined') return false;
  try {
    const raw = sessionStorage.getItem(ALERTED_STORAGE_KEY);
    if (!raw) return false;
    const list = JSON.parse(raw) as string[];
    return Array.isArray(list) && list.includes(key);
  } catch {
    return false;
  }
}

function markAsAlerted(key: string): void {
  inMemoryAlertedKeys.add(key);
  if (typeof window === 'undefined') return;
  try {
    const raw = sessionStorage.getItem(ALERTED_STORAGE_KEY);
    const list: string[] = raw ? JSON.parse(raw) : [];
    if (!list.includes(key)) {
      const next = [key, ...list].slice(0, 80);
      sessionStorage.setItem(ALERTED_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota issues
  }
}

export function buildMovingBeltDestination(drawId?: string | null, tier?: string | null): string {
  const params = new URLSearchParams();
  if (drawId) params.set('draw', drawId);
  if (tier) params.set('tier', tier);
  params.set('autospin', '1');
  return `/draws?${params.toString()}#admin-moving-belt-studio`;
}

interface LiveBeltPollResponse {
  server_time_utc?: string;
  imminent_draw?: {
    draw_id: string;
    tier: DrawTier;
    title_ar: string;
    title_en: string;
    prize_title_ar?: string;
    prize_title_en?: string;
    valuation_usd?: number;
    ends_at?: string;
    remaining_seconds: number;
  } | null;
  live_spin?: {
    status?: string;
    spin_id?: string | null;
    draw_id?: string | null;
    tier?: DrawTier;
    prize_title_ar?: string;
    prize_title_en?: string;
    valuation_usd?: number;
    belt_spin_seconds?: number;
  } | null;
}

export function LiveDrawImminentNotifier() {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { draws: activeDraws } = useActiveDraws();

  const navigateAndFocusMovingBelt = useCallback(
    (drawId?: string | null, tier?: string | null) => {
      const destination = buildMovingBeltDestination(drawId, tier);

      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('knzin:focus-moving-belt', {
            detail: {
              drawId: drawId || null,
              tier: tier || null,
              autospin: true,
            },
          })
        );
      }

      router.push(destination as any);

      if (typeof window !== 'undefined' && (pathname?.includes('/draws') || pathname?.includes('/raffle'))) {
        requestAnimationFrame(() => {
          const studioEl =
            document.getElementById('admin-moving-belt-studio') ||
            (document.querySelector('[data-testid="admin-moving-belt-studio"]') as HTMLElement | null);
          if (studioEl) {
            studioEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        });
      }
    },
    [pathname, router]
  );

  const showImminentOrLiveSpinToast = useCallback(
    (options: {
      dedupeKey: string;
      drawId?: string | null;
      tier?: DrawTier | string | null;
      titleAr: string;
      titleEn: string;
      remainingSeconds?: number | null;
      isLiveSpinning?: boolean;
    }) => {
      if (hasBeenAlerted(options.dedupeKey)) return;
      // Avoid redundant "jump to Draw page" toast when user is already viewing /draws or /raffle
      const currentPath = (pathname || '').toLowerCase();
      if (
        currentPath === '/draws' ||
        currentPath.startsWith('/draws/') ||
        currentPath.endsWith('/draws') ||
        currentPath === '/raffle' ||
        currentPath.startsWith('/raffle/') ||
        currentPath.endsWith('/raffle')
      ) {
        return;
      }
      markAsAlerted(options.dedupeKey);

      // Refresh bell notifications count for authenticated users
      void queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });

      const sec = options.remainingSeconds ?? null;
      const headline = options.isLiveSpinning
        ? isAr
          ? `شريط السحب المباشر يتحرك الآن — ${options.titleAr}!`
          : `The Moving Belt is spinning LIVE now — ${options.titleEn}!`
        : isAr
          ? `السحب يبدأ خلال ${sec ?? 60} ثانية — ${options.titleAr}!`
          : `Draw starts in ${sec ?? 60}s — ${options.titleEn}!`;

      const description = isAr
        ? 'اضغط هنا للانتقال مباشرة إلى صفحة السحوبات ومشاهدة شريط التذاكر المتحرك الآن.'
        : 'Click here to jump directly to the Draw page and watch the moving ticket belt live.';

      toast.custom(
        (toastId) => (
          <div
            dir={isAr ? 'rtl' : 'ltr'}
            role="alert"
            data-testid="live-draw-imminent-toast"
            onClick={() => {
              toast.dismiss(toastId);
              navigateAndFocusMovingBelt(options.drawId, options.tier);
            }}
            className="w-[92vw] max-w-md rounded-2xl bg-surface/95 backdrop-blur-xl border-2 border-amber-500/50 shadow-2xl p-4 cursor-pointer transition-all hover:border-amber-400 flex items-start gap-3.5 text-start"
          >
            <div className="mt-0.5 w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/30">
              <Radio className="w-5 h-5 animate-pulse text-rose-500" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-400 uppercase tracking-wider">
                  <Sparkles className="w-3 h-3" />
                  <span>{isAr ? 'سحب مباشر • على وشك البدء' : 'LIVE DRAW • STARTING NOW'}</span>
                </span>
                <span className="text-[10px] text-content-muted font-semibold">
                  {isAr ? 'الآن' : 'Just now'}
                </span>
              </div>
              <h4 className="text-xs sm:text-sm font-extrabold text-content-primary line-clamp-1">
                <bdi>{headline}</bdi>
              </h4>
              <p className="text-xs text-content-secondary line-clamp-2 mt-0.5 leading-relaxed">
                <bdi>{description}</bdi>
              </p>
              <div className="mt-2.5 flex items-center gap-2">
                <span
                  data-testid="live-draw-imminent-toast-cta"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-black shadow-xs transition-colors"
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>{isAr ? 'مشاهدة الشريط المتحرك الآن' : 'Watch Moving Belt Now'}</span>
                </span>
              </div>
            </div>
          </div>
        ),
        { duration: 12000 }
      );
    },
    [isAr, navigateAndFocusMovingBelt, pathname, queryClient]
  );

  const [hasActiveLiveSpin, setHasActiveLiveSpin] = useState(false);
  const activeDrawsRef = useRef(activeDraws);
  activeDrawsRef.current = activeDraws;
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;
  const hasActiveLiveSpinRef = useRef(hasActiveLiveSpin);
  hasActiveLiveSpinRef.current = hasActiveLiveSpin;

  // 1. Local 1-second countdown watcher for active draws entering the final <= 60s window
  //    (only ticks every 1s when at least one draw is within <= 5 minutes; otherwise sleeps cleanly)
  useEffect(() => {
    if (!activeDraws || activeDraws.length === 0) return;

    const hasNearTermDraw = activeDraws.some((draw) => {
      if (!draw.ends_at || draw.status === 'completed') return false;
      const targetMs = Date.parse(draw.ends_at);
      if (Number.isNaN(targetMs)) return false;
      const diffMs = targetMs - getAuthoritativeNowMs();
      return diffMs > -5_000 && diffMs <= FAST_SYNC_COUNTDOWN_WINDOW_SECONDS * 1000;
    });

    if (!hasNearTermDraw) {
      return;
    }

    const checkImminentCountdowns = () => {
      const nowMs = getAuthoritativeNowMs();

      for (const draw of activeDraws) {
        if (!draw.ends_at || draw.status === 'completed') continue;
        const targetMs = Date.parse(draw.ends_at);
        if (Number.isNaN(targetMs)) continue;

        const remainingSeconds = Math.ceil((targetMs - nowMs) / 1000);
        if (remainingSeconds >= 1 && remainingSeconds <= IMMINENT_DRAW_WINDOW_SECONDS) {
          const dedupeKey = `imminent:${draw.id}:${draw.ends_at}`;
          showImminentOrLiveSpinToast({
            dedupeKey,
            drawId: draw.id,
            tier: draw.tier,
            titleAr: draw.prize?.title || draw.title || 'السحب النقدي المباشر',
            titleEn: draw.prize?.title || draw.title || 'Live Cash Draw',
            remainingSeconds,
            isLiveSpinning: false,
          });
          break;
        }
      }
    };

    checkImminentCountdowns();
    const intervalId = setInterval(checkImminentCountdowns, 1000);
    return () => clearInterval(intervalId);
  }, [activeDraws, showImminentOrLiveSpinToast]);

  // 2. Smart Adaptive Live Belt Broadcast & Server Imminent Draw poller (4s on /draws or <= 5m countdown; 30s elsewhere; paused when hidden/offline)
  useEffect(() => {
    let isCancelled = false;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const clearScheduledTimer = () => {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
    };

    const getCurrentIntervalMs = (): number | null => {
      const isVisible =
        typeof document === 'undefined' ? true : document.visibilityState !== 'hidden';
      const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;

      return resolveLiveBeltPollIntervalMs({
        pathname: pathnameRef.current,
        activeDraws: activeDrawsRef.current,
        nowMs: getAuthoritativeNowMs(),
        isVisible,
        isOnline,
        hasActiveLiveSpin: hasActiveLiveSpinRef.current,
      });
    };

    const scheduleNextPoll = () => {
      clearScheduledTimer();
      if (isCancelled) return;
      const delayMs = getCurrentIntervalMs();
      if (delayMs === null) {
        return;
      }
      timeoutId = setTimeout(() => {
        void pollLiveBelt();
      }, delayMs);
    };

    const pollLiveBelt = async () => {
      clearScheduledTimer();
      if (isCancelled) return;

      const currentDelay = getCurrentIntervalMs();
      if (currentDelay === null) {
        return;
      }

      try {
        const res = await apiClient<LiveBeltPollResponse>('/draws/live-belt');
        if (isCancelled || !res) return;

        const spin = res.live_spin;
        const spinningNow = Boolean(spin && spin.status === 'spinning' && spin.spin_id);
        hasActiveLiveSpinRef.current = spinningNow;
        setHasActiveLiveSpin((prev) => (prev === spinningNow ? prev : spinningNow));

        if (spinningNow && spin) {
          const isImminentAutoSpin = String(spin.spin_id).startsWith('imminent-');
          const dedupeKey = isImminentAutoSpin && spin.draw_id
            ? `imminent_server:${spin.spin_id}`
            : `spin:${spin.spin_id}`;

          showImminentOrLiveSpinToast({
            dedupeKey,
            drawId: spin.draw_id ?? res.imminent_draw?.draw_id ?? null,
            tier: spin.tier ?? res.imminent_draw?.tier ?? 'daily',
            titleAr:
              spin.prize_title_ar ||
              res.imminent_draw?.title_ar ||
              'السحب النقدي المباشر',
            titleEn:
              spin.prize_title_en ||
              res.imminent_draw?.title_en ||
              'Live Cash Draw',
            remainingSeconds: res.imminent_draw?.remaining_seconds ?? null,
            isLiveSpinning: !isImminentAutoSpin,
          });
          return;
        }

        if (res.imminent_draw && res.imminent_draw.remaining_seconds <= IMMINENT_DRAW_WINDOW_SECONDS) {
          const imm = res.imminent_draw;
          const dedupeKey = `imminent:${imm.draw_id}:${imm.ends_at || 'active'}`;
          showImminentOrLiveSpinToast({
            dedupeKey,
            drawId: imm.draw_id,
            tier: imm.tier,
            titleAr: imm.title_ar || imm.prize_title_ar || 'السحب النقدي المباشر',
            titleEn: imm.title_en || imm.prize_title_en || 'Live Cash Draw',
            remainingSeconds: imm.remaining_seconds,
            isLiveSpinning: false,
          });
        }
      } catch {
        // Ignore transient network errors during background poll
      } finally {
        scheduleNextPoll();
      }
    };

    const handleVisibilityOrOnline = () => {
      if (isCancelled) return;
      if (getCurrentIntervalMs() === null) {
        clearScheduledTimer();
      } else {
        void pollLiveBelt();
      }
    };

    void pollLiveBelt();

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityOrOnline);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('online', handleVisibilityOrOnline);
      window.addEventListener('offline', handleVisibilityOrOnline);
    }

    return () => {
      isCancelled = true;
      clearScheduledTimer();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityOrOnline);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', handleVisibilityOrOnline);
        window.removeEventListener('offline', handleVisibilityOrOnline);
      }
    };
  }, [pathname, showImminentOrLiveSpinToast]);

  return null;
}

'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from '@/i18n/routing';
import { useLocale } from 'next-intl';
import { useActiveDraws, useGrandPrizeDraw } from '@/hooks/useDraws';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import { DrawItem, DrawTier } from '@/types/draws';
import { CountdownClock } from './CountdownClock';
import { PulsatingLockBadge } from './PulsatingLockBadge';
import { SeedCommitmentBadge } from './SeedCommitmentBadge';
import { Award, Calendar, ChevronDown, Clock, Zap } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api-client';

const SHOWCASE_TIERS: DrawTier[] = ['monthly', 'weekly', 'daily', 'hourly'];
const TIER_PRIORITY: Record<DrawTier, number> = {
  monthly: 1,
  weekly: 2,
  daily: 3,
  hourly: 4,
};
const DRAW_IMMINENT_WINDOW_MS = 3 * 60 * 60 * 1000; // 3 hours in milliseconds

function getDrawNameByTier(tier: DrawTier, isAr: boolean, customTitle?: string): string {
  if (tier === 'monthly') {
    return isAr ? 'السحب الشهري' : 'Monthly Draw';
  }
  if (tier === 'weekly') {
    return isAr ? 'السحب الأسبوعي' : 'Weekly Draw';
  }
  if (tier === 'daily') {
    return isAr ? 'السحب اليومي' : 'Daily Draw';
  }
  if (tier === 'hourly') {
    return isAr ? 'السحب الساعي' : 'Hourly Draw';
  }
  return customTitle || (isAr ? 'السحب المباشر' : 'Live Draw');
}

function getDrawUsdFormatted(draw: DrawItem): string {
  if (draw.prize?.valuation_usd && draw.prize.valuation_usd > 0) {
    return `$${draw.prize.valuation_usd.toLocaleString()}`;
  }
  if (draw.tier === 'monthly') return '$100,000';
  if (draw.tier === 'weekly') return '$30,000';
  if (draw.tier === 'daily') return '$6,000';
  return '$100';
}

function getDrawHeadlineByTier(draw: DrawItem, isAr: boolean): string {
  const tierName = getDrawNameByTier(draw.tier, isAr, draw.title);
  const usd = getDrawUsdFormatted(draw);
  return `${tierName}: ${usd}`;
}

export function HeroGrandPrizeCountdown() {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const queryClient = useQueryClient();
  const { data: cmsData } = useSiteWideCms();
  const heroCms = cmsData?.sections?.hero;
  const { draws, serverTimeUtc, isLoading } = useActiveDraws();
  const { grandDraw } = useGrandPrizeDraw();

  // FAQ-style single-open accordion state: null means user explicitly closed all;
  // undefined means initial state (1st draw card open by default).
  const [openDrawId, setOpenDrawId] = useState<string | null | undefined>(undefined);
  const [lockedDrawIds, setLockedDrawIds] = useState<Record<string, boolean>>({});
  const [nowMs, setNowMs] = useState<number>(() =>
    serverTimeUtc ? new Date(serverTimeUtc).getTime() : Date.now()
  );

  // Keep synchronized clock ticking so the 3-hour threshold activates dynamically
  useEffect(() => {
    const baseServerMs = serverTimeUtc ? new Date(serverTimeUtc).getTime() : Date.now();
    const baseClientMs = Date.now();
    const offsetMs = Number.isFinite(baseServerMs) ? baseServerMs - baseClientMs : 0;
    setNowMs(Date.now() + offsetMs);

    const interval = setInterval(() => {
      setNowMs(Date.now() + offsetMs);
    }, 10000);
    return () => clearInterval(interval);
  }, [serverTimeUtc]);

  // Build ordered active draw deck from authoritative backend draws (Monthly -> Weekly -> Daily)
  const threeDrawCards = useMemo<DrawItem[]>(() => {
    if (!draws || draws.length === 0) {
      return [];
    }
    const withPrizes = draws.filter((d): d is DrawItem => {
      if (!d || !d.prize || d.status === 'completed') return false;
      if (d.disappears_at) {
        const disappearsMs = new Date(d.disappears_at).getTime();
        if (Number.isFinite(disappearsMs) && nowMs >= disappearsMs) {
          return false;
        }
      }
      return true;
    });

    const allAreMock = withPrizes.every((d) => String(d.id).startsWith('draw-'));
    const filtered = allAreMock
      ? withPrizes.filter((d) => SHOWCASE_TIERS.includes(d.tier))
      : withPrizes;

    return [...filtered].sort(
      (a, b) => (TIER_PRIORITY[a.tier] ?? 99) - (TIER_PRIORITY[b.tier] ?? 99)
    );
  }, [draws, nowMs]);

  // Notify users once per draw when any active draw enters the 3-hour countdown window
  // and sync expired automated_electronic draws with the backend (throttled per draw)
  const lastLifecycleSyncAtRef = useRef<Record<string, number>>({});
  useEffect(() => {
    if (typeof window === 'undefined' || threeDrawCards.length === 0) return;

    let shouldSyncLifecycle = false;

    for (const draw of threeDrawCards) {
      if (draw.status === 'completed') continue;
      const isMockDraw = String(draw.id).startsWith('draw-');
      const remainingMs = new Date(draw.ends_at).getTime() - nowMs;

      if (Number.isFinite(remainingMs) && remainingMs > 0 && remainingMs <= DRAW_IMMINENT_WINDOW_MS) {
        const storageKey = `knzin_draw_3h_notified_${draw.id}`;
        try {
          if (window.localStorage.getItem(storageKey) !== '1') {
            window.localStorage.setItem(storageKey, '1');
            const headline = getDrawHeadlineByTier(draw, isAr);
            toast.info(
              isAr
                ? `تنبيه: تبقّى أقل من 3 ساعات على ${headline}!`
                : `Alert: Less than 3 hours left until ${headline}!`
            );
            if (!isMockDraw) {
              shouldSyncLifecycle = true;
            }
          }
        } catch {
          // Ignore storage restrictions
        }
      } else if (
        !isMockDraw &&
        draw.execution_type === 'automated_electronic' &&
        Number.isFinite(remainingMs) &&
        remainingMs <= 0
      ) {
        const lastSync = lastLifecycleSyncAtRef.current[String(draw.id)] || 0;
        if (nowMs - lastSync >= 30_000) {
          lastLifecycleSyncAtRef.current[String(draw.id)] = nowMs;
          shouldSyncLifecycle = true;
        }
      }
    }

    if (shouldSyncLifecycle) {
      apiClient('/draws/sync-lifecycle', { method: 'POST' })
        .catch(() => null)
        .finally(() => {
          queryClient.invalidateQueries({ queryKey: ['draws', 'active'] });
          queryClient.invalidateQueries({ queryKey: ['draws', 'concluded'] });
          queryClient.invalidateQueries({ queryKey: ['notifications'] });
          queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] });
        });
    }
  }, [threeDrawCards, nowMs, isAr, queryClient]);

  if (
    heroCms?.timer_active === false ||
    isLoading ||
    !grandDraw ||
    !grandDraw.prize ||
    threeDrawCards.length === 0
  ) {
    return null;
  }

  // Resolve which draw accordion item is currently expanded (1st draw open by default)
  const effectiveOpenDrawId =
    openDrawId === undefined ? String(threeDrawCards[0]?.id) : openDrawId;

  const handleToggleDraw = (drawId: string) => {
    setOpenDrawId((prev) => {
      const current = prev === undefined ? String(threeDrawCards[0]?.id) : prev;
      return current === drawId ? null : drawId;
    });
  };

  return (
    <section
      data-testid="hero-grand-prize-card"
      aria-label={isAr ? 'مواعيد السحوبات النقدية المباشرة' : 'Live Cash Draw Countdowns'}
      className="space-y-2.5"
    >
      {/* Compact Header Row (No icon, concise "السحوبات / Draws" title) */}
      <div className="flex items-center justify-between px-1">
        <span className="inline-flex items-center text-xs sm:text-sm font-extrabold text-content-primary">
          <span className="sr-only">
            {(isAr ? heroCms?.countdown_badge_ar : heroCms?.countdown_badge_en) || ''}
          </span>
          <span>{isAr ? 'السحوبات' : 'Draws'}</span>
        </span>

        <Link
          href="/raffle"
          className="text-[11px] sm:text-xs font-bold text-primary hover:underline"
        >
          {(isAr ? heroCms?.countdown_watch_cta_ar : heroCms?.countdown_watch_cta_en) ||
            (isAr ? 'مشاهدة السحوبات المباشرة' : 'Watch Live Draws')}
        </Link>
      </div>

      {/* 3-Draw FAQ-Style Accordion Stack (Matches FaqAccordion.tsx surface tokens: light in light mode, dark in dark mode) */}
      <div data-testid="landing-draw-tiers-stack" className="space-y-2.5">
        {threeDrawCards.map((drawCard, idx) => {
          const cardId = String(drawCard.id);
          const isOpen = effectiveOpenDrawId === cardId;
          const tierLabel = getDrawNameByTier(drawCard.tier, isAr, drawCard.title);
          const usdVal = getDrawUsdFormatted(drawCard);
          const isLocked = Boolean(lockedDrawIds[drawCard.id]) || drawCard.status === 'locked';
          const remainingMs = new Date(drawCard.ends_at).getTime() - nowMs;
          const isImminent =
            !isLocked && Number.isFinite(remainingMs) && remainingMs > 0 && remainingMs <= DRAW_IMMINENT_WINDOW_MS;

          const tierConfig =
            drawCard.tier === 'monthly'
              ? {
                  Icon: Award,
                  iconColor: 'text-brand-gold',
                  amountColor: 'text-brand-gold',
                  subtitleAr: undefined,
                  subtitleEn: undefined,
                }
              : drawCard.tier === 'weekly'
                ? {
                    Icon: Calendar,
                    iconColor: 'text-primary',
                    amountColor: 'text-primary',
                    subtitleAr: undefined,
                    subtitleEn: undefined,
                  }
                : drawCard.tier === 'daily'
                  ? {
                      Icon: Clock,
                      iconColor: 'text-emerald-500',
                      amountColor: 'text-emerald-500',
                      subtitleAr: 'كاش فقط',
                      subtitleEn: 'Cash Only',
                    }
                  : {
                      Icon: Zap,
                      iconColor: 'text-primary',
                      amountColor: 'text-primary',
                      subtitleAr: undefined,
                      subtitleEn: undefined,
                    };

          const TierIcon = tierConfig.Icon;

          return (
            <div
              key={cardId}
              data-testid={`landing-draw-tier-bar-${drawCard.tier}`}
              data-accordion-index={idx}
              data-state={isOpen ? 'open' : 'closed'}
              className={`rounded-2xl border border-border-subtle hover:border-border bg-surface transition-colors duration-200 overflow-hidden ${
                isImminent ? 'draw-card-animated-border' : ''
              }`}
            >
              {/* Accordion Header Button (Draw Name + Prize Amount + Down Arrow) */}
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`draw-timer-panel-${cardId}`}
                data-testid={`draw-accordion-trigger-${drawCard.tier}`}
                onClick={() => handleToggleDraw(cardId)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-start cursor-pointer select-none hover:bg-surface-secondary/50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-1.5 rounded-lg bg-surface-secondary shrink-0">
                    <TierIcon className={`w-4 h-4 ${tierConfig.iconColor}`} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-1.5 text-sm sm:text-base font-extrabold tracking-tight text-content-primary">
                      <span>{tierLabel}:</span>
                      <bdi dir="ltr" className={`font-black tabular-nums ${tierConfig.amountColor}`}>
                        {usdVal}
                      </bdi>
                    </div>
                    {(isAr ? tierConfig.subtitleAr : tierConfig.subtitleEn) && (
                      <span className="block text-[11px] font-semibold text-content-secondary mt-0.5">
                        {isAr ? tierConfig.subtitleAr : tierConfig.subtitleEn}
                      </span>
                    )}
                  </div>
                </div>

                <ChevronDown
                  data-testid={`draw-accordion-chevron-${drawCard.tier}`}
                  className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 text-content-secondary transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    isOpen ? 'rotate-180 text-primary' : ''
                  }`}
                />
              </button>

              {/* Smooth Accordion Collapsible Timer Answer Panel (0fr <-> 1fr CSS Grid transition) */}
              <div
                id={`draw-timer-panel-${cardId}`}
                data-testid={`draw-accordion-panel-${drawCard.tier}`}
                aria-hidden={!isOpen}
                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  isOpen
                    ? 'grid-rows-[1fr] opacity-100'
                    : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                }`}
              >
                <div className="overflow-hidden">
                  <div className="px-4 pb-3.5 pt-2.5 border-t border-border-subtle bg-surface-secondary/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-center justify-center sm:justify-start">
                      {isLocked ? (
                        <PulsatingLockBadge
                          executionType={drawCard.execution_type}
                          broadcastUrl={drawCard.broadcast_url}
                        />
                      ) : (
                        <CountdownClock
                          key={cardId}
                          targetDate={drawCard.ends_at}
                          serverTimeUtc={serverTimeUtc}
                          onExpire={() => {
                            setLockedDrawIds((prev) => ({
                              ...prev,
                              [cardId]: true,
                            }));
                            if (
                              !cardId.startsWith('draw-') &&
                              drawCard.execution_type === 'automated_electronic'
                            ) {
                              apiClient('/draws/sync-lifecycle', { method: 'POST' })
                                .catch(() => null)
                                .finally(() => {
                                  setLockedDrawIds((prev) => ({
                                    ...prev,
                                    [cardId]: false,
                                  }));
                                  queryClient.invalidateQueries({ queryKey: ['draws', 'active'] });
                                  queryClient.invalidateQueries({ queryKey: ['draws', 'concluded'] });
                                  queryClient.invalidateQueries({ queryKey: ['notifications'] });
                                  queryClient.invalidateQueries({
                                    queryKey: ['notifications', 'unread-count'],
                                  });
                                });
                            }
                          }}
                          size="sm"
                          showDays={true}
                        />
                      )}
                    </div>

                    {drawCard.seed_commitment_hash && (
                      <div className="flex justify-center sm:justify-end">
                        <SeedCommitmentBadge
                          commitmentHash={drawCard.seed_commitment_hash}
                          revealedSeed={drawCard.revealed_server_seed}
                          className="w-auto"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

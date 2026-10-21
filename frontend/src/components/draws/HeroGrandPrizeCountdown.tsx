'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import { Link } from '@/i18n/routing';
import { useTranslations, useLocale } from 'next-intl';
import { useActiveDraws, useGrandPrizeDraw } from '@/hooks/useDraws';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import { MOCK_ACTIVE_DRAWS } from '@/data/mock-draws';
import { DrawItem, DrawTier } from '@/types/draws';
import { CountdownClock } from './CountdownClock';
import { PulsatingLockBadge } from './PulsatingLockBadge';
import { SeedCommitmentBadge } from './SeedCommitmentBadge';
import { ArrowRight, Gift, ChevronLeft, ChevronRight } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

const TIER_PRIORITY: Record<DrawTier, number> = {
  monthly: 1,
  weekly: 2,
  daily: 3,
  hourly: 4,
};
const AUTO_ADVANCE_MS = 6000;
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

function getDrawHeadlineByTier(draw: DrawItem, isAr: boolean): string {
  const isMockDraw = String(draw.id).startsWith('draw-');
  if (!isMockDraw && draw.title && draw.title.trim().length > 0) {
    return draw.title;
  }

  const usd = draw.prize?.valuation_usd
    ? `$${draw.prize.valuation_usd.toLocaleString()}`
    : draw.tier === 'monthly'
      ? '$100,000'
      : draw.tier === 'weekly'
        ? '$30,000'
        : draw.tier === 'daily'
          ? '$6,000'
          : '$100';

  if (draw.tier === 'monthly') {
    return isAr
      ? `السحب الشهري الكبير — ${usd} كاش`
      : `Monthly Grand Draw — ${usd} Cash`;
  }
  if (draw.tier === 'weekly') {
    return isAr
      ? `السحب الأسبوعي المباشر — ${usd} كاش`
      : `Weekly Live Draw — ${usd} Cash`;
  }
  if (draw.tier === 'daily') {
    return isAr
      ? `السحب اليومي النقدي — ${usd} كاش`
      : `Daily Cash Draw — ${usd} Cash`;
  }
  return draw.title;
}

export function HeroGrandPrizeCountdown() {
  const t = useTranslations('draws');
  const locale = useLocale();
  const isAr = locale === 'ar';
  const queryClient = useQueryClient();
  const { data: cmsData } = useSiteWideCms();
  const heroCms = cmsData?.sections?.hero;
  const raffleCms = cmsData?.sections?.raffle_arena;
  const bannerCms = cmsData?.sections?.promotional_banner;
  const { draws, serverTimeUtc, isLoading } = useActiveDraws();
  const { grandDraw } = useGrandPrizeDraw();

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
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

  // Build ordered active draw deck from authoritative backend draws (supports adding, disabling, and alternating draws)
  const threeDrawCards = useMemo<DrawItem[]>(() => {
    if (!draws || draws.length === 0) {
      return [];
    }
    const withPrizes = draws.filter((d): d is DrawItem => Boolean(d && d.prize));
    // If all 4 default mock draws are present, show the 3 main showcase tiers (Monthly, Weekly, Daily) by default
    const allAreMock = withPrizes.every((d) => String(d.id).startsWith('draw-'));
    const filtered = allAreMock
      ? withPrizes.filter((d) => d.tier !== 'hourly')
      : withPrizes;

    return [...filtered].sort(
      (a, b) => (TIER_PRIORITY[a.tier] ?? 99) - (TIER_PRIORITY[b.tier] ?? 99)
    );
  }, [draws]);

  // Auto-advance across the 3 draw cards (pauses when user hovers/focuses)
  useEffect(() => {
    if (isPaused || threeDrawCards.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % threeDrawCards.length);
    }, AUTO_ADVANCE_MS);
    return () => clearInterval(timer);
  }, [isPaused, threeDrawCards.length]);

  // Notify users once per draw when any active draw enters the 3-hour countdown window
  useEffect(() => {
    if (typeof window === 'undefined' || threeDrawCards.length === 0) return;

    for (const draw of threeDrawCards) {
      if (draw.status === 'completed') continue;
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
            queryClient.invalidateQueries({ queryKey: ['notifications'] });
          }
        } catch {
          // Ignore storage restrictions
        }
      }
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

  const safeIndex = activeIndex % threeDrawCards.length;
  const activeDraw = threeDrawCards[safeIndex] || grandDraw;
  const prevIndex = (safeIndex - 1 + threeDrawCards.length) % threeDrawCards.length;
  const nextIndex = (safeIndex + 1) % threeDrawCards.length;
  const prevDraw = threeDrawCards[prevIndex];
  const nextDraw = threeDrawCards[nextIndex];

  const isLocked = Boolean(lockedDrawIds[activeDraw.id]) || activeDraw.status === 'locked';

  const activeRemainingMs = new Date(activeDraw.ends_at).getTime() - nowMs;
  const isDrawAboutToStart =
    activeDraw.status !== 'completed' &&
    Number.isFinite(activeRemainingMs) &&
    activeRemainingMs > 0 &&
    activeRemainingMs <= DRAW_IMMINENT_WINDOW_MS;

  const activeDrawName = getDrawNameByTier(activeDraw.tier, isAr, activeDraw.title);
  const prevDrawName = getDrawNameByTier(prevDraw.tier, isAr, prevDraw.title);
  const nextDrawName = getDrawNameByTier(nextDraw.tier, isAr, nextDraw.title);

  const handlePrevCard = () => {
    setActiveIndex(prevIndex);
  };

  const handleNextCard = () => {
    setActiveIndex(nextIndex);
  };

  return (
    <div
      className="space-y-3"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Main Interactive Hero Draw Card (Cycles across Monthly, Weekly, Daily) */}
      <div
        data-testid="hero-grand-prize-card"
        data-active-draw-tier={activeDraw.tier}
        data-imminent={isDrawAboutToStart ? 'true' : 'false'}
        className={`relative overflow-hidden rounded-2xl bg-surface p-5 sm:p-8 transition-all duration-300 ${
          isDrawAboutToStart ? 'draw-card-animated-border' : 'border border-border-subtle'
        }`}
      >
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
          {/* Start Column: Copy, Valuation & Call to Action */}
          <div className="lg:col-span-7 space-y-4 text-start">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-brand-gold">
                {(isAr
                  ? heroCms?.countdown_badge_ar || raffleCms?.hero_badge_ar
                  : heroCms?.countdown_badge_en || raffleCms?.hero_badge_en) ||
                  t('heroMarqueeBadge')}
              </span>
              <span className="text-content-muted text-xs">•</span>
              <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-semibold text-emerald-400">
                {activeDraw.badge_label}
              </span>
              {isDrawAboutToStart && (
                <>
                  <span className="text-content-muted text-xs">•</span>
                  <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-xs font-bold text-rose-400">
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                    <span>
                      {isAr
                        ? 'اقترب موعد السحب المباشر!'
                        : 'Live Draw Starting Within 3 Hours!'}
                    </span>
                  </span>
                </>
              )}
            </div>

            <div className="space-y-2">
              <h2
                data-testid="hero-draw-card-headline"
                className="text-2xl sm:text-3xl font-extrabold tracking-tight text-content-primary leading-tight"
              >
                {getDrawHeadlineByTier(activeDraw, isAr)}
              </h2>
              <p className="text-sm text-content-secondary leading-relaxed max-w-2xl">
                {activeDraw.prize?.description ||
                  ((isAr
                    ? raffleCms?.hero_description_ar || bannerCms?.subheadline_ar
                    : raffleCms?.hero_description_en || bannerCms?.subheadline_en) ||
                    t('heroMarqueeSubtitle'))}
              </p>
            </div>

            {/* USD-Only Prize Valuation with numeric isolation architecture */}
            <div className="inline-flex flex-wrap items-center gap-2.5 bg-transparent border-0 p-0 tabular-nums">
              <span className="text-xs text-content-secondary font-semibold">
                {(isAr ? heroCms?.countdown_prize_label_ar : heroCms?.countdown_prize_label_en) ||
                  t('prizeValueUsd')}
                :
              </span>
              <span
                data-testid="hero-draw-card-valuation"
                className="text-xl sm:text-2xl font-black text-brand-gold"
              >
                <bdi dir="ltr" className="tabular-nums">
                  $
                  {activeDraw.prize?.valuation_usd
                    ? activeDraw.prize.valuation_usd.toLocaleString()
                    : '100,000'}
                </bdi>
              </span>
            </div>

            {/* Action CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/raffle"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand-gold hover:bg-brand-gold-hover text-brand-navy-dark text-xs sm:text-sm font-bold transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-brand-navy-dark shrink-0" />
                <span>
                  {(isAr ? heroCms?.countdown_watch_cta_ar : heroCms?.countdown_watch_cta_en) ||
                    (isAr ? 'مشاهدة السحوبات المباشرة' : 'Watch Live Draws')}
                </span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Link>

              <Link
                href="/#catalog"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-surface-secondary hover:bg-surface-elevated text-content-primary text-xs sm:text-sm font-semibold transition-colors"
              >
                <Gift className="h-4 w-4 text-accent" />
                <span>
                  {(isAr ? heroCms?.countdown_browse_cta_ar : heroCms?.countdown_browse_cta_en) ||
                    t('browseCoursesToEnter')}
                </span>
              </Link>
            </div>
          </div>

          {/* End Column: Active Draw Prize Image with In-Image License & Live Countdown Overlay */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center">
            <div
              data-testid="hero-draw-image-timer-overlay"
              className="group relative aspect-16/10 min-h-[215px] sm:min-h-[235px] w-full max-w-md rounded-xl overflow-hidden border border-border-subtle flex flex-col justify-between p-3.5 sm:p-4"
            >
              <Image
                src={activeDraw.prize?.image_url || '/assets/prizes/default.png'}
                alt={activeDraw.prize?.title || ''}
                fill
                sizes="(max-width: 768px) 100vw, 400px"
                className="object-cover transition-all duration-300"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/75 to-black/55" />

              {/* Top Overlay Row: License Status & Seed Commitment Badge */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center bg-transparent border-0 p-0 text-[11px] font-semibold text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                  {t('lockedStatus').split('•')[0]}
                </span>

                {activeDraw.seed_commitment_hash && (
                  <SeedCommitmentBadge
                    commitmentHash={activeDraw.seed_commitment_hash}
                    revealedSeed={activeDraw.revealed_server_seed}
                    className="w-auto"
                  />
                )}
              </div>

              {/* Center Overlay: Live Synchronized Countdown Clock inside the image */}
              <div
                data-testid="hero-in-image-timer"
                className="relative z-10 my-auto py-1 flex flex-col items-center justify-center text-center"
              >
                {isLocked ? (
                  <PulsatingLockBadge
                    executionType={activeDraw.execution_type}
                    broadcastUrl={activeDraw.broadcast_url}
                  />
                ) : (
                  <div className="rounded-xl bg-slate-950/80 backdrop-blur-md border border-white/20 px-3.5 py-2 shadow-xl">
                    <CountdownClock
                      key={activeDraw.id}
                      targetDate={activeDraw.ends_at}
                      serverTimeUtc={serverTimeUtc}
                      onExpire={() =>
                        setLockedDrawIds((prev) => ({
                          ...prev,
                          [activeDraw.id]: true,
                        }))
                      }
                      size="md"
                      showDays={true}
                      variant="overlay"
                    />
                  </div>
                )}
              </div>

              {/* Bottom Overlay Row: Prize Title */}
              <div className="relative z-10 text-white text-xs font-bold text-center truncate drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                {activeDraw.prize?.title}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Polymarket-Style Bottom Control Bar: 3 Progress Dots (Start) + 2 Draw Buttons (End: Left in AR / Right in EN) */}
      <div
        data-testid="hero-draw-controls"
        className="flex items-center justify-between gap-3 px-1"
      >
        {/* Start Side: 3 Progress Indicator Pills/Dots */}
        <div
          role="tablist"
          aria-label={isAr ? 'بطاقات السحوبات' : 'Draw Cards'}
          className="flex items-center gap-2"
        >
          {threeDrawCards.map((card, idx) => {
            const isCurrent = idx === safeIndex;
            const label = getDrawNameByTier(card.tier, isAr);
            return (
              <button
                key={card.id}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                aria-label={label}
                data-testid={`hero-draw-dot-${idx}`}
                onClick={() => setActiveIndex(idx)}
                className={`relative h-2 rounded-full overflow-hidden transition-all duration-300 cursor-pointer ${
                  isCurrent
                    ? 'w-10 bg-content-muted/25'
                    : 'w-2 bg-content-muted/35 hover:bg-content-muted/60'
                }`}
              >
                {isCurrent && (
                  <span
                    className="block h-full w-full bg-primary rounded-full origin-left rtl:origin-right transition-transform duration-300"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* End Side (Right in EN LTR / Left in AR RTL): 2 Adjacent Draw Navigation Buttons */}
        <div className="ms-auto flex items-center gap-2">
          <button
            type="button"
            data-testid="hero-draw-prev-btn"
            onClick={handlePrevCard}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-xs font-bold text-content-secondary hover:text-content-primary transition-colors cursor-pointer select-none"
          >
            <ChevronLeft className="w-3.5 h-3.5 shrink-0 rtl:rotate-180" />
            <span>{prevDrawName}</span>
          </button>

          <button
            type="button"
            data-testid="hero-draw-next-btn"
            onClick={handleNextCard}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-xs font-bold text-content-secondary hover:text-content-primary transition-colors cursor-pointer select-none"
          >
            <span>{nextDrawName}</span>
            <ChevronRight className="w-3.5 h-3.5 shrink-0 rtl:rotate-180" />
          </button>
        </div>
      </div>

      {/* Dynamic Section Heading ("All markets" slot in Polymarket -> Active Draw Name) */}
      <div className="pt-2 text-start px-1">
        <h3
          data-testid="hero-active-draw-heading"
          className="text-xl sm:text-2xl font-extrabold text-content-primary tracking-tight"
        >
          {activeDrawName}
        </h3>
      </div>
    </div>
  );
}

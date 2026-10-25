'use client';

import React, { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useConcludedDraws } from '@/hooks/useDraws';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import { resolveAvatarUrl } from '@/lib/api/profile';
import { ConcludedDrawItem } from '@/types/draws';
import { Trophy, ChevronRight } from 'lucide-react';

const WINNER_SLIDE_INTERVAL_MS = 3500;

function getWinnerFirstName(item: ConcludedDrawItem, isAr: boolean): string {
  const explicitFirst = item.winner?.first_name?.trim();
  if (explicitFirst) {
    return explicitFirst.split(/\s+/)[0];
  }
  const masked = item.winner?.masked_name?.trim();
  if (masked) {
    return masked.split(/\s+/)[0];
  }
  return isAr ? 'فائز' : 'Winner';
}

function getPrizeWonLabel(item: ConcludedDrawItem, isAr: boolean): string {
  const valuation = item.prize?.valuation_usd;
  const formattedUsd =
    typeof valuation === 'number' && valuation > 0
      ? `$${valuation.toLocaleString()}`
      : '';
  const rawTitle = item.prize?.title?.trim() || '';

  if (formattedUsd && rawTitle) {
    if (rawTitle.includes(formattedUsd)) {
      return rawTitle;
    }
    return `${formattedUsd} — ${rawTitle}`;
  }
  if (formattedUsd) {
    return isAr ? `${formattedUsd} جائزة نقدية` : `${formattedUsd} Cash Prize`;
  }
  return rawTitle || (isAr ? 'جائزة السحب' : 'Draw Prize');
}

function WinnerMiniCard({
  item,
  index,
  isAr,
}: {
  item: ConcludedDrawItem;
  index: number;
  isAr: boolean;
}) {
  const [imgError, setImgError] = useState(false);
  const firstName = getWinnerFirstName(item, isAr);
  const prizeWon = getPrizeWonLabel(item, isAr);
  const resolvedAvatar = !imgError
    ? resolveAvatarUrl(item.winner?.avatar_url)
    : null;
  const fallbackPrizeImg = item.prize?.image_url || '/assets/prizes/default.png';

  return (
    <div
      data-testid={`latest-winner-card-${index + 1}`}
      className="w-full bg-slate-950 text-white rounded-2xl overflow-hidden"
    >
      {/* Top Image Box with Smooth Bottom Gradient Fade (21st.dev Testimonial Box Pattern) */}
      <div className="relative -mt-px overflow-hidden rounded-t-2xl h-[185px] sm:h-[200px] w-full bg-slate-900">
        {resolvedAvatar ? (
          <img
            src={resolvedAvatar}
            alt={firstName}
            data-testid={`latest-winner-avatar-${index + 1}`}
            onError={() => setImgError(true)}
            className="h-full w-full rounded-t-2xl hover:scale-105 transition-all duration-300 object-cover object-center"
          />
        ) : (
          <img
            src={fallbackPrizeImg}
            alt={item.prize?.title || firstName}
            data-testid={`latest-winner-avatar-fallback-${index + 1}`}
            className="h-full w-full rounded-t-2xl hover:scale-105 transition-all duration-300 object-cover object-center"
          />
        )}
        <div className="absolute bottom-0 z-10 h-28 w-full bg-gradient-to-t pointer-events-none from-slate-950 via-slate-950/60 to-transparent" />
      </div>

      {/* Bottom Content Area: Prize Won (Above Divider) + Winner Name & Draw Label (Below Divider) */}
      <div className="px-4 pb-4 pt-1 text-start">
        <p
          data-testid={`latest-winner-prize-${index + 1}`}
          className="text-sm sm:text-base font-bold text-primary truncate tabular-nums border-b border-slate-800 pb-3.5 flex items-center gap-2"
        >
          <Trophy className="w-4 h-4 text-primary shrink-0" />
          <bdi dir="ltr" className="truncate">
            {prizeWon}
          </bdi>
        </p>
        <p
          data-testid={`latest-winner-first-name-${index + 1}`}
          className="mt-3 text-sm sm:text-base font-bold text-white truncate"
        >
          — {firstName}
        </p>
        <p className="mt-0.5 text-xs font-medium text-slate-400 truncate">
          {item.title || (isAr ? 'فائز معتمد في السحب' : 'Verified Draw Winner')}
        </p>
      </div>
    </div>
  );
}

export function LatestThreeWinnersRow() {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { draws, isLoading } = useConcludedDraws();
  const { data: cmsData } = useSiteWideCms();
  const heroCms = cmsData?.sections?.hero;

  const latestThree = (draws || []).slice(0, 3);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused || latestThree.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % latestThree.length);
    }, WINNER_SLIDE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [isPaused, latestThree.length]);

  if (heroCms?.latest_winners_visible === false) {
    return null;
  }

  if (isLoading && latestThree.length === 0) {
    return (
      <section
        data-testid="latest-three-winners-row"
        className="space-y-3"
      >
        <div className="h-20 rounded-xl bg-surface border border-border-subtle animate-pulse p-4" />
      </section>
    );
  }

  if (latestThree.length === 0) {
    return null;
  }

  const safeIndex = activeIndex % latestThree.length;

  return (
    <section
      data-testid="latest-three-winners-row"
      aria-label={isAr ? 'آخر 3 فائزين في السحوبات' : 'Last 3 Draw Winners'}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="flex flex-col justify-center space-y-3.5"
    >
      <div className="flex items-center justify-between px-1">
        <Link
          href="/raffle"
          className="inline-flex items-center gap-1 text-sm font-extrabold text-content-primary hover:text-primary transition-colors"
        >
          <span>
            {(isAr ? heroCms?.latest_winners_title_ar : heroCms?.latest_winners_title_en) ||
              (isAr ? 'آخر الفائزين في السحوبات' : 'Recent Draw Winners')}
          </span>
          <ChevronRight className="w-4 h-4 text-content-muted rtl:rotate-180" />
        </Link>

        {latestThree.length > 1 && (
          <div className="flex items-center gap-1.5">
            {latestThree.map((item, idx) => {
              const isCurrent = idx === safeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`${idx + 1}`}
                  onClick={() => setActiveIndex(idx)}
                  className={`rounded-full transition-all duration-300 cursor-pointer ${
                    isCurrent
                      ? 'w-2 h-2 bg-primary'
                      : 'w-1.5 h-1.5 bg-content-muted/35 hover:bg-content-muted/60'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Single-Box-At-A-Time Horizontal Winner Slider */}
      <div
        data-testid="latest-winners-horizontal-box"
        dir="ltr"
        className="relative overflow-hidden rounded-2xl bg-slate-950 border border-border-subtle shadow-2xs"
      >
        <div
          data-testid="latest-winners-horizontal-track"
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${safeIndex * 100}%)` }}
        >
          {latestThree.map((item, idx) => (
            <div
              key={item.id}
              dir={isAr ? 'rtl' : 'ltr'}
              className="w-full shrink-0"
            >
              <WinnerMiniCard item={item} index={idx} isAr={isAr} />
            </div>
          ))}
        </div>
      </div>

      <Link
        href="/raffle"
        data-testid="latest-winners-explore-all"
        className="w-full h-10 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center justify-center transition-colors shadow-2xs"
      >
        {(isAr ? heroCms?.latest_winners_cta_ar : heroCms?.latest_winners_cta_en) ||
          (isAr ? 'استكشف جميع الفائزين' : 'Explore all')}
      </Link>
    </section>
  );
}

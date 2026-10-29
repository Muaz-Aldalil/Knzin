'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useConcludedDraws } from '@/hooks/useDraws';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import { resolveAvatarUrl } from '@/lib/api/profile';
import { ConcludedDrawItem } from '@/types/draws';
import { Trophy, ChevronRight } from 'lucide-react';

function getWinnerDisplayName(item: ConcludedDrawItem, isAr: boolean): string {
  const masked = item.winner?.masked_name?.trim();
  if (masked) {
    return masked.replace(/\*+/g, '.');
  }
  const explicitFirst = item.winner?.first_name?.trim();
  if (explicitFirst) {
    return explicitFirst;
  }
  return isAr ? 'فائز معتمد' : 'Verified Winner';
}

function getPrizeFormattedUsd(item: ConcludedDrawItem): string {
  const valuation = item.prize?.valuation_usd;
  if (typeof valuation === 'number' && valuation > 0) {
    return `$${valuation.toLocaleString()}`;
  }
  const rawTitle = item.prize?.title?.trim() || '';
  const match = rawTitle.match(/\$[0-9,]+/);
  if (match) {
    return match[0];
  }
  return '$1,000';
}

function WinnerSmallPillCard({
  item,
  index,
  isAr,
}: {
  item: ConcludedDrawItem;
  index: number;
  isAr: boolean;
}) {
  const [imgError, setImgError] = useState(false);
  const displayName = getWinnerDisplayName(item, isAr);
  const prizeUsd = getPrizeFormattedUsd(item);
  const resolvedAvatar = !imgError ? resolveAvatarUrl(item.winner?.avatar_url) : null;
  const initialChar = displayName.replace(/[^a-zA-Z\u0600-\u06FF]/g, '').charAt(0) || 'K';

  return (
    <div
      data-testid={`latest-winner-card-${index + 1}`}
      className="inline-flex items-center justify-between gap-3 rounded-2xl border border-border-subtle hover:border-border bg-surface px-4 py-2.5 text-content-primary transition-colors shrink-0 min-w-[180px]"
    >
      {/* Winner Name + Prize Amount (Zero emojis, semantic light/dark tokens, no truncation of amount) */}
      <div className="min-w-0 flex-1 text-start">
        <p
          data-testid={`latest-winner-first-name-${index + 1}`}
          className="text-xs sm:text-sm font-extrabold text-content-primary whitespace-nowrap"
        >
          {displayName}
        </p>

        <p
          data-testid={`latest-winner-prize-${index + 1}`}
          className="mt-0.5 text-xs sm:text-sm font-bold text-primary tabular-nums inline-flex items-center gap-1 whitespace-nowrap"
        >
          <Trophy className="w-3.5 h-3.5 text-brand-gold shrink-0" />
          <bdi dir="ltr" className="text-content-secondary font-extrabold whitespace-nowrap">
            ({prizeUsd})
          </bdi>
        </p>
      </div>

      {/* Circular Winner Avatar (with clean CSS fallback so broken images never appear) */}
      <div className="shrink-0">
        {resolvedAvatar ? (
          <img
            src={resolvedAvatar}
            alt={displayName}
            data-testid={`latest-winner-avatar-${index + 1}`}
            onError={() => setImgError(true)}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover object-center border border-border-subtle bg-surface-secondary"
          />
        ) : (
          <div
            data-testid={`latest-winner-avatar-${index + 1}`}
            aria-label={displayName}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-surface-secondary border border-border-subtle flex items-center justify-center text-sm font-black text-primary select-none"
          >
            {initialChar}
          </div>
        )}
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

  if (heroCms?.latest_winners_visible === false) {
    return null;
  }

  if (isLoading && latestThree.length === 0) {
    return (
      <section data-testid="latest-three-winners-row" className="space-y-2.5">
        {/* Skeleton mirrors the responsive split below so the layout never jumps on load */}
        <div className="flex items-stretch gap-2.5 overflow-hidden md:hidden">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-16 flex-1 min-w-[180px] rounded-2xl bg-surface border border-border-subtle animate-pulse p-3"
            />
          ))}
        </div>
        <div className="hidden md:flex flex-col gap-2.5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-16 rounded-2xl bg-surface border border-border-subtle animate-pulse p-3"
            />
          ))}
        </div>
      </section>
    );
  }

  if (latestThree.length === 0) {
    return null;
  }

  // Repeat the 3 winners within each half-track so the marquee fills wide viewports without gaps
  const repeatedTrackWinners = [...latestThree, ...latestThree];

  return (
    <section
      data-testid="latest-three-winners-row"
      dir={isAr ? 'rtl' : 'ltr'}
      aria-label={isAr ? 'آخر 3 فائزين في السحوبات' : 'Last 3 Draw Winners'}
      className="flex flex-col justify-between space-y-2.5 overflow-hidden"
    >
      {/* Compact Header Row */}
      <div className="flex items-center justify-between px-1">
        <Link
          href="/raffle"
          className="inline-flex items-center text-xs sm:text-sm font-extrabold text-content-primary hover:text-primary transition-colors"
        >
          <span>
            {(isAr ? heroCms?.latest_winners_title_ar : heroCms?.latest_winners_title_en) ||
              (isAr ? 'آخر الفائزين في السحوبات' : 'Recent Draw Winners')}
          </span>
        </Link>

        <Link
          href="/raffle"
          data-testid="latest-winners-explore-all"
          className="inline-flex items-center gap-0.5 text-[11px] sm:text-xs font-bold text-primary hover:underline"
        >
          <span>
            {(isAr ? heroCms?.latest_winners_cta_ar : heroCms?.latest_winners_cta_en) ||
              (isAr ? 'استكشف جميع الفائزين' : 'Explore all')}
          </span>
          <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
        </Link>
      </div>

      {/* Mobile: Infinite Looping Marquee Belt (Twin w-max sub-tracks for zero-gap loop, just like ActivityTicker).
          Desktop swaps to a static stacked list below — same cards, same tokens, no motion. */}
      <div
        data-testid="latest-winners-compact-grid"
        className="w-full overflow-hidden relative ticker-viewport group select-none md:hidden"
      >
        <div
          tabIndex={0}
          aria-label={isAr ? 'شريط آخر الفائزين المتصل' : 'Continuous recent winners belt'}
          style={{ '--ticker-duration': '22s' } as React.CSSProperties}
          className="animate-marquee flex items-center w-max whitespace-nowrap group-hover:[animation-play-state:paused] focus:[animation-play-state:paused] focus-within:[animation-play-state:paused] focus-visible:outline-hidden"
        >
          <div
            data-marquee-track="primary"
            className="flex items-stretch gap-2.5 pe-2.5 w-max shrink-0"
          >
            {repeatedTrackWinners.map((item, idx) => (
              <WinnerSmallPillCard
                key={`primary-${item.id}-${idx}`}
                item={item}
                index={idx % latestThree.length}
                isAr={isAr}
              />
            ))}
          </div>

          <div
            data-marquee-track="duplicate"
            aria-hidden="true"
            className="flex items-stretch gap-2.5 pe-2.5 w-max shrink-0"
          >
            {repeatedTrackWinners.map((item, idx) => (
              <WinnerSmallPillCard
                key={`duplicate-${item.id}-${idx}`}
                item={item}
                index={idx % latestThree.length}
                isAr={isAr}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Desktop: static stacked list — first winner on top, then second, then third. No motion.
          Same WinnerSmallPillCard and tokens as the belt; full-width pills via flex-column stretch. */}
      <div
        data-testid="latest-winners-desktop-stack"
        className="hidden md:flex flex-col gap-2.5"
      >
        {latestThree.map((item, idx) => (
          <WinnerSmallPillCard
            key={`stack-${item.id}-${idx}`}
            item={item}
            index={idx}
            isAr={isAr}
          />
        ))}
      </div>
    </section>
  );
}

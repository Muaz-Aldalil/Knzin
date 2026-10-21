'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useConcludedDraws } from '@/hooks/useDraws';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import { resolveAvatarUrl } from '@/lib/api/profile';
import { ConcludedDrawItem } from '@/types/draws';
import { Trophy, ChevronRight } from 'lucide-react';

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

  return (
    <div
      data-testid={`latest-winner-card-${index + 1}`}
      className="flex items-center gap-3.5 p-3.5 sm:p-4 rounded-xl bg-surface border border-border-subtle hover:border-border transition-colors shadow-2xs"
    >
      {/* Winner Profile Image (Logical Start) */}
      <div className="relative w-12 h-12 rounded-full overflow-hidden bg-surface-secondary border border-border-subtle shrink-0 flex items-center justify-center">
        {resolvedAvatar ? (
          <img
            src={resolvedAvatar}
            alt={firstName}
            data-testid={`latest-winner-avatar-${index + 1}`}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span
            data-testid={`latest-winner-avatar-fallback-${index + 1}`}
            className="text-sm font-extrabold text-primary select-none"
          >
            {firstName.charAt(0).toUpperCase()}
          </span>
        )}
      </div>

      {/* Beside Image: Chosen Profile First Name (Top) + Prize Won (Below) */}
      <div className="min-w-0 flex-1 text-start space-y-1">
        <p
          data-testid={`latest-winner-first-name-${index + 1}`}
          className="text-sm sm:text-base font-extrabold text-content-primary truncate leading-tight"
        >
          {firstName}
        </p>
        <p
          data-testid={`latest-winner-prize-${index + 1}`}
          className="text-xs sm:text-sm font-bold text-brand-gold truncate tabular-nums leading-snug inline-flex items-center gap-1.5 max-w-full"
        >
          <Trophy className="w-3.5 h-3.5 text-brand-gold shrink-0" />
          <bdi dir="ltr" className="truncate">
            {prizeWon}
          </bdi>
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

  if (heroCms?.latest_winners_visible === false) {
    return null;
  }

  const latestThree = (draws || []).slice(0, 3);

  if (isLoading && latestThree.length === 0) {
    return (
      <section
        data-testid="latest-three-winners-row"
        className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3"
      >
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-20 rounded-xl bg-surface border border-border-subtle animate-pulse p-4"
          />
        ))}
      </section>
    );
  }

  if (latestThree.length === 0) {
    return null;
  }

  return (
    <section
      data-testid="latest-three-winners-row"
      aria-label={isAr ? 'آخر 3 فائزين في السحوبات' : 'Last 3 Draw Winners'}
      className="flex flex-col justify-between h-full space-y-3"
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
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
        {latestThree.map((item, idx) => (
          <WinnerMiniCard key={item.id} item={item} index={idx} isAr={isAr} />
        ))}
      </div>

      <Link
        href="/raffle"
        data-testid="latest-winners-explore-all"
        className="w-full h-10 rounded-full bg-surface hover:bg-surface-secondary border border-border-subtle text-xs font-bold text-content-primary flex items-center justify-center transition-colors"
      >
        {(isAr ? heroCms?.latest_winners_cta_ar : heroCms?.latest_winners_cta_en) ||
          (isAr ? 'استكشف جميع الفائزين' : 'Explore all')}
      </Link>
    </section>
  );
}

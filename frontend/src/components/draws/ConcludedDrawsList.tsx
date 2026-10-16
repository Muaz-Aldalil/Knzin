'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useTranslations, useLocale } from 'next-intl';
import { ConcludedDrawItem } from '@/types/draws';
import { SeedCommitmentBadge } from './SeedCommitmentBadge';
import { Trophy, ExternalLink, CheckCircle2, Ticket, Calendar, ChevronDown, ChevronUp } from 'lucide-react';
import { sanitizeCtaUrl } from '@/lib/safe-url';
import { countryCodeToFlagEmoji } from '@/components/layout/ActivityTicker';

interface ConcludedDrawsListProps {
  draws: ConcludedDrawItem[];
  className?: string;
}

export function ConcludedDrawsList({ draws, className = '' }: ConcludedDrawsListProps) {
  const t = useTranslations('draws');
  const locale = useLocale();
  const isAr = locale === 'ar';
  const [visibleCount, setVisibleCount] = useState(3);

  if (!draws || draws.length === 0) {
    return (
      <div className="text-center py-12 px-4 rounded-2xl bg-muted/20 border border-border">
        <Trophy className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
        <p className="text-sm font-medium text-muted-foreground">{t('emptyConcluded')}</p>
      </div>
    );
  }

  const cappedDraws = draws.slice(0, 10);
  const visibleDraws = cappedDraws.slice(0, visibleCount);
  const hasMoreToToggle = cappedDraws.length > 3;
  const isExpanded = visibleCount >= cappedDraws.length;

  return (
    <div className={`space-y-6 ${className}`}>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {visibleDraws.map((item) => (
          <div
            key={item.id}
            data-ui="winner-card"
            className="group relative flex flex-col justify-between rounded-2xl bg-card border border-border transition-colors duration-200 overflow-hidden"
          >
            <div>
              {/* Prize Thumbnail Header */}
              <div className="relative aspect-16/9 w-full overflow-hidden bg-muted/30">
                {item.prize?.image_url ? (
                  <Image
                    src={item.prize.image_url}
                    alt={item.prize.title || ''}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-surface-secondary">
                    <Trophy className="h-10 w-10 text-muted-foreground/40" />
                  </div>
                )}
                <div className="absolute inset-0 bg-black/45" />

                <div className="absolute top-3 start-3">
                  <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-amber-400">
                    {item.tier === 'monthly'
                      ? t('tierMonthly')
                      : item.tier === 'weekly'
                      ? t('tierWeekly')
                      : item.tier === 'daily'
                      ? t('tierDaily')
                      : t('tierHourly')}
                  </span>
                </div>

                {item.prize && (
                  <div className="absolute bottom-2.5 inset-x-3 text-white text-xs font-bold line-clamp-1 tabular-nums">
                    {item.prize.title} (<bdi dir="ltr">${item.prize.valuation_usd.toLocaleString()}</bdi>)
                  </div>
                )}
              </div>

              {/* Winner Details Body */}
              <div className="p-4 sm:p-5 space-y-3.5 text-start">
                {/* Winning Serial Ticket Row */}
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-muted/40">
                  <div className="flex items-center gap-2">
                    <Ticket className="h-4 w-4 text-primary" />
                    <span className="text-xs text-muted-foreground">{t('winnerTicketSerial')}</span>
                  </div>
                  <span className="font-bold text-sm text-primary tracking-wider tabular-nums">
                    <bdi dir="ltr">{item.winner?.winning_ticket_serial ?? '---'}</bdi>
                  </span>
                </div>

                {/* Winner Name & Flag Icon (Zero Country Names) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{t('winnerName')}</span>
                    <span className="font-bold text-foreground inline-flex items-center gap-1.5">
                      <span aria-hidden="true" className="text-sm leading-none select-none">
                        {countryCodeToFlagEmoji(item.winner?.country_code)}
                      </span>
                      <span>
                        {item.winner?.masked_name ?? (isAr ? 'سحب قيد المراجعة' : 'Verification pending')}
                      </span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                      {t('drawnAt')}
                    </span>
                    <span className="text-muted-foreground tabular-nums text-[11px]">
                      <bdi dir="ltr">
                        {new Date(item.concluded_at).toLocaleDateString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </bdi>
                    </span>
                  </div>
                </div>

                {(item.seed_commitment_hash || item.revealed_server_seed) && (
                  <div className="pt-2">
                    <SeedCommitmentBadge
                      commitmentHash={item.seed_commitment_hash}
                      revealedSeed={item.revealed_server_seed}
                      isDetailed={true}
                      className="w-full"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Delivery Confirmation & Stream Replay Link */}
            <div className="p-4 sm:p-5 pt-0 mt-2 space-y-2">
              <div className="flex items-center justify-between pt-2">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  {item.winner?.prize_delivered ? t('prizeDelivered') : t('prizeProcessing')}
                </span>

                {item.broadcast_replay_url && /^https?:\/\//i.test(item.broadcast_replay_url) && (
                  <a
                    href={sanitizeCtaUrl(item.broadcast_replay_url, '#')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    <span>{t('watchReplay')}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {hasMoreToToggle && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => setVisibleCount(isExpanded ? 3 : 10)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-xs sm:text-sm font-bold text-content-primary transition-colors cursor-pointer"
          >
            {isExpanded ? (
              <>
                <span>{isAr ? 'طي القائمة (عرض أحدث 3 فائزين)' : 'Show Less (Latest 3 Winners)'}</span>
                <ChevronUp className="w-4 h-4 text-primary" />
              </>
            ) : (
              <>
                <span>
                  {isAr
                    ? `عرض المزيد من الفائزين (آخر ${cappedDraws.length} سحوبات)`
                    : `Show More Winners (Last ${cappedDraws.length} Draws)`}
                </span>
                <ChevronDown className="w-4 h-4 text-primary" />
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}


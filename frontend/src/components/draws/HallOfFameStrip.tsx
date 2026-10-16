'use client';

import React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ConcludedDrawItem } from '@/types/draws';
import { countryCodeToFlagEmoji } from '@/components/layout/ActivityTicker';
import { Trophy, CheckCircle2, Ticket } from 'lucide-react';

interface HallOfFameStripProps {
  draws: ConcludedDrawItem[];
}

export function HallOfFameStrip({ draws }: HallOfFameStripProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const t = useTranslations('draws');

  const verifiedWinners = (draws || []).filter((d) => d.winner).slice(0, 6);

  if (verifiedWinners.length === 0) {
    return null;
  }

  return (
    <section
      aria-label={isAr ? 'قاعة الشرف — الفائزون الموثقون' : 'Hall of Fame — Verified Winners'}
      className="rounded-xl bg-surface border border-border-subtle p-4 sm:p-5 space-y-3.5"
    >
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="inline-flex items-center gap-2 bg-transparent border-0 p-0">
          <Trophy className="w-4 h-4 text-brand-gold shrink-0" />
          <h2 className="text-sm sm:text-base font-extrabold text-content-primary">
            {isAr ? 'قاعة الشرف — أحدث الفائزين الموثقين' : 'Hall of Fame — Latest Verified Winners'}
          </h2>
        </div>

        <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-xs font-semibold text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{t('prizeDelivered')}</span>
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {verifiedWinners.map((item) => {
          const flag = countryCodeToFlagEmoji(item.winner?.country_code);
          return (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 p-3 rounded-lg bg-surface-secondary border border-border-subtle/70"
            >
              <div className="min-w-0 space-y-0.5 text-start">
                <div className="flex items-center gap-1.5 text-xs font-bold text-content-primary truncate">
                  <span aria-hidden="true" className="text-sm leading-none select-none">
                    {flag}
                  </span>
                  <span className="truncate">{item.winner?.masked_name}</span>
                </div>
                <div className="inline-flex items-center gap-1 bg-transparent border-0 p-0 text-[11px] text-content-secondary font-mono tabular-nums">
                  <Ticket className="w-3 h-3 text-primary shrink-0" />
                  <bdi dir="ltr">{item.winner?.winning_ticket_serial}</bdi>
                </div>
              </div>

              <div className="text-end shrink-0">
                <span className="block text-sm font-black text-brand-gold font-mono tabular-nums">
                  <bdi dir="ltr">${(item.prize?.valuation_usd || 0).toLocaleString()}</bdi>
                </span>
                <span className="inline-flex items-center gap-1 bg-transparent border-0 p-0 text-[10px] text-content-muted font-medium">
                  {item.tier === 'monthly'
                    ? t('tierMonthly')
                    : item.tier === 'weekly'
                    ? t('tierWeekly')
                    : t('tierDaily')}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Link } from '@/i18n/routing';
import { useTranslations, useLocale } from 'next-intl';
import { useActiveDraws, useGrandPrizeDraw } from '@/hooks/useDraws';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import { CountdownClock } from './CountdownClock';
import { PulsatingLockBadge } from './PulsatingLockBadge';
import { SeedCommitmentBadge } from './SeedCommitmentBadge';
import { ArrowRight, Gift } from 'lucide-react';

export function HeroGrandPrizeCountdown() {
  const t = useTranslations('draws');
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { data: cmsData } = useSiteWideCms();
  const raffleCms = cmsData?.sections?.raffle_arena;
  const bannerCms = cmsData?.sections?.promotional_banner;
  const { draws, serverTimeUtc, isLoading } = useActiveDraws();
  const { grandDraw } = useGrandPrizeDraw();
  const [isLocallyLocked, setIsLocallyLocked] = useState(false);

  if (isLoading || !grandDraw || !grandDraw.prize) {
    return null;
  }

  const isLocked = isLocallyLocked || grandDraw.status === 'locked';

  const monthlyDraw = draws.find((d) => d.tier === 'monthly') ?? grandDraw;
  const weeklyDraw = draws.find((d) => d.tier === 'weekly') ?? null;
  const dailyDraw = draws.find((d) => d.tier === 'daily') ?? null;

  const serverNowMs = new Date(serverTimeUtc).getTime();
  const isAnyDrawWithinTenMinutes = draws.some((d) => {
    const remainingMs = new Date(d.ends_at).getTime() - serverNowMs;
    return remainingMs <= 10 * 60 * 1000;
  });

  const threeTierTimers = [
    {
      key: 'monthly',
      draw: monthlyDraw,
      labelAr: 'السحب الشهري الكبير',
      labelEn: 'Monthly Grand Draw',
      amountUsd: '$100,000',
      poolLabelAr: 'شريط ذهبي U • 120,000 تذكرة',
      poolLabelEn: 'Gold U-Track • 120,000 Tickets',
      accentClass: 'text-brand-gold',
      dotClass: 'bg-brand-gold',
    },
    {
      key: 'weekly',
      draw: weeklyDraw,
      labelAr: 'السحب الأسبوعي الكبير',
      labelEn: 'Weekly Major Draw',
      amountUsd: '$30,000',
      poolLabelAr: 'شريط أخضر U • 4,000+ تذكرة',
      poolLabelEn: 'Green U-Track • 4,000+ Tickets',
      accentClass: 'text-emerald-400',
      dotClass: 'bg-emerald-400',
    },
    {
      key: 'daily',
      draw: dailyDraw,
      labelAr: 'السحب اليومي النقدي',
      labelEn: 'Daily Cash Draw',
      amountUsd: '$6,000',
      poolLabelAr: 'شريط أزرق مستقيم • 500+ تذكرة',
      poolLabelEn: 'Blue Straight Track • 500+ Tickets',
      accentClass: 'text-blue-400',
      dotClass: 'bg-blue-400',
    },
  ];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border-subtle bg-surface p-5 sm:p-8 my-6 space-y-6">
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
        {/* Left Column: Copy, Valuation & Call to Action */}
        <div className="lg:col-span-7 space-y-4 text-start">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-brand-gold">
              {(isAr ? raffleCms?.hero_badge_ar : raffleCms?.hero_badge_en) || t('heroMarqueeBadge')}
            </span>
            <span className="text-content-muted text-xs">•</span>
            <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-semibold text-emerald-400">
              {grandDraw.badge_label}
            </span>
            {isAnyDrawWithinTenMinutes && (
              <>
                <span className="text-content-muted text-xs">•</span>
                <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-xs font-bold text-rose-400">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                  <span>{isAr ? 'اقترب موعد السحب المباشر!' : 'Live Draw Starting Within 10 Mins!'}</span>
                </span>
              </>
            )}
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-content-primary leading-tight">
              {isAr
                ? '100,000$ كاش شهرياً • 30,000$ أسبوعياً • 6,000$ يومياً'
                : '$100,000 Monthly • $30,000 Weekly • $6,000 Daily Cash Draws'}
            </h2>
            <p className="text-sm text-content-secondary leading-relaxed max-w-2xl">
              {(isAr
                ? (raffleCms?.hero_description_ar || bannerCms?.subheadline_ar)
                : (raffleCms?.hero_description_en || bannerCms?.subheadline_en)) ||
                t('heroMarqueeSubtitle')}
            </p>
          </div>

          {/* USD-Only Prize Valuation with numeric isolation architecture */}
          <div className="inline-flex flex-wrap items-center gap-2.5 bg-transparent border-0 p-0 tabular-nums">
            <span className="text-xs text-content-secondary font-semibold">
              {t('prizeValueUsd')}:
            </span>
            <span className="text-xl sm:text-2xl font-black text-brand-gold">
              <bdi dir="ltr" className="tabular-nums">
                ${grandDraw.prize?.valuation_usd ? grandDraw.prize.valuation_usd.toLocaleString() : '100,000'}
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
              <span>{isAr ? 'مشاهدة السحوبات المباشرة' : 'Watch Live Draws'}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </Link>

            <Link
              href="/#catalog"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-surface-secondary hover:bg-surface-elevated text-content-primary text-xs sm:text-sm font-semibold transition-colors"
            >
              <Gift className="h-4 w-4 text-accent" />
              <span>{t('browseCoursesToEnter')}</span>
            </Link>
          </div>
        </div>

        {/* Right Column: Live Countdown Box & Grand Prize Image */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center space-y-3">
          <div className="group relative aspect-16/10 w-full max-w-md rounded-xl overflow-hidden border border-border-subtle">
            <Image
              src={grandDraw.prize?.image_url || '/assets/prizes/default.png'}
              alt={grandDraw.prize?.title || ''}
              fill
              sizes="(max-width: 768px) 100vw, 400px"
              className="object-cover"
              priority
            />
            <div className="absolute inset-0 bg-black/45" />
            <div className="absolute bottom-2.5 inset-x-3 text-white text-xs font-semibold text-center">
              {grandDraw.prize?.title}
            </div>
          </div>

          {/* Live Synchronized Countdown Widget */}
          <div className="w-full max-w-md p-4 rounded-xl bg-surface-secondary/70 text-center">
            {isLocked ? (
              <PulsatingLockBadge
                executionType={grandDraw.execution_type}
                broadcastUrl={grandDraw.broadcast_url}
              />
            ) : (
              <div className="flex flex-col items-center">
                <span className="inline-flex items-center bg-transparent border-0 p-0 text-[11px] font-semibold text-content-secondary mb-2">
                  {t('lockedStatus').split('•')[0]}
                </span>
                <CountdownClock
                  targetDate={grandDraw.ends_at}
                  serverTimeUtc={serverTimeUtc}
                  onExpire={() => setIsLocallyLocked(true)}
                  size="lg"
                  showDays={true}
                />
              </div>
            )}

            {grandDraw.seed_commitment_hash && (
              <div className="pt-2.5 mt-2.5">
                <SeedCommitmentBadge
                  commitmentHash={grandDraw.seed_commitment_hash}
                  revealedSeed={grandDraw.revealed_server_seed}
                  className="w-full"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3 Cash Draw Timers Strip ($100,000 Monthly • $30,000 Weekly • $6,000 Daily) */}
      <div className="pt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
        {threeTierTimers.map((tierItem) => {
          const targetEndsAt = tierItem.draw?.ends_at ?? grandDraw.ends_at;
          return (
            <Link
              key={tierItem.key}
              href="/raffle"
              className="flex flex-col justify-between p-4 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle transition-colors group"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${tierItem.dotClass} shrink-0`} />
                  <span className="text-xs font-bold text-content-primary">
                    {isAr ? tierItem.labelAr : tierItem.labelEn}
                  </span>
                </div>
                <bdi dir="ltr" className={`text-base font-black tabular-nums ${tierItem.accentClass}`}>
                  {tierItem.amountUsd}
                </bdi>
              </div>

              <div className="py-1 flex justify-center">
                <CountdownClock
                  targetDate={targetEndsAt}
                  serverTimeUtc={serverTimeUtc}
                  size="sm"
                  showDays={tierItem.key !== 'daily'}
                />
              </div>

              <div className="mt-3 pt-2 flex items-center justify-between text-[11px] text-content-muted">
                <span>{isAr ? tierItem.poolLabelAr : tierItem.poolLabelEn}</span>
                <span className="font-bold text-primary group-hover:underline">
                  {isAr ? 'شاهد الشريط ←' : 'View Track →'}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

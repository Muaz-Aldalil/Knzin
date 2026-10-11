'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Link } from '@/i18n/routing';
import { useTranslations, useLocale } from 'next-intl';
import { useGrandPrizeDraw } from '@/hooks/useDraws';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import { CountdownClock } from './CountdownClock';
import { PulsatingLockBadge } from './PulsatingLockBadge';
import { SeedCommitmentBadge } from './SeedCommitmentBadge';
import { Sparkles, ArrowRight, ShieldCheck, Gift } from 'lucide-react';

export function HeroGrandPrizeCountdown() {
  const t = useTranslations('draws');
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { data: cmsData } = useSiteWideCms();
  const raffleCms = cmsData?.sections?.raffle_arena;
  const bannerCms = cmsData?.sections?.promotional_banner;
  const { grandDraw, serverTimeUtc, isLoading } = useGrandPrizeDraw();
  const [isLocallyLocked, setIsLocallyLocked] = useState(false);

  if (isLoading || !grandDraw || !grandDraw.prize) {
    return null;
  }

  const isLocked = isLocallyLocked || grandDraw.status === 'locked';

  return (
    <div className="relative overflow-hidden rounded-3xl border-2 border-brand-gold/40 bg-gradient-to-br from-brand-gold/15 via-surface-primary to-surface-primary p-6 sm:p-10 shadow-2xl shadow-brand-gold/10 my-8 backdrop-blur-2xl">
      {/* Decorative Background Glow */}
      <div className="pointer-events-none absolute -top-24 -end-24 h-96 w-96 rounded-full bg-brand-gold/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -start-24 h-96 w-96 rounded-full bg-primary/20 blur-3xl" />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Column: Copy, Valuation & Call to Action */}
        <div className="lg:col-span-7 space-y-5 text-start">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-brand-gold bg-brand-gold/15 border border-brand-gold/30 shadow-xs">
              <Sparkles className="h-3.5 w-3.5 fill-current" />
              {(isAr ? raffleCms?.hero_badge_ar : raffleCms?.hero_badge_en) || t('heroMarqueeBadge')}
            </span>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-content-secondary bg-surface-secondary/80 border border-border-subtle">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              {grandDraw.badge_label}
            </span>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-content-primary leading-tight">
              {grandDraw.prize?.title}
            </h2>
            <p className="text-sm md:text-base text-content-secondary leading-relaxed max-w-2xl">
              {(isAr ? (raffleCms?.hero_description_ar || bannerCms?.subheadline_ar) : (raffleCms?.hero_description_en || bannerCms?.subheadline_en)) || t('heroMarqueeSubtitle')}
            </p>
          </div>

          {/* Price valuation pill with numeric isolation architecture */}
          <div className="inline-flex flex-wrap items-center gap-2.5 sm:gap-3 px-5 py-2.5 rounded-2xl bg-surface-elevated/90 border border-brand-gold/30 shadow-md">
            <span className="text-xs text-content-secondary uppercase font-bold">
              {t('approxIqd')}:
            </span>
            <span className="text-xl sm:text-2xl font-black text-content-primary">
              <bdi dir="ltr" className="font-mono">
                ${grandDraw.prize?.valuation_usd ? grandDraw.prize.valuation_usd.toLocaleString() : '0'}
              </bdi>
            </span>
            {grandDraw.prize?.display_iqd_label && (
              <span className="text-xs sm:text-sm font-extrabold text-brand-gold bg-brand-gold/15 px-2.5 py-1 rounded-lg border border-brand-gold/30">
                <bdi dir="ltr" className="font-mono">
                  {grandDraw.prize.display_iqd_label}
                </bdi>
              </span>
            )}
          </div>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <Link
              href="/#catalog"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-l from-brand-gold to-brand-gold-hover text-brand-navy-dark text-sm font-black shadow-lg shadow-brand-gold/25 hover:shadow-brand-gold/40 hover:-translate-y-0.5 transition-all duration-200"
            >
              <Gift className="h-4 w-4" />
              <span>{t('browseCoursesToEnter')}</span>
            </Link>

            <Link
              href="/raffle"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-surface-primary/80 text-content-primary text-sm font-bold hover:bg-surface-elevated transition-all border border-border-subtle hover:border-brand-gold/40 hover:-translate-y-0.5 backdrop-blur-md"
            >
              <span>{t('tabActive')}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </Link>
          </div>
        </div>

        {/* Right Column: Live Countdown Box & Grand Prize Image */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center space-y-4">
          <div className="group relative aspect-16/10 w-full max-w-md rounded-2xl overflow-hidden border-2 border-brand-gold/30 shadow-xl">
            <Image
              src={grandDraw.prize?.image_url || '/assets/prizes/default.png'}
              alt={grandDraw.prize?.title || ''}
              fill
              sizes="(max-width: 768px) 100vw, 400px"
              className="object-cover group-hover:scale-105 transition-transform duration-500"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
            <div className="absolute bottom-3 inset-x-3 text-white text-xs font-bold text-center">
              {grandDraw.prize?.title}
            </div>
          </div>

          {/* Live Synchronized Countdown Widget */}
          <div className="w-full max-w-md p-5 rounded-2xl bg-surface-primary/95 backdrop-blur-xl border border-brand-gold/30 shadow-lg text-center">
            {isLocked ? (
              <PulsatingLockBadge
                executionType={grandDraw.execution_type}
                broadcastUrl={grandDraw.broadcast_url}
              />
            ) : (
              <div className="flex flex-col items-center">
                <span className="text-xs font-bold text-brand-gold uppercase tracking-widest mb-3 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t('lockedStatus').split('•')[0]}</span>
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
              <div className="pt-3 border-t border-border-subtle/60 mt-3">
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
    </div>
  );
}

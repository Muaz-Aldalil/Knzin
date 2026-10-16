'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Link } from '@/i18n/routing';
import { useTranslations } from 'next-intl';
import { DrawItem } from '@/types/draws';
import { CountdownClock } from './CountdownClock';
import { PulsatingLockBadge } from './PulsatingLockBadge';
import { DrawTermsAccordion } from './DrawTermsAccordion';
import { SeedCommitmentBadge } from './SeedCommitmentBadge';
import { ShieldCheck, Sparkles, BookOpen, Gift } from 'lucide-react';

interface DrawCardProps {
  draw: DrawItem;
  serverTimeUtc?: string;
  className?: string;
  isTermsOpen?: boolean;
  onToggleTerms?: () => void;
}

export function DrawCard({
  draw,
  serverTimeUtc,
  className = '',
  isTermsOpen,
  onToggleTerms,
}: DrawCardProps) {
  const t = useTranslations('draws');
  const [isLocallyLocked, setIsLocallyLocked] = useState(draw.status === 'locked');

  const isLocked = isLocallyLocked || draw.status === 'locked';

  // Tier color styling
  const tierColorBadge =
    draw.tier === 'monthly'
      ? 'text-amber-400'
      : draw.tier === 'weekly'
      ? 'text-primary'
      : draw.tier === 'daily'
      ? 'text-emerald-400'
      : 'text-primary';

  const tierName =
    draw.tier === 'monthly'
      ? t('tierMonthly')
      : draw.tier === 'weekly'
      ? t('tierWeekly')
      : draw.tier === 'daily'
      ? t('tierDaily')
      : t('tierHourly');

  return (
    <div
      className={`group relative flex flex-col rounded-xl bg-surface border border-border-subtle hover:border-border transition-colors duration-150 overflow-hidden ${className}`}
    >
      <div>
        {/* Prize Image Container */}
        <div className="relative aspect-16/10 w-full overflow-hidden bg-surface-secondary">
          {draw.prize?.image_url ? (
            <Image
              src={draw.prize.image_url}
              alt={draw.prize.title || draw.title}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-surface-secondary">
              <Gift className="h-10 w-10 text-content-muted/40" />
            </div>
          )}

          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />

          {/* Tier & High-Trust Inline Labels (Borderless over image backdrop) */}
          <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-xs font-bold drop-shadow-sm ${tierColorBadge}`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {tierName}
            </span>

            <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-[11px] font-semibold text-white/95 drop-shadow-sm">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              {draw.badge_label}
            </span>
          </div>

          {/* USD Valuation Floating Banner */}
          {draw.prize && (
            <div className="absolute bottom-2.5 inset-x-3 flex items-end justify-between">
              <div className="bg-surface/95 px-2.5 py-1 rounded-lg tabular-nums">
                <p className="text-[10px] text-content-muted font-medium">
                  {t('prizeValueUsd')}
                </p>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-extrabold text-base text-content-primary font-mono tabular-nums">
                    <bdi dir="ltr">${draw.prize.valuation_usd.toLocaleString()}</bdi>
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Content Body */}
        <div className="p-4 space-y-3.5 text-start">
          <div>
            <h3 className="text-[15px] sm:text-base font-bold text-content-primary line-clamp-1 group-hover:text-primary transition-colors">
              {draw.title}
            </h3>
            <p className="text-xs text-content-secondary mt-1 line-clamp-2 leading-relaxed">
              {draw.prize?.description || draw.prize?.title || ''}
            </p>
          </div>

          {/* Countdown or Locked State */}
          <div className="p-3 rounded-lg bg-surface-secondary/70">
            {isLocked ? (
              <PulsatingLockBadge
                executionType={draw.execution_type}
                broadcastUrl={draw.broadcast_url}
              />
            ) : (
              <div className="flex flex-col items-center justify-center py-0.5">
                <p className="text-[11px] font-semibold text-content-secondary mb-1.5">
                  {t('tabActive')}
                </p>
                <CountdownClock
                  targetDate={draw.ends_at}
                  serverTimeUtc={serverTimeUtc}
                  onExpire={() => setIsLocallyLocked(true)}
                  size={draw.tier === 'monthly' ? 'lg' : 'md'}
                />
              </div>
            )}
          </div>

          {draw.seed_commitment_hash && (
            <SeedCommitmentBadge
              commitmentHash={draw.seed_commitment_hash}
              revealedSeed={draw.revealed_server_seed}
              className="w-full"
            />
          )}
        </div>
      </div>

      {/* Footer & Action CTAs */}
      <div className="p-4 pt-0 space-y-2.5 mt-auto">
        {/* Course Entry CTA (Solid high-contrast fill per Law 2) */}
        <Link
          href="/#catalog"
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-bold transition-colors"
        >
          <Gift className="h-4 w-4" />
          <span>{t('browseCoursesToEnter')}</span>
        </Link>

        {/* Terms Accordion */}
        <DrawTermsAccordion
          tier={draw.tier}
          isOpen={isTermsOpen}
          onToggle={onToggleTerms}
        />
      </div>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Link } from '@/i18n/routing';
import { useLocale, useTranslations } from 'next-intl';
import { useQueryClient } from '@tanstack/react-query';
import { DrawItem } from '@/types/draws';
import { usePublicLandingCms } from '@/hooks/admin/useAdminCms';
import { apiClient } from '@/lib/api-client';
import { sanitizeCtaUrl } from '@/lib/safe-url';
import { CountdownClock } from './CountdownClock';
import { PulsatingLockBadge } from './PulsatingLockBadge';
import { DrawTermsAccordion } from './DrawTermsAccordion';
import { ShieldCheck, Sparkles, Gift, CheckCircle2 } from 'lucide-react';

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
  const locale = useLocale();
  const isAr = locale === 'ar';
  const queryClient = useQueryClient();
  const { data: cmsData } = usePublicLandingCms();
  const raffleCms = cmsData?.sections?.raffle_arena;
  const [isLocallyLocked, setIsLocallyLocked] = useState(draw.status === 'locked');
  const isConcluded = draw.status === 'completed' || Boolean(draw.concluded_at);
  const isLocked = !isConcluded && (isLocallyLocked || draw.status === 'locked');

  useEffect(() => {
    const endsAtMs = new Date(draw.ends_at).getTime();
    if (draw.status === 'active' && Number.isFinite(endsAtMs) && endsAtMs > Date.now()) {
      setIsLocallyLocked(false);
    }
  }, [draw.ends_at, draw.status]);

  useEffect(() => {
    const isMockDraw = String(draw.id).startsWith('draw-');
    if (!isLocked || isConcluded || isMockDraw || draw.execution_type !== 'automated_electronic') {
      return;
    }

    let cancelled = false;
    apiClient('/draws/sync-lifecycle', { method: 'POST' })
      .catch(() => null)
      .finally(() => {
        if (cancelled) return;
        queryClient.invalidateQueries({ queryKey: ['draws', 'active'] });
        queryClient.invalidateQueries({ queryKey: ['draws', 'concluded'] });
        queryClient.invalidateQueries({ queryKey: ['notifications'] });
        queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] });
      });

    return () => {
      cancelled = true;
    };
  }, [isLocked, isConcluded, draw.id, draw.execution_type, queryClient]);

  // Tier color styling
  const tierColorBadge =
    draw.tier === 'monthly'
      ? 'text-amber-400'
      : draw.tier === 'weekly'
        ? 'text-emerald-400'
        : draw.tier === 'daily'
          ? 'text-primary'
          : 'text-violet-400';

  const cmsTierBadge =
    draw.tier === 'monthly'
      ? isAr
        ? raffleCms?.monthly_badge_ar
        : raffleCms?.monthly_badge_en
      : draw.tier === 'weekly'
        ? isAr
          ? raffleCms?.weekly_badge_ar
          : raffleCms?.weekly_badge_en
        : draw.tier === 'daily'
          ? isAr
            ? raffleCms?.daily_badge_ar
            : raffleCms?.daily_badge_en
          : undefined;

  const cmsTierDescription =
    draw.tier === 'monthly'
      ? isAr
        ? raffleCms?.monthly_description_ar
        : raffleCms?.monthly_description_en
      : draw.tier === 'weekly'
        ? isAr
          ? raffleCms?.weekly_description_ar
          : raffleCms?.weekly_description_en
        : draw.tier === 'daily'
          ? isAr
            ? raffleCms?.daily_description_ar
            : raffleCms?.daily_description_en
          : undefined;

  const tierName =
    cmsTierBadge ||
    (draw.tier === 'monthly'
      ? t('tierMonthly')
      : draw.tier === 'weekly'
        ? t('tierWeekly')
        : draw.tier === 'daily'
          ? t('tierDaily')
          : t('tierHourly'));

  const ctaLabel =
    (isAr ? raffleCms?.cta_label_ar : raffleCms?.cta_label_en) || t('browseCoursesToEnter');
  const ctaUrl = sanitizeCtaUrl(raffleCms?.cta_url, '/#catalog');

  const valuationUsd =
    draw.prize?.valuation_usd ??
    (draw.tier === 'monthly'
      ? 100000
      : draw.tier === 'weekly'
        ? 30000
        : draw.tier === 'daily'
          ? 6000
          : 100);

  return (
    <div
      data-testid={`rich-draw-card-${draw.tier}`}
      className={`group relative flex flex-col justify-between rounded-2xl bg-surface border border-border-subtle hover:border-border shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden ${className}`}
    >
      <div>
        {/* 16:10 Hero Prize Image Header */}
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-secondary">
          {draw.prize?.image_url ? (
            <Image
              src={draw.prize.image_url}
              alt={draw.prize.title || draw.title}
              fill
              unoptimized
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-surface-secondary">
              <Gift className="h-10 w-10 text-content-muted/40" />
            </div>
          )}

          {/* Dark Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

          {/* Tier & High-Trust Inline Labels (Borderless over image backdrop) */}
          <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-xs font-bold drop-shadow-sm ${tierColorBadge}`}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>{tierName}</span>
            </span>

            {draw.badge_label && (
              <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-[11px] font-semibold text-white/95 drop-shadow-sm">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <span>{draw.badge_label}</span>
              </span>
            )}
          </div>

          {/* USD-Only Valuation Floating Banner */}
          <div className="absolute bottom-2.5 inset-x-3 flex items-end justify-between">
            <div className="inline-flex flex-col bg-black/75 backdrop-blur-md border border-amber-500/40 px-3.5 py-1.5 rounded-xl shadow-lg tabular-nums">
              <p className="text-[10px] text-slate-300 font-medium">
                {t('prizeValueUsd')}
              </p>
              <div className="flex items-baseline gap-1.5">
                <span
                  data-testid={`draw-card-usd-amount-${draw.tier}`}
                  className="font-black text-lg sm:text-xl text-amber-400 font-mono tabular-nums"
                >
                  <bdi dir="ltr">${valuationUsd.toLocaleString()} USD</bdi>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5 space-y-3.5 text-start">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-content-primary line-clamp-2 group-hover:text-primary transition-colors">
              {draw.title}
            </h3>
            <p className="text-xs sm:text-sm text-content-secondary mt-1 line-clamp-2 leading-relaxed">
              {cmsTierDescription || draw.prize?.description || draw.prize?.title || ''}
            </p>
          </div>

          {/* Countdown, Locked, or 5-Minute Concluded Showcase State */}
          <div className="p-3 rounded-xl bg-surface-secondary/70 border border-border-subtle">
            {isConcluded ? (
              <div
                data-testid={`draw-card-concluded-state-${draw.tier}`}
                className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-emerald-600 dark:text-emerald-400"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-500" />
                  <div className="text-start">
                    <p className="font-bold text-xs sm:text-sm leading-tight">
                      {isAr ? 'تم إجراء السحب وإعلان الفائز' : 'Draw Concluded — Winner Announced'}
                    </p>
                    {(draw.winner_summary?.winning_ticket_serial || draw.track_config?.pointer_target_serial) && (
                      <p className="text-[11px] text-content-secondary mt-0.5 font-mono">
                        <bdi dir="ltr">
                          {draw.winner_summary?.winning_ticket_serial || draw.track_config?.pointer_target_serial}
                        </bdi>
                        {draw.winner_summary?.masked_name ? ` • ${draw.winner_summary.masked_name}` : ''}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : isLocked ? (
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
        </div>
      </div>

      {/* Footer & Action CTAs */}
      <div className="p-4 sm:p-5 pt-0 space-y-2.5 mt-auto">
        {/* Course Entry CTA (Solid high-contrast fill per Law 2) */}
        <Link
          href={ctaUrl}
          className="min-h-11 w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-bold shadow-md transition-colors"
        >
          <Gift className="h-4 w-4 shrink-0" />
          <span>{ctaLabel}</span>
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

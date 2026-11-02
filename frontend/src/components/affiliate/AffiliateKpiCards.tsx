'use client';

import { useState, useRef, useEffect } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Wallet, Clock, TrendingUp, Users, ArrowUpRight } from 'lucide-react';
import { AffiliateKpis } from '@/hooks/useAffiliateDashboard';

interface AffiliateKpiCardsProps {
  kpis: AffiliateKpis;
  minimumPayoutCents?: number;
  onRequestPayoutClick?: () => void;
}

export function AffiliateKpiCards({
  kpis,
  minimumPayoutCents = 1500,
  onRequestPayoutClick,
}: AffiliateKpiCardsProps) {
  const t = useTranslations('affiliate');
  const locale = useLocale();
  const isAr = locale === 'ar';
  const [showMinTooltip, setShowMinTooltip] = useState(false);
  const tooltipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (tooltipTimerRef.current) clearTimeout(tooltipTimerRef.current);
    };
  }, []);

  const isEligibleForPayout = kpis.unpaid_available_cents >= minimumPayoutCents;

  const handleKpiPayoutClick = () => {
    if (!isEligibleForPayout) {
      setShowMinTooltip(true);
      if (tooltipTimerRef.current) clearTimeout(tooltipTimerRef.current);
      tooltipTimerRef.current = setTimeout(() => setShowMinTooltip(false), 3500);
      return;
    }
    setShowMinTooltip(false);
    onRequestPayoutClick?.();
  };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {/* 1. Unpaid Available Balance */}
      <div className="col-span-2 sm:col-span-1 bg-surface border border-border-subtle rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs relative flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-2.5 sm:mb-3">
            <span className="text-[11px] sm:text-xs font-semibold text-content-secondary">
              {t('unpaidAvailable')}
            </span>
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-surface-secondary text-emerald-500 flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="text-xl sm:text-3xl font-black text-content-primary tracking-tight tabular-nums">
            {kpis.unpaid_available_formatted}
          </div>
          <div className="mt-1 text-[11px] sm:text-xs text-content-secondary tabular-nums">
            USD ($15.00 min)
          </div>
        </div>

        {onRequestPayoutClick && (
          <div className="relative mt-3.5 pt-3 border-t border-border-subtle">
            {showMinTooltip && !isEligibleForPayout && (
              <div
                role="tooltip"
                data-testid="kpi-min-withdraw-tooltip"
                aria-label="Minimum withdraw is $15"
                className="absolute bottom-full inset-x-0 mx-auto mb-2 w-max max-w-[240px] px-3 py-1.5 rounded-xl bg-surface border border-border-subtle text-content-primary text-xs font-bold shadow-lg z-20 pointer-events-none"
              >
                {isAr
                  ? 'الحد الأدنى للسحب هو 15$ (Minimum withdraw is $15)'
                  : 'Minimum withdraw is $15'}
              </div>
            )}
            <button
              onClick={handleKpiPayoutClick}
              aria-disabled={!isEligibleForPayout}
              className={`w-full min-h-10 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                isEligibleForPayout
                  ? 'bg-primary hover:bg-primary-hover text-white cursor-pointer'
                  : 'bg-surface-secondary text-content-muted border border-border-subtle opacity-60 cursor-not-allowed'
              }`}
              type="button"
            >
              <span>{t('requestPayout')}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* 2. Pending / Instant Commission Balance */}
      <div className="bg-surface border border-border-subtle rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-2.5 sm:mb-3 gap-2">
            <span className="text-[11px] sm:text-xs font-semibold text-content-secondary line-clamp-1">
              {t('unpaidPending')}
            </span>
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-surface-secondary text-amber-500 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="text-lg sm:text-3xl font-black text-content-primary tracking-tight tabular-nums">
            {kpis.unpaid_pending_formatted}
          </div>
          <div className="mt-1 text-[11px] sm:text-xs text-content-secondary">
            40% Instant Cash Commission
          </div>
        </div>
      </div>

      {/* 3. Total Earned / Withdrawn */}
      <div className="bg-surface border border-border-subtle rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-2.5 sm:mb-3 gap-2">
            <span className="text-[11px] sm:text-xs font-semibold text-content-secondary line-clamp-1">
              {t('totalEarned')}
            </span>
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-surface-secondary text-primary flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="text-lg sm:text-3xl font-black text-content-primary tracking-tight tabular-nums">
            {kpis.total_earned_formatted}
          </div>
          <div className="mt-1 text-[11px] sm:text-xs text-content-secondary tabular-nums truncate">
            {t('totalWithdrawn')}: {kpis.total_withdrawn_formatted}
          </div>
        </div>
      </div>

      {/* 4. Anonymous Referred Users Counters: Users Who Purchased Courses & Accounts Created */}
      <div
        data-testid="affiliate-kpi-referred-users"
        className="col-span-2 sm:col-span-1 bg-surface border border-border-subtle rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center justify-between mb-2.5 sm:mb-3 gap-2">
            <span className="text-[11px] sm:text-xs font-semibold text-content-secondary">
              {t('referredBuyers')}
            </span>
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-surface-secondary text-accent flex items-center justify-center shrink-0">
              <Users className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div
            data-testid="kpi-referred-buyers-count"
            className="text-lg sm:text-3xl font-black text-content-primary tracking-tight tabular-nums"
          >
            {kpis.referred_buyers_count ?? kpis.total_referred_orders_count ?? 0}
          </div>
          <div
            data-testid="kpi-accounts-created-count"
            className="mt-1 text-[11px] sm:text-xs text-content-secondary tabular-nums"
          >
            {kpis.accounts_created_count ?? 0} {t('accountsCreated')}
          </div>
        </div>
      </div>
    </div>
  );
}

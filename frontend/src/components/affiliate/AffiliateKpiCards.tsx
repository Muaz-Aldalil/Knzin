'use client';

import { useTranslations } from 'next-intl';
import { Wallet, Clock, TrendingUp, Ticket, ArrowUpRight } from 'lucide-react';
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

  const isEligibleForPayout = kpis.unpaid_available_cents >= minimumPayoutCents;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {/* 1. Unpaid Available Balance */}
      <div className="col-span-2 sm:col-span-1 bg-surface border border-border-subtle rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs relative overflow-hidden flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-2.5 sm:mb-3">
            <span className="text-[11px] sm:text-xs font-semibold text-content-secondary uppercase tracking-wider">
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
          <div className="mt-3.5 pt-3 border-t border-border-subtle">
            <button
              onClick={onRequestPayoutClick}
              className={`w-full min-h-10 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isEligibleForPayout
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                  : 'bg-brand-gold/15 hover:bg-brand-gold/25 text-brand-gold border border-brand-gold/30'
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
            <span className="text-[11px] sm:text-xs font-semibold text-content-secondary uppercase tracking-wider line-clamp-1">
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
            <span className="text-[11px] sm:text-xs font-semibold text-content-secondary uppercase tracking-wider line-clamp-1">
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

      {/* 4. Referred Orders & Co-Prize Tickets */}
      <div className="col-span-2 sm:col-span-1 bg-surface border border-border-subtle rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-2.5 sm:mb-3 gap-2">
            <span className="text-[11px] sm:text-xs font-semibold text-content-secondary uppercase tracking-wider">
              {t('coPrizeTickets')}
            </span>
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-surface-secondary text-accent flex items-center justify-center shrink-0">
              <Ticket className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="text-lg sm:text-3xl font-black text-content-primary tracking-tight tabular-nums">
            {kpis.active_co_prize_tickets_count}
          </div>
          <div className="mt-1 text-[11px] sm:text-xs text-content-secondary tabular-nums">
            {kpis.total_referred_orders_count} {t('referredOrders')}
          </div>
        </div>
      </div>
    </div>
  );
}

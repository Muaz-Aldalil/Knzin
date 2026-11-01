'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient, ApiError } from '@/lib/api-client';

export interface TicketEligibilityTier {
  is_eligible: boolean;
  status: 'active' | 'concluded' | 'locked';
}

export interface TicketItem {
  id: string;
  serial_number: string;
  source_type?: 'purchase_included' | 'referral_signup_bonus';
  issued_at: string;
  originating_order_number: string | null;
  eligibility: {
    hourly?: TicketEligibilityTier;
    daily: TicketEligibilityTier;
    weekly?: TicketEligibilityTier;
    monthly: TicketEligibilityTier;
  };
}

export interface ActiveDrawMeta {
  id: string;
  title_ar: string;
  title_en: string;
  ends_at: string | null;
  status: string;
}

export interface PromotionalAwardItem {
  id: string;
  draw_id: string | null;
  award_title: string;
  award_details: string | null;
  reason: string;
  valuation_usd_cents: number;
  valuation_formatted: string;
  created_at: string | null;
}

export interface WalletPayoutItem {
  payout_number: string;
  amount_cents: number;
  amount_formatted: string;
  payout_method: string;
  status: 'requested' | 'processing' | 'completed' | 'rejected';
  admin_reference_number: string | null;
  admin_notes: string | null;
  created_at: string | null;
  processed_at: string | null;
}

export interface LearnerWalletSummary {
  available_cents: number;
  available_formatted: string;
  pending_cents: number;
  pending_formatted: string;
  lifetime_earned_cents: number;
  lifetime_earned_formatted: string;
  total_withdrawn_cents: number;
  total_withdrawn_formatted: string;
  minimum_payout_cents: number;
  minimum_payout_formatted: string;
  promotional_awards: PromotionalAwardItem[];
  recent_payouts: WalletPayoutItem[];
}

export interface LearnerTicketsData {
  total_tickets: number;
  server_time_utc: string;
  active_draws: {
    hourly?: ActiveDrawMeta;
    daily?: ActiveDrawMeta;
    weekly?: ActiveDrawMeta;
    monthly?: ActiveDrawMeta;
  };
  tickets: TicketItem[];
  wallet?: LearnerWalletSummary;
}

export interface UseLearnerTicketsOptions {
  enableCountdown?: boolean;
  summaryOnly?: boolean;
  enabled?: boolean;
}

const DEFAULT_WALLET: LearnerWalletSummary = {
  available_cents: 0,
  available_formatted: '$0.00',
  pending_cents: 0,
  pending_formatted: '$0.00',
  lifetime_earned_cents: 0,
  lifetime_earned_formatted: '$0.00',
  total_withdrawn_cents: 0,
  total_withdrawn_formatted: '$0.00',
  minimum_payout_cents: 100,
  minimum_payout_formatted: '$1.00',
  promotional_awards: [],
  recent_payouts: [],
};

export function useLearnerTickets(options?: UseLearnerTicketsOptions) {
  const enableCountdown = options?.enableCountdown ?? false;
  const summaryOnly = options?.summaryOnly ?? false;
  const isQueryEnabled = options?.enabled ?? true;
  const hasToken = typeof window !== 'undefined' ? !!localStorage.getItem('knzin_auth_token') : false;
  const lastRequestTimestampRef = useRef<number>(0);

  const [clockSkewMs, setClockSkewMs] = useState<number>(0);
  const [syncedCurrentTimeMs, setSyncedCurrentTimeMs] = useState<number>(Date.now());

  const query = useQuery<LearnerTicketsData, ApiError>({
    queryKey: summaryOnly ? ['learner', 'tickets', 'summary'] : ['learner', 'tickets'],
    queryFn: async () => {
      const requestStart = Date.now();
      lastRequestTimestampRef.current = requestStart;

      const endpoint = summaryOnly ? '/user/tickets?summary=1' : '/user/tickets';
      const data = await apiClient<LearnerTicketsData>(endpoint);

      // Discard stale out-of-order responses
      if (requestStart < lastRequestTimestampRef.current) {
        return data;
      }

      if (data.server_time_utc) {
        const serverMs = new Date(data.server_time_utc).getTime();
        const clientNow = Date.now();
        const roundTripEstimate = (clientNow - requestStart) / 2;
        const computedSkew = serverMs - (clientNow - roundTripEstimate);
        setClockSkewMs(computedSkew);
        setSyncedCurrentTimeMs(clientNow + computedSkew);
      }

      return data;
    },
    enabled: hasToken && isQueryEnabled,
    staleTime: 60 * 1000,
    refetchInterval: () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return false;
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return false;
      }
      return 2 * 60 * 1000;
    },
    refetchOnWindowFocus: false,
  });

  // Synchronized countdown ticker (runs only when countdown UI is actively visible)
  useEffect(() => {
    if (!enableCountdown) return;

    setSyncedCurrentTimeMs(Date.now() + clockSkewMs);
    const interval = setInterval(() => {
      setSyncedCurrentTimeMs(Date.now() + clockSkewMs);
    }, 1000);

    return () => clearInterval(interval);
  }, [clockSkewMs, enableCountdown]);

  const getTimeRemainingMs = useCallback(
    (targetDateIso: string | null | undefined): number => {
      if (!targetDateIso) return 0;
      const targetMs = new Date(targetDateIso).getTime();
      return Math.max(0, targetMs - syncedCurrentTimeMs);
    },
    [syncedCurrentTimeMs]
  );

  const isUnauthenticated = !hasToken || (query.error instanceof ApiError && query.error.httpStatus === 401);

  return {
    ticketsData: query.data ?? null,
    totalTickets: query.data?.total_tickets ?? 0,
    activeDraws: query.data?.active_draws ?? {},
    tickets: query.data?.tickets ?? [],
    wallet: query.data?.wallet ?? DEFAULT_WALLET,
    isEmpty: query.isSuccess && (!query.data?.tickets || query.data.tickets.length === 0),
    isLoading: query.isLoading,
    isError: query.isError && !isUnauthenticated,
    error: query.error,
    isUnauthenticated,
    clockSkewMs,
    syncedCurrentTimeMs,
    getTimeRemainingMs,
    refetch: query.refetch,
  };
}

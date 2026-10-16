'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, ApiError } from '@/lib/api-client';

export type FinancialPeriod =
  | '7d'
  | '15d'
  | '30d'
  | 'this_month'
  | 'last_month'
  | 'month'
  | 'all';

export interface DailyFinancialRow {
  date: string;
  orders_count: number;
  gross_sales_cents: number;
  promoter_commission_40_cents: number;
  platform_net_profit_cents: number;
  net_platform_profit_cents: number;
}

export interface WinnerAuditRow {
  id: string;
  draw_id: string;
  draw_title_ar: string;
  draw_title_en: string;
  tier: string;
  prize_valuation_usd: number;
  winning_ticket_serial: string;
  selection_mode: 'targeted' | 'random_real' | string;
  source_type: 'admin_reserve' | 'course_bundle' | 'course_part' | 'admin_grant' | string;
  winner_masked_name: string;
  order_revenue_cents: number;
  drawn_at?: string | null;
}

export interface WinnersBreakdownData {
  triggered_count: number;
  triggered_winners_count: number;
  triggered_valuation_cents: number;
  triggered_winners_prize_total_usd: number;
  auto_random_count: number;
  auto_random_winners_count: number;
  auto_random_valuation_cents: number;
  auto_random_winners_prize_total_usd: number;
  admin_reserve_tickets_total: number;
  sample_reserve_serials: string[];
  last_10_winners: WinnerAuditRow[];
}

export interface FinancialAnalyticsData {
  period_meta: {
    period: FinancialPeriod | string;
    month: string;
    start_date: string | null;
    end_date: string | null;
    available_months: string[];
  };
  orders_count: number;
  gross_course_sales_cents: number;
  gross_course_revenue_cents: number;
  bundle_sales_cents: number;
  full_bundle_revenue_cents: number;
  bundle_orders_count: number;
  full_bundle_sales_count: number;
  part_sales_cents: number;
  single_part_revenue_cents: number;
  part_orders_count: number;
  single_part_sales_count: number;
  total_course_tickets_issued: number;
  paid_learner_tickets_count: number;
  direct_sales_revenue_cents: number;
  affiliate_referred_revenue_cents: number;
  promoter_commission_40_cents: number;
  promoter_share_40_percent_cents: number;
  promoter_paid_cents: number;
  promoter_unpaid_cents: number;
  benefited_promoters_count: number;
  platform_net_profit_cents: number;
  net_platform_profit_cents: number;
  daily_series: DailyFinancialRow[];
  winners_breakdown: WinnersBreakdownData;
}

export interface AdminSettingsData {
  commission_rate_bps: number;
  commission_rate_percent: number;
  payout_min_cents: number;
  maturation_hours: number;
  co_prize_rate_bps: number;
  meta: Record<string, { updated_by_user_id: number | null; updated_at: string | null }>;
  financial_analytics?: FinancialAnalyticsData;
}

export interface UpdateSettingsPayload {
  commission_rate_bps?: number;
  payout_min_cents?: number;
}

export function useAdminSettings(
  enabled: boolean = true,
  period: FinancialPeriod | string = '30d',
  month?: string
) {
  const queryClient = useQueryClient();

  const queryParams = new URLSearchParams();
  if (period) queryParams.set('period', period);
  if (month) queryParams.set('month', month);
  const queryString = queryParams.toString();
  const endpoint = queryString ? `/admin/settings?${queryString}` : '/admin/settings';

  const query = useQuery<AdminSettingsData, ApiError>({
    queryKey: ['admin', 'settings', period, month ?? ''],
    queryFn: () => apiClient<AdminSettingsData>(endpoint),
    enabled,
    staleTime: 10 * 1000,
  });

  const mutation = useMutation<AdminSettingsData, ApiError, UpdateSettingsPayload>({
    mutationFn: (payload) =>
      apiClient<AdminSettingsData>('/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(['admin', 'settings', period, month ?? ''], data);
      queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] });
      queryClient.invalidateQueries({ queryKey: ['affiliate', 'policy'] });
    },
  });

  return {
    settings: query.data ?? null,
    financialAnalytics: query.data?.financial_analytics ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    updateSettings: mutation.mutateAsync,
    isUpdating: mutation.isPending,
    updateError: mutation.error,
    refetch: query.refetch,
  };
}


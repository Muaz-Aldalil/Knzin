'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient, ApiError } from '@/lib/api-client';
import { WinnerAuditRow } from './useAdminSettings';

export type AnalyticsPeriod =
  | 'today'
  | '7d'
  | '15d'
  | '30d'
  | '90d'
  | 'this_month'
  | 'last_month'
  | 'month'
  | 'all';

export interface DailyAnalyticsRow {
  date: string;
  orders_count: number;
  gross_sales_cents: number;
  promoter_commission_40_cents: number;
  platform_net_profit_cents: number;
  net_platform_profit_cents: number;
  tickets_count: number;
  sessions_count: number;
  pageviews_count: number;
}

export interface TopCourseAnalyticsRow {
  course_id: string;
  slug: string;
  title_ar: string;
  title_en: string;
  bundles_sold_count: number;
  parts_sold_count: number;
  items_sold_count: number;
  revenue_cents: number;
}

export interface DrawTrackAnalyticsRow {
  tier: string;
  active_draws_count: number;
  completed_draws_count: number;
  winners_count: number;
}

export interface AdminAnalyticsPayload {
  period_meta: {
    period: AnalyticsPeriod | string;
    month: string;
    start_date: string | null;
    end_date: string | null;
    available_months: string[];
  };
  financial: {
    gross_revenue_cents: number;
    completed_orders_count: number;
    average_order_value_cents: number;
    unique_buyers_count: number;
    bundle_orders_count: number;
    bundle_revenue_cents: number;
    part_orders_count: number;
    part_revenue_cents: number;
    affiliate_commissions_cents: number;
    net_platform_revenue_cents: number;
    previous_period_revenue_cents: number;
    revenue_delta_percent: number;
  };
  tickets_and_draws: {
    tickets_issued_in_period: number;
    active_tickets_total: number;
    active_draws_count: number;
    concluded_draws_count: number;
    draw_tracks: DrawTrackAnalyticsRow[];
  };
  learner_funnel: {
    registered_learners: number;
    verified_learners: number;
    buyers_count: number;
    repeat_buyers_count: number;
    visitor_to_signup_rate: number;
    signup_to_buyer_rate: number;
  };
  traffic: {
    live_active_visitors: number;
    total_sessions: number;
    total_pageviews: number;
    bounce_rate_percent: number;
    avg_session_duration_seconds: number;
    top_pages: Array<{
      path: string;
      views_count: number;
      unique_sessions: number;
    }>;
    top_referrers: Array<{
      source: string;
      sessions_count: number;
    }>;
    countries: Array<{
      country_code: string;
      sessions_count: number;
      share_percent: number;
    }>;
    devices: Array<{
      device_type: string;
      os: string;
      browser: string;
      sessions_count: number;
      share_percent: number;
    }>;
  };
  top_courses: TopCourseAnalyticsRow[];
  orders_count: number;
  gross_course_sales_cents: number;
  bundle_sales_cents: number;
  bundle_orders_count: number;
  part_sales_cents: number;
  part_orders_count: number;
  total_course_tickets_issued: number;
  affiliate_referred_revenue_cents: number;
  direct_sales_revenue_cents: number;
  promoter_commission_40_cents: number;
  benefited_promoters_count: number;
  promoter_paid_cents: number;
  promoter_unpaid_cents: number;
  platform_net_profit_cents: number;
  daily_series: DailyAnalyticsRow[];
  winners_breakdown: {
    triggered_count: number;
    triggered_valuation_usd: number;
    auto_random_count: number;
    auto_random_valuation_usd: number;
    total_winners_count: number;
    total_valuation_usd: number;
  };
  last_10_winners: WinnerAuditRow[];
  admin_reserve_tickets: {
    active_count: number;
    sample_serials: string[];
  };
}

export function useAdminAnalytics(
  enabled: boolean = true,
  period: AnalyticsPeriod | string = '30d',
  month?: string
) {
  const queryParams = new URLSearchParams();
  if (period) queryParams.set('period', period);
  if (month) queryParams.set('month', month);
  const queryString = queryParams.toString();
  const endpoint = queryString ? `/admin/analytics?${queryString}` : '/admin/analytics';

  const query = useQuery<AdminAnalyticsPayload, ApiError>({
    queryKey: ['admin', 'analytics', period, month ?? ''],
    queryFn: () => apiClient<AdminAnalyticsPayload>(endpoint),
    enabled,
    staleTime: 15 * 1000,
    refetchInterval: 30 * 1000,
  });

  return {
    analytics: query.data ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

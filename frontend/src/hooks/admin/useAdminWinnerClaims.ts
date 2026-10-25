'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, ApiError } from '@/lib/api-client';

export interface AdminWinnerClaimRecord {
  id: string;
  claim_number: string;
  user_id: string;
  draw_id: string | null;
  winner_id: string | null;
  winning_ticket_serial: string;
  prize_title_ar: string | null;
  prize_title_en: string | null;
  prize_valuation_usd: number;
  full_name: string;
  national_id: string;
  governorate: string;
  phone: string;
  learner_notes: string | null;
  status: 'pending' | 'contacted' | 'approved' | 'delivered' | 'rejected';
  admin_response_message: string | null;
  admin_internal_notes: string | null;
  payout_reference: string | null;
  responded_by_user_id: string | null;
  responded_at: string | null;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
  user?: {
    id: string;
    display_name: string | null;
    email: string;
    learner_code: string | null;
  } | null;
  responded_by?: {
    id: string;
    display_name: string | null;
    email: string;
  } | null;
}

export interface UnclaimedWinnerItem {
  winner_id: string;
  draw_id: string;
  winning_ticket_serial: string;
  user_id: string;
  user_display_name: string;
  user_email: string;
  learner_code: string;
  prize_title_ar: string;
  prize_title_en: string;
  prize_valuation_usd: number;
  drawn_at: string | null;
}

export interface AutomatedDrawItem {
  id: string;
  tier: 'hourly' | 'daily' | 'weekly' | 'monthly';
  execution_type: 'automated_electronic' | 'live_broadcast' | string;
  title_ar: string;
  title_en: string;
  status: string;
  effective_status: string;
  is_published: boolean;
  is_due: boolean;
  starts_at: string | null;
  ends_at: string | null;
  prize_title_ar: string;
  prize_title_en: string;
  prize_valuation_usd: number;
  preselected_serial: string | null;
  selection_mode: string;
  real_learner_tickets_count: number;
  admin_reserve_tickets_count: number;
}

export interface WinnerClaimsSummary {
  total: number;
  pending: number;
  contacted: number;
  approved: number;
  delivered: number;
  rejected: number;
  unclaimed_winners_count: number;
  due_automated_draws_count: number;
}

export interface WinnerClaimsDashboardResponse {
  items: AdminWinnerClaimRecord[];
  summary: WinnerClaimsSummary;
  unclaimed_winners: UnclaimedWinnerItem[];
  automated_draws: AutomatedDrawItem[];
}

export interface RespondToClaimPayload {
  id: string;
  status: 'pending' | 'contacted' | 'approved' | 'delivered' | 'rejected';
  admin_response_message?: string;
  admin_internal_notes?: string;
  payout_reference?: string;
}

export interface ExecuteAutomatedDrawPayload {
  draw_id?: string;
  execute_all_due?: boolean;
  selection_mode?: 'random_real' | 'admin_reserve' | 'targeted';
  target_ticket_serial?: string;
  rollover_window?: boolean;
}

export function useAdminWinnerClaims(statusFilter: string = 'all', search: string = '') {
  const queryClient = useQueryClient();

  const query = useQuery<WinnerClaimsDashboardResponse, ApiError>({
    queryKey: ['admin', 'winner-claims', statusFilter, search],
    queryFn: () => {
      const params = new URLSearchParams();
      if (statusFilter && statusFilter !== 'all') {
        params.set('status', statusFilter);
      }
      if (search.trim()) {
        params.set('search', search.trim());
      }
      const qs = params.toString();
      return apiClient<WinnerClaimsDashboardResponse>(
        qs ? `/admin/winner-claims?${qs}` : '/admin/winner-claims'
      );
    },
    staleTime: 8 * 1000,
  });

  const respondMutation = useMutation<AdminWinnerClaimRecord, ApiError, RespondToClaimPayload>({
    mutationFn: ({ id, ...payload }) =>
      apiClient<AdminWinnerClaimRecord>(`/admin/winner-claims/${id}/respond`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'winner-claims'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'approvals'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'draws'] });
    },
  });

  const resendKycMutation = useMutation<
    { resent: boolean; winner_id: string; winning_ticket_serial: string },
    ApiError,
    string
  >({
    mutationFn: (winnerId) =>
      apiClient(`/admin/winner-claims/resend-kyc/${winnerId}`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'winner-claims'] });
    },
  });

  const executeAutomatedMutation = useMutation<
    { executed_count: number; executed_draws: Array<{ winning_ticket_serial: string; tier: string }> },
    ApiError,
    ExecuteAutomatedDrawPayload
  >({
    mutationFn: (payload) =>
      apiClient('/admin/winner-claims/automated-draws/execute', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'winner-claims'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'draws'] });
      queryClient.invalidateQueries({ queryKey: ['draws'] });
    },
  });

  return {
    claims: query.data?.items ?? [],
    summary: query.data?.summary ?? {
      total: 0,
      pending: 0,
      contacted: 0,
      approved: 0,
      delivered: 0,
      rejected: 0,
      unclaimed_winners_count: 0,
      due_automated_draws_count: 0,
    },
    unclaimedWinners: query.data?.unclaimed_winners ?? [],
    automatedDraws: query.data?.automated_draws ?? [],
    isLoading: query.isLoading,
    refetch: query.refetch,
    respondToClaim: respondMutation.mutateAsync,
    isResponding: respondMutation.isPending,
    resendKycNotification: resendKycMutation.mutateAsync,
    isResendingKyc: resendKycMutation.isPending,
    executeAutomatedDraw: executeAutomatedMutation.mutateAsync,
    isExecutingAutomatedDraw: executeAutomatedMutation.isPending,
  };
}

'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, ApiError } from '@/lib/api-client';
import { DrawRecord, PrizeRecord } from '@/types/admin';
import { ConcludedDrawItem } from '@/types/draws';

export interface CreateDrawPayload {
  tier: 'hourly' | 'daily' | 'weekly' | 'monthly';
  execution_type: 'automated_electronic' | 'live_broadcast';
  title_ar: string;
  title_en: string;
  starts_at: string;
  ends_at: string;
  scheduled_at?: string;
  broadcast_url?: string;
  activate_immediately?: boolean;
  prize_title_ar?: string;
  prize_title_en?: string;
  prize_valuation_usd?: number;
  prize_valuation_usd_cents?: number;
  prize_category?: 'cash' | 'merchandise';
  prize_image_url?: string;
}

export interface UpdateDrawPayload {
  title_ar?: string;
  title_en?: string;
  execution_type?: 'automated_electronic' | 'live_broadcast';
  starts_at?: string;
  ends_at?: string;
  scheduled_at?: string;
  status?: string;
  broadcast_url?: string | null;
}

export interface CreatePrizePayload {
  title_ar: string;
  title_en: string;
  category: 'cash' | 'merchandise';
  retail_value_usd_cents: number;
  display_iqd_label?: string;
  rank_order: number;
  image_url?: string;
}

export interface SetWinnerPayload {
  selection_mode?: 'targeted' | 'random_real';
  target_ticket_serial?: string;
  winning_ticket_serial?: string;
  pick_from_admin_reserve?: boolean;
  winner_masked_name?: string;
  winner_governorate?: string;
  winner_avatar_url?: string | null;
  avatar_url?: string | null;
  winner_name_format?: string | null;
  prize_delivered?: boolean;
  stream_recording_url?: string;
  belt_spin_seconds?: number;
}

export interface AdminConcludedWinnerItem extends ConcludedDrawItem {
  id: string;
  draw_id: string;
  winner_id: string;
  tier: 'hourly' | 'daily' | 'weekly' | 'monthly';
  title_ar: string;
  title_en: string;
  is_published: boolean;
  concluded_at: string;
  prize_title_ar: string;
  prize_title_en: string;
  valuation_usd: number;
  winning_ticket_serial: string;
  selection_mode: 'targeted' | 'random_real' | 'admin_reserve';
  winner_masked_name: string;
  winner_governorate: string;
  winner_avatar_url?: string | null;
  avatar_url?: string | null;
  prize_delivered: boolean;
  stream_recording_url?: string | null;
}

export interface DirectWinnerPayload {
  tier?: 'hourly' | 'daily' | 'weekly' | 'monthly';
  title_ar?: string;
  title_en?: string;
  prize_title?: string;
  prize_title_ar?: string;
  prize_title_en?: string;
  valuation_usd?: number;
  prize_valuation_usd?: number;
  winning_ticket_serial?: string;
  selection_mode?: 'targeted' | 'random_real' | 'admin_reserve';
  winner_masked_name?: string;
  masked_name?: string;
  first_name?: string;
  winner_governorate?: string;
  governorate?: string;
  country_code?: string;
  winner_avatar_url?: string | null;
  avatar_url?: string | null;
  winner_name_format?: string | null;
  prize_delivered?: boolean;
  stream_recording_url?: string;
  drawn_at?: string;
}

export function useAdminDraws(status?: string, published?: boolean | string, enabled: boolean = true) {
  const queryClient = useQueryClient();

  const query = useQuery<{ items: DrawRecord[]; next_cursor: string | null }, ApiError>({
    queryKey: ['admin', 'draws', status, published],
    queryFn: () => {
      const params = new URLSearchParams({ per_page: '50' });
      if (status && status !== 'all') {
        params.append('status', status);
      }
      if (published !== undefined && published !== 'all') {
        params.append('published', String(published));
      }
      return apiClient<{ items: DrawRecord[]; next_cursor: string | null }>(
        `/admin/draws?${params.toString()}`
      );
    },
    enabled,
    staleTime: 10 * 1000,
  });

  const createMutation = useMutation<DrawRecord, ApiError, CreateDrawPayload>({
    mutationFn: (payload) =>
      apiClient<DrawRecord>('/admin/draws', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'draws'] });
      queryClient.invalidateQueries({ queryKey: ['draws'] });
    },
  });

  const toggleActiveMutation = useMutation<DrawRecord, ApiError, { id: string; active?: boolean }>({
    mutationFn: ({ id, active }) =>
      apiClient<DrawRecord>(`/admin/draws/${id}/toggle-active`, {
        method: 'POST',
        body: JSON.stringify(active !== undefined ? { active } : {}),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'draws'] });
      queryClient.invalidateQueries({ queryKey: ['draws'] });
    },
  });

  const alternateMutation = useMutation<DrawRecord, ApiError, { id: string; replace_draw_id?: string }>({
    mutationFn: ({ id, replace_draw_id }) =>
      apiClient<DrawRecord>(`/admin/draws/${id}/alternate`, {
        method: 'POST',
        body: JSON.stringify(replace_draw_id ? { replace_draw_id } : {}),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'draws'] });
      queryClient.invalidateQueries({ queryKey: ['draws'] });
    },
  });

  const deleteDrawMutation = useMutation<{ deleted: boolean; id: string }, ApiError, string>({
    mutationFn: (id) =>
      apiClient<{ deleted: boolean; id: string }>(`/admin/draws/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'draws'] });
      queryClient.invalidateQueries({ queryKey: ['draws'] });
    },
  });

  return {
    draws: query.data?.items ?? [],
    nextCursor: query.data?.next_cursor ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    createDraw: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    toggleActiveDraw: toggleActiveMutation.mutateAsync,
    isTogglingActive: toggleActiveMutation.isPending,
    alternateDraw: alternateMutation.mutateAsync,
    isAlternating: alternateMutation.isPending,
    deleteDraw: deleteDrawMutation.mutateAsync,
    isDeleting: deleteDrawMutation.isPending,
  };
}

export function useAdminConcludedWinners(enabled: boolean = true) {
  const queryClient = useQueryClient();

  const query = useQuery<{ items: AdminConcludedWinnerItem[] }, ApiError>({
    queryKey: ['admin', 'draws', 'winners'],
    queryFn: () => apiClient<{ items: AdminConcludedWinnerItem[] }>('/admin/draws/winners?limit=15'),
    enabled,
    staleTime: 10 * 1000,
  });

  const addWinnerMutation = useMutation<any, ApiError, DirectWinnerPayload>({
    mutationFn: (payload) =>
      apiClient<any>('/admin/draws/winners', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'draws', 'winners'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'draws'] });
      queryClient.invalidateQueries({ queryKey: ['draws'] });
    },
  });

  const updateWinnerMutation = useMutation<any, ApiError, { id: string; payload: DirectWinnerPayload }>({
    mutationFn: ({ id, payload }) =>
      apiClient<any>(`/admin/draws/winners/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'draws', 'winners'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'draws'] });
      queryClient.invalidateQueries({ queryKey: ['draws'] });
    },
  });

  const removeWinnerMutation = useMutation<{ deleted: boolean; id: string }, ApiError, string>({
    mutationFn: (id) =>
      apiClient<{ deleted: boolean; id: string }>(`/admin/draws/winners/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'draws', 'winners'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'draws'] });
      queryClient.invalidateQueries({ queryKey: ['draws'] });
    },
  });

  return {
    winners: query.data?.items ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    addWinner: addWinnerMutation.mutateAsync,
    isAddingWinner: addWinnerMutation.isPending,
    updateWinner: updateWinnerMutation.mutateAsync,
    isUpdatingWinner: updateWinnerMutation.isPending,
    removeWinner: removeWinnerMutation.mutateAsync,
    isRemovingWinner: removeWinnerMutation.isPending,
  };
}

export function useAdminDrawDetail(id: string | number) {
  const queryClient = useQueryClient();

  const query = useQuery<DrawRecord, ApiError>({
    queryKey: ['admin', 'draw', String(id)],
    queryFn: () => apiClient<DrawRecord>(`/admin/draws/${id}`),
    enabled: !!id,
    staleTime: 10 * 1000,
  });

  const updateMutation = useMutation<DrawRecord, ApiError, UpdateDrawPayload>({
    mutationFn: (payload) =>
      apiClient<DrawRecord>(`/admin/draws/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(['admin', 'draw', String(id)], data);
      queryClient.invalidateQueries({ queryKey: ['admin', 'draws'] });
      queryClient.invalidateQueries({ queryKey: ['draws'] });
    },
  });

  const publishMutation = useMutation<DrawRecord, ApiError, void>({
    mutationFn: () =>
      apiClient<DrawRecord>(`/admin/draws/${id}/publish`, {
        method: 'POST',
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(['admin', 'draw', String(id)], data);
      queryClient.invalidateQueries({ queryKey: ['admin', 'draws'] });
      queryClient.invalidateQueries({ queryKey: ['draws'] });
    },
  });

  const toggleActiveMutation = useMutation<DrawRecord, ApiError, boolean | undefined>({
    mutationFn: (active) =>
      apiClient<DrawRecord>(`/admin/draws/${id}/toggle-active`, {
        method: 'POST',
        body: JSON.stringify(active !== undefined ? { active } : {}),
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(['admin', 'draw', String(id)], data);
      queryClient.invalidateQueries({ queryKey: ['admin', 'draws'] });
      queryClient.invalidateQueries({ queryKey: ['draws'] });
    },
  });

  const completeMutation = useMutation<DrawRecord, ApiError, void>({
    mutationFn: () =>
      apiClient<DrawRecord>(`/admin/draws/${id}/complete`, {
        method: 'POST',
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(['admin', 'draw', String(id)], data);
      queryClient.invalidateQueries({ queryKey: ['admin', 'draws'] });
      queryClient.invalidateQueries({ queryKey: ['draws'] });
    },
  });

  const addPrizeMutation = useMutation<PrizeRecord, ApiError, CreatePrizePayload>({
    mutationFn: (payload) =>
      apiClient<PrizeRecord>(`/admin/draws/${id}/prizes`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      query.refetch();
      queryClient.invalidateQueries({ queryKey: ['draws'] });
    },
  });

  const updatePrizeMutation = useMutation<PrizeRecord, ApiError, { prizeId: number | string; payload: Partial<CreatePrizePayload> }>({
    mutationFn: ({ prizeId, payload }) =>
      apiClient<PrizeRecord>(`/admin/prizes/${prizeId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      query.refetch();
      queryClient.invalidateQueries({ queryKey: ['draws'] });
    },
  });

  const deletePrizeMutation = useMutation<void, ApiError, number | string>({
    mutationFn: (prizeId) =>
      apiClient<void>(`/admin/prizes/${prizeId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      query.refetch();
      queryClient.invalidateQueries({ queryKey: ['draws'] });
    },
  });

  const updateWinnerMutation = useMutation<any, ApiError, Partial<SetWinnerPayload>>({
    mutationFn: (payload) =>
      apiClient<any>(`/admin/draws/${id}/winner`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      query.refetch();
      queryClient.invalidateQueries({ queryKey: ['draws'] });
    },
  });

  const deleteDrawMutation = useMutation<{ deleted: boolean; id: string }, ApiError, void>({
    mutationFn: () =>
      apiClient<{ deleted: boolean; id: string }>(`/admin/draws/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'draws'] });
      queryClient.invalidateQueries({ queryKey: ['draws'] });
    },
  });

  return {
    draw: query.data ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    updateDraw: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    publishDraw: publishMutation.mutateAsync,
    isPublishing: publishMutation.isPending,
    toggleActiveDraw: toggleActiveMutation.mutateAsync,
    isTogglingActive: toggleActiveMutation.isPending,
    completeDraw: completeMutation.mutateAsync,
    isCompleting: completeMutation.isPending,
    addPrize: addPrizeMutation.mutateAsync,
    isAddingPrize: addPrizeMutation.isPending,
    updatePrize: updatePrizeMutation.mutateAsync,
    deletePrize: deletePrizeMutation.mutateAsync,
    setWinner: updateWinnerMutation.mutateAsync,
    isSettingWinner: updateWinnerMutation.isPending,
    deleteDraw: deleteDrawMutation.mutateAsync,
    isDeleting: deleteDrawMutation.isPending,
  };
}

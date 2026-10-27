'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, ApiError } from '@/lib/api-client';
import { AdminCapability } from '@/types/admin';

export const PROTECTED_OWNER_EMAIL = 'muazaldalil@gmail.com';

export interface UserItem {
  id: string | number;
  email: string;
  display_name: string | null;
  learner_code: string;
  auth_provider?: string;
  status: 'active' | 'suspended';
  is_influencer?: boolean;
  can_explore_all_courses?: boolean;
  custom_commission_rate_bps?: number | null;
  is_protected_owner?: boolean;
  security_questions_count?: number;
  has_security_questions?: boolean;
  can_remake_security_questions?: boolean;
  created_at: string;
  capabilities?: AdminCapability[];
  active_capabilities?: AdminCapability[];
}

export function isProtectedOwnerUser(
  user?: Pick<UserItem, 'email' | 'is_protected_owner'> | null
): boolean {
  if (!user) return false;
  if (user.is_protected_owner) return true;
  return (user.email || '').trim().toLowerCase() === PROTECTED_OWNER_EMAIL;
}

export interface UsersResponse {
  items: UserItem[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export function useAdminUsers(page = 1, search = '') {
  const queryClient = useQueryClient();

  const query = useQuery<UsersResponse, ApiError>({
    queryKey: ['admin', 'users', page, search],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        per_page: '15',
      });
      if (search.trim()) {
        params.append('search', search.trim());
      }
      const res = await apiClient<UsersResponse>(`/admin/users?${params.toString()}`);
      const normalizedItems = (res.items || []).map((u: any) => ({
        ...u,
        capabilities: u.capabilities ?? u.active_capabilities ?? [],
      }));
      return { ...res, items: normalizedItems };
    },
    staleTime: 15 * 1000,
  });

  const grantMutation = useMutation<any, ApiError, { userId: string | number; capability: string; justification?: string }>({
    mutationFn: ({ userId, capability, justification }) =>
      apiClient<any>(`/admin/users/${userId}/capabilities`, {
        method: 'POST',
        body: JSON.stringify({ capability, justification }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'access'] });
    },
  });

  const revokeMutation = useMutation<any, ApiError, { userId: string | number; capability: string; reason: string }>({
    mutationFn: ({ userId, capability, reason }) =>
      apiClient<any>(`/admin/users/${userId}/capabilities/${capability}`, {
        method: 'DELETE',
        body: JSON.stringify({ reason }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'access'] });
    },
  });

  const toggleInfluencerMutation = useMutation<
    any,
    ApiError,
    { userId: string | number; is_influencer: boolean; custom_commission_rate_bps?: number | null }
  >({
    mutationFn: ({ userId, is_influencer, custom_commission_rate_bps }) =>
      apiClient<any>(`/admin/users/${userId}/influencer`, {
        method: 'PATCH',
        body: JSON.stringify({ is_influencer, custom_commission_rate_bps }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'access'] });
    },
  });

  return {
    users: query.data?.items ?? [],
    meta: query.data?.meta ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    grantCapability: grantMutation.mutateAsync,
    isGranting: grantMutation.isPending,
    revokeCapability: revokeMutation.mutateAsync,
    isRevoking: revokeMutation.isPending,
    toggleInfluencer: toggleInfluencerMutation.mutateAsync,
    isTogglingInfluencer: toggleInfluencerMutation.isPending,
  };
}

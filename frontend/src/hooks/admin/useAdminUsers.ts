'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, ApiError } from '@/lib/api-client';
import { AdminCapability } from '@/types/admin';

export const PROTECTED_OWNER_EMAIL = 'muazaldalil@gmail.com';
export const EXCLUDED_MOCK_USER_EMAILS = ['admin@knzin.com', 'reserve-pool@knzin.com'] as const;
export const EXCLUDED_MOCK_LEARNER_CODES = ['LRN-ADMPOOL', 'LRN-5QQD1G'] as const;

export function isExcludedMockUser(
  user?: Pick<UserItem, 'email' | 'learner_code'> | null
): boolean {
  if (!user) return false;
  const email = (user.email || '').trim().toLowerCase();
  const code = (user.learner_code || '').trim().toUpperCase();
  return (
    (EXCLUDED_MOCK_USER_EMAILS as readonly string[]).includes(email) ||
    (EXCLUDED_MOCK_LEARNER_CODES as readonly string[]).includes(code)
  );
}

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
  is_permanent_admin?: boolean;
  is_protected_admin?: boolean;
  can_manage_payment_gateway?: boolean;
  permanent_admin_granted_at?: string | null;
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

export function isPermanentAdminUser(
  user?: Pick<UserItem, 'email' | 'is_protected_owner' | 'is_permanent_admin'> | null
): boolean {
  if (!user || isProtectedOwnerUser(user)) return false;
  return Boolean(user.is_permanent_admin);
}

export function isProtectedAdminUser(
  user?: Pick<UserItem, 'email' | 'is_protected_owner' | 'is_permanent_admin' | 'is_protected_admin'> | null
): boolean {
  if (!user) return false;
  return isProtectedOwnerUser(user) || isPermanentAdminUser(user) || Boolean(user.is_protected_admin);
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
      const rawItems = Array.isArray(res.items) ? res.items : [];
      const filteredItems = rawItems.filter((u: any) => !isExcludedMockUser(u));
      const removedCount = rawItems.length - filteredItems.length;
      const normalizedItems = filteredItems.map((u: any) => ({
        ...u,
        capabilities: u.capabilities ?? u.active_capabilities ?? [],
      }));
      return {
        ...res,
        items: normalizedItems,
        meta: res.meta
          ? {
              ...res.meta,
              total: Math.max(0, (res.meta.total ?? normalizedItems.length) - removedCount),
            }
          : res.meta,
      };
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
    onSuccess: (res, variables) => {
      const nextIsInfluencer = Boolean(res?.is_influencer ?? res?.user?.is_influencer ?? variables.is_influencer);

      // Update cached ['admin', 'users'] lists immediately
      queryClient.setQueriesData<UsersResponse>({ queryKey: ['admin', 'users'] }, (old) => {
        if (!old || !Array.isArray(old.items)) return old;
        return {
          ...old,
          items: old.items.map((item) =>
            String(item.id) === String(variables.userId)
              ? {
                  ...item,
                  is_influencer: nextIsInfluencer,
                  can_explore_all_courses: Boolean(nextIsInfluencer || item.is_protected_owner),
                  custom_commission_rate_bps:
                    res?.custom_commission_rate_bps ??
                    res?.user?.custom_commission_rate_bps ??
                    variables.custom_commission_rate_bps ??
                    item.custom_commission_rate_bps,
                }
              : item
          ),
        };
      });

      // Synchronize localStorage ('knzin_user') if the updated user matches the active browser session
      if (typeof window !== 'undefined') {
        try {
          const rawSavedUser = localStorage.getItem('knzin_user');
          if (rawSavedUser) {
            const parsedUser = JSON.parse(rawSavedUser);
            const updatedEmail = (res?.email || res?.user?.email || '').trim().toLowerCase();
            const savedEmail = (parsedUser?.email || '').trim().toLowerCase();
            if (
              String(parsedUser?.id) === String(variables.userId) ||
              (updatedEmail && savedEmail && updatedEmail === savedEmail)
            ) {
              const canExplore = Boolean(
                nextIsInfluencer ||
                  parsedUser?.is_admin ||
                  parsedUser?.isAdmin ||
                  parsedUser?.is_protected_owner
              );
              const syncedUser = {
                ...parsedUser,
                is_influencer: nextIsInfluencer,
                isInfluencer: nextIsInfluencer,
                can_explore_all_courses: canExplore,
                canExploreAllCourses: canExplore,
              };
              localStorage.setItem('knzin_user', JSON.stringify(syncedUser));
              window.dispatchEvent(new Event('storage'));
            }
          }
        } catch {
          // Ignore localStorage parse errors
        }
      }

      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'access'] });
    },
  });

  const permanentAdminMutation = useMutation<
    any,
    ApiError,
    { userId: string | number; is_permanent_admin: boolean; reason?: string }
  >({
    mutationFn: ({ userId, is_permanent_admin, reason }) =>
      apiClient<any>(`/admin/users/${userId}/permanent-admin`, {
        method: 'PATCH',
        body: JSON.stringify({ is_permanent_admin, reason }),
      }),
    onSuccess: (res, variables) => {
      const updated = res?.user ?? res;
      queryClient.setQueriesData<UsersResponse>({ queryKey: ['admin', 'users'] }, (old) => {
        if (!old || !Array.isArray(old.items)) return old;
        return {
          ...old,
          items: old.items.map((item) =>
            String(item.id) === String(variables.userId)
              ? {
                  ...item,
                  is_permanent_admin: Boolean(updated?.is_permanent_admin ?? variables.is_permanent_admin),
                  is_protected_admin: Boolean(updated?.is_protected_admin ?? variables.is_permanent_admin),
                  can_manage_payment_gateway: Boolean(
                    updated?.can_manage_payment_gateway ?? variables.is_permanent_admin
                  ),
                  permanent_admin_granted_at:
                    updated?.permanent_admin_granted_at ?? item.permanent_admin_granted_at ?? null,
                  capabilities: updated?.capabilities ?? updated?.active_capabilities ?? item.capabilities,
                  active_capabilities:
                    updated?.active_capabilities ?? updated?.capabilities ?? item.active_capabilities,
                }
              : item
          ),
        };
      });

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
    updatePermanentAdmin: permanentAdminMutation.mutateAsync,
    isUpdatingPermanentAdmin: permanentAdminMutation.isPending,
  };
}

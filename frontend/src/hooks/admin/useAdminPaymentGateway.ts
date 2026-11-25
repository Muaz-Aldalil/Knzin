'use client';

/**
 * Purpose: React Query hook for Protected-Owner-only Stripe API Key Vault status & live rotation.
 * Reused In: StripeKeyVaultCard.tsx (/admin/settings).
 * Key Props/Inputs: enabled (boolean — true strictly when user.is_protected_owner === true).
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, ApiError } from '@/lib/api-client';

export interface VaultSecurityQuestion {
  index: number;
  question_text: string;
}

export interface PaymentGatewayVaultStatus {
  gateway: string;
  configured: boolean;
  source: 'vault' | 'env' | 'none';
  mode: 'live' | 'test' | null;
  key_type: 'restricted' | 'standard' | null;
  key_last4: string | null;
  is_paused: boolean;
  paused_at: string | null;
  webhook_configured: boolean;
  webhook_url: string;
  last_verified_at: string | null;
  updated_at: string | null;
  has_security_questions: boolean;
  security_question: VaultSecurityQuestion | null;
}

export interface RotateStripeKeyPayload {
  question_index: number;
  security_answer: string;
  stripe_api_key: string;
}

export interface ToggleStripePausePayload {
  question_index: number;
  security_answer: string;
  paused: boolean;
}

const VAULT_QUERY_KEY = ['admin', 'settings', 'payment-gateway'] as const;

export function useAdminPaymentGateway(enabled: boolean) {
  const queryClient = useQueryClient();

  const query = useQuery<PaymentGatewayVaultStatus, ApiError>({
    queryKey: VAULT_QUERY_KEY,
    queryFn: () => apiClient<PaymentGatewayVaultStatus>('/admin/settings/payment-gateway'),
    enabled,
    staleTime: 30 * 1000,
    retry: false,
  });

  const rotateMutation = useMutation<PaymentGatewayVaultStatus, ApiError, RotateStripeKeyPayload>({
    mutationFn: (payload) =>
      apiClient<PaymentGatewayVaultStatus>('/admin/settings/payment-gateway', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    onSuccess: (nextStatus) => {
      queryClient.setQueryData(VAULT_QUERY_KEY, nextStatus);
      queryClient.invalidateQueries({ queryKey: ['payments', 'availability'] });
    },
  });

  const pauseMutation = useMutation<PaymentGatewayVaultStatus, ApiError, ToggleStripePausePayload>({
    mutationFn: (payload) =>
      apiClient<PaymentGatewayVaultStatus>('/admin/settings/payment-gateway/pause', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: (nextStatus) => {
      queryClient.setQueryData(VAULT_QUERY_KEY, nextStatus);
      queryClient.invalidateQueries({ queryKey: ['payments', 'availability'] });
    },
  });

  return {
    status: query.data ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    rotateStripeKey: rotateMutation.mutateAsync,
    isRotating: rotateMutation.isPending,
    toggleStripePause: pauseMutation.mutateAsync,
    isTogglingPause: pauseMutation.isPending,
  };
}

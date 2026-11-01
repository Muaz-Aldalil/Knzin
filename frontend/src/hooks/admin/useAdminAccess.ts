'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchAdminCapabilities } from '@/lib/admin/access';
import { isRegisteredAdminDevice, markAsAdminDevice } from '@/lib/admin/device';
import { AdminCapability } from '@/types/admin';

/**
 * Determine whether the client should probe `/admin/me` for administrative capabilities.
 *
 * Never grants admin access from client storage (`isAdmin` is still derived exclusively
 * from a verified `/admin/me` response). It only skips firing a guaranteed-403 `/admin/me`
 * probe when the backend auth payload explicitly declared `is_admin: false` on a non-admin device.
 */
export function shouldProbeAdminCapabilities(token: string | null): boolean {
  if (!token) return false;
  if (typeof window === 'undefined') return false;
  if (isRegisteredAdminDevice()) return true;

  try {
    const raw = localStorage.getItem('knzin_user');
    if (!raw) return true;
    const parsed = JSON.parse(raw) as Record<string, unknown> | null;
    if (!parsed || typeof parsed !== 'object') return true;
    if (
      parsed.is_admin === true ||
      parsed.isAdmin === true ||
      parsed.is_protected_owner === true
    ) {
      return true;
    }
    if (parsed.is_admin === false || parsed.isAdmin === false) {
      return false;
    }
    return true;
  } catch {
    return true;
  }
}

/**
 * Lightweight, presentation-only admin check for the public navbar.
 *
 * Asks the backend (`/admin/me`) once per token; the token is part of the cache key so a
 * different account never reuses another account's result. This only decides which menu
 * to render; every admin route and API still enforces authorization server-side.
 */
export function useAdminAccess(token: string | null) {
  const shouldProbe = shouldProbeAdminCapabilities(token);

  const query = useQuery<AdminCapability[] | null>({
    queryKey: ['admin', 'access', token],
    queryFn: fetchAdminCapabilities,
    enabled: shouldProbe,
    staleTime: 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const capabilities = query.data ?? [];
  const isAdmin = !!token && capabilities.length > 0;

  useEffect(() => {
    if (isAdmin) {
      markAsAdminDevice();
    }
  }, [isAdmin]);

  return {
    isAdmin,
    capabilities,
    isResolving: shouldProbe && query.isLoading,
  };
}

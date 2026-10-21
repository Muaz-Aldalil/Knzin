'use client';

import { useState, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';

export interface AuthUser {
  id: string;
  email: string;
  displayName?: string | null;
  display_name?: string | null;
  avatarUrl?: string | null;
  avatar_url?: string | null;
  learnerCode?: string | null;
  learner_code?: string | null;
  authProvider?: string;
  auth_provider?: string;
  isVerified?: boolean;
  is_verified?: boolean;
  country_code?: string | null;
  preferred_locale?: 'ar' | 'en' | null;
  preferredLocale?: 'ar' | 'en' | null;
  preferred_theme?: 'light' | 'dark' | 'system' | null;
  preferredTheme?: 'light' | 'dark' | 'system' | null;
  has_completed_interest_quiz?: boolean;
  is_admin?: boolean;
  isAdmin?: boolean;
}

export interface SendOtpResult {
  message: string;
  email: string;
  expires_in_seconds: number;
  dev_code?: string | null;
}

export interface VerifyOtpResult {
  token: string;
  user: AuthUser;
  merge_stats?: {
    merged_orders_count: number;
    deactivated_guests_count: number;
  };
}

let inFlightMePromise: Promise<AuthUser | null> | null = null;
let lastReconciledToken: string | null = null;

function normalizeAuthUser(raw: AuthUser): AuthUser {
  const displayName = raw.displayName ?? raw.display_name ?? null;
  const avatarUrl = raw.avatarUrl ?? raw.avatar_url ?? null;
  const learnerCode = raw.learnerCode ?? raw.learner_code ?? null;
  const authProvider = raw.authProvider ?? raw.auth_provider;
  const isVerified = raw.isVerified ?? raw.is_verified;
  const preferredLocale = raw.preferredLocale ?? raw.preferred_locale ?? null;
  const preferredTheme = raw.preferredTheme ?? raw.preferred_theme ?? null;

  return {
    ...raw,
    displayName,
    display_name: displayName,
    avatarUrl,
    avatar_url: avatarUrl,
    learnerCode,
    learner_code: learnerCode,
    ...(preferredLocale !== null ? { preferredLocale, preferred_locale: preferredLocale } : {}),
    ...(preferredTheme !== null ? { preferredTheme, preferred_theme: preferredTheme } : {}),
    ...(authProvider !== undefined ? { authProvider, auth_provider: authProvider } : {}),
    ...(isVerified !== undefined ? { isVerified, is_verified: isVerified } : {}),
  };
}

export function useAuth() {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Sync auth state from localStorage
  const syncAuth = useCallback(() => {
    if (typeof window === 'undefined') return;

    const savedToken = localStorage.getItem('knzin_auth_token');
    const savedUser = localStorage.getItem('knzin_user');

    setToken(savedToken);

    if (savedUser) {
      try {
        setUser(normalizeAuthUser(JSON.parse(savedUser)));
      } catch {
        setUser(null);
      }
    } else {
      setUser(null);
    }

    setIsLoading(false);
  }, []);

  const updateUser = useCallback((nextUser: AuthUser) => {
    if (typeof window === 'undefined') return;
    const normalized = normalizeAuthUser(nextUser);
    localStorage.setItem('knzin_user', JSON.stringify(normalized));
    setUser(normalized);
    window.dispatchEvent(new Event('storage'));
    void queryClient.invalidateQueries({ queryKey: ['admin', 'session'] });
  }, [queryClient]);

  const refreshUser = useCallback(async (force = false): Promise<AuthUser | null> => {
    if (typeof window === 'undefined') return null;
    const activeToken = localStorage.getItem('knzin_auth_token');
    if (!activeToken) return null;

    if (!force && lastReconciledToken === activeToken && !inFlightMePromise) {
      const saved = localStorage.getItem('knzin_user');
      if (saved) {
        try {
          return normalizeAuthUser(JSON.parse(saved));
        } catch {
          // continue to fetch
        }
      }
    }

    if (inFlightMePromise) {
      return inFlightMePromise;
    }

    inFlightMePromise = apiClient<{ user: AuthUser }>('/auth/me')
      .then((res) => {
        if (res?.user && localStorage.getItem('knzin_auth_token') === activeToken) {
          const normalized = normalizeAuthUser(res.user);
          lastReconciledToken = activeToken;
          localStorage.setItem('knzin_user', JSON.stringify(normalized));
          setUser(normalized);
          window.dispatchEvent(new Event('storage'));
          return normalized;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        inFlightMePromise = null;
      });

    return inFlightMePromise;
  }, []);

  useEffect(() => {
    syncAuth();

    const activeToken = typeof window !== 'undefined' ? localStorage.getItem('knzin_auth_token') : null;
    if (activeToken && lastReconciledToken !== activeToken) {
      void refreshUser(true);
    }

    const handleStorageChange = () => {
      syncAuth();
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [syncAuth, refreshUser]);

  const login = useCallback((newToken: string, newUser: AuthUser) => {
    // Drop anything cached under a previous identity (guest or another account).
    queryClient.clear();
    const normalized = normalizeAuthUser(newUser);
    lastReconciledToken = null;
    localStorage.setItem('knzin_auth_token', newToken);
    localStorage.setItem('knzin_user', JSON.stringify(normalized));
    setToken(newToken);
    setUser(normalized);
    window.dispatchEvent(new Event('storage'));
    void refreshUser(true);
  }, [queryClient, refreshUser]);

  const logout = useCallback(async () => {
    try {
      if (localStorage.getItem('knzin_auth_token')) {
        await apiClient('/auth/logout', { method: 'POST' });
      }
    } catch {
      // Ignore network errors on logout to ensure local state is always cleared
    } finally {
      lastReconciledToken = null;
      inFlightMePromise = null;
      localStorage.removeItem('knzin_auth_token');
      localStorage.removeItem('knzin_user');
      localStorage.removeItem('knzin_guest_email');
      queryClient.clear();
      setToken(null);
      setUser(null);
      window.dispatchEvent(new Event('storage'));
    }
  }, [queryClient]);

  const sendOtp = useCallback(async (email: string): Promise<SendOtpResult> => {
    const res = await apiClient<SendOtpResult>('/auth/otp/send', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    });
    return res;
  }, []);

  const verifyOtp = useCallback(async (email: string, code: string): Promise<VerifyOtpResult> => {
    const { getReferralData } = await import('@/lib/referral-cookie');
    const referralCode = getReferralData().referralCode;
    const res = await apiClient<VerifyOtpResult>('/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        code: code.trim(),
        ...(referralCode ? { referral_code: referralCode } : {}),
      }),
    });

    if (res.token && res.user) {
      login(res.token, res.user);
    }

    return res;
  }, [login]);

  const verifyGoogleCredential = useCallback(async (credential: string): Promise<VerifyOtpResult> => {
    const { getReferralData } = await import('@/lib/referral-cookie');
    const referralCode = getReferralData().referralCode;
    const res = await apiClient<VerifyOtpResult>('/auth/google/verify', {
      method: 'POST',
      body: JSON.stringify({
        credential,
        ...(referralCode ? { referral_code: referralCode } : {}),
      }),
    });

    if (res.token && res.user) {
      login(res.token, res.user);
    }

    return res;
  }, [login]);

  return {
    token,
    user,
    isLoggedIn: !!token && !!user,
    isLoading,
    login,
    logout,
    updateUser,
    refreshUser,
    sendOtp,
    verifyOtp,
    verifyGoogleCredential,
  };
}

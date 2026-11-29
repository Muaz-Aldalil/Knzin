'use client';

import { useState, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { markAsAdminDevice } from '@/lib/admin/device';

export interface AdminChallengeQuestion {
  index: number;
  question_text: string;
}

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
  hasPassword?: boolean;
  has_password?: boolean;
  country_code?: string | null;
  preferred_locale?: 'ar' | 'en' | null;
  preferredLocale?: 'ar' | 'en' | null;
  preferred_theme?: 'light' | 'dark' | 'system' | null;
  preferredTheme?: 'light' | 'dark' | 'system' | null;
  has_completed_interest_quiz?: boolean;
  is_admin?: boolean;
  isAdmin?: boolean;
  is_influencer?: boolean;
  isInfluencer?: boolean;
  can_explore_all_courses?: boolean;
  canExploreAllCourses?: boolean;
  is_protected_owner?: boolean;
  is_permanent_admin?: boolean;
  isPermanentAdmin?: boolean;
  can_manage_payment_gateway?: boolean;
  security_questions_count?: number;
  has_security_questions?: boolean;
}

export interface SendOtpResult {
  message: string;
  email: string;
  expires_in_seconds: number;
  dev_code?: string | null;
}

export interface PasswordLoginResult {
  requires_otp?: boolean;
  requires_admin_questions?: boolean;
  step?: 'security_questions' | 'setup_security_questions';
  challenge_token?: string;
  is_new_device?: boolean;
  questions?: AdminChallengeQuestion[];
  default_questions?: AdminChallengeQuestion[];
  reason?: string;
  message?: string;
  email?: string;
  expires_in_seconds?: number;
  dev_code?: string | null;
  token?: string | null;
  remember_token?: string | null;
  user?: AuthUser;
  merge_stats?: {
    merged_orders_count: number;
    deactivated_guests_count: number;
  };
}

export interface RegisterResult {
  requires_otp: boolean;
  reason: string;
  message: string;
  email: string;
  expires_in_seconds: number;
  dev_code?: string | null;
}

export interface VerifyOtpResult {
  token?: string | null;
  remember_token?: string | null;
  user?: AuthUser;
  requires_admin_questions?: boolean;
  step?: 'security_questions' | 'setup_security_questions';
  challenge_token?: string;
  email?: string;
  is_new_device?: boolean;
  expires_in_seconds?: number;
  dev_code?: string | null;
  questions?: AdminChallengeQuestion[];
  default_questions?: AdminChallengeQuestion[];
  merge_stats?: {
    merged_orders_count: number;
    deactivated_guests_count: number;
  };
}

export interface RememberedAccount {
  id: string;
  email: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  rememberToken: string;
  savedAt: number;
}

const REMEMBERED_ACCOUNTS_STORAGE_KEY = 'knzin_remembered_accounts';
const REMEMBER_TTL_MS = 10 * 365 * 24 * 60 * 60 * 1000; // 10 years permanent browser persistence
const PERMANENT_AUTH_COOKIE_MAX_AGE_SECONDS = 10 * 365 * 24 * 60 * 60; // 315,360,000s

function readRememberedAccountsFromStorage(): RememberedAccount[] {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(REMEMBERED_ACCOUNTS_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    return parsed.filter(
      (item): item is RememberedAccount =>
        Boolean(item?.email && item?.rememberToken) &&
        typeof item.savedAt === 'number' &&
        now - item.savedAt < REMEMBER_TTL_MS
    );
  } catch {
    return [];
  }
}

function writeRememberedAccountsToStorage(accounts: RememberedAccount[]): void {
  if (typeof window === 'undefined') return;
  if (accounts.length === 0) {
    localStorage.removeItem(REMEMBERED_ACCOUNTS_STORAGE_KEY);
  } else {
    localStorage.setItem(REMEMBERED_ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts.slice(0, 5)));
  }
}

let inFlightMePromise: Promise<AuthUser | null> | null = null;
let lastReconciledToken: string | null = null;

function normalizeAuthUser(raw: AuthUser): AuthUser {
  const displayName = raw.displayName ?? raw.display_name ?? null;
  const avatarUrl = raw.avatarUrl ?? raw.avatar_url ?? null;
  const learnerCode = raw.learnerCode ?? raw.learner_code ?? null;
  const authProvider = raw.authProvider ?? raw.auth_provider;
  const isVerified = raw.isVerified ?? raw.is_verified;
  const hasPassword = raw.hasPassword ?? raw.has_password;
  const preferredLocale = raw.preferredLocale ?? raw.preferred_locale ?? null;
  const preferredTheme = raw.preferredTheme ?? raw.preferred_theme ?? null;
  const isInfluencer = Boolean(raw.isInfluencer ?? raw.is_influencer ?? false);
  const isPermanentAdmin = Boolean(raw.isPermanentAdmin ?? raw.is_permanent_admin ?? false);
  const canExploreAllCourses = Boolean(
    raw.canExploreAllCourses ??
    raw.can_explore_all_courses ??
    raw.is_admin ??
    raw.isAdmin ??
    raw.is_protected_owner ??
    isPermanentAdmin ??
    isInfluencer
  );

  return {
    ...raw,
    displayName,
    display_name: displayName,
    avatarUrl,
    avatar_url: avatarUrl,
    learnerCode,
    learner_code: learnerCode,
    is_influencer: isInfluencer,
    isInfluencer,
    is_permanent_admin: isPermanentAdmin,
    isPermanentAdmin,
    can_explore_all_courses: canExploreAllCourses,
    canExploreAllCourses,
    ...(preferredLocale !== null ? { preferredLocale, preferred_locale: preferredLocale } : {}),
    ...(preferredTheme !== null ? { preferredTheme, preferred_theme: preferredTheme } : {}),
    ...(authProvider !== undefined ? { authProvider, auth_provider: authProvider } : {}),
    ...(isVerified !== undefined ? { isVerified, is_verified: isVerified } : {}),
    ...(hasPassword !== undefined ? { hasPassword, has_password: hasPassword } : {}),
  };
}

export function useAuth() {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [rememberedAccounts, setRememberedAccounts] = useState<RememberedAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Sync auth state from localStorage
  const syncAuth = useCallback(() => {
    if (typeof window === 'undefined') return;

    const savedToken = localStorage.getItem('knzin_auth_token');
    const savedUser = localStorage.getItem('knzin_user');

    setToken(savedToken);
    setRememberedAccounts(readRememberedAccountsFromStorage());

    if (savedUser) {
      try {
        const normalized = normalizeAuthUser(JSON.parse(savedUser));
        setUser(normalized);
        if (normalized.is_admin || normalized.isAdmin || normalized.is_protected_owner) {
          markAsAdminDevice({ adminEmail: normalized.email });
        }
      } catch {
        setUser(null);
      }
    } else {
      setUser(null);
    }

    setIsLoading(false);
  }, []);

  const persistRememberedAccount = useCallback((accountUser: AuthUser, rememberToken: string) => {
    if (typeof window === 'undefined' || !rememberToken) return;
    const normalized = normalizeAuthUser(accountUser);
    const cleanEmail = normalized.email.trim().toLowerCase();
    const current = readRememberedAccountsFromStorage().filter(
      (item) => item.email.trim().toLowerCase() !== cleanEmail
    );
    const next: RememberedAccount[] = [
      {
        id: normalized.id,
        email: cleanEmail,
        displayName: normalized.displayName ?? normalized.display_name ?? null,
        avatarUrl: normalized.avatarUrl ?? normalized.avatar_url ?? null,
        rememberToken,
        savedAt: Date.now(),
      },
      ...current,
    ].slice(0, 5);
    writeRememberedAccountsToStorage(next);
    setRememberedAccounts(next);
  }, []);

  const removeRememberedAccount = useCallback(async (emailToRemove: string) => {
    if (typeof window === 'undefined') return;
    const cleanEmail = emailToRemove.trim().toLowerCase();
    const current = readRememberedAccountsFromStorage();
    const target = current.find((item) => item.email.trim().toLowerCase() === cleanEmail);
    const next = current.filter((item) => item.email.trim().toLowerCase() !== cleanEmail);
    writeRememberedAccountsToStorage(next);
    setRememberedAccounts(next);
    window.dispatchEvent(new Event('storage'));

    if (target?.rememberToken) {
      try {
        await apiClient('/auth/remembered/revoke', {
          method: 'POST',
          body: JSON.stringify({ remember_token: target.rememberToken }),
        });
      } catch {
        // Ignore network errors when revoking local remembered account
      }
    }
  }, []);

  const updateUser = useCallback((nextUser: AuthUser) => {
    if (typeof window === 'undefined') return;
    const normalized = normalizeAuthUser(nextUser);
    localStorage.setItem('knzin_user', JSON.stringify(normalized));
    setUser(normalized);
    if (normalized.is_admin || normalized.isAdmin || normalized.is_protected_owner) {
      markAsAdminDevice({ adminEmail: normalized.email });
    }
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
          if (normalized.is_admin || normalized.isAdmin || normalized.is_protected_owner) {
            markAsAdminDevice({ adminEmail: normalized.email });
          }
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
    if (typeof document !== 'undefined') {
      document.cookie = `knzin_auth_session=1; max-age=${PERMANENT_AUTH_COOKIE_MAX_AGE_SECONDS}; path=/; samesite=lax`;
    }
    if (normalized.is_admin || normalized.isAdmin || normalized.is_protected_owner) {
      markAsAdminDevice({ adminEmail: normalized.email });
    }
    setToken(newToken);
    setUser(normalized);
    window.dispatchEvent(new Event('storage'));
    void refreshUser(true);
  }, [queryClient, refreshUser]);

  const logout = useCallback(async () => {
    try {
      const rawCurrentUser = localStorage.getItem('knzin_user');
      if (rawCurrentUser) {
        try {
          const parsedCurrentUser = JSON.parse(rawCurrentUser) as AuthUser;
          if (
            parsedCurrentUser?.is_admin ||
            parsedCurrentUser?.isAdmin ||
            parsedCurrentUser?.is_protected_owner
          ) {
            markAsAdminDevice({ adminEmail: parsedCurrentUser.email });
          }
        } catch {
          // Ignore parse error
        }
      }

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
      if (typeof document !== 'undefined') {
        document.cookie = 'knzin_auth_session=; max-age=0; path=/; samesite=lax';
      }
      queryClient.clear();
      setToken(null);
      setUser(null);
      window.dispatchEvent(new Event('storage'));
    }
  }, [queryClient]);

  const loginWithPassword = useCallback(async (
    email: string,
    password: string,
    rememberMe = false
  ): Promise<PasswordLoginResult> => {
    const { getReferralData } = await import('@/lib/referral-cookie');
    const referralCode = getReferralData().referralCode;
    const cleanEmail = email.trim().toLowerCase();
    const res = await apiClient<PasswordLoginResult>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: cleanEmail,
        password,
        remember_me: rememberMe,
        ...(referralCode ? { referral_code: referralCode } : {}),
      }),
    });

    if (!res.requires_otp && res.token && res.user) {
      if (rememberMe && res.remember_token) {
        persistRememberedAccount(res.user, res.remember_token);
      } else if (!rememberMe) {
        void removeRememberedAccount(cleanEmail);
      }
      login(res.token, res.user);
    }

    return res;
  }, [login, persistRememberedAccount, removeRememberedAccount]);

  const loginWithRememberedAccount = useCallback(async (email: string): Promise<VerifyOtpResult> => {
    const cleanEmail = email.trim().toLowerCase();
    const current = readRememberedAccountsFromStorage();
    const target = current.find((item) => item.email.trim().toLowerCase() === cleanEmail);

    if (!target?.rememberToken) {
      throw new Error('REMEMBERED_ACCOUNT_NOT_FOUND');
    }

    const { getReferralData } = await import('@/lib/referral-cookie');
    const referralCode = getReferralData().referralCode;

    try {
      const res = await apiClient<VerifyOtpResult>('/auth/login/remembered', {
        method: 'POST',
        body: JSON.stringify({
          remember_token: target.rememberToken,
          ...(referralCode ? { referral_code: referralCode } : {}),
        }),
      });

      if (res.token && res.user) {
        persistRememberedAccount(res.user, target.rememberToken);
        login(res.token, res.user);
      }

      return res;
    } catch (err) {
      const next = current.filter((item) => item.email.trim().toLowerCase() !== cleanEmail);
      writeRememberedAccountsToStorage(next);
      setRememberedAccounts(next);
      throw err;
    }
  }, [login, persistRememberedAccount]);

  const registerWithPassword = useCallback(async (
    email: string,
    password: string,
    passwordConfirmation: string,
    displayName?: string
  ): Promise<RegisterResult> => {
    const { getReferralData } = await import('@/lib/referral-cookie');
    const referralCode = getReferralData().referralCode;
    return await apiClient<RegisterResult>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password,
        password_confirmation: passwordConfirmation,
        ...(displayName ? { display_name: displayName.trim() } : {}),
        ...(referralCode ? { referral_code: referralCode } : {}),
      }),
    });
  }, []);

  const requestPasswordReset = useCallback(async (email: string): Promise<SendOtpResult> => {
    return await apiClient<SendOtpResult>('/auth/password/forgot', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    });
  }, []);

  const resetPasswordWithOtp = useCallback(async (
    email: string,
    code: string,
    password: string,
    passwordConfirmation: string
  ): Promise<VerifyOtpResult> => {
    const { getReferralData } = await import('@/lib/referral-cookie');
    const referralCode = getReferralData().referralCode;
    const res = await apiClient<VerifyOtpResult>('/auth/password/reset', {
      method: 'POST',
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        code: code.trim(),
        password,
        password_confirmation: passwordConfirmation,
        ...(referralCode ? { referral_code: referralCode } : {}),
      }),
    });

    if (res.token && res.user) {
      login(res.token, res.user);
    }

    return res;
  }, [login]);

  const sendOtp = useCallback(async (email: string, password?: string): Promise<SendOtpResult> => {
    const res = await apiClient<SendOtpResult>('/auth/otp/send', {
      method: 'POST',
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        ...(password ? { password } : {}),
      }),
    });
    return res;
  }, []);

  const verifyOtp = useCallback(async (
    email: string,
    code: string,
    password?: string,
    rememberMe = false
  ): Promise<VerifyOtpResult> => {
    const { getReferralData } = await import('@/lib/referral-cookie');
    const referralCode = getReferralData().referralCode;
    const res = await apiClient<VerifyOtpResult>('/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        code: code.trim(),
        remember_me: rememberMe,
        ...(password ? { password } : {}),
        ...(referralCode ? { referral_code: referralCode } : {}),
      }),
    });

    if (res.token && res.user) {
      if (rememberMe && res.remember_token) {
        persistRememberedAccount(res.user, res.remember_token);
      }
      login(res.token, res.user);
    }

    return res;
  }, [login, persistRememberedAccount]);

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
    rememberedAccounts,
    isLoggedIn: !!token && !!user,
    isLoading,
    login,
    logout,
    loginWithPassword,
    loginWithRememberedAccount,
    removeRememberedAccount,
    registerWithPassword,
    requestPasswordReset,
    resetPasswordWithOtp,
    updateUser,
    refreshUser,
    sendOtp,
    verifyOtp,
    verifyGoogleCredential,
  };
}

'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useLocale } from 'next-intl';
import { useAuth, type VerifyOtpResult } from '@/hooks/useAuth';
import { apiClient, getApiBaseUrl } from '@/lib/api-client';
import { getUserErrorMessage } from '@/lib/user-error';
import { isTrustedOAuthOrigin } from '@/lib/safe-url';
import { Loader2 } from 'lucide-react';

interface GoogleIdentityButtonProps {
  className?: string;
  redirectUrl?: string;
  onSuccess?: (result?: VerifyOtpResult) => void;
  onAdminChallenge?: (challenge: VerifyOtpResult) => void;
  onError?: (errorMessage: string) => void;
  onAvailabilityChange?: (available: boolean) => void;
  mockEmail?: string;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
            context?: string;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              type?: 'standard' | 'icon';
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
              shape?: 'rectangular' | 'pill' | 'circle' | 'square';
              logo_alignment?: 'left' | 'center';
              width?: number | string;
              locale?: string;
            }
          ) => void;
          prompt: (momentListener?: (notification: any) => void) => void;
        };
      };
    };
  }
}

interface GoogleAuthRuntimeConfig {
  enabled: boolean;
  client_id: string | null;
}

let cachedGoogleClientId: string | null = null;
let inFlightGoogleClientIdPromise: Promise<string | null> | null = null;

function getBuildTimeGoogleClientId(): string | null {
  return (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '').trim() || null;
}

/**
 * Resolve the authoritative Google OAuth Client ID from the backend runtime config
 * (`backend/.env` GOOGLE_CLIENT_ID), falling back only to build-time NEXT_PUBLIC_GOOGLE_CLIENT_ID
 * if the config request transiently fails or times out. Never falls back to a hardcoded staging
 * Client ID, and never permanently caches an empty/failed response.
 */
function resolveRuntimeGoogleClientId(): Promise<string | null> {
  const buildTimeClientId = getBuildTimeGoogleClientId();

  if (typeof window === 'undefined') {
    return Promise.resolve(buildTimeClientId);
  }

  if (cachedGoogleClientId) {
    return Promise.resolve(cachedGoogleClientId);
  }

  if (!inFlightGoogleClientIdPromise) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? window.setTimeout(() => controller.abort(), 5000) : null;

    inFlightGoogleClientIdPromise = apiClient<GoogleAuthRuntimeConfig>('/auth/google/config', {
      signal: controller?.signal,
    })
      .then((res) => {
        if (res && typeof res.client_id === 'string' && res.client_id.trim()) {
          cachedGoogleClientId = res.client_id.trim();
          return cachedGoogleClientId;
        }
        if (res && res.enabled === false) {
          return null;
        }
        return buildTimeClientId;
      })
      .catch(() => buildTimeClientId)
      .finally(() => {
        if (timeoutId !== null) {
          window.clearTimeout(timeoutId);
        }
        inFlightGoogleClientIdPromise = null;
      });
  }

  return inFlightGoogleClientIdPromise;
}

export default function GoogleIdentityButton({
  className = '',
  redirectUrl,
  onSuccess,
  onAdminChallenge,
  onError,
  onAvailabilityChange,
  mockEmail,
}: GoogleIdentityButtonProps) {
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const { verifyGoogleCredential } = useAuth();

  const buildTimeClientId = getBuildTimeGoogleClientId();
  const [isLoading, setIsLoading] = useState(false);
  const [isGsiLoaded, setIsGsiLoaded] = useState(false);
  const [clientId, setClientId] = useState<string | null>(() => cachedGoogleClientId ?? buildTimeClientId);
  const [isConfigResolved, setIsConfigResolved] = useState<boolean>(
    Boolean(mockEmail || cachedGoogleClientId || buildTimeClientId)
  );
  const wrapperRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const initializedClientIdRef = useRef<string | null>(null);
  const lastWidthRef = useRef<number>(0);
  const gsiMountObserverRef = useRef<MutationObserver | null>(null);
  const gsiVerifyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (mockEmail) {
      setIsConfigResolved(true);
      onAvailabilityChange?.(true);
      return;
    }

    let cancelled = false;
    void resolveRuntimeGoogleClientId().then((resolved) => {
      if (cancelled) return;
      setClientId(resolved);
      setIsConfigResolved(true);
      onAvailabilityChange?.(Boolean(resolved));
    });

    return () => {
      cancelled = true;
    };
  }, [mockEmail, onAvailabilityChange]);

  const handleCredentialResponse = useCallback(
    async (response: { credential: string }) => {
      if (!response.credential) return;

      setIsLoading(true);
      try {
        const res = await verifyGoogleCredential(response.credential);
        if (res?.requires_admin_questions && onAdminChallenge) {
          onAdminChallenge(res);
          return;
        }
        if (onSuccess) {
          onSuccess(res);
        }
      } catch (err: unknown) {
        const msg = getUserErrorMessage(
          err,
          locale,
          'تعذّر تسجيل الدخول باستخدام حساب Google. يرجى المحاولة مرة أخرى.',
          'Failed to sign in with Google. Please try again.',
          'auth'
        );
        if (onError) {
          onError(msg);
        }
      } finally {
        setIsLoading(false);
      }
    },
    [locale, onAdminChallenge, onError, onSuccess, verifyGoogleCredential]
  );

  const renderGoogleButton = useCallback(() => {
    if (!window.google?.accounts?.id || !containerRef.current) return;

    if (gsiMountObserverRef.current) {
      gsiMountObserverRef.current.disconnect();
      gsiMountObserverRef.current = null;
    }
    if (gsiVerifyTimerRef.current !== null) {
      window.clearTimeout(gsiVerifyTimerRef.current);
      gsiVerifyTimerRef.current = null;
    }

    const measuredWidth =
      containerRef.current.clientWidth ||
      wrapperRef.current?.clientWidth ||
      containerRef.current.parentElement?.clientWidth ||
      350;

    // Google Identity Services requires width between 200px and 400px
    const targetWidth = Math.max(200, Math.min(Math.floor(measuredWidth), 400));
    lastWidthRef.current = targetWidth;

    const container = containerRef.current;
    container.innerHTML = '';
    const isDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');

    window.google.accounts.id.renderButton(container, {
      type: 'standard',
      theme: isDark ? 'filled_black' : 'outline',
      size: 'large',
      text: 'continue_with',
      shape: 'rectangular',
      logo_alignment: 'left',
      width: targetWidth,
      locale: locale,
    });

    // Swap out the clickable fallback only after Google mounts a visible iframe
    const hasVisibleGsiIframe = (): boolean => {
      const iframe = container.querySelector('iframe');
      if (!iframe) return false;
      return iframe.offsetHeight > 0 || iframe.getBoundingClientRect().height > 0;
    };

    const clearVerification = () => {
      gsiMountObserverRef.current?.disconnect();
      gsiMountObserverRef.current = null;
      if (gsiVerifyTimerRef.current !== null) {
        window.clearTimeout(gsiVerifyTimerRef.current);
        gsiVerifyTimerRef.current = null;
      }
    };

    if (hasVisibleGsiIframe()) {
      setIsGsiLoaded(true);
      return;
    }

    if (typeof MutationObserver !== 'undefined') {
      const observer = new MutationObserver(() => {
        if (hasVisibleGsiIframe()) {
          setIsGsiLoaded(true);
          clearVerification();
        }
      });
      observer.observe(container, { childList: true, subtree: true, attributes: true });
      gsiMountObserverRef.current = observer;
    }

    gsiVerifyTimerRef.current = window.setTimeout(() => {
      setIsGsiLoaded(hasVisibleGsiIframe());
      clearVerification();
    }, 1500);
  }, [locale]);

  // Initialize Google Identity Services once the authoritative backend Client ID is resolved
  // (skip iframe on local/tunnel or plain HTTP origins where GIS iframe cannot authorize)
  useEffect(() => {
    if (typeof window === 'undefined' || !isConfigResolved || !clientId) return;
    const host = window.location.hostname;
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.endsWith('.trycloudflare.com') ||
      window.location.protocol !== 'https:'
    ) {
      return;
    }

    const setupGsi = () => {
      if (!window.google?.accounts?.id || !containerRef.current) return;

      if (initializedClientIdRef.current !== clientId) {
        initializedClientIdRef.current = clientId;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: handleCredentialResponse,
          auto_select: false,
          context: 'signin',
        });
      }

      renderGoogleButton();
    };

    // If script already loaded
    if (window.google?.accounts?.id) {
      setupGsi();
      return;
    }

    // Check if script tag already in DOM
    let script = document.getElementById('google-gsi-client') as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = 'google-gsi-client';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => setupGsi();
      document.head.appendChild(script);
    } else {
      script.addEventListener('load', setupGsi);
    }

    return () => {
      if (script) {
        script.removeEventListener('load', setupGsi);
      }
      if (gsiMountObserverRef.current) {
        gsiMountObserverRef.current.disconnect();
        gsiMountObserverRef.current = null;
      }
      if (gsiVerifyTimerRef.current !== null) {
        window.clearTimeout(gsiVerifyTimerRef.current);
        gsiVerifyTimerRef.current = null;
      }
    };
  }, [clientId, isConfigResolved, handleCredentialResponse, renderGoogleButton]);

  // Handle container resize (orientation change, window resize)
  useEffect(() => {
    if (!isGsiLoaded || !wrapperRef.current) return;

    let resizeTimer: NodeJS.Timeout | null = null;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const measured = Math.max(200, Math.min(Math.floor(entry.contentRect.width), 400));
        if (Math.abs(measured - lastWidthRef.current) >= 10) {
          if (resizeTimer) clearTimeout(resizeTimer);
          resizeTimer = setTimeout(() => {
            renderGoogleButton();
          }, 150);
        }
      }
    });

    observer.observe(wrapperRef.current);

    return () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      observer.disconnect();
    };
  }, [isGsiLoaded, renderGoogleButton]);

  // Handle theme changes (dark/light)
  useEffect(() => {
    if (!isGsiLoaded || typeof MutationObserver === 'undefined') return;

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
          renderGoogleButton();
        }
      }
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => {
      observer.disconnect();
    };
  }, [isGsiLoaded, renderGoogleButton]);

  // Listen for OAuth popup postMessage or URL hash #id_token=... callback
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 1. Check if current window landed with #id_token=... in URL hash
    if (window.location.hash && window.location.hash.includes('id_token=')) {
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const idToken = hashParams.get('id_token');
      const rawState = hashParams.get('state');
      if (idToken) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        if (window.opener && window.opener !== window) {
          let targetOrigin = window.location.origin;
          try {
            if (rawState) {
              const parsedState = JSON.parse(rawState);
              if (isTrustedOAuthOrigin(parsedState?.origin)) {
                targetOrigin = new URL(parsedState.origin).origin;
              }
            }
          } catch {
            // Default to current origin
          }
          window.opener.postMessage(
            { type: 'KNZIN_GOOGLE_OAUTH_ID_TOKEN', credential: idToken, state: rawState },
            targetOrigin
          );
          window.close();
          return;
        }
        void handleCredentialResponse({ credential: idToken });
      }
    }

    // 2. Listen for popup postMessage carrying the signed Google id_token
    const handleMessage = (event: MessageEvent) => {
      if (!isTrustedOAuthOrigin(event.origin)) return;
      if (
        event.data &&
        typeof event.data === 'object' &&
        event.data.type === 'KNZIN_GOOGLE_OAUTH_ID_TOKEN' &&
        typeof event.data.credential === 'string'
      ) {
        void handleCredentialResponse({ credential: event.data.credential });
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [handleCredentialResponse]);

  // Direct click handler: opens Google OAuth 2.0 id_token flow using registered redirect_uri (http://localhost:3000)
  // so it works across localhost, 127.0.0.1, and changing *.trycloudflare.com tunnels without origin_mismatch
  const handleFallbackClick = () => {
    if (mockEmail) {
      setIsLoading(true);
      const backendUrl = getApiBaseUrl();
      let url = `${backendUrl}/auth/google/redirect`;

      const params = new URLSearchParams();
      params.set('mock_email', mockEmail);
      if (redirectUrl) {
        params.set('redirect', redirectUrl);
      }

      const query = params.toString();
      if (query) {
        url += `?${query}`;
      }

      window.location.href = url;
      return;
    }

    if (typeof window === 'undefined') return;

    if (!clientId) {
      onError?.(
        isRtl
          ? 'تسجيل الدخول عبر Google غير متاح حالياً. يرجى تسجيل الدخول بالبريد الإلكتروني.'
          : 'Google sign-in is currently unavailable. Please sign in with your email.'
      );
      return;
    }

    const host = window.location.hostname;
    const isLocalOrTunnel =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.endsWith('.trycloudflare.com');

    const registeredRedirectUri = isLocalOrTunnel
      ? 'http://localhost:3000'
      : window.location.origin;

    const currentPath = window.location.pathname || '';
    const returnPath = currentPath.includes('/admin/login')
      ? `/${locale}/admin/login`
      : `/${locale}/auth/login`;

    const nonce = `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    const statePayload = JSON.stringify({
      origin: window.location.origin,
      locale,
      returnPath,
      redirect: redirectUrl || '',
    });

    const oauthParams = new URLSearchParams({
      client_id: clientId,
      redirect_uri: registeredRedirectUri,
      response_type: 'id_token',
      scope: 'openid email profile',
      prompt: 'select_account',
      nonce,
      state: statePayload,
    });

    const oauthUrl = `https://accounts.google.com/o/oauth2/v2/auth?${oauthParams.toString()}`;
    setIsLoading(true);
    window.location.href = oauthUrl;
  };

  if (isConfigResolved && !clientId && !mockEmail) {
    return null;
  }

  return (
    <div
      ref={wrapperRef}
      className={`relative w-full max-w-full flex flex-col items-center justify-center ${className}`}
    >
      {isLoading && (
        <div className="absolute inset-0 bg-surface/80 backdrop-blur-xs flex items-center justify-center rounded-xl z-20 gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
          <span className="text-xs font-semibold text-content-primary">
            {isRtl ? 'جارِ التحقق من حساب Google...' : 'Verifying Google Account...'}
          </span>
        </div>
      )}

      {/* Official GSI Button Mount Target */}
      <div
        ref={containerRef}
        className={`w-full flex justify-center min-h-[44px] max-w-full overflow-hidden [&>div]:max-w-full [&_iframe]:max-w-full ${
          !isGsiLoaded ? 'h-0 opacity-0 overflow-hidden pointer-events-none' : ''
        }`}
      />

      {/* Fallback Button while script loads, during runtime config resolution, or if GSI is blocked */}
      {!isGsiLoaded && (
        <button
          type="button"
          onClick={handleFallbackClick}
          disabled={isLoading || (!isConfigResolved && !mockEmail)}
          aria-busy={!isConfigResolved && !mockEmail}
          className="w-full py-3 px-4 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-content-primary font-semibold text-sm transition-all flex items-center justify-center gap-3 cursor-pointer disabled:opacity-75 disabled:cursor-wait"
        >
          {!isConfigResolved && !mockEmail ? (
            <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
          ) : (
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
          )}
          <span>{isRtl ? 'المتابعة باستخدام Google' : 'Continue with Google'}</span>
        </button>
      )}
    </div>
  );
}

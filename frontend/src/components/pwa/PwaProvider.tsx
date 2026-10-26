'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLocale } from 'next-intl';
import { toast } from 'sonner';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export interface PwaContextValue {
  isStandalone: boolean;
  canInstall: boolean;
  hasNativePrompt: boolean;
  isIosSafari: boolean;
  isOnline: boolean;
  visitCount: number;
  shouldShowTopBanner: boolean;
  isBannerDismissed: boolean;
  isInstallModalOpen: boolean;
  openInstallModal: () => void;
  closeInstallModal: () => void;
  triggerInstall: () => Promise<'accepted' | 'dismissed' | 'ios-guide'>;
  dismissBanner: () => void;
}

export const PWA_DISMISS_STORAGE_KEY = 'knzin_pwa_prompt_dismissed_v1';
export const PWA_INSTALLED_STORAGE_KEY = 'knzin_pwa_installed_v1';
export const PWA_VISIT_COUNT_STORAGE_KEY = 'knzin_pwa_visit_count_v1';
export const PWA_DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/**
 * Master feature flag for KNZiN Installable PWA UI & Service Worker.
 * Set NEXT_PUBLIC_ENABLE_PWA=true (or flip to true) when the client requests PWA activation.
 */
export const PWA_FEATURE_ENABLED = process.env.NEXT_PUBLIC_ENABLE_PWA === 'true';

declare global {
  interface Window {
    __knzinPwaVisitCounted?: boolean;
    __knzinPwaDismissedInMemory?: boolean;
  }
}

const PwaContext = createContext<PwaContextValue | null>(null);

export function detectStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const mediaStandalone =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches;
    const iosStandalone =
      typeof window.navigator !== 'undefined' &&
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
    const persistedInstalled = Boolean(window.localStorage.getItem(PWA_INSTALLED_STORAGE_KEY));
    return mediaStandalone || iosStandalone || persistedInstalled;
  } catch {
    return false;
  }
}

export function recordAndGetVisitCount(): number {
  if (typeof window === 'undefined') return 1;
  try {
    const raw = window.localStorage.getItem(PWA_VISIT_COUNT_STORAGE_KEY);
    const current = raw ? Math.max(0, parseInt(raw, 10) || 0) : 0;
    if (!window.__knzinPwaVisitCounted) {
      const next = current + 1;
      window.localStorage.setItem(PWA_VISIT_COUNT_STORAGE_KEY, String(next));
      window.__knzinPwaVisitCounted = true;
      return next;
    }
    return Math.max(1, current);
  } catch {
    return 1;
  }
}

export function detectIosSafari(): boolean {
  if (typeof window === 'undefined' || typeof window.navigator === 'undefined') {
    return false;
  }
  const ua = window.navigator.userAgent || '';
  const isIosDevice = /iPhone|iPad|iPod/i.test(ua);
  const isWebKit = /WebKit/i.test(ua);
  const isNonSafariIos = /CriOS|FxiOS|OPiOS|EdgiOS/i.test(ua);
  return isIosDevice && isWebKit && !isNonSafariIos;
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const isRtl = locale === 'ar';

  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(!PWA_FEATURE_ENABLED);
  const [hasNativePrompt, setHasNativePrompt] = useState<boolean>(false);
  const [isIosSafari, setIsIosSafari] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [visitCount, setVisitCount] = useState<number>(1);
  const [isBannerDismissed, setIsBannerDismissed] = useState<boolean>(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!PWA_FEATURE_ENABLED) {
      if ('serviceWorker' in window.navigator) {
        window.navigator.serviceWorker
          .getRegistrations()
          .then((registrations) => {
            for (const registration of registrations) {
              void registration.unregister();
            }
          })
          .catch(() => {});
      }
      const suppressNativeInstallPrompt = (event: Event) => {
        event.preventDefault();
      };
      window.addEventListener('beforeinstallprompt', suppressNativeInstallPrompt);
      return () => {
        window.removeEventListener('beforeinstallprompt', suppressNativeInstallPrompt);
      };
    }

    const standalone = detectStandaloneMode();
    const recordedVisits = recordAndGetVisitCount();
    setIsStandalone(standalone);
    setVisitCount(recordedVisits);
    setIsIosSafari(detectIosSafari());
    setIsOnline(window.navigator.onLine !== false);
    let persistedDismissed = false;
    try {
      const rawDismissedAt = window.localStorage.getItem(PWA_DISMISS_STORAGE_KEY);
      if (rawDismissedAt) {
        const dismissedAt = parseInt(rawDismissedAt, 10);
        if (!Number.isNaN(dismissedAt) && Date.now() - dismissedAt < PWA_DISMISS_COOLDOWN_MS) {
          persistedDismissed = true;
        }
      }
    } catch {
      // Ignore storage errors
    }
    setIsBannerDismissed(Boolean(window.__knzinPwaDismissedInMemory || persistedDismissed));

    // Register /sw.js
    if ('serviceWorker' in window.navigator) {
      window.navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .catch(() => {
          // Non-blocking in development environments
        });
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      deferredPromptRef.current = event as BeforeInstallPromptEvent;
      setHasNativePrompt(true);
    };

    const handleAppInstalled = () => {
      deferredPromptRef.current = null;
      setHasNativePrompt(false);
      setIsStandalone(true);
      setIsBannerDismissed(true);
      setIsInstallModalOpen(false);
      try {
        window.localStorage.setItem(PWA_INSTALLED_STORAGE_KEY, String(Date.now()));
      } catch {
        // Ignore storage quota errors
      }
      toast.success(
        isRtl
          ? 'تم تثبيت تطبيق كَنزين على جهازك بنجاح!'
          : 'KNZiN app has been installed on your device!'
      );
    };

    const handleOffline = () => {
      setIsOnline(false);
      toast.warning(
        isRtl
          ? 'أنت الآن في وضع عدم الاتصال بالإنترنت'
          : 'You are currently offline',
        {
          description: isRtl
            ? 'سيتم تحديث الدروس والعمليات المالية تلقائياً فور عودة الاتصال.'
            : 'Live lessons and financial state will sync automatically once reconnected.',
        }
      );
    };

    const handleOnline = () => {
      setIsOnline(true);
      toast.success(
        isRtl
          ? 'تم استعادة الاتصال بالإنترنت'
          : 'Internet connection restored'
      );
    };

    const mediaQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(display-mode: standalone)')
        : null;
    const handleDisplayModeChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setIsStandalone(true);
        setIsInstallModalOpen(false);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    mediaQuery?.addEventListener?.('change', handleDisplayModeChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      mediaQuery?.removeEventListener?.('change', handleDisplayModeChange);
    };
  }, [isRtl]);

  const openInstallModal = useCallback(() => {
    if (!PWA_FEATURE_ENABLED || isStandalone) return;
    setIsInstallModalOpen(true);
  }, [isStandalone]);

  const closeInstallModal = useCallback(() => {
    setIsInstallModalOpen(false);
  }, []);

  const dismissBanner = useCallback(() => {
    setIsBannerDismissed(true);
    if (typeof window !== 'undefined') {
      window.__knzinPwaDismissedInMemory = true;
      try {
        window.localStorage.setItem(PWA_DISMISS_STORAGE_KEY, String(Date.now()));
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  const triggerInstall = useCallback(async (): Promise<
    'accepted' | 'dismissed' | 'ios-guide'
  > => {
    if (!PWA_FEATURE_ENABLED) return 'dismissed';
    if (deferredPromptRef.current) {
      const promptEvent = deferredPromptRef.current;
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === 'accepted') {
        deferredPromptRef.current = null;
        setHasNativePrompt(false);
        setIsStandalone(true);
        setIsBannerDismissed(true);
        setIsInstallModalOpen(false);
        try {
          window.localStorage.setItem(PWA_INSTALLED_STORAGE_KEY, String(Date.now()));
        } catch {
          // Ignore storage errors
        }
        return 'accepted';
      }
      dismissBanner();
      return 'dismissed';
    }

    setIsInstallModalOpen(true);
    return 'ios-guide';
  }, [dismissBanner]);

  const shouldShowTopBanner = PWA_FEATURE_ENABLED && !isStandalone && visitCount >= 2 && !isBannerDismissed;

  const value = useMemo<PwaContextValue>(
    () => ({
      isStandalone: !PWA_FEATURE_ENABLED || isStandalone,
      canInstall: PWA_FEATURE_ENABLED && !isStandalone,
      hasNativePrompt,
      isIosSafari,
      isOnline,
      visitCount,
      shouldShowTopBanner,
      isBannerDismissed,
      isInstallModalOpen,
      openInstallModal,
      closeInstallModal,
      triggerInstall,
      dismissBanner,
    }),
    [
      isStandalone,
      hasNativePrompt,
      isIosSafari,
      isOnline,
      visitCount,
      shouldShowTopBanner,
      isBannerDismissed,
      isInstallModalOpen,
      openInstallModal,
      closeInstallModal,
      triggerInstall,
      dismissBanner,
    ]
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}

export function usePwa(): PwaContextValue {
  const context = useContext(PwaContext);
  if (!context) {
    return {
      isStandalone: !PWA_FEATURE_ENABLED,
      canInstall: PWA_FEATURE_ENABLED,
      hasNativePrompt: false,
      isIosSafari: false,
      isOnline: true,
      visitCount: 1,
      shouldShowTopBanner: false,
      isBannerDismissed: false,
      isInstallModalOpen: false,
      openInstallModal: () => {},
      closeInstallModal: () => {},
      triggerInstall: async () => 'ios-guide',
      dismissBanner: () => {},
    };
  }
  return context;
}

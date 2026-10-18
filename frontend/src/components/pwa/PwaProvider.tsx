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
  isBannerDismissed: boolean;
  isInstallModalOpen: boolean;
  openInstallModal: () => void;
  closeInstallModal: () => void;
  triggerInstall: () => Promise<'accepted' | 'dismissed' | 'ios-guide'>;
  dismissBanner: () => void;
}

export const PWA_DISMISS_STORAGE_KEY = 'knzin_pwa_prompt_dismissed_v1';
export const PWA_INSTALLED_STORAGE_KEY = 'knzin_pwa_installed_v1';
export const PWA_DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const PwaContext = createContext<PwaContextValue | null>(null);

export function isDismissCooldownActive(nowMs: number = Date.now()): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(PWA_DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const timestamp = Number(raw);
    if (!Number.isFinite(timestamp) || timestamp <= 0) return false;
    return nowMs - timestamp < PWA_DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

export function detectStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const mediaStandalone =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches;
    const iosStandalone =
      typeof window.navigator !== 'undefined' &&
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
    return mediaStandalone || iosStandalone;
  } catch {
    return false;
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
  const [isStandalone, setIsStandalone] = useState<boolean>(false);
  const [hasNativePrompt, setHasNativePrompt] = useState<boolean>(false);
  const [isIosSafari, setIsIosSafari] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [isBannerDismissed, setIsBannerDismissed] = useState<boolean>(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const standalone = detectStandaloneMode();
    setIsStandalone(standalone);
    setIsIosSafari(detectIosSafari());
    setIsOnline(window.navigator.onLine !== false);
    setIsBannerDismissed(isDismissCooldownActive());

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
    if (isStandalone) return;
    setIsInstallModalOpen(true);
  }, [isStandalone]);

  const closeInstallModal = useCallback(() => {
    setIsInstallModalOpen(false);
  }, []);

  const dismissBanner = useCallback(() => {
    setIsBannerDismissed(true);
    if (typeof window !== 'undefined') {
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
    if (deferredPromptRef.current) {
      const promptEvent = deferredPromptRef.current;
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === 'accepted') {
        deferredPromptRef.current = null;
        setHasNativePrompt(false);
        setIsInstallModalOpen(false);
        return 'accepted';
      }
      dismissBanner();
      return 'dismissed';
    }

    setIsInstallModalOpen(true);
    return 'ios-guide';
  }, [dismissBanner]);

  const value = useMemo<PwaContextValue>(
    () => ({
      isStandalone,
      canInstall: !isStandalone,
      hasNativePrompt,
      isIosSafari,
      isOnline,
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
      isStandalone: false,
      canInstall: true,
      hasNativePrompt: false,
      isIosSafari: false,
      isOnline: true,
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

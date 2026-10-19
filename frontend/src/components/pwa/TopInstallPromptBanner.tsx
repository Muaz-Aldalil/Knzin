'use client';

import React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Download, X } from 'lucide-react';
import { usePwa } from '@/components/pwa/PwaProvider';

export function TopInstallPromptBanner() {
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const t = useTranslations('pwa');
  const { shouldShowTopBanner, triggerInstall, dismissBanner } = usePwa();

  if (!shouldShowTopBanner) {
    return null;
  }

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      role="region"
      aria-label={t('topBannerTitle')}
      data-testid="pwa-top-install-banner"
      className="fixed top-3 inset-x-0 z-[60] flex justify-center px-3 sm:px-4 pointer-events-none animate-in slide-in-from-top-4 fade-in duration-300"
    >
      <div className="pointer-events-auto w-full max-w-md rounded-2xl bg-surface/95 backdrop-blur-md border border-border-subtle shadow-lg px-3.5 py-2.5 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 text-primary">
            <Download className="w-4 h-4" />
          </div>
          <p className="text-xs sm:text-sm font-bold text-content-primary truncate text-start">
            {t('topBannerTitle')}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => void triggerInstall()}
            data-testid="pwa-top-banner-install-btn"
            className="min-h-9 px-3.5 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-extrabold transition-colors cursor-pointer inline-flex items-center justify-center"
          >
            {t('topBannerCta')}
          </button>
          <button
            type="button"
            onClick={dismissBanner}
            data-testid="pwa-top-banner-dismiss-btn"
            aria-label={t('topBannerDismiss')}
            className="min-h-9 px-2.5 py-1.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-content-secondary hover:text-content-primary text-xs font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-1"
          >
            <span>{t('topBannerDismiss')}</span>
            <X className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
}

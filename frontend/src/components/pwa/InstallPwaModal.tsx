'use client';

import React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Smartphone, Share2, PlusSquare, CheckCircle2 } from 'lucide-react';
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
  ResponsiveModalDescription,
  ResponsiveModalBody,
  ResponsiveModalFooter,
  ResponsiveModalClose,
} from '@/components/ui/responsive-modal';
import { usePwa } from '@/components/pwa/PwaProvider';

export function InstallPwaModal() {
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const t = useTranslations('pwa');
  const {
    isStandalone,
    hasNativePrompt,
    isInstallModalOpen,
    closeInstallModal,
    triggerInstall,
  } = usePwa();

  if (isStandalone) {
    return null;
  }

  return (
    <ResponsiveModal
      open={isInstallModalOpen}
      onOpenChange={(open) => {
        if (!open) closeInstallModal();
      }}
    >
      <ResponsiveModalContent
        dir={isRtl ? 'rtl' : 'ltr'}
        className="bg-surface border-border-subtle text-content-primary pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]"
      >
        <ResponsiveModalHeader className="text-start space-y-1.5">
          {/* Law 1: Icon-free, borderless, background-free kicker */}
          <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-primary">
            {t('iosModalKicker')}
          </span>
          <ResponsiveModalTitle className="text-lg sm:text-xl font-black text-content-primary tracking-tight">
            {t('iosModalTitle')}
          </ResponsiveModalTitle>
          <ResponsiveModalDescription className="text-xs sm:text-sm text-content-secondary leading-relaxed">
            {t('iosModalDesc')}
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>

        <ResponsiveModalBody className="space-y-4 pt-3">
          {hasNativePrompt && (
            <div className="p-4 rounded-2xl bg-surface-secondary border border-border-subtle space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-surface border border-border-subtle flex items-center justify-center shrink-0 text-content-primary">
                  <Smartphone className="w-5 h-5 text-primary" />
                </div>
                <p className="text-xs text-content-secondary leading-relaxed">
                  {t('androidReadyDesc')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void triggerInstall()}
                className="w-full min-h-11 px-5 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-extrabold transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{t('installCta')}</span>
              </button>
            </div>
          )}

          {/* 2-Step iOS Safari / Manual Add-to-Home-Screen Guide */}
          <div className="space-y-3">
            {/* Step 1 */}
            <div className="p-4 rounded-2xl bg-surface-secondary border border-border-subtle flex items-start gap-3.5 text-start">
              <div className="w-10 h-10 rounded-xl bg-surface border border-border-subtle flex items-center justify-center shrink-0 font-mono tabular-nums text-sm font-black text-content-primary">
                <bdi dir="ltr">01</bdi>
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs sm:text-sm font-bold text-content-primary">
                    {t('iosStep1Title')}
                  </h4>
                  <Share2 className="w-4 h-4 text-primary shrink-0" />
                </div>
                <p className="text-xs text-content-secondary leading-relaxed">
                  {t('iosStep1Desc')}
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="p-4 rounded-2xl bg-surface-secondary border border-border-subtle flex items-start gap-3.5 text-start">
              <div className="w-10 h-10 rounded-xl bg-surface border border-border-subtle flex items-center justify-center shrink-0 font-mono tabular-nums text-sm font-black text-content-primary">
                <bdi dir="ltr">02</bdi>
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs sm:text-sm font-bold text-content-primary">
                    {t('iosStep2Title')}
                  </h4>
                  <PlusSquare className="w-4 h-4 text-brand-gold shrink-0" />
                </div>
                <p className="text-xs text-content-secondary leading-relaxed">
                  {t('iosStep2Desc')}
                </p>
              </div>
            </div>
          </div>
        </ResponsiveModalBody>

        <ResponsiveModalFooter className="pt-2">
          <ResponsiveModalClose asChild>
            <button
              type="button"
              onClick={closeInstallModal}
              className="w-full min-h-11 px-4 py-2.5 rounded-xl bg-surface-secondary hover:border-border border border-border-subtle text-content-primary text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              {t('dismiss')}
            </button>
          </ResponsiveModalClose>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}

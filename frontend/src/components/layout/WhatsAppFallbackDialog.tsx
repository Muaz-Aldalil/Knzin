'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
} from '@/components/ui/responsive-modal';
import { MessageSquareOff, ArrowRight, ArrowLeft } from 'lucide-react';
import { useLocale } from 'next-intl';

export interface WhatsAppFallbackDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function WhatsAppFallbackDialog({ isOpen, onClose }: WhatsAppFallbackDialogProps) {
  const t = useTranslations('whatsapp');
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const handleGoToFaq = () => {
    onClose();
    // Smooth scroll to #faq after dialog close releases body scroll lock
    window.requestAnimationFrame(() => {
      const faqElement = document.getElementById('faq');
      if (faqElement) {
        faqElement.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.location.href = `/${locale}/#faq`;
      }
    });
  };

  return (
    <ResponsiveModal open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <ResponsiveModalContent className="sm:max-w-md p-0 sm:p-6 bg-surface-primary border border-border-subtle sm:rounded-2xl shadow-xl">
        <ResponsiveModalHeader className="text-start space-y-3">
          <div className="text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <MessageSquareOff className="w-10 h-10" />
          </div>
          <ResponsiveModalTitle className="text-xl font-bold text-content-primary">
            {t('fallbackTitle')}
          </ResponsiveModalTitle>
          <ResponsiveModalDescription className="text-sm text-content-secondary leading-relaxed">
            {t('fallbackDescription')}
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>

        <ResponsiveModalFooter className="mt-2 sm:mt-6 flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-border-subtle text-content-secondary hover:bg-surface-secondary text-sm font-semibold transition-colors active:scale-[0.98]"
          >
            {t('fallbackClose')}
          </button>
          <button
            type="button"
            onClick={handleGoToFaq}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold shadow-md shadow-primary/20 transition-colors active:scale-[0.98]"
          >
            <span>{t('fallbackFaqCta')}</span>
            <ArrowIcon className="w-4 h-4" />
          </button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}

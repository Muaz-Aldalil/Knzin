'use client';

import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { HelpCircle, X } from 'lucide-react';
import { HowItWorksModal } from './HowItWorksModal';
import { useFeatureFlags } from '@/components/layout/FeatureFlagsProvider';

const STORAGE_KEY = 'knzin_how_it_works_bar_dismissed_v1';

export function HowItWorksBottomBar() {
  const locale = useLocale();
  const isAr = locale === 'ar';

  // Presentation-level visibility switchboard: the helper bar (and its modal
  // steps) hide entirely only when tickets, draws, AND referral are ALL off —
  // the course step keeps the bar meaningful otherwise (FR-013).
  const featureFlags = useFeatureFlags();

  const [isDismissed, setIsDismissed] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(STORAGE_KEY) === '1') {
        setIsDismissed(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleDismiss = () => {
    setIsDismissed(true);
    try {
      sessionStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  if (isDismissed) {
    return null;
  }

  // All three promotional features off → nothing left to explain except courses.
  if (!featureFlags.tickets && !featureFlags.draws_section && !featureFlags.referral) {
    return null;
  }

  return (
    <>
      <div
        role="region"
        aria-label={isAr ? 'شريط كيف يعمل كنزين' : 'How KNZiN Works Bar'}
        data-testid="how-it-works-bottom-bar"
        className="fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-0 z-40 bg-surface border-t border-border-subtle shadow-lg"
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 relative flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            data-testid="how-it-works-bar-trigger"
            className="shrink-0 inline-flex items-center justify-center gap-2 min-h-10 px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-bold shadow-md shadow-primary/25 transition-all cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'كيف يعمل كنزين؟' : 'How KNZiN Works?'}</span>
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            data-testid="how-it-works-bar-dismiss"
            aria-label={isAr ? 'إخفاء الشريط' : 'Dismiss bar'}
            title={isAr ? 'إخفاء الشريط' : 'Dismiss bar'}
            className="shrink-0 p-2 rounded-lg text-content-muted hover:text-content-primary hover:bg-surface-secondary/80 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <HowItWorksModal open={isModalOpen} onOpenChange={setIsModalOpen} />
    </>
  );
}


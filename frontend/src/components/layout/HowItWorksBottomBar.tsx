'use client';

import React, { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { HelpCircle, X, BookOpen, Ticket, Trophy, Users } from 'lucide-react';
import { HowItWorksModal } from './HowItWorksModal';

const STORAGE_KEY = 'knzin_how_it_works_bar_dismissed_v1';

export function HowItWorksBottomBar() {
  const locale = useLocale();
  const isAr = locale === 'ar';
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

  return (
    <>
      <div
        role="region"
        aria-label={isAr ? 'شريط كيف يعمل كَنزين' : 'How KNZiN Works Bar'}
        data-testid="how-it-works-bottom-bar"
        className="fixed inset-x-0 bottom-16 lg:bottom-0 z-40 bg-surface/95 backdrop-blur-md border-t border-border-subtle shadow-lg"
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-3">
          {/* Trigger & 4-Step Inline Summary (Zero Text Badges & Zero Monochrome Tint Soup) */}
          <div className="flex items-center gap-3 sm:gap-5 overflow-x-auto no-scrollbar py-0.5">
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              data-testid="how-it-works-bar-trigger"
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{isAr ? 'كيف يعمل كَنزين؟' : 'How KNZiN Works?'}</span>
            </button>

            <div className="hidden md:flex items-center gap-4 text-xs text-content-secondary whitespace-nowrap">
              <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0">
                <BookOpen className="w-3.5 h-3.5 text-primary shrink-0" />
                <span className="font-medium text-content-primary">
                  {isAr ? '1. اختر مهارتك (2$ للجزء أو 10$ للباقة بدل 12$)' : '1. Pick a skill ($2 part or $10 bundle)'}
                </span>
              </span>

              <span className="text-content-muted/40" aria-hidden="true">•</span>

              <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0">
                <Ticket className="w-3.5 h-3.5 text-brand-gold shrink-0" />
                <span className="font-medium text-content-primary">
                  {isAr ? '2. استلم تذاكر السحب المرفقة (1 أو 12 تذكرة)' : '2. Get included draw tickets (1 or 12)'}
                </span>
              </span>

              <span className="text-content-muted/40" aria-hidden="true">•</span>

              <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0">
                <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="font-medium text-content-primary">
                  {isAr ? '3. ادخل السحب (100,000$ شهرياً)' : '3. Enter $100,000 Monthly Draws'}
                </span>
              </span>

              <span className="text-content-muted/40" aria-hidden="true">•</span>

              <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0">
                <Users className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="font-medium text-content-primary">
                  {isAr ? '4. شارك واكسب 40% كاش فوري' : '4. Share & earn 40% instant cash'}
                </span>
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="md:hidden text-xs font-medium text-content-secondary hover:text-content-primary truncate cursor-pointer"
            >
              {isAr
                ? 'تعلم بـ 2$ أو 10$ • استلم تذاكر السحب المرفقة • اربح 40% كاش فوري'
                : 'Learn for $2 or $10 • Get included tickets • Earn 40% instant cash'}
            </button>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label={isAr ? 'إخفاء الشريط' : 'Dismiss bar'}
            className="shrink-0 p-1.5 rounded-lg text-content-muted hover:text-content-primary hover:bg-surface-secondary transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <HowItWorksModal open={isModalOpen} onOpenChange={setIsModalOpen} />
    </>
  );
}

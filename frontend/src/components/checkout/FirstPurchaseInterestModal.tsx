'use client';

import React, { useState, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Sparkles, CheckCircle2, X } from 'lucide-react';
import { apiClient } from '@/lib/api-client';

interface FirstPurchaseInterestModalProps {
  isCompletedOrder: boolean;
}

const INTEREST_OPTIONS = [
  { id: 'business', key: 'postPurchaseQuizOptBusiness' },
  { id: 'tech', key: 'postPurchaseQuizOptTech' },
  { id: 'design', key: 'postPurchaseQuizOptDesign' },
  { id: 'self_dev', key: 'postPurchaseQuizOptSelfDev' },
] as const;

export function FirstPurchaseInterestModal({ isCompletedOrder }: FirstPurchaseInterestModalProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const t = useTranslations('checkout');

  const [isOpen, setIsOpen] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<string>('business');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  useEffect(() => {
    if (!isCompletedOrder || typeof window === 'undefined') return;

    const alreadyDone = localStorage.getItem('knzin_interest_quiz_completed');
    if (alreadyDone === 'true') return;

    setIsOpen(true);
  }, [isCompletedOrder]);

  if (!isOpen) return null;

  const handleSkip = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('knzin_interest_quiz_completed', 'true');
    }
    setIsOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const hasToken = typeof window !== 'undefined' && !!localStorage.getItem('knzin_auth_token');
      if (hasToken) {
        await apiClient('/user/interest-quiz', {
          method: 'POST',
          body: JSON.stringify({ interest_topic: selectedTopic }),
        });
      }
    } catch {
      // Non-blocking personalization preference
    } finally {
      if (typeof window !== 'undefined') {
        localStorage.setItem('knzin_interest_quiz_completed', 'true');
      }
      setIsSubmitting(false);
      setIsSubmitted(true);
      setTimeout(() => {
        setIsOpen(false);
      }, 1200);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="interest-quiz-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="w-full max-w-md rounded-2xl bg-surface border border-border-subtle p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="inline-flex items-center gap-2 bg-transparent border-0 p-0 text-primary">
            <Sparkles className="w-5 h-5 shrink-0" />
            <h2 id="interest-quiz-title" className="text-base font-extrabold text-content-primary">
              {t('postPurchaseQuizTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleSkip}
            className="p-1 rounded-lg text-content-muted hover:text-content-primary hover:bg-surface-secondary transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isSubmitted ? (
          <div className="py-6 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
            <p className="text-sm font-bold text-content-primary">
              {isAr ? 'شكراً لك! تم حفظ اهتمامك التدريبي بنجاح.' : 'Thank you! Your learning preference has been saved.'}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-xs sm:text-sm font-semibold text-content-secondary leading-relaxed">
              {t('postPurchaseQuizQuestion')}
            </p>

            <div className="space-y-2">
              {INTEREST_OPTIONS.map((opt) => {
                const isSelected = selectedTopic === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedTopic(opt.id)}
                    className={`w-full flex items-center justify-between p-3 rounded-xl border text-xs sm:text-sm font-semibold text-start transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-primary bg-surface-secondary text-content-primary'
                        : 'border-border-subtle bg-surface hover:bg-surface-secondary/60 text-content-secondary'
                    }`}
                  >
                    <span>{t(opt.key as any)}</span>
                    {isSelected ? (
                      <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                    ) : (
                      <span className="w-4 h-4 rounded-full border border-border shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleSkip}
                className="px-4 py-2.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated text-content-secondary text-xs font-semibold transition-colors cursor-pointer"
              >
                {t('postPurchaseQuizSkip')}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                {t('postPurchaseQuizSubmit')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

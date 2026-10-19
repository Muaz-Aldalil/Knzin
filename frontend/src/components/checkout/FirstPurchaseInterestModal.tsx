'use client';

import React, { useState, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Sparkles, CheckCircle2, X } from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';

interface FirstPurchaseInterestModalProps {
  isCompletedOrder: boolean;
}

const INTEREST_OPTIONS = [
  {
    id: 'business',
    key: 'postPurchaseQuizOptBusiness',
    ar: 'ريادة الأعمال، التجارة الإلكترونية، والعمل الحر',
    en: 'Entrepreneurship, E-Commerce & Freelancing',
  },
  {
    id: 'tech',
    key: 'postPurchaseQuizOptTech',
    ar: 'صيانة الأجهزة، البرمجة، والمهارات التقنية',
    en: 'Hardware Repair, Programming & Technical Skills',
  },
  {
    id: 'design',
    key: 'postPurchaseQuizOptDesign',
    ar: 'التصميم الجرافيكي، المونتاج، وصناعة المحتوى',
    en: 'Graphic Design, Video Editing & Content Creation',
  },
  {
    id: 'self_dev',
    key: 'postPurchaseQuizOptSelfDev',
    ar: 'تطوير المهارات المهنية والإدارة المالية',
    en: 'Professional Growth & Financial Management',
  },
] as const;

export function FirstPurchaseInterestModal({ isCompletedOrder }: FirstPurchaseInterestModalProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const t = useTranslations('checkout');

  const safeT = (key: string, arFallback: string, enFallback: string) => {
    try {
      if (typeof (t as any).has === 'function' && !(t as any).has(key)) {
        return isAr ? arFallback : enFallback;
      }
      const val = t(key as any);
      if (!val || val === key || val === `checkout.${key}`) {
        return isAr ? arFallback : enFallback;
      }
      return val;
    } catch {
      return isAr ? arFallback : enFallback;
    }
  };

  const [isOpen, setIsOpen] = useState(false);
  const { shouldRender, dataState } = useAnimatedPresence(isOpen, 180);
  const [selectedTopic, setSelectedTopic] = useState<string>('business');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSkip = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('knzin_interest_quiz_completed', 'true');
    }
    setIsOpen(false);
  };

  useEffect(() => {
    if (!isCompletedOrder || typeof window === 'undefined') return;

    const alreadyDone = localStorage.getItem('knzin_interest_quiz_completed');
    if (alreadyDone === 'true') return;

    setIsOpen(true);
  }, [isCompletedOrder]);

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  if (!shouldRender) return null;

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
      data-state={dataState}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleSkip();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:duration-200 data-[state=closed]:duration-150"
    >
      <div
        data-state={dataState}
        className="w-full max-w-md rounded-2xl bg-surface border border-border-subtle p-6 shadow-2xl space-y-4 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 data-[state=open]:slide-in-from-bottom-2 data-[state=closed]:slide-out-to-bottom-2 data-[state=open]:duration-200 data-[state=closed]:duration-150"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="inline-flex items-center gap-2 bg-transparent border-0 p-0 text-primary">
            <Sparkles className="w-5 h-5 shrink-0" />
            <h2 id="interest-quiz-title" className="text-base font-extrabold text-content-primary">
              {safeT(
                'postPurchaseQuizTitle',
                'تخصيص مسارك التدريبي',
                'Personalize Your Learning Path'
              )}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleSkip}
            aria-label={isAr ? 'إغلاق' : 'Close'}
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
              {safeT(
                'postPurchaseQuizQuestion',
                'تم تفعيل دورتك وتذاكر السحب بنجاح! ما هو المجال المهني الأكثر اهتماماً بالنسبة لك لنقترح لك الدورات القادمة؟',
                'Your course and draw tickets are now active! Which vocational field interests you most for future recommendations?'
              )}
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
                    <span>{safeT(opt.key, opt.ar, opt.en)}</span>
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
                {safeT('postPurchaseQuizSkip', 'تخطي الآن', 'Skip for Now')}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                {safeT('postPurchaseQuizSubmit', 'حفظ ومتابعة لدورتي', 'Save & Continue')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

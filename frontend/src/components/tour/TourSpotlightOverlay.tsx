'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useLocale } from 'next-intl';
import { TourStep, TourPlacement } from '@/lib/tours/types';
import {
  X,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  CheckCircle,
} from 'lucide-react';

interface TourSpotlightOverlayProps {
  currentStep: TourStep | null;
  currentStepIndex: number;
  totalSteps: number;
  targetRect: DOMRect | null;
  isActive: boolean;
  onNext: () => void;
  onPrev: () => void;
  onSkip: () => void;
  onFinish: () => void;
}

export function TourSpotlightOverlay({
  currentStep,
  currentStepIndex,
  totalSteps,
  targetRect,
  isActive,
  onNext,
  onPrev,
  onSkip,
  onFinish,
}: TourSpotlightOverlayProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const isRtl = isAr;
  const popoverRef = useRef<HTMLDivElement>(null);
  const [popoverPos, setPopoverPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  // Keyboard navigation
  useEffect(() => {
    if (!isActive) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onSkip();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (currentStepIndex === totalSteps - 1) {
          onFinish();
        } else {
          onNext();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive, currentStepIndex, totalSteps, onSkip, onNext, onFinish]);

  // Calculate popover coordinates clamped to viewport
  useEffect(() => {
    if (!isActive || !currentStep) return;

    const updatePosition = () => {
      const popoverEl = popoverRef.current;
      const popoverWidth = popoverEl ? popoverEl.offsetWidth : 360;
      const popoverHeight = popoverEl ? popoverEl.offsetHeight : 220;

      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const padding = 16;

      if (!targetRect) {
        // Fallback: center in viewport
        setPopoverPos({
          left: Math.max(padding, (viewportWidth - popoverWidth) / 2),
          top: Math.max(padding, (viewportHeight - popoverHeight) / 2),
        });
        return;
      }

      const placement: TourPlacement = currentStep.placement || 'bottom';
      let calculatedTop = targetRect.bottom + 12;
      let calculatedLeft = targetRect.left;

      if (placement === 'top') {
        calculatedTop = targetRect.top - popoverHeight - 12;
        calculatedLeft = targetRect.left;
      } else if (placement === 'bottom') {
        if (
          targetRect.bottom + popoverHeight + padding > viewportHeight &&
          targetRect.top - popoverHeight - 12 >= padding
        ) {
          calculatedTop = targetRect.top - popoverHeight - 12;
        } else {
          calculatedTop = targetRect.bottom + 12;
        }
        calculatedLeft = targetRect.left;
      } else if (placement === 'start') {
        if (isRtl) {
          // Logical start in RTL is physical Right
          calculatedLeft = targetRect.right + 12;
          calculatedTop = targetRect.top;
        } else {
          // Logical start in LTR is physical Left
          calculatedLeft = targetRect.left - popoverWidth - 12;
          calculatedTop = targetRect.top;
        }
      } else if (placement === 'end') {
        if (isRtl) {
          // Logical end in RTL is physical Left
          calculatedLeft = targetRect.left - popoverWidth - 12;
          calculatedTop = targetRect.top;
        } else {
          // Logical end in LTR is physical Right
          calculatedLeft = targetRect.right + 12;
          calculatedTop = targetRect.top;
        }
      } else if (placement === 'center') {
        calculatedLeft = (viewportWidth - popoverWidth) / 2;
        calculatedTop = (viewportHeight - popoverHeight) / 2;
      }

      // Clamp within viewport margins
      const clampedLeft = Math.min(
        Math.max(padding, calculatedLeft),
        viewportWidth - popoverWidth - padding
      );
      const clampedTop = Math.min(
        Math.max(padding, calculatedTop),
        viewportHeight - popoverHeight - padding
      );

      setPopoverPos({ top: clampedTop, left: clampedLeft });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    return () => window.removeEventListener('resize', updatePosition);
  }, [isActive, currentStep, targetRect, isRtl]);

  if (!isActive || !currentStep) {
    return null;
  }

  const spotlightPadding = 6;
  const isLastStep = currentStepIndex === totalSteps - 1;
  const isFirstStep = currentStepIndex === 0;

  const title = isAr ? currentStep.titleAr : currentStep.titleEn;
  const desc = isAr ? currentStep.descAr : currentStep.descEn;
  const hint = isAr ? currentStep.hintAr : currentStep.hintEn;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 overflow-hidden select-none"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {/* SVG Spotlight Cutout Backdrop */}
      <svg
        className="fixed inset-0 w-full h-full pointer-events-auto transition-opacity duration-300"
        style={{ width: '100vw', height: '100vh' }}
        onClick={onSkip}
      >
        <defs>
          <mask id="knzin-tour-spotlight-mask">
            {/* White covers entire screen */}
            <rect width="100%" height="100%" fill="white" />
            {/* Black cutout reveals the target element */}
            {targetRect && (
              <rect
                x={targetRect.left - spotlightPadding}
                y={targetRect.top - spotlightPadding}
                width={targetRect.width + spotlightPadding * 2}
                height={targetRect.height + spotlightPadding * 2}
                rx="14"
                ry="14"
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="rgba(7, 14, 27, 0.78)"
          mask="url(#knzin-tour-spotlight-mask)"
        />
      </svg>

      {/* Target Focus Ring / Glowing Hairline */}
      {targetRect && (
        <div
          className="fixed pointer-events-none rounded-2xl border-2 border-brand-gold shadow-[0_0_25px_rgba(245,179,1,0.4)] transition-all duration-300"
          style={{
            left: targetRect.left - spotlightPadding,
            top: targetRect.top - spotlightPadding,
            width: targetRect.width + spotlightPadding * 2,
            height: targetRect.height + spotlightPadding * 2,
          }}
        />
      )}

      {/* Popover Guidance Card */}
      <div
        ref={popoverRef}
        role="document"
        className="fixed z-50 w-[calc(100vw-32px)] sm:w-96 rounded-2xl bg-surface border border-border-subtle shadow-2xl p-5 text-content-primary pointer-events-auto animate-in fade-in zoom-in-95 duration-200"
        style={{
          top: popoverPos.top,
          left: popoverPos.left,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header & Step Badge */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-border-subtle/70">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-surface-secondary text-content-primary">
              <Sparkles className="w-3 h-3 text-brand-gold" />
              <span>
                {isAr
                  ? `خطوة ${currentStepIndex + 1} من ${totalSteps}`
                  : `Step ${currentStepIndex + 1} of ${totalSteps}`}
              </span>
            </span>
            {hint && (
              <span className="hidden sm:inline-block text-[11px] text-content-muted font-medium truncate max-w-[150px]">
                {hint}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onSkip}
            title={isAr ? 'إغلاق الجولة' : 'Close Tour'}
            aria-label={isAr ? 'إغلاق الجولة' : 'Close Tour'}
            className="p-1 rounded-lg text-content-muted hover:text-content-primary hover:bg-surface-elevated transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="py-3.5 space-y-2">
          <h3 className="text-base sm:text-lg font-bold text-content-primary tracking-tight">
            {title}
          </h3>
          <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
            {desc}
          </p>
        </div>

        {/* Actions & Navigation Footer */}
        <div className="pt-3 border-t border-border-subtle/70 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onSkip}
            className="text-xs font-semibold text-content-muted hover:text-content-primary transition-colors cursor-pointer px-2 py-1.5 rounded-lg"
          >
            {isAr ? 'تخطي الجولة' : 'Skip Tour'}
          </button>

          <div className="flex items-center gap-2">
            {!isFirstStep && (
              <button
                type="button"
                onClick={onPrev}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-border-subtle bg-surface-secondary hover:bg-surface-elevated text-xs font-semibold text-content-primary transition-all cursor-pointer"
              >
                {isRtl ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
                <span>{isAr ? 'السابق' : 'Previous'}</span>
              </button>
            )}

            {isLastStep ? (
              <button
                type="button"
                onClick={onFinish}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                <span>{isAr ? 'فهمت، إنهاء' : 'Got it, Finish'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onNext}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
              >
                <span>{isAr ? 'التالي' : 'Next'}</span>
                {isRtl ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

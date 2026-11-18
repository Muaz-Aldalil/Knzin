'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import { usePathname } from 'next/navigation';
import { TourContextValue, TourStep } from '@/lib/tours/types';
import { PUBLIC_TOUR, PUBLIC_TOUR_STORAGE_KEY } from '@/lib/tours/public-tour';
import {
  ADMIN_TOUR_STORAGE_KEY,
  getFilteredAdminTourSteps,
} from '@/lib/tours/admin-tour';
import { TourSpotlightOverlay } from './TourSpotlightOverlay';
import { useAdminAccess } from '@/hooks/admin/useAdminAccess';
import { useAuth } from '@/hooks/useAuth';
import { deriveFeatureFlags } from '@/components/layout/FeatureFlagsProvider';
import type { FeatureTogglesSectionContent } from '@/types/cms';

const TourContext = createContext<TourContextValue | null>(null);

export function useTour() {
  const context = useContext(TourContext);
  if (!context) {
    throw new Error('useTour must be used within a TourProvider');
  }
  return context;
}

export function TourProvider({
  children,
  featureFlags,
}: {
  children: React.ReactNode;
  /** Server-fetched learner visibility flags (locale layout). `null` keeps everything hidden. */
  featureFlags: FeatureTogglesSectionContent | null;
}) {
  const pathname = usePathname();
  const { token } = useAuth();
  const { capabilities } = useAdminAccess(token);

  const [activeTourId, setActiveTourId] = useState<'public' | 'admin' | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [isActive, setIsActive] = useState(false);

  // Active steps based on which tour is running
  const flags = useMemo(() => deriveFeatureFlags(featureFlags), [featureFlags]);
  const activeSteps = useMemo<TourStep[]>(() => {
    if (activeTourId === 'admin') {
      return getFilteredAdminTourSteps(capabilities);
    }
    if (activeTourId === 'public') {
      // The tickets-ledger step targets the header ticket HUD — skip it when the
      // tickets flag is off (its target is hidden, so the step would be broken anyway).
      return flags.tickets
        ? PUBLIC_TOUR.steps
        : PUBLIC_TOUR.steps.filter((step) => step.id !== 'public-tickets');
    }
    return [];
  }, [activeTourId, capabilities, flags]);

  const currentStep = activeSteps[currentStepIndex] || null;

  // Resolve selector to the visible element for the active responsive breakpoint
  const getVisibleTarget = useCallback((selector: string): Element | null => {
    if (typeof document === 'undefined') return null;
    const nodes = Array.from(document.querySelectorAll(selector));
    return (
      nodes.find((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      }) || null
    );
  }, []);

  // Measure and update target rect
  const updateTargetRect = useCallback(() => {
    if (!currentStep) {
      setTargetRect(null);
      return;
    }

    const el = getVisibleTarget(currentStep.targetSelector);
    if (el) {
      const rect = el.getBoundingClientRect();
      setTargetRect(rect);
    } else {
      setTargetRect(null);
    }
  }, [currentStep, getVisibleTarget]);

  // Scroll target into view when step changes
  useEffect(() => {
    if (!isActive || !currentStep) return;

    // Small delay to allow any modal or DOM render
    const timer = setTimeout(() => {
      const el = getVisibleTarget(currentStep.targetSelector);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        // Recalculate after scroll finishes
        setTimeout(updateTargetRect, 250);
      } else {
        updateTargetRect();
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [isActive, currentStep, getVisibleTarget, updateTargetRect]);

  // Window resize and scroll listeners to keep spotlight aligned (rAF-throttled)
  useEffect(() => {
    if (!isActive) return;

    let rafId: number | null = null;
    const handleScrollOrResize = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        updateTargetRect();
      });
    };

    window.addEventListener('scroll', handleScrollOrResize, { passive: true });
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', handleScrollOrResize);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [isActive, updateTargetRect]);

  // Check if tour was already completed/dismissed
  const hasSeenTour = useCallback((tourId: 'public' | 'admin') => {
    if (typeof window === 'undefined') return true;
    const key = tourId === 'admin' ? ADMIN_TOUR_STORAGE_KEY : PUBLIC_TOUR_STORAGE_KEY;
    const val = localStorage.getItem(key);
    return val === 'completed' || val === 'dismissed';
  }, []);

  // Start tour manually or automatically
  const startTour = useCallback((tourId: 'public' | 'admin') => {
    setActiveTourId(tourId);
    setCurrentStepIndex(0);
    setIsActive(true);
  }, []);

  const finishTour = useCallback(() => {
    if (typeof window !== 'undefined' && activeTourId) {
      const key = activeTourId === 'admin' ? ADMIN_TOUR_STORAGE_KEY : PUBLIC_TOUR_STORAGE_KEY;
      localStorage.setItem(key, 'completed');
    }
    setIsActive(false);
    setActiveTourId(null);
    setCurrentStepIndex(0);
  }, [activeTourId]);

  const skipTour = useCallback(() => {
    if (typeof window !== 'undefined' && activeTourId) {
      const key = activeTourId === 'admin' ? ADMIN_TOUR_STORAGE_KEY : PUBLIC_TOUR_STORAGE_KEY;
      localStorage.setItem(key, 'dismissed');
    }
    setIsActive(false);
    setActiveTourId(null);
    setCurrentStepIndex(0);
  }, [activeTourId]);

  const nextStep = useCallback(() => {
    if (currentStepIndex < activeSteps.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    } else {
      finishTour();
    }
  }, [currentStepIndex, activeSteps.length, finishTour]);

  const prevStep = useCallback(() => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  }, [currentStepIndex]);

  // Auto-start detection on first visit (Admin workspace only; Public onboarding is handled by HowItWorksModal)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isAdminPath = pathname.includes('/admin') && !pathname.includes('/admin/login');

    const timer = setTimeout(() => {
      if (isAdminPath) {
        const seen = localStorage.getItem(ADMIN_TOUR_STORAGE_KEY);
        if (!seen) {
          startTour('admin');
        }
      }
    }, 700);

    return () => clearTimeout(timer);
  }, [pathname, startTour]);

  const value = useMemo<TourContextValue>(
    () => ({
      activeTourId,
      currentStepIndex,
      currentStep,
      totalSteps: activeSteps.length,
      targetRect,
      isActive,
      startTour,
      nextStep,
      prevStep,
      skipTour,
      finishTour,
      hasSeenTour,
    }),
    [
      activeTourId,
      currentStepIndex,
      currentStep,
      activeSteps.length,
      targetRect,
      isActive,
      startTour,
      nextStep,
      prevStep,
      skipTour,
      finishTour,
      hasSeenTour,
    ]
  );

  return (
    <TourContext.Provider value={value}>
      {children}
      <TourSpotlightOverlay
        currentStep={currentStep}
        currentStepIndex={currentStepIndex}
        totalSteps={activeSteps.length}
        targetRect={targetRect}
        isActive={isActive}
        onNext={nextStep}
        onPrev={prevStep}
        onSkip={skipTour}
        onFinish={finishTour}
      />
    </TourContext.Provider>
  );
}

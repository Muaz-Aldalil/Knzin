import { AdminCapability } from '@/types/admin';

export type TourPlacement = 'top' | 'bottom' | 'start' | 'end' | 'center';

export interface TourStep {
  id: string;
  targetSelector: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  placement?: TourPlacement;
  requiredCapability?: AdminCapability;
  hintAr?: string;
  hintEn?: string;
}

export interface TourDefinition {
  id: 'public' | 'admin';
  storageKey: string;
  steps: TourStep[];
}

export interface TourState {
  activeTourId: 'public' | 'admin' | null;
  currentStepIndex: number;
  isActive: boolean;
}

export interface TourContextValue {
  activeTourId: 'public' | 'admin' | null;
  currentStepIndex: number;
  currentStep: TourStep | null;
  totalSteps: number;
  targetRect: DOMRect | null;
  isActive: boolean;
  startTour: (tourId: 'public' | 'admin') => void;
  nextStep: () => void;
  prevStep: () => void;
  skipTour: () => void;
  finishTour: () => void;
  hasSeenTour: (tourId: 'public' | 'admin') => boolean;
}

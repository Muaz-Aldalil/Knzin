# Phase 1 Data Model: Make the Interactive Tour First-Visit Only (`023-interactive-tour-first-visit`)

**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/023-interactive-tour-first-visit/spec.md) | **Plan**: [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/023-interactive-tour-first-visit/plan.md)  
**Date**: 2026-10-18  
**Database Impact**: Zero new SQL migrations (`0` schema changes).

---

## 1. Entity: `TourContextValue` (`frontend/src/components/tour/TourProvider.tsx`)

| Property / Method | Type | Behavior |
| :--- | :--- | :--- |
| `activeTourId` | `'public' \| 'admin' \| null` | Automatically set to `'public'` on first landing visit when `PUBLIC_TOUR_STORAGE_KEY` (`'knzin_public_tour_v1'`) is absent |
| `currentStepIndex` | `number` | Current 0-indexed step inside `TourSpotlightOverlay` |
| `finishTour()` | `() => void` | Marks tour complete in `localStorage` (`'completed'`) and sets `activeTourId = null` |
| `skipTour()` | `() => void` | Marks tour dismissed in `localStorage` (`'dismissed'`) and sets `activeTourId = null` |
| `isHowItWorksOpen` | `boolean` (`HeaderHUD.tsx`) | Controls visibility of `HowItWorksModal` via `setIsHowItWorksOpen(true)` / `onOpenHowItWorks` |
| `onOpenChange(false)` | `(open: boolean) => void` | Closes `HowItWorksModal` via the retained Close button |

---

## 2. Entity: `HowItWorksModalFooter` (`frontend/src/components/layout/HowItWorksModal.tsx`)

| Element | Pre-Change State | Post-Change State (Req 12 Option A) |
| :--- | :--- | :--- |
| **Start Interactive Tour Button** (`data-testid="how-it-works-start-tour"`) | Present (`onClick={() => { onOpenChange(false); startTour('public'); }}`) | **Removed** |
| **Close Button** (`{t('close')}`) | Present (`onClick={() => onOpenChange(false)}`) | **Retained** |

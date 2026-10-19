# Phase 0 Research & Root-Cause Decisions: `023-interactive-tour-first-visit`

**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/023-interactive-tour-first-visit/spec.md) | **Plan**: [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/023-interactive-tour-first-visit/plan.md)  
**Date**: 2026-10-18

---

## 1. Existing Tour Lifecycle Inspection (`TourProvider.tsx` & `HowItWorksModal.tsx`)

- **Current Implementation**:
  - `TourProvider.tsx` automatically triggers `startTour('public')` after `700ms` when a visitor lands on `/`, `/ar`, or `/en` and `localStorage.getItem(PUBLIC_TOUR_STORAGE_KEY)` (`'knzin_public_tour_v1'`) is falsy.
  - Calling `finishTour()` or `skipTour()` sets `knzin_public_tour_v1` to `'completed'` or `'dismissed'` in `localStorage`, preventing automatic replay on return visits.
  - `HowItWorksModal.tsx` lines 138–149 render `<button data-testid="how-it-works-start-tour" onClick={() => { onOpenChange(false); startTour('public'); }}>` alongside the Close button (`lines 151–157`).
- **Decision (Req 12 — Option A)**:
  - Keep `TourProvider.tsx` and `TourSpotlightOverlay.tsx` unchanged so first-time visitors automatically experience the interactive tour and returning visitors do not replay it.
  - Remove only the `data-testid="how-it-works-start-tour"` button (and unused `startTour` / `Sparkles` references) from `HowItWorksModal.tsx`, leaving the Close button intact.

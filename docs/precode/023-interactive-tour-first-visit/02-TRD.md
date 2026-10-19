# 02 — Technical Requirements Document (TRD): Make the Interactive Tour First-Visit Only (`023-interactive-tour-first-visit`)

## 1. System Topology & Root-Cause Inspection
Feature `023-interactive-tour-first-visit` modifies the onboarding modal (`frontend/src/components/layout/HowItWorksModal.tsx`) while preserving the existing tour engine (`frontend/src/components/tour/TourProvider.tsx` & `TourSpotlightOverlay.tsx`):

1. **Existing Tour Trigger & Persistence (`TourProvider.tsx`)**:
   - `TourProvider.tsx` checks `localStorage.getItem(PUBLIC_TOUR_STORAGE_KEY)` (`'knzin_public_tour_v1'`) on `/`, `/ar`, and `/en` (and `ADMIN_TOUR_STORAGE_KEY` = `'knzin_admin_tour_v1'` on `/admin`).
   - When the key is absent, `TourProvider` schedules `startTour('public')` after `700ms`.
   - When the user clicks **Finish** (`finishTour()`) or **Skip/Dismiss** (`skipTour()`), `TourProvider` writes `'completed'` or `'dismissed'` to `localStorage.setItem(PUBLIC_TOUR_STORAGE_KEY, ...)` and closes the overlay.
2. **Surgical Change in `HowItWorksModal.tsx` (lines 137–158)**:
   - Currently, the footer of `HowItWorksModal.tsx` renders two buttons:
     1. `<button data-testid="how-it-works-start-tour" onClick={() => { onOpenChange(false); startTour('public'); }}>` (`بدء الجولة التفاعلية على الموقع` / `Start Interactive Tour on Site`)
     2. `<button onClick={() => onOpenChange(false)}>` (`{t('close')}`)
   - Per **Requirement 12 (Option A)**:
     - Remove the `data-testid="how-it-works-start-tour"` button and unused `Sparkles` / `useTour` (`startTour`) references from `HowItWorksModal.tsx`.
     - Retain the Close button (`onClick={() => onOpenChange(false)}`) as the clean single action in the modal footer.

---

## 2. Tech Stack Matrix

| Layer | Technology | Role in `023-interactive-tour-first-visit` |
|---|---|---|
| **Frontend Framework** | Next.js 16.3.6 (App Router) + React 19 + TypeScript | `HowItWorksModal.tsx`, `TourProvider.tsx`, `TourSpotlightOverlay.tsx` |
| **Modal Primitive** | `shadcn/ui` (`ResponsiveModal`) | Accessible `HowItWorksModal` dialog/drawer and close button |
| **Client Persistence** | Browser `window.localStorage` (`knzin_public_tour_v1`) | First-visit detection and completion/dismissal persistence |
| **Automated Verification** | Node native TypeScript test runner (`node --import tsx --test`) | `FirstVisitUserAndAdminJourneysInvariants.test.ts` |

---

## 3. Security & Privacy Boundary Invariants
1. **Zero PII in `localStorage`**:
   - Tour persistence stores only status flags (`'completed'` / `'dismissed'`) under `knzin_public_tour_v1` and `knzin_admin_tour_v1`—never storing PII or tokens.
2. **Safe DOM Spotlight Measurement**:
   - `TourSpotlightOverlay.tsx` reads bounding rectangles via `document.querySelector` without injecting arbitrary HTML.

---

## 4. Performance Budgets
- **INP (Interaction to Next Paint)**: $\le 50\text{ms}$ when opening or closing `HowItWorksModal.tsx`.
- **CLS (Cumulative Layout Shift)**: `0.00` (both `HowItWorksModal` and `TourSpotlightOverlay` render in fixed portal layers).

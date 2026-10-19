# 01 — Product Requirements Document (PRD): Make the Interactive Tour First-Visit Only (`023-interactive-tour-first-visit`)

## 1. Executive Summary & Core Value Proposition
KNZiN (`كَنزين`) offers an interactive guided tour (`TourProvider.tsx` & `TourSpotlightOverlay.tsx`) that introduces first-time visitors to the platform's two core pillars ("Treasure of Knowledge" vocational micro-courses and "Treasure of the Prize" SHA-256 verified draws). Per **Requirement 12 (Option A)** of the approved Ambiguity & Edge-Case Audit:

1. **First-Time Visitors**: Automatically offer and start the interactive tour on a visitor's first visit following the existing `TourProvider.tsx` trigger and `localStorage` persistence rules (`PUBLIC_TOUR_STORAGE_KEY = 'knzin_public_tour_v1'`, `ADMIN_TOUR_STORAGE_KEY = 'knzin_admin_tour_v1'`).
2. **How KNZiN Works Pop-Up (`HowItWorksModal.tsx`)**: Remove the manual **Start Interactive Tour** button (`data-testid="how-it-works-start-tour"`, `بدء الجولة التفاعلية على الموقع` / `Start Interactive Tour on Site`) from the footer of `HowItWorksModal.tsx`, while keeping the existing **Close** button (`إغلاق` / `Close`) and preserving all 4 explanatory steps, styling, and responsiveness.
3. **Returning Visitors**: Do not automatically replay the tour after it has been completed or dismissed, do not provide a button inside `HowItWorksModal.tsx` to restart the tour, and preserve the existing behavior for users who are already partway through the tour.

---

## 2. Target Personas & User Journeys

### 2.1 Primary Personas
1. **First-Time Visitor (`زائر لأول مرة`)**:
   - **Goals**: Automatically experience the interactive spotlight tour on their initial visit to `/[locale]` without manual setup, and have their completion (`'completed'`) or dismissal (`'dismissed'`) persisted so the tour never nags them on subsequent visits.
2. **Returning Visitor or Learner (`زائر عائد أو متدرب`)**:
   - **Goals**: Open the **How KNZiN Works** (`كيف يعمل كَنزين؟`) modal from the navbar or mobile menu to read the 4-step summary at any time, and close the modal cleanly without a redundant "Start Interactive Tour" restart button.

---

## 3. Functional Requirements (`FR-001` – `FR-004`)

### P0 (Must Have)
- **FR-001 (First-Visit Interactive Tour Preservation — Req 12, Option A)**:
  - `TourProvider.tsx` and `TourSpotlightOverlay.tsx` MUST preserve the automatic first-visit tour trigger (`700ms` delay on `/`, `/ar`, or `/en` when `localStorage.getItem('knzin_public_tour_v1')` is absent), preserve all tour steps, navigation (`Next`, `Previous`, `Skip/Close`), and persist `'completed'` / `'dismissed'` in `localStorage` upon completion (`finishTour()`) or dismissal (`skipTour()`).
- **FR-002 (Remove "Start Interactive Tour" Button from `HowItWorksModal.tsx` — Req 12, Option A)**:
  - `frontend/src/components/layout/HowItWorksModal.tsx` MUST remove the **Start Interactive Tour** button (`data-testid="how-it-works-start-tour"`) and its `Sparkles` icon / `startTour('public')` handler from the modal footer.
- **FR-003 (Keep Close Button & Modal Content Intact — Req 12, Option A)**:
  - `HowItWorksModal.tsx` MUST retain its existing Close button (`onClick={() => onOpenChange(false)}`) and preserve all 4 explanatory step cards, bilingual copy, layout, and responsive behavior.
- **FR-004 (Returning Visitor Suppression & Navbar Entry Preservation — Req 12, Option A)**:
  - Returning visitors who have completed or dismissed the tour MUST NOT have the tour replay automatically and MUST NOT see a restart button inside `HowItWorksModal.tsx`, while the **How It Works** (`كيف يعمل؟`) triggers in `HeaderHUD.tsx` and `MobileNavSheet.tsx` remain intact to open the informational modal.

---

## 4. Formal User Stories with Acceptance Criteria

### User Story 1 — First-Time Visitor Automatic Interactive Tour (Priority: P0)
- **Given** a first-time visitor arriving on `/ar` or `/en` with no `knzin_public_tour_v1` key in `localStorage`,
- **When** the homepage finishes hydrating,
- **Then** the interactive tour automatically starts (`startTour('public')`) and guides the visitor through the platform steps, and completing or dismissing the tour sets `knzin_public_tour_v1` to `'completed'` or `'dismissed'` so it does not replay on subsequent visits.

### User Story 2 — How KNZiN Works Modal Without Restart Tour Button (Priority: P0)
- **Given** any visitor or signed-in user who opens the **How KNZiN Works** (`كيف يعمل كَنزين؟`) pop-up (`HowItWorksModal.tsx`),
- **When** the modal renders on mobile or desktop,
- **Then** the 4 explanatory steps and the **Close** (`إغلاق` / `Close`) button are displayed and functional, and the **Start Interactive Tour** button (`data-testid="how-it-works-start-tour"`) is completely absent.

### User Story 3 — Returning Visitor Non-Replay & Mid-Tour Continuity (Priority: P0)
- **Given** a returning visitor who previously completed or dismissed the interactive tour,
- **When** they reload or revisit KNZiN and open the **How KNZiN Works** pop-up,
- **Then** the interactive tour does not replay automatically and no button in the pop-up restarts the tour.

---

## 5. Explicitly Out of Scope
- Removing the interactive tour system (`TourProvider.tsx` / `TourSpotlightOverlay.tsx`) itself.
- Removing the **How It Works** (`كيف يعمل؟`) buttons in the header preferences menu or mobile navigation sheet that open `HowItWorksModal.tsx`.
- Introducing a new state-management library or backend database table for visitor tour persistence.

# 06 — Implementation Plan: Make the Interactive Tour First-Visit Only (`023-interactive-tour-first-visit`)

## 1. Execution Dependency Graph

```mermaid
flowchart LR
    P1["Phase 1: Verify First-Visit Tour Trigger & Persistence (Req 12)"] --> P2["Phase 2: Remove Start Interactive Tour Button from HowItWorksModal.tsx"]
    P2 --> P3["Phase 3: Update FirstVisitUserAndAdminJourneysInvariants.test.ts & Verify Build"]
```

---

## 2. Phased Task Battery (`5` Tasks — `0 CREATE + 2 MODIFY + 0 DELETE = 2 TOTAL` Files)

> **Skill Governance for `023-interactive-tour-first-visit`**:
> - **Primary UI Skill**: `/impeccable`
> - **Supporting Frontend / UI / RTL Skills**: `/muaz-skill`, `/shadcn-ui`, `/nextjs-fullstack`, `/rtl-logical-guard`
> - **Backend / Database Skills**: *None required (`023` is strictly Frontend UI/Modal & `localStorage` Tour State)*
> - **Quality & Test Guard Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`

### Phase 1: Foundational Verification — First-Visit Tour Trigger & Returning Visitor Persistence (Req 12, Option A)
- [X] **T001** (**Skills**: `/impeccable` *(primary UI)*, `/muaz-skill`, `/nextjs-fullstack`, `/clean-code-guard`): Inspect `frontend/src/components/tour/TourProvider.tsx` and `frontend/src/components/tour/TourSpotlightOverlay.tsx` to verify that first-visit auto-start (`PUBLIC_TOUR_STORAGE_KEY = 'knzin_public_tour_v1'`), step navigation (`nextStep`, `prevStep`, `skipTour`, `finishTour`), completion (`'completed'`), and dismissal (`'dismissed'`) persistence remain completely intact.
- [X] **T002** (**Skills**: `/impeccable` *(primary UI)*, `/muaz-skill`, `/shadcn-ui`, `/rtl-logical-guard`, `/clean-code-guard`): Verify in `frontend/src/components/layout/HeaderHUD.tsx` and `frontend/src/components/layout/MobileNavSheet.tsx` that the **How It Works** (`كيف يعمل؟`) entry points continue opening `HowItWorksModal` (`setIsHowItWorksOpen(true)` / `onOpenHowItWorks`) while desktop navbar and mobile More-sheet tour entries remain unchanged.

### Phase 2: User Story 1 & 2 — Remove "Start Interactive Tour" Button from `HowItWorksModal.tsx` (Req 12, Option A)
- [X] **T003** (**Skills**: `/impeccable` *(primary UI)*, `/muaz-skill`, `/shadcn-ui`, `/nextjs-fullstack`, `/rtl-logical-guard`): Update `frontend/src/components/layout/HowItWorksModal.tsx` (lines 1–164) to:
  - Remove the **Start Interactive Tour** button (`data-testid="how-it-works-start-tour"`, `بدء الجولة التفاعلية على الموقع` / `Start Interactive Tour on Site`) and its `startTour('public')` handler.
  - Remove the unused `Sparkles` icon import and unused `useTour` / `startTour` destructuring.
  - Keep the existing **Close** button (`onClick={() => onOpenChange(false)}`) and preserve all 4 explanatory steps, styling, and layout.

### Phase 3: User Story 3 — Automated Invariant Test Alignment & Verification (`/test-guard`)
- [X] **T004** (**Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`): Update `frontend/src/tests/FirstVisitUserAndAdminJourneysInvariants.test.ts` to assert that:
  - `TourProvider.tsx` automatically triggers the public tour on the first visit (`!localStorage.getItem(PUBLIC_TOUR_STORAGE_KEY)`) and persists completion/dismissal (`'completed'` / `'dismissed'`) so returning visitors do not automatically replay it.
  - `HowItWorksModal.tsx` does **not** render `how-it-works-start-tour` or call `startTour`, while retaining `() => onOpenChange(false)` on its Close button.
- [X] **T005** (**Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`): Run `npm --prefix frontend exec tsc -- --noEmit` and `npm --prefix frontend test` to confirm `0` TypeScript errors and `100%` passing tests.

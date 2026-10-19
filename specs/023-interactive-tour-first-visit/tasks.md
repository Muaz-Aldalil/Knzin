# Tasks: Make the Interactive Tour First-Visit Only (`023-interactive-tour-first-visit`)

**Input**: Design documents from `/specs/023-interactive-tour-first-visit/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/interactive-tour-contracts.md`, `quickstart.md`) and `/docs/precode/023-interactive-tour-first-visit/` (`01-PRD.md` through `06-IMPLEMENTATION_PLAN.md`)
**Prerequisites**: `plan.md` (required), `spec.md` (required for user stories), `research.md`, `data-model.md`, `contracts/interactive-tour-contracts.md`

**Tests**: Included and mandatory per `/test-guard` and `/engineering-workflow`.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`[US1]`, `[US2]`)
- Exact repo-relative file paths and bound skills are included in every task

---

## Phase 1: Foundational Verification — First-Visit Tour Trigger & Returning Visitor Persistence (Priority: P1)

- [X] T001 [US1] Verify in `frontend/src/components/tour/TourProvider.tsx` and `frontend/src/components/tour/TourSpotlightOverlay.tsx` that first-visit auto-start (`knzin_public_tour_v1`), step navigation, completion, and dismissal persistence remain intact (**Skills**: `/impeccable`, `/muaz-skill`, `/nextjs-fullstack`, `/clean-code-guard`)
- [X] T002 [US1] Verify in `frontend/src/components/layout/HeaderHUD.tsx` and `frontend/src/components/layout/MobileNavSheet.tsx` that the **How It Works** (`كيف يعمل؟`) entry points continue opening `HowItWorksModal` while desktop navbar and mobile More-sheet tour entries remain unchanged (**Skills**: `/impeccable`, `/muaz-skill`, `/shadcn-ui`, `/rtl-logical-guard`, `/clean-code-guard`)

---

## Phase 2: User Story 2 - Remove "Start Interactive Tour" Button from How KNZiN Works Pop-Up (Priority: P1) 🎯 MVP

**Goal**: Remove `data-testid="how-it-works-start-tour"` and `startTour` from `HowItWorksModal.tsx` while keeping the Close button and all other content intact (Req 12 Option A).

**Independent Test**: Verify `HowItWorksModal.tsx` contains zero `how-it-works-start-tour` or `startTour` references and retains the Close button (`onClick={() => onOpenChange(false)}`).

- [X] T003 [US2] Update `frontend/src/components/layout/HowItWorksModal.tsx` to remove the **Start Interactive Tour** button (`data-testid="how-it-works-start-tour"`) and unused `Sparkles` / `startTour` references while keeping the Close button (`onClick={() => onOpenChange(false)}`) and all 4 explanatory steps (**Skills**: `/impeccable`, `/muaz-skill`, `/shadcn-ui`, `/nextjs-fullstack`, `/rtl-logical-guard`)

---

## Phase 3: Polish & Automated Invariant Verification (`/test-guard`)

- [X] T004 Update `frontend/src/tests/FirstVisitUserAndAdminJourneysInvariants.test.ts` to assert that `HowItWorksModal.tsx` does not contain `how-it-works-start-tour` or `startTour` while preserving `() => onOpenChange(false)` and first-visit `TourProvider.tsx` invariants (**Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`)
- [X] T005 Run `npm --prefix frontend exec tsc -- --noEmit` and `npm --prefix frontend test` to confirm `0` TypeScript errors and `100%` passing tests (**Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`)


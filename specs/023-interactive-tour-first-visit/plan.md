# Implementation Plan: Make the Interactive Tour First-Visit Only

**Branch**: `023-interactive-tour-first-visit` | **Date**: 2026-10-18 | **Spec**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/023-interactive-tour-first-visit/spec.md)
**Input**: Feature specification from `/specs/023-interactive-tour-first-visit/spec.md` and 6 Pre-Coding Pillar documents in `/docs/precode/023-interactive-tour-first-visit/`

## Summary

Implement Requirement 12 (Option A) from the locked Ambiguity & Edge-Case Audit:
1. Preserve the automatic first-visit interactive tour trigger, steps, navigation, and `localStorage` completion/dismissal persistence (`PUBLIC_TOUR_STORAGE_KEY = 'knzin_public_tour_v1'`, `ADMIN_TOUR_STORAGE_KEY = 'knzin_admin_tour_v1'`) in `frontend/src/components/tour/TourProvider.tsx` and `frontend/src/components/tour/TourSpotlightOverlay.tsx`, as well as existing desktop navbar and mobile More-sheet tour entries in `HeaderHUD.tsx`.
2. Remove the **Start Interactive Tour** button (`data-testid="how-it-works-start-tour"`) only from `frontend/src/components/layout/HowItWorksModal.tsx`, keeping the existing **Close** button (`onClick={() => onOpenChange(false)}`) and preserving all 4 explanatory steps and styling.
3. Update `frontend/src/tests/FirstVisitUserAndAdminJourneysInvariants.test.ts` to verify the updated `HowItWorksModal.tsx` contract and first-visit tour invariants.

## Technical Context

**Language/Version**: TypeScript 5.x, Next.js 16.3.6, React 19.2.8
**Primary Dependencies**: `shadcn/ui` (`ResponsiveModal`), `lucide-react`
**Storage**: Browser `window.localStorage` (`knzin_public_tour_v1`, `knzin_admin_tour_v1` with `'completed'` / `'dismissed'` states) — zero database schema changes
**Testing**: Node native TypeScript test runner (`node --import tsx --test src/tests/FirstVisitUserAndAdminJourneysInvariants.test.ts`)
**Target Platform**: Mobile and Desktop browsers + Standalone PWA
**Project Type**: Frontend web application (`frontend/`)
**Performance Goals**: `INP <= 50ms`; `CLS = 0.00`
**Constraints**: Do not remove `TourProvider.tsx` or `TourSpotlightOverlay.tsx`; leave desktop navbar and mobile More-sheet tour entries in `HeaderHUD.tsx` unchanged
**Scale/Scope**: `0 CREATE + 2 MODIFY + 0 DELETE = 2 TOTAL` files in `frontend/`

## Constitution Check

| Constitutional Rule (`AGENTS.md`, `GEMINI.md`, `MASTER.md`) | Status | Evidence / Enforcement |
| :--- | :--- | :--- |
| **Rule 3: Repository Reality Comes First** | PASS | Reuses existing `TourProvider.tsx` and `HowItWorksModal.tsx` without introducing a new state-management system. |
| **Rule 15: Scope Discipline** | PASS | Surgically removes only the `how-it-works-start-tour` button from `HowItWorksModal.tsx` while keeping the close button (`onClick={() => onOpenChange(false)}`), all 4 explanatory steps, and navbar/More-sheet tour entries untouched. |

## Project Structure

### Documentation (this feature)

```text
docs/precode/023-interactive-tour-first-visit/
├── 01-PRD.md
├── 02-TRD.md
├── 03-APP_FLOW.md
├── 04-DESIGN_BRIEF.md
├── 05-BACKEND_SCHEMA.md
└── 06-IMPLEMENTATION_PLAN.md

specs/023-interactive-tour-first-visit/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklist.md
├── tasks.md
├── analysis.md
├── checklists/
│   └── requirements.md
└── contracts/
    └── interactive-tour-contracts.md
```

### Source Code (`0 CREATE + 2 MODIFY + 0 DELETE = 2 TOTAL`)

```text
frontend/
└── src/
    ├── components/
    │   └── layout/
    │       └── HowItWorksModal.tsx                                        [MODIFY]
    └── tests/
        └── FirstVisitUserAndAdminJourneysInvariants.test.ts               [MODIFY]
```

## Complexity Tracking

Zero constitutional violations, zero new files in `src/components/`, and zero database migrations.

# Specification & Engineering Quality Checklist: `023-interactive-tour-first-visit`

**Purpose**: Validate first-visit interactive tour preservation, `HowItWorksModal.tsx` Start Tour button removal, and returning visitor non-replay invariants.
**Created**: 2026-10-18 | **Updated**: 2026-10-18
**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/023-interactive-tour-first-visit/spec.md) | [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/023-interactive-tour-first-visit/plan.md)

## Interactive Tour & How KNZiN Works Pop-Up (`Req 12 Option A`)

- [x] CHK001 Does `TourProvider.tsx` automatically offer the interactive tour to first-time visitors (`!localStorage.getItem('knzin_public_tour_v1')`) while preserving all steps, navigation, and completion/dismissal persistence? [Spec FR-001, Data Model §1]
- [x] CHK002 Is the **Start Interactive Tour** button (`data-testid="how-it-works-start-tour"`) completely removed from `HowItWorksModal.tsx` while keeping the **Close** button and all 4 explanatory steps intact? [Spec FR-002, Contracts §1]
- [x] CHK003 Is automatic replay prevented for returning visitors after completion or dismissal, and is `FirstVisitUserAndAdminJourneysInvariants.test.ts` updated to verify these invariants? [Spec FR-003, Tasks T004]

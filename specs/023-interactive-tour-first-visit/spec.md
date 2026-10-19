# Feature Specification: Make the Interactive Tour First-Visit Only

**Feature Branch**: `023-interactive-tour-first-visit`

**Created**: 2026-10-18 | **Updated**: 2026-10-18

**Status**: Approved for Implementation (Locked Requirement 12 — Option A)

**Input**: Locked Ambiguity & Edge-Case Audit decision for Requirement 12 (Option A): Show the interactive tour to first-time visitors, remove the **Start Interactive Tour** button from the **How KNZiN Works** pop-up (`HowItWorksModal.tsx`), keep the close button, and prevent automatic replay for returning visitors.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - First-Time Visitor Automatic Interactive Tour (Priority: P1)

A first-time visitor arriving on `/[locale]` with no `knzin_public_tour_v1` key in `localStorage` automatically experiences the interactive tour following the existing trigger behavior, steps, navigation, and completion/dismissal persistence.

**Why this priority**: Preserves KNZiN's core first-visit onboarding experience without requiring manual activation.

**Independent Test**: Load `/ar` with empty `localStorage` and verify `TourProvider.tsx` automatically triggers `activeTour = 'visitor'`, steps through or dismisses the tour, and writes `'true'` to `knzin_public_tour_v1`.

**Acceptance Scenarios**:

1. **Given** a first-time visitor arriving on `/ar` or `/en` without `knzin_public_tour_v1` in `localStorage`, **When** the homepage hydrates, **Then** the interactive tour automatically starts and guides the visitor through the steps.
2. **Given** a visitor who completes or dismisses the interactive tour, **When** they reload or revisit KNZiN, **Then** `knzin_public_tour_v1 === 'true'` prevents the tour from automatically replaying.

---

### User Story 2 - Remove "Start Interactive Tour" Button from How KNZiN Works Pop-Up (Priority: P1)

When any visitor or user opens the **How KNZiN Works** (`كيف يعمل كَنزين؟`) pop-up (`HowItWorksModal.tsx`), the **Start Interactive Tour** button (`data-testid="how-it-works-start-tour"`) is absent, the existing **Close** (`إغلاق` / `Close`) button remains functional, and all 4 explanatory steps and styling are preserved.

**Why this priority**: Satisfies the explicit requirement to remove manual tour restarting from the **How KNZiN Works** pop-up while keeping the informational modal intact.

**Independent Test**: Inspect and render `HowItWorksModal.tsx`, verifying `how-it-works-start-tour` and `startTour` are absent and the Close button calls `() => onOpenChange(false)`.

**Acceptance Scenarios**:

1. **Given** a user opening `HowItWorksModal.tsx` from the navbar preferences menu or mobile navigation sheet, **When** the modal renders, **Then** the **Start Interactive Tour** button is absent, the 4 explanatory steps are displayed, and the **Close** button closes the modal cleanly.

---

### Edge Cases

- **Users Partway Through the Tour**: Because `knzin_public_tour_v1` is only set to `'true'` when the user completes the final step (`finishTour()`) or explicitly dismisses the tour (`dismissTour()`), users who have not yet completed or dismissed the tour retain the existing behavior.
- **Preservation of "How It Works" Modal Triggers**: Removing the **Start Interactive Tour** button inside `HowItWorksModal.tsx` does not remove the **How It Works** (`كيف يعمل؟`) menu item in `HeaderHUD.tsx` or `MobileNavSheet.tsx` that opens the informational pop-up.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST automatically offer the interactive tour to first-time visitors on `/ar` and `/en` following the existing `TourProvider.tsx` trigger and persistence rules (Req 12, Option A).
- **FR-002**: System MUST remove the **Start Interactive Tour** button (`data-testid="how-it-works-start-tour"`) from `HowItWorksModal.tsx` while keeping the existing **Close** button and preserving all other modal content, styling, and responsiveness (Req 12, Option A).
- **FR-003**: System MUST NOT automatically replay the tour after it has been completed or dismissed and MUST NOT provide a button inside `HowItWorksModal.tsx` to restart the tour (Req 12, Option A).

### Key Entities

- **Tour Persistence State (`TourProvider.tsx`)**: Manages `activeTour`, `currentStep`, `isHowItWorksOpen`, and `localStorage` completion keys (`knzin_public_tour_v1`, `knzin_user_tour_done_v1`, `knzin_admin_tour_v1`).
- **How KNZiN Works Modal (`HowItWorksModal.tsx`)**: 3-step informational modal with a single Close action in its footer.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of first-time visitors without `knzin_public_tour_v1` are automatically offered the interactive tour.
- **SC-002**: 0 instances of `data-testid="how-it-works-start-tour"` or `startTour` exist in `HowItWorksModal.tsx`.
- **SC-003**: 0 automatic tour replays occur after completion or dismissal when `knzin_public_tour_v1 === 'true'`.

## Assumptions

- Existing `localStorage` persistence in `TourProvider.tsx` remains the authoritative persistence mechanism for visitor tour state.

# Specification Analysis Report: 016-mobile-social-bottom-navigation

**Feature Directory**: `specs/016-mobile-social-bottom-navigation`  
**Analyzed Artifacts**:
- [spec.md](file:///D:/Work%20Projects/Knzin%20Project/specs/016-mobile-social-bottom-navigation/spec.md)
- [plan.md](file:///D:/Work%20Projects/Knzin%20Project/specs/016-mobile-social-bottom-navigation/plan.md)
- [research.md](file:///D:/Work%20Projects/Knzin%20Project/specs/016-mobile-social-bottom-navigation/research.md)
- [data-model.md](file:///D:/Work%20Projects/Knzin%20Project/specs/016-mobile-social-bottom-navigation/data-model.md)
- [tasks.md](file:///D:/Work%20Projects/Knzin%20Project/specs/016-mobile-social-bottom-navigation/tasks.md)
- [checklist.md](file:///D:/Work%20Projects/Knzin%20Project/specs/016-mobile-social-bottom-navigation/checklist.md)
- [constitution.md](file:///D:/Work%20Projects/Knzin%20Project/.specify/memory/constitution.md)

**Date**: 2026-10-15 (Re-audited under `/engineering-workflow`)  
**Status**: **PASS — 0 Blocking Issues (Cleared for `/speckit-implement`)**

---

## 1. Cross-Artifact Findings Table (`/engineering-workflow` Re-Audit Resolution)

| ID | Category | Severity | Location(s) | Summary & Resolution | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `EWF-001` | Tour Popover Geometry | High (Resolved) | `TourSpotlightOverlay.tsx` (`lines 87–132`), `spec.md §FR-009`, `plan.md`, `tasks.md T007` | Public tour steps `public-tickets` and `public-menu` declare `placement: 'bottom'`. On `< 1024px`, spotlighting a bottom-bar tab at `bottom-0` caused `clampedTop` to clamp the `220px` tooltip directly over the spotlighted tab. Added `T007` in `TourSpotlightOverlay.tsx` to auto-flip `'bottom'` placement above `targetRect.top - popoverHeight - 12` when `targetRect.bottom + popoverHeight + padding > viewportHeight`. | **RESOLVED** |
| `EWF-002` | Route-Tree Active Coverage | Medium (Resolved) | `HeaderHUD.tsx`, `spec.md §FR-004`, `data-model.md §2.2`, `tasks.md T008` | Verified all `app/[locale]/*` routes: `/courses/[slug]/learn` now maps to `My Learning` (`isCourseLearnRoute = /^\/courses\/[^/]+\/learn(?:\/\|$)/.test(pathname)`), while `/draws`, `/course-player`, `/lessons`, `/notifications`, `/account`, `/orders`, and `/profile` map deterministically to their corresponding bottom tabs. | **RESOLVED** |
| `EWF-003` | Network Budget Protection | Medium (Resolved) | `HeaderHUD.tsx`, `useAffiliateDashboard.ts`, `research.md §Decision 3` | Verified `useAffiliateDashboard.ts` (`lines 58–67`) fires `GET /api/v1/affiliate/dashboard` on mount and window focus. Explicitly prohibited calling `useAffiliateDashboard()` in `HeaderHUD.tsx` to preserve the `0` additional network requests budget. | **RESOLVED** |
| `EWF-004` | Pinned Test Invariant Guard | High (Resolved) | `NotificationDrawer.tsx` (`line 151`), `NotificationDualPersonaInvariants.test.ts` (`line 43`), `tasks.md T012` | Verified `NotificationDualPersonaInvariants.test.ts` asserts `content.includes('{effectiveIsAdmin && (')`. Explicitly mandated preserving `{effectiveIsAdmin && (` verbatim on line `151` of `NotificationDrawer.tsx`. | **RESOLVED** |
| `EWF-005` | Drawer Lifecycle & Scroll UX | Low (Resolved) | `HeaderHUD.tsx`, `spec.md §FR-004`, `tasks.md T008` | Added `handleRouteTabClick` (smooth scroll-to-top when re-tapping an active route tab) and `useEffect` hooks closing mobile drawers on `[pathname]` change or `>= 1024px` resize. | **RESOLVED** |

---

## 2. Requirements Coverage Summary Table (`FR-001` through `FR-010`)

| Requirement Key | Summary | User Story | Plan Mapping | Task ID(s) | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `FR-001` | Mobile-only (`< 1024px`, `lg:hidden`) replacement of hamburger trigger; desktop (`>= 1024px`, `lg:flex`) 100% preserved | `US1` | `plan.md §Technical Mapping` | `T001`, `T009`, `T010`, `T017` | **100% Covered** |
| `FR-002` | 5 evenly distributed bottom tabs (`grid-cols-5`): `Home`, `Draws`, `My Learning`, `Notifications`, `Profile` | `US1` | `plan.md §Technical Mapping` | `T008`, `T010`, `T017` | **100% Covered** |
| `FR-003` | Top active indicator (`h-0.5 bg-primary`), `lucide-react` icon, `10px–11px` micro-label, `min-h-[44px]`, `aria-current="page"` / `aria-expanded` | `US1` | `plan.md §Technical Mapping` | `T008`, `T010`, `T017` | **100% Covered** |
| `FR-004` | Mutual exclusion between drawers, full `app/[locale]/*` route-tree active matching (`/courses/[slug]/learn` → `My Learning`), re-tap smooth scroll-to-top, and `[pathname]` / resize drawer auto-close | `US1` | `data-model.md §2.1–2.2` | `T008`, `T010`, `T017` | **100% Covered** |
| `FR-005` | Genuine unread notification badge (`Boolean(user && unreadCount > 0)`) wrapped in `<bdi dir="ltr">` | `US2` | `plan.md §Technical Mapping` | `T011`, `T017` | **100% Covered** |
| `FR-006` | Guest (`!token`) `NotificationDrawer` localized sign-in prompt ("Sign in to get notified") with `/auth/login` CTA + `{effectiveIsAdmin && (` preservation | `US2` | `plan.md §Technical Mapping` | `T012`, `T017` | **100% Covered** |
| `FR-007` | Mobile top header (`< 1024px`) streamlined to `Logo + Search + Wallet Pill (/affiliate)`; hide duplicate top icons; `0` extra API requests | `US3` | `plan.md §Technical Mapping` | `T013`, `T017` | **100% Covered** |
| `FR-008` | Interactive `Active Raffle Tickets` metric card in `/dashboard` (`LearnerDashboardView.tsx`) opening `TicketLedgerDrawer` | `US3` | `plan.md §Technical Mapping` | `T014`, `T017` | **100% Covered** |
| `FR-009` | Preserve `MobileNavSheet` secondary controls, real `totalTickets`, tour replay, visible `data-tour` resolution (`TourProvider.tsx`), and bottom-bar tooltip auto-flip (`TourSpotlightOverlay.tsx`) | `US4` | `research.md §Decision 2` | `T002`, `T003`, `T006`, `T007`, `T015`, `T016`, `T019` | **100% Covered** |
| `FR-010` | Safe-area & overlap prevention (`pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0` in `SiteFrame.tsx`, `bottom-20 lg:bottom-6` in `FloatingWhatsAppButton.tsx`) + RTL logical CSS | `US4` | `plan.md §Technical Mapping` | `T004`, `T005`, `T017`, `T018`, `T019` | **100% Covered** |

---

## 3. Constitution Alignment Verification

- **Principle I (Evidence-First Brownfield Engineering)**: All 8 existing target files, `useAffiliateDashboard.ts`, all `app/[locale]/*` routes, and 7 existing navigation/notification/tour test suites were inspected prior to finalizing `spec.md`, `plan.md`, and `tasks.md`.
- **Principle V (Arabic-First RTL/LTR, Responsive & Accessibility)**: Enforced via CSS Logical Properties (`start-*`, `end-*`, `ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`), `<bdi dir="ltr">` numeric wrappers, and `>= 44x44px` touch targets.
- **Principle VII (Server-Authoritative Financial & State Integrity)**: Unread notification badges (`useNotifications`) and admin capability links (`useAdminAccess`) rely strictly on backend truth.
- **Principle XI (Spec Kit SDD Lifecycle)**: Complete traceability across `spec.md`, `plan.md`, `research.md`, `data-model.md`, `tasks.md`, and `checklist.md`.

---

## 4. Metrics

- **Total Functional Requirements**: `10` (`FR-001`–`FR-010`)
- **Total Success Criteria**: `5` (`SC-001`–`SC-005`)
- **Total User Stories**: `4` (`US1`–`US4`)
- **Total Executable Tasks**: `19` (`T001`–`T019`)
- **Target Application/Test Files**: `9` (`1 CREATE + 8 MODIFY + 0 DELETE = 9 TOTAL`)
- **Requirement Coverage**: `100%` (`10/10` requirements mapped to explicit tasks)
- **Orphaned Tasks**: `0`
- **Ambiguity Count**: `0` (`0` remaining `[NEEDS CLARIFICATION]` markers)
- **Critical / High Issues**: `0`

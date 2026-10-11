# Tasks: 015-first-visit-user-and-admin-journeys

## Phase 1: Tour Core Framework & Spotlight Primitives
- [x] **T1.1**: Define TypeScript interfaces in `frontend/src/lib/tours/types.ts` (`TourStep`, `TourDefinition`, `TourState`).
- [x] **T1.2**: Author bilingual step definitions in `frontend/src/lib/tours/public-tour.ts` (Platform Purpose, Catalog & Bundles, Ticket Ledger HUD, Help & Replay).
- [x] **T1.3**: Author bilingual capability-aware step definitions in `frontend/src/lib/tours/admin-tour.ts` (Dashboard Governance, Course & Media Management, CMS Hub, Users & Capabilities, Admin Guide Replay).
- [x] **T1.4**: Implement `frontend/src/components/tour/TourSpotlightOverlay.tsx` with SVG spotlight cutout, focus ring, floating popover card, CSS Logical Properties, and keyboard navigation.
- [x] **T1.5**: Implement `frontend/src/components/tour/TourProvider.tsx` (`TourContext`, `useTour`, first-visit detection, isolated localStorage keys, auto-scroll to target).

## Phase 2: Public Surface Integration & Stable Targeting
- [x] **T2.1**: Mount `TourProvider` in `frontend/src/app/[locale]/layout.tsx` so the tour subsystem is available across the entire application.
- [x] **T2.2**: Annotate `frontend/src/components/layout/HeaderHUD.tsx` with `data-tour="header-tickets"` and `data-tour="header-menu"`, and add "دليل الجولة التفاعلية" ("Interactive Tour") replay action.
- [x] **T2.3**: Annotate `frontend/src/components/catalog/CatalogClientView.tsx` with `data-tour="public-hero"` and `data-tour="public-catalog"`.
- [x] **T2.4**: Update `frontend/src/components/layout/HowItWorksModal.tsx` to add "بدء الجولة التفاعلية" ("Start Interactive Tour") linking the static explanation to the live tour.

## Phase 3: Admin Operations Tour & Contextual Guidance
- [x] **T3.1**: Annotate `frontend/src/components/admin/AdminNav.tsx` with `data-tour="admin-nav-courses"`, `data-tour="admin-nav-landing_cms"`, and `data-tour="admin-nav-users"`.
- [x] **T3.2**: Annotate `frontend/src/app/[locale]/admin/page.tsx` with `data-tour="admin-dashboard-header"`.
- [x] **T3.3**: In `frontend/src/components/admin/AdminShell.tsx`, replace consumer `HowItWorksModal` with dedicated Admin Tour trigger (`data-tour="admin-sidebar-guide"`).
- [x] **T3.4**: Create `frontend/src/components/tour/ContextualTip.tsx` for dismissible contextual hints and add it to `frontend/src/app/[locale]/admin/courses/[id]/page.tsx` (PartModal).

## Phase 4: Localization, Invariant Verification & Documentation
- [x] **T4.1**: Add localized tour strings to `frontend/messages/ar.json` and `frontend/messages/en.json`.
- [x] **T4.2**: Create automated invariant test suite `frontend/src/tests/FirstVisitUserAndAdminJourneysInvariants.test.ts`.
- [x] **T4.3**: Execute `npm test`, `npx tsc --noEmit`, and `npm run build` to verify 0 errors.
- [x] **T4.4**: Update `PROGRESS.md` with Feature 015 details and compile final report.

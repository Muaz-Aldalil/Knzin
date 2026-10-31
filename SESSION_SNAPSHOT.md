# Session Cognitive Snapshot & Context Handover (`037-admin-courses-persistence-tashkeel-and-pricing-redistribution`)

- **Captured At**: 2026-10-31T07:46:00+02:00
- **Conversation ID**: `7f714993-9d88-4164-96fe-98c62a0ce4e5`
- **Current Milestones Completed & Pushed (`origin/main` at `382c8f9`)**:
  1. **Arabic Brand Name Tashkeel Removal (`Commit 382c8f9`)**:
     - Replaced all **335 occurrences** of `كَنزين` (with fatha U+064E) with `كنزين` across **120 files** (frontend components, `messages/ar.json`, SEO/GEO metadata, PWA manifest, backend services, email Blade templates, specs, reports, and invariant tests).
     - Verified `0` remaining occurrences, `0` TypeScript errors (`npx tsc --noEmit`), and **42 / 42 passing invariant tests across 11 suites**.
  2. **Production Database Persistence on Aiven MySQL & Render Hardening (`Commits 68c4c65 & 4af6132`)**:
     - Migrated `knzin-test.onrender.com` (`srv-dbfqrht9fdbs739r7jqg`) from ephemeral in-container MariaDB to external managed **Aiven MySQL** (`kn123-muazaldalil-f095.d.aivencloud.com:15503/defaultdb` with SSL).
     - Removed duplicate `DB_*` keys on Render and verified account persistence across container restarts.
     - Updated `.github/workflows/render-keepalive.yml` to ping `https://knzin-test.onrender.com` every 10 minutes.
     - Removed hardcoded plaintext `MAIL_PASSWORD` from `render.yaml` and `deploy/single-hoster/entrypoint.sh`.
     - Fixed black frame flashes in `HowItWorksModal.tsx` via eager slide image preloading + shimmer skeleton, and restored desktop static stacked winner cards in `LatestThreeWinnersRow.tsx`.
  3. **10 Admin, Security, Upload, Playback & Mobile Layout Improvements (`Commits bf8399b, 2844da8, e01d72c, 4ed8b02`)**:
     - Mandatory ID upload on affiliate commission payout requests (`PayoutRequestModal.tsx`, `AffiliatePayoutController.php`).
     - Transactional Admin Users permissions & influencer toggle persistence + `localStorage` sync (`AdminUserController.php`, `useAdminUsers.ts`, `admin/users/page.tsx`).
     - Notification Bell `9+` unread badge cap (`NotificationBell.tsx`, `HeaderHUD.tsx`, `MobileMoreDrawer.tsx`).
     - Removed manual Slug input and fixed cover image upload URL sync in Admin Courses (`admin/courses/[id]/page.tsx`, `admin/courses/new/page.tsx`).
     - Responsive 2x2 grid (`grid-cols-2 gap-2`) for the 4 action buttons on mobile Admin Course Detail.
     - Replaced IQD display label input in Admin Courses with strikethrough original USD price (`original_price_usd` / `compare_at_price_cents`).
     - Secure local lesson video upload (`AdminMediaController.php`, `frontend/src/lib/api/media.ts`) with binary magic-byte validation for `mp4`, `webm`, `mov`, `mkv` up to 64MB.
     - RTL-safe modality toggle hit-targets and automatic lesson video/audio playback timestamp resume (`frontend/src/lib/progress.ts`, `LessonVideoPlayer.tsx`, `LessonAudioPdfStage.tsx`).
     - Mobile Admin Courses header layout: `Manage Filter Tabs` + `Authoring Guide` on row 1 (`grid-cols-2`) and `Add New Course` full-width (`col-span-2 w-full`) on row 2.
     - Responsive spacing on Admin Users table (`DataTable.tsx`), removed decorative icons from `HeroGrandPrizeCountdown.tsx` accordions, singular `"part"` label on `CourseCard.tsx`, and bottom placement of `"KNZiN Certified Guarantee"` in `CourseDetailClientView.tsx`.

---

## 1. Unfinished / In-Flight Work in Working Tree (`22` Uncommitted Files)

1. **Authoritative Bundle-to-Part Price Redistribution**:
   - **Files**: `backend/database/migrations/2026_10_29_000001_redistribute_course_part_pricing.php` (`NEW`), `backend/tests/Feature/AdminCoursePricingRedistributionTest.php` (`NEW`), `backend/app/Services/Admin/AdminCourseService.php`, `StoreCoursePartRequest.php`, `UpdateCoursePartRequest.php`, `CatalogController.php`, `DashboardController.php`, `CourseResource.php`, `NewCourseNotification.php`, `AdminCourseManagementTest.php`, `frontend/src/components/catalog/CourseCard.tsx`, `frontend/messages/ar.json`, `frontend/messages/en.json`, `frontend/src/hooks/useCatalog.ts`.
   - **Behavior**: Makes `courses.bundle_price_cents` the single authoritative pricing source; automatically divides bundle price evenly across all parts (surplus cents to lowest `part_number`s) on bundle price edit, part creation, or part deletion, and propagates dynamic `part_price_cents` and nullable `original_bundle_price_cents` to the frontend catalog.
   - **Remaining Steps**: Run `AdminCoursePricingRedistributionTest` + `AdminCourseManagementTest` + frontend catalog invariant tests, verify zero broken i18n keys, and commit.
2. **Live Broadcast Draw Badge Nullability**:
   - **Files**: `backend/app/Http/Resources/DrawResource.php`, `frontend/src/components/draws/DrawCard.tsx`, `frontend/src/data/mock-draws.ts`, `frontend/src/types/draws.ts`, `frontend/src/tests/DrawsCountdownInvariants.test.ts`, `specs/003-draws-arena-countdown/contracts/draws-active.json`.
   - **Behavior**: Sets `badge_label = null` for `live_broadcast` draws so `DrawCard.tsx` renders no text badge, while keeping trust badges on `automated_electronic` draws.
   - **Remaining Steps**: Verify `DrawsCountdownInvariants.test.ts` and commit.
3. **Mobile Bottom Capsule Nav First Tab Label (`Home` / `الرئيسية`)**:
   - **Files**: `frontend/src/components/layout/HeaderHUD.tsx`, `frontend/src/tests/UiNavigationAndLandingCleanupInvariants.test.ts`.
   - **Remaining Steps**: Verify all mobile nav invariant tests pass with `Home` / `الرئيسية` and commit.

---

## 2. Locked Product & Architectural Decisions

1. **Arabic Brand Orthography (`كنزين` without Tashkeel)**:
   - **Locked Decision**: The Arabic brand name across all UI, SEO, PWA manifests, emails, and backend services is strictly `كنزين` (without fatha diacritic).
2. **External Managed Database Persistence**:
   - **Locked Decision**: Production/staging containers must never use local in-container MariaDB (`127.0.0.1`); `DB_HOST` points to external Aiven MySQL with SSL required.
3. **Authoritative Course Bundle Pricing (In-Flight)**:
   - **Locked Decision**: `bundle_price_cents` is the sole authoritative pricing input; part prices (`part_price_cents`) are derived state redistributed transactionally across all course parts (`sum(part_price_cents) === bundle_price_cents`), and cleared `compare_at_price_cents` (`0`) serializes as `null` rather than a hardcoded `$12.00` fallback.

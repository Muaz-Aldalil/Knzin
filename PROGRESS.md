# Engineering Progress & Working State (KNZiN)

## 1. Executive Status
- **Current Milestone**: `037-admin-courses-media-persistence-tashkeel-and-pricing-redistribution`
- **Status**: `READY_FOR_ACCEPTANCE`
- **Last Updated**: 2026-10-31T07:55:00+02:00

---

## 2. What We Completed, Verified & Pushed to `origin/main` in This Session

### 2.1 Commit `382c8f9` — Arabic Brand Name Tashkeel Removal (`كَنزين` → `كنزين`)
- **Scope**: Replaced all **335 occurrences** of `كَنزين` (with fatha U+064E) with `كنزين` across **120 files** (`CREATE: 0 + MODIFY: 120 + DELETE: 0 = 120 TOTAL`).
- **Key Areas Updated**:
  - Frontend i18n dictionary (`frontend/messages/ar.json`), SEO & GEO metadata (`frontend/src/lib/seo.ts`, `llms.txt`, `llms-full.txt`, `manifest.ts`), public components (`HeaderHUD.tsx`, `Footer.tsx`, `MobileNavSheet.tsx`, `HowItWorksBottomBar.tsx`), learner lesson stages (`LessonAudioPdfStage.tsx`, `LessonPdfStage.tsx`), and admin pages.
  - Backend services (`LandingCmsService.php`, `GoogleAuthService.php`, `OtpAuthService.php`, `AdminAuthService.php`), controllers, notifications, mail templates (`resources/views/emails/*.blade.php`), and feature tests (`SiteWideCmsTest.php`).
  - Frontend invariant test suites (`HowItWorksInvariants.test.ts`, `InstallablePwaInvariants.test.ts`, `NavbarDropdownInvariants.test.ts`, `SeoAndGeoOptimizationInvariants.test.ts`, `UiNavigationAndLandingCleanupInvariants.test.ts`, `WhatsAppButtonInvariants.test.ts`).
- **Verification**:
  - Repository-wide UTF-8 scan: `0` remaining occurrences of `كَنزين`.
  - `npx tsc --noEmit`: `0` TypeScript errors.
  - Frontend Invariant Tests: **42 / 42 passing across 11 suites (`0` failures)**.

### 2.2 Commit `4af6132` — Deployment Keep-Alive, Mail Secret Hardening & How-It-Works Image Preloading
- **Scope (`7` Modified files)**:
  - `.github/workflows/render-keepalive.yml`: Updated keep-alive health-check target from `knzin-backend.onrender.com` to `https://knzin-test.onrender.com`.
  - `render.yaml` & `deploy/single-hoster/entrypoint.sh`: Removed hardcoded plaintext `MAIL_PASSWORD` fallback and set `sync: false` in `render.yaml`.
  - `frontend/src/components/layout/HowItWorksModal.tsx`: Added eager image preloading (`new window.Image()`) when the modal opens, `loading="eager"`, `decoding="async"`, and replaced the solid black `#131722` stage background with `bg-surface-elevated` + animated shimmer skeleton to eliminate black image frames.
  - `frontend/src/components/draws/LatestThreeWinnersRow.tsx`: Restored desktop static stacked winner cards layout alongside the mobile carousel/list.
  - `backend/tests/Feature/Admin/AdminMediaUploadTest.php` & `frontend/src/tests/AdminPdfAndLessonVideoControlInvariants.test.ts`: Aligned test fixtures with real JPEG magic bytes and `$isUnlocked` state.

### 2.3 Commit `68c4c65` — External Aiven MySQL Persistence for Render Docker Deployment
- **Scope (`2` Modified files)**:
  - Migrated production/staging database persistence from ephemeral in-container MariaDB (`127.0.0.1`) to external managed **Aiven MySQL** (`kn123-muazaldalil-f095.d.aivencloud.com:15503/defaultdb` with `MYSQL_ATTR_SSL_CA=/etc/ssl/certs/ca-certificates.crt`).
  - Cleaned duplicate `DB_*` environment variable keys in Render service `srv-dbfqrht9fdbs739r7jqg` and verified user registration persistence across container restarts.

### 2.4 Commit `bf8399b` — 10 Admin, Security, Media Upload, Playback Resume & Mobile Header Enhancements
- **Scope (`35` files: `5` Created, `30` Modified)**:
  1. **Mandatory Commission Payout ID Upload**: Required ID verification file upload in `PayoutRequestModal.tsx`, `useAffiliatePayouts.ts`, `AffiliatePayoutController.php`, and `AdminAffiliateController.php`.
  2. **Admin Users Permissions Persistence**: Wrapped `AdminUserController.php` updates in `DB::transaction` and synced React Query + `localStorage` in `useAdminUsers.ts`.
  3. **Notification Bell `9+` Badge Cap**: Capped unread badge display at `9+` across `NotificationBell.tsx`, `HeaderHUD.tsx`, and `MobileMoreDrawer.tsx`.
  4. **Admin Courses Cover Image Upload & Slug Removal**: Removed manual Slug field and fixed uploaded cover image URL binding in `admin/courses/[id]/page.tsx` and `admin/courses/new/page.tsx`.
  5. **Admin Course Detail Mobile 4-Button Grid**: Arranged Pause, Delete, Card, and Authoring Guide buttons into a non-overflowing `grid-cols-2 gap-2` layout on mobile.
  6. **Admin Courses Strikethrough Original Price**: Replaced the IQD display label field in Admin Courses with `original_price_usd` (`compare_at_price_cents`) rendered with `line-through`.
  7. **Secure Multi-Format Local Video Upload**: Created `AdminMediaController.php` and `frontend/src/lib/api/media.ts` validating binary magic bytes for `mp4`, `webm`, `mov`, and `mkv` up to 64MB.
  8. **RTL-Safe Modality Switch Click Areas**: Fixed toggle knob hit-targets (`shrink-0`) in `admin/courses/[id]/page.tsx`.
  9. **Video & Audio Lesson Playback Resume**: Created `frontend/src/lib/progress.ts` and wired timestamp save/restore into `LessonVideoPlayer.tsx` and `LessonAudioPdfStage.tsx`.
  10. **Mobile Admin Courses Header Redesign**: Styled `Manage Filter Tabs` + `Authoring Guide` side-by-side (`grid-cols-2`) with `Add New Course` full-width (`col-span-2 w-full`) underneath in `admin/courses/page.tsx`.

### 2.5 Commits `2844da8`, `e01d72c`, `4ed8b02` — Admin Users Table Spacing, Draw Accordions & Course Guarantee
- Responsive column spacing in `admin/users/page.tsx` & `DataTable.tsx`, ConfirmDialog for influencer toggle, removal of decorative icons in `HeroGrandPrizeCountdown.tsx`, singular `"part"` badge on `CourseCard.tsx`, and bottom placement of `"KNZiN Certified Guarantee"` in `CourseDetailClientView.tsx`.

---

## 3. Completed Work in Commit `79d8009` + Active Working Tree Tail (`7` Modified Files)

Commit `79d8009` (`feat(pricing-draws): derive part prices from bundle price, null live-broadcast draw badge, and update progress docs`, `40` files) plus the remaining `7` modified files in the working tree (`frontend/messages/ar.json`, `frontend/messages/en.json`, `frontend/src/app/llms.txt/route.ts`, `frontend/src/app/llms-full.txt/route.ts`, `frontend/src/components/layout/ActivityTicker.tsx`, `frontend/src/tests/FirstVisitUserAndAdminJourneysInvariants.test.ts`, `frontend/src/tests/HowItWorksInvariants.test.ts`) complete the three slices from `opencode work.json`:

### 3.1 Authoritative Bundle-to-Part Price Redistribution (`Backend + Frontend`)
- **What Is Built**:
  - `backend/database/migrations/2026_10_29_000001_redistribute_course_part_pricing.php`: Executed locally (`586.81ms DONE`), deriving every `course_parts.part_price_cents` evenly from `courses.bundle_price_cents` (with remainder cents assigned to the lowest `part_number`s so `sum(part_price_cents) === bundle_price_cents`).
  - `backend/app/Services/Admin/AdminCourseService.php`: Added `redistributeCoursePricing()` and `recordPricingRedistributionAudit()`, automatically triggered whenever `bundle_price_cents` changes, a part is added (`addPart`), or a part is deleted (`deletePart`). Removed direct `part_price_cents` mutation from `updatePart`, `StoreCoursePartRequest.php`, and `UpdateCoursePartRequest.php`.
  - `backend/tests/Feature/AdminCoursePricingRedistributionTest.php` & `backend/tests/Feature/Admin/AdminCourseManagementTest.php`: Feature tests verifying even division, surplus cents distribution, archived parts inclusion, part addition/deletion re-derivation, and `original_bundle_price_cents = null` when cleared (`0`).
  - `backend/app/Http/Controllers/CatalogController.php`, `DashboardController.php`, `CourseResource.php`, `NewCourseNotification.php`, `frontend/src/components/catalog/CourseCard.tsx`, `CourseDetailClientView.tsx`, `CoursePartList.tsx`, `LessonAudioPdfStage.tsx`, `LessonPlayerClientView.tsx`, `LessonSidebar.tsx`, `LearnerDashboardView.tsx`, `useLearnerDashboard.ts`, `server-catalog.ts`, `useCatalog.ts`, `admin/courses/[id]/page.tsx`, `TicketLedgerDrawer.tsx`, `TicketsPageView.tsx`, `public-tour.ts`, `[locale]/page.tsx`, `admin/broadcasts/page.tsx`, `llms.txt/route.ts`, `llms-full.txt/route.ts`, `ActivityTicker.tsx`, `frontend/messages/ar.json`, and `frontend/messages/en.json`: Dynamic `part_price_cents` and `bundle_price_cents` propagation across all catalog, course detail, lesson paywall, learner dashboard, admin editor, SEO/GEO, and i18n surfaces (reducing catalog cache TTL from `300s` to `60s`).
- **Verification**: **VERIFIED & PASSING**
  - [x] `php backend/vendor/phpunit/phpunit/phpunit -c backend/phpunit.xml backend/tests/Feature/AdminCoursePricingRedistributionTest.php backend/tests/Feature/Admin/AdminCourseManagementTest.php backend/tests/Feature/DrawApiTest.php` — **34 / 34 passed (418 assertions)**.
  - [x] `npx --prefix frontend tsc --noEmit -p frontend/tsconfig.json` — **0 TypeScript errors**.
  - [x] `npx --prefix frontend tsx --tsconfig frontend/tsconfig.json --test frontend/src/tests/SeoAndGeoOptimizationInvariants.test.ts frontend/src/tests/DrawsCountdownInvariants.test.ts frontend/src/tests/UiNavigationAndLandingCleanupInvariants.test.ts frontend/src/tests/LandingCourseInfluencerAffiliateLiveDrawInvariants.test.ts frontend/src/tests/HowItWorksInvariants.test.ts` — **34 / 34 passed (0 failures)**.

### 3.2 Live Broadcast Draw Badge Nullability (`Backend + Frontend + Spec Contract`)
- **What Is Built in Working Tree**:
  - `backend/app/Http/Resources/DrawResource.php`, `frontend/src/components/draws/DrawCard.tsx`, `frontend/src/data/mock-draws.ts`, `frontend/src/types/draws.ts`, `frontend/src/tests/DrawsCountdownInvariants.test.ts`, and `specs/003-draws-arena-countdown/contracts/draws-active.json` (`MODIFIED`): `live_broadcast` draws now return `badge_label: null` (rendering no text badge on `DrawCard.tsx`) while `automated_electronic` draws retain their trust badge (`Officially Scheduled & Guaranteed` / `سحب مضمون ومجدول رسمياً`). Removed unused `draws.badgeLiveStream` key from `ar.json` and `en.json`.
- **Status to Verify**: **VERIFIED & PASSING**
  - [x] Run `npx tsx --test src/tests/DrawsCountdownInvariants.test.ts` — **All suites passed (`0` failures)**.

### 3.3 Mobile Bottom Capsule Navigation First Tab Rename (`Courses`/`الدورات` → `Home`/`الرئيسية`)
- **What Is Built in Working Tree**:
  - `frontend/src/components/layout/HeaderHUD.tsx` & `frontend/src/tests/UiNavigationAndLandingCleanupInvariants.test.ts` (`MODIFIED`): Changed Tab 1 in `mobile-bottom-capsule-nav` from `Courses`/`الدورات` to `Home`/`الرئيسية`.
- **Status to Verify**: **VERIFIED & PASSING**
  - [x] Verified `UiNavigationAndLandingCleanupInvariants.test.ts` & `MobileSocialNavigationInvariants.test.ts` — **15 / 15 passed (`0` failures)**.

---

## 4. Remaining Operational & Spec Gate Tasks Across `specs/`

1. **Uncommitted Working Tree Verification & Commit**:
   - [ ] Run full backend & frontend test suites on the 22 uncommitted files, resolve any test mismatches, and commit/push when authorized by the Owner.
   - [ ] Run `php artisan migrate` on production/Aiven MySQL so `2026_10_29_000001_redistribute_course_part_pricing.php` executes against live courses.
2. **Security Credential Rotation (Operational Gate)**:
   - [ ] Rotate **Render API Key**, **Aiven MySQL `avnadmin` password**, and **Google Account Gmail App Password** (`MAIL_PASSWORD`) in their respective consoles and update them in the Render Environment dashboard (`srv-dbfqrht9fdbs739r7jqg`).
3. **Production Media & Storage Gates (`specs/005-learner-hub/tasks.md` T058–T062)**:
   - [ ] Verify private storage persistence (`storage/app/public/uploads`) on Render (note: Render Free Tier container filesystem is ephemeral for local disk uploads unless backed by a Render Persistent Disk or S3/R2 object storage).

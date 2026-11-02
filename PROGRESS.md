# Engineering Progress & Working State (KNZiN)

## 1. Executive Status
- **Current Milestone**: `40% Partners Dashboard Anonymous User Counters & Purchase-Gated Bonus (DEC-028)`
- **Status**: `READY_FOR_ACCEPTANCE`
- **Last Updated**: 2026-11-02T10:05:00+02:00

---

## 1.9 40% Partners Dashboard Anonymous User Counters, Course Privacy, Universal Link Attribution & Purchase-Gated 3-Buyers Bonus (`DEC-028` — `Frontend + Backend`, `0` Migrations)
- **Backend Anonymous Counters, Universal Attribution & Purchase-Gated Bonus (`9` Modified files)**:
  - `backend/app/Services/TicketMintingService.php`: Added `countAccountsCreatedByReferral()` (active verified non-guest users with `referred_by_user_id`) and `countReferredCourseBuyers()` (`DISTINCT orders.user_id` with `status IN ('completed', 'paid')` and `total_amount_cents > 0`), and updated `mintReferralSignupBonusTickets()` to mint 1 bonus draw ticket per 3 unique referred course buyers.
  - `backend/app/Services/OrderService.php` & `backend/app/Services/AffiliateCommissionService.php`: Triggered `mintReferralSignupBonusTickets()` inside `OrderService::fulfillOrder()` upon paid order completion, and backfilled `ReferralAttribution` from `$buyer->referred_by_user_id` inside `creditSalesCommission()` so users who signed up via an app link (`/?ref=CODE`) or course link (`/courses/{slug}?ref=CODE`) always generate 40% commission on every subsequent purchase.
  - `backend/app/Http/Controllers/AuthController.php`, `backend/app/Services/OtpAuthService.php`, & `backend/app/Services/GoogleAuthService.php`: Accepted and cached `referral_code` in `register()` / `sendOtp()` (`otp_auth:<hash>`) so `verifyOtp()` always binds `referred_by_user_id` and `locked_commission_rate_bps`, and sequenced `mergeGuestIntoGoogle()` before `mintReferralSignupBonusTickets()`.
  - `backend/app/Http/Controllers/AffiliateDashboardController.php`, `backend/app/Http/Controllers/Admin/AdminAffiliateController.php`, `backend/app/Services/LandingCmsService.php`, & `backend/app/Notifications/ReferralBonusTicketNotification.php`: Added `accounts_created_count` and `referred_buyers_count` to `/api/v1/affiliate/dashboard` and `/api/v1/admin/affiliates`, returned `'recent_conversions' => []` so zero course titles/counts or buyer names are exposed, and updated CMS/notification copy to reflect 3 referred course buyers.
- **Frontend Partner Dashboard & Admin Affiliates Oversight (`8` Modified files)**:
  - `frontend/src/hooks/useAffiliateDashboard.ts`, `frontend/src/components/affiliate/AffiliateKpiCards.tsx`, `frontend/src/components/affiliate/ReferralLinkCard.tsx`, `frontend/src/components/affiliate/AffiliateDashboardView.tsx`, `frontend/messages/ar.json`, & `frontend/messages/en.json`: Replaced the 4th KPI card with **Users Who Purchased (`مشترون اشتروا دورات`)** + **Accounts Created (`حسابات أُنشئت عبر رابطك`)**, added the 2-stat anonymous user summary grid inside `ReferralLinkCard.tsx` above the `X / 3` course-buyers bonus ticket progress bar, and removed the `Recent Referred Conversions` section from `AffiliateDashboardView.tsx`.
  - `frontend/src/hooks/admin/useAdminAffiliates.ts` & `frontend/src/app/[locale]/admin/affiliates/page.tsx`: Added `accounts_created_count` and `referred_buyers_count` columns/stats to both desktop table and mobile cards on `/[locale]/admin/affiliates`.
- **Verification (`VERIFIED & PASSING`)**:
  - [x] `php artisan test tests/Feature/AffiliateDashboardContractTest.php tests/Feature/Admin/AdminAffiliateReadTest.php tests/Feature/NotificationPreferenceEnforcementTest.php` — **`13 / 13 passed (96 assertions, 0 failures)`**.
  - [x] `npx --yes tsx --test src/tests/AffiliatePortalInvariants.test.ts src/tests/LandingCourseInfluencerAffiliateLiveDrawInvariants.test.ts` — **`12 / 12 passed across 2 suites (`0` failures)`**.
  - [x] `npx tsc --noEmit` (in `frontend/`) — **`0` TypeScript errors**.

---

## 2. Unified Signed-Up User & Multi-Admin Broadcast Audience Inclusion (`DEC-027` — `Frontend + Backend`, `0` Migrations)
- **Backend Audience Filter & Delivery Unification (`4` Modified files)**:
  - Updated `AdminBroadcastController::applySegmentFilter()` to remove `whereDoesntHave('adminCapabilities', status='active')`, exclude merged legacy rows (`whereNull('merged_into_user_id')`), exclude synthetic internal system seeds (`admin@knzin.com`, `reserve-pool@knzin.com`, `demo@knzin.com`, `student@knzin.com`, `alifaraj_affiliate@knzin.com`, `LRN-ADMPOOL`, `LRN-5QQD1G`), exclude unverified temporary `"ضيف"` guest previews (while including all signed-up users, all active Admins, and enrolled guest buyers), and include active `courseEntitlements` alongside completed `orders` in `course_buyers`.
  - Replaced the separate uncounted `notifyActiveAdministrators()` side-loop with unified delivery + `recipientAllowsSelectedChannels()` per-channel consent verification, ensuring all 4+ Admins are counted in `segment_counts`, `sent_count`, the Subscribers table, and CSV exports with zero duplicate emails on `['email']`-only broadcasts.
  - Replaced blanket `'@knzin.com'` suffix blocking in `AdminBroadcastNotification::NON_ROUTABLE_EMAIL_SUFFIXES` with explicit `SYNTHETIC_SYSTEM_EMAILS` so corporate `@knzin.com` staff admin mailboxes remain routable.
  - Updated `AdminEmailSubscribersAndBroadcastTest.php` and `AdminBroadcastAndPreferencesTest.php` with 4-Admin + corporate `@knzin.com` + enrolled guest + unverified guest preview + Admin opt-out regression coverage.
- **Frontend Segment Subtitle Clarification (`1` Modified file)**:
  - Updated `SEGMENT_DEFINITIONS` subtitles for `all_learners` and `course_buyers` in `frontend/src/app/[locale]/admin/broadcasts/page.tsx` while preserving all canonical segment keys, tabs, checkboxes, History table, Search, and CSV Export.
- **Verification (`VERIFIED & PASSING`)**:
  - [x] `php vendor/phpunit/phpunit/phpunit -c phpunit.xml tests/Feature/AdminEmailSubscribersAndBroadcastTest.php tests/Feature/AdminBroadcastAndPreferencesTest.php tests/Feature/NotificationPreferenceEnforcementTest.php tests/Feature/NotificationCenterTest.php` — **`24 / 24 passed (180 assertions, 0 errors, 0 failures)`**.
  - [x] `npx tsc --noEmit` (in `frontend/`) — **`0` TypeScript errors**.
  - [x] `node --import tsx --test src/tests/AdminBroadcastsSubscribersInvariants.test.ts src/tests/NotificationCenter.test.ts src/tests/NotificationDualPersonaInvariants.test.ts src/tests/NotificationPreferencePersistenceInvariants.test.ts` — **`20 / 20 passed across 4 suites (`0` failures)`**.

---

## 2.0 KSA (`Asia/Riyadh`, `UTC+03:00`) Draw Schedule & Unified Admin Dashboard Clock (`DEC-026` — `Frontend + Backend`, `0` Migrations — Committed & Pushed `881c668`)
- **Backend KSA Boundary Normalization & DST-Free SQL Day Bucketing (`8` files: `1` Created, `7` Modified)**:
  - Created `backend/app/Support/KsaTime.php` (`KsaTime::now()`, `KsaTime::parseToUtc()`, `KsaTime::sqlDateExpression()` using `DATE(DATE_ADD(col, INTERVAL 3 HOUR))` on MySQL/MariaDB and `DATE(col, '+3 hours')` on SQLite).
  - Updated `StoreDrawRequest.php`, `UpdateDrawRequest.php`, and `DrawLifecycleService.php` so naive schedule strings normalize as `Asia/Riyadh` -> canonical UTC while preserving explicit offsets (`+03:00`, `Z`), and fixed Invariant D4 lock comparison to evaluate UTC `Carbon` instants.
  - Updated `AdminAnalyticsController.php`, `AdminSettingsController.php`, and `AdminBroadcastController.php` so period bounds, `->copy()->utc()` PDO `whereBetween` bindings, `daily_series` grouping, and CSV export date slugs operate on `Asia/Riyadh` while keeping `APP_TIMEZONE=UTC` and MySQL storage in canonical UTC.
  - Added `test_draw_schedule_and_admin_analytics_operate_on_ksa_timezone_while_storing_utc` in `AdminDrawsSwitchboardAndWinnersTest.php`.
- **Frontend Browser-OS-Independent KSA Math & Admin-Only Timezone Labels (`10` files: `2` Created, `8` Modified)**:
  - Created `frontend/src/lib/timezone.ts` (`toKsaDateTimeInputValue`, `ksaDateTimeInputToIso`, `formatKsaDateYmd`, `formatKsaConcludedDate`) and `frontend/src/tests/KsaTimezoneDrawsAndAdminInvariants.test.ts`.
  - Locked `formatDate()` in `frontend/src/lib/admin/format.ts` and `CmsFormLayout.tsx` to `timeZone: 'Asia/Riyadh'`, `calendar: 'gregory'`, and `numberingSystem: 'latn'` across all Admin Dashboard tables/timestamps, and updated CSV export filename slugs in `admin/analytics/page.tsx` and `admin/broadcasts/page.tsx`.
  - Wired `DrawForm.tsx` and Quick-Add (`admin/draws/page.tsx`) to `Asia/Riyadh` (`UTC+3`) with Admin-only bilingual timezone indicators (`بتوقيت السعودية (UTC+3)` / `KSA Time (UTC+3)`), while formatting concluded dates in `DrawsArena.tsx` and `ConcludedDrawsList.tsx` in `Asia/Riyadh` with zero country names (`MASTER.md` Law 4).
- **Verification (`VERIFIED & PASSING`)**:
  - [x] `php vendor/phpunit/phpunit/phpunit -c phpunit.xml tests/Feature/Admin/AdminDrawsSwitchboardAndWinnersTest.php tests/Feature/Admin/AdminDrawEditingBoundariesTest.php tests/Feature/Admin/AdminDrawLifecycleTest.php tests/Feature/AdminAnalyticsAndTelemetryTest.php tests/Feature/DrawEffectiveStatusTest.php tests/Feature/DrawApiTest.php` + `DrawTracksAndFinancialAnalyticsTest --filter test_period_filtered_financial_and_daily_breakdown_analytics` — **`15 / 15 passed (394 assertions, 0 errors, 0 failures)`**.
  - [x] `php artisan route:cache; php artisan route:clear` — **`Routes cached successfully.` + `Route cache cleared successfully.`**.
  - [x] `npx tsc --noEmit` (in `frontend/`) — **`0` TypeScript errors**.
  - [x] `node --import tsx --test src/tests/KsaTimezoneDrawsAndAdminInvariants.test.ts src/tests/AdminMovingBeltAndCleanRaffle.test.ts src/tests/DrawTracksAndMarketingUiInvariants.test.ts src/tests/DrawsCountdownInvariants.test.ts src/tests/AdminCmsThreePagesAndDrawSwitchboardInvariants.test.ts` (+ cross-OS `$env:TZ='UTC'` & `$env:TZ='America/New_York'`) — **`30 / 30 passed across 8 suites (`0` failures)`**.

---

## 2.1 User-Friendly Bilingual Error Handling & CWE-209 Technical-Leak Firewall (`DEC-025` — `Frontend + Backend`)
- **Backend Bilingual Locale & Exception Firewall (`13` files: `3` Created, `10` Modified)**:
  - Created `SetApiLocale` middleware (`X-Locale` -> `Accept-Language` resolution), `backend/lang/ar/validation.php` (full Arabic validation rules & KNZiN field attributes), and `BackendUserFriendlyErrorsTest.php`.
  - Localized all JSend exception renderers in `backend/bootstrap/app.php` (`401`, `403`, `404` `ModelNotFoundException` class-name scrub, `405`, `409`, `413`, `422`, `429`, `500` `QueryException`/`Throwable` scrub) and localized remaining hardcoded English messages across `EnsureAdminPrincipal`, `EnsureAdminCapability`, `AdminFormRequest`, `AffiliatePayoutController`, `AffiliatePayoutService`, `NotificationController`, `LessonPlaybackController`, `MediaProtectionService`, and `GoogleAuthService`.
- **Frontend Central Error Classifier, Crash Boundaries & Sweep (`52` files: `3` Created, `49` Modified)**:
  - Created `frontend/src/lib/user-error.ts` (`isChunkLoadError`, `isTechnicalOrUnsafeMessage`, `resolveUserFacingError`, `getUserErrorMessage`), `frontend/src/app/global-error.tsx`, and `frontend/src/tests/UserFriendlyErrorHandlingInvariants.test.ts`.
  - Removed raw `{error.message}` rendering from `frontend/src/app/[locale]/error.tsx` across all environments (`dev` & `prod`), replaced `try { useSiteWideCms() } catch` with `useContext(QueryClientContext)` cached CMS lookup, added stale-chunk reload recovery, and eliminated `MASTER.md` Law 2 tinted alert containers.
  - Wired technical-leak sanitization into `api-client.ts`, `field-error.tsx`, `AdminFeedbackContext.tsx`, `FeedbackDialog.tsx`, `CmsFormLayout.tsx`, and all 43 public/learner/admin `catch` & render sites, plus `Array.isArray(...)` defensive `.length` guards in `SearchCommandDialog.tsx`, `search/page.tsx`, `profile/page.tsx`, and `CatalogFilterControl.tsx`.
- **Verification (`VERIFIED & PASSING`)**:
  - [x] `php backend/vendor/phpunit/phpunit/phpunit -c backend/phpunit.xml backend/tests/Feature/BackendUserFriendlyErrorsTest.php ... (6 suites)` — **`30 / 30 passed (178 assertions, 0 errors, 0 failures)`**.
  - [x] `php backend/artisan route:cache; php backend/artisan route:clear` — **`Routes cached successfully.` + `Route cache cleared successfully.`**.
  - [x] `npx --prefix frontend tsc --noEmit -p frontend/tsconfig.json` — **`0` TypeScript errors**.
  - [x] `cd frontend; npx tsx --test src/tests/UserFriendlyErrorHandlingInvariants.test.ts src/tests/AdminFeedbackDialogInvariants.test.ts src/tests/UnifiedCatalogFiltrationInvariants.test.ts src/tests/FullstackPerformanceInvariants.test.ts` — **`22 / 22 passed across 4 suites (`0` failures)`**.

---

## 2A. Feature `038`: End-to-End Full-Stack Performance Optimization (`Frontend + Backend + Database + Nginx/PHP-FPM`)
- **Pre-Coding & Spec-Kit Artifacts (`10` Created, `100.0% 8/8` `agent_os.py precode audit`)**:
  - `docs/precode/038-fullstack-performance-optimization/{01-PRD,02-TRD,03-APP_FLOW,04-DESIGN_BRIEF,05-BACKEND_SCHEMA,06-IMPLEMENTATION_PLAN}.md`
  - `specs/038-fullstack-performance-optimization/{spec,plan,checklist,tasks}.md`
- **Database, Infrastructure & Backend (`T001`–`T013`, `T018`)**:
  - Executed migration `2026_11_01_000001_add_fullstack_performance_indexes.php` (`php artisan migrate --force` -> `2s DONE`), repairing `idx_orders_status_created`, indexing hot columns across 9 tables, and adding + backfilling indexed `notifications.category`.
  - Extracted all 9 HTTP route closures into `HealthController`, `ProtectedMediaStreamController`, and `PublicStorageFallbackController` (`php artisan route:cache` + `route:clear` verified exit `0`).
  - Enabled Aiven SSL persistent PDO connections (pre-`config:cache` `ca.pem` materialization), dynamic PHP-FPM (`max_children = 6` for 512MB RAM), Nginx `gzip on` + nested `/storage/` PHP/CGI script denylist + 24h static public visual cache vs. `private, no-store, max-age=0` inline protected media (`MASTER.md` Law 6).
  - Consolidated `CatalogController` (`withMax`), `DrawController` (short-TTL cache + Eloquent invalidation), `TicketController` (`?summary=1` `<= 2` queries), `AffiliatePayoutService::getConsolidatedWalletBalances()` (`1` ledger query), `NotificationController::unreadCount()` (`1` `->reorder()` aggregate query), `AdminAnalyticsController` (single-pass SQL aggregates + 15s versioned cache), and packet-safe `@@max_allowed_packet` multi-row chunk inserts in `UploadedMediaAsset`.
- **Frontend (`T014`–`T017`, `T019`)**:
  - Parallel SSR pre-hydration (`HydrationBoundary`) on `/[locale]/page.tsx` for courses, site-wide CMS, active draws, and concluded draws; eliminated mount re-fetch stampedes in `useDraws` and redundant `JSON.stringify` passes in `useSiteWideCms`.
  - Smart Adaptive Live-Draw Sync (`resolveLiveBeltPollIntervalMs`: `4s` on `/draws` & `/raffle` or `<= 300s` countdown or active spin; `30s` elsewhere; `null` when hidden/offline) + paused `1Hz` countdown timer when no draw is imminent.
  - Deferred closed-drawer `/notifications` list fetches, split navbar `?summary=1` ticket cache key, suppressed guaranteed-`403` `/admin/me` probes for non-admin learners via `shouldProbeAdminCapabilities()`, and lazy-mounted closed drawers/modals via `next/dynamic(..., { ssr: false })`.
- **Verification (`T020` — VERIFIED & PASSING)**:
  - [x] `cd backend; .\vendor\bin\phpunit tests\Feature\PerformanceOptimizationInvariantsTest.php tests\Feature\DrawApiTest.php tests\Feature\AdminCoursePricingRedistributionTest.php` — **`20 / 20 passed (381 assertions, 0 errors, 0 failures)`**.
  - [x] `cd backend; php artisan route:cache; php artisan route:clear` — **`Routes cached successfully.` + `Route cache cleared successfully.`**.
  - [x] `cd frontend; node --import tsx --test src/tests/FullstackPerformanceInvariants.test.ts ... (10 suites)` — **`54 / 54 passed (0 failures)`**.
  - [x] `cd frontend; npx tsc --noEmit` — **`0` TypeScript errors across all touched/created Feature `038` files**.

---

## 3. Prior Session Milestones (`037` — Pushed to `origin/main`)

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

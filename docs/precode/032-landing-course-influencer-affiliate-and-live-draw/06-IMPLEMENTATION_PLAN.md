# 06 — Implementation Plan (`06-IMPLEMENTATION_PLAN.md`): Main Page Reordering, Simplified Course & Part Player, Influencer Permissions, Permanent Affiliate Attribution & Live Draw Belt (`032-landing-course-influencer-affiliate-and-live-draw`)

## 1. Execution Dependency Graph

```mermaid
flowchart LR
    P1["Phase 1: DB Migrations (Drop duration_minutes + Add Influencer & Referral Lock Columns)"] --> P2["Phase 2: Backend Services (Course Sort, Free Pinning, Influencer Access, Permanent Attribution, Dual Notify & Live Belt API)"]
    P2 --> P3["Phase 3: Main Page Reordering, 5-Course Pagination, WhatsApp Removal & Saved Courses"]
    P3 --> P4["Phase 4: Simplified Course/Part Inline Player, Checkout Modal, Partner Mobile UI & Public Live Draw Belt"]
    P4 --> P5["Phase 5: Full-Stack Automated Feature & Invariant Verification"]
```

---

## 2. Phase 1: Foundations, Database Schema & Migrations

- [ ] **Task 1.1**: Create migration `backend/database/migrations/2026_10_27_000001_drop_duration_minutes_from_course_parts_table.php` to drop `duration_minutes` from `course_parts` (and update `CoursePart.php`, `CoursePartResource.php`, `AdminCourseService.php`, `MediaProtectionService.php`, and seeders/factories).
- [ ] **Task 1.2**: Create migration `backend/database/migrations/2026_10_27_000002_add_influencer_and_permanent_referral_lock_to_users_table.php` adding `is_influencer`, `referred_by_user_id`, `locked_commission_rate_bps`, and `custom_commission_rate_bps` to `users` (and update `User.php`).
- [ ] **Task 1.3**: Update `backend/config/sanctum.php` (`'expiration' => null`) so user and admin auth tokens are permanent in the browser.

---

## 3. Phase 2: Core Domain Services, Auth, Attribution, Notifications & Live Belt Backend

- [ ] **Task 2.1**: Update `backend/app/Http/Controllers/CatalogController.php`, `backend/app/Services/Admin/AdminCourseService.php`, `backend/app/Http/Controllers/Admin/AdminCourseController.php`, and `backend/routes/api.php`:
  - Pin free courses (`bundle_price_cents = 0`) at the top of all course queries (`ORDER BY CASE WHEN bundle_price_cents = 0 THEN 0 ELSE 1 END ASC, sort_order ASC`).
  - Add `PATCH /api/v1/admin/courses/{id}/reorder` (`direction`: `up` | `down` | `top` | `bottom`) and auto-assign `sort_order = 0` when a free course is created/updated.
- [ ] **Task 2.2**: Update `backend/app/Services/EntitlementService.php`, `backend/app/Support/AdminCapabilities.php`, `backend/app/Http/Controllers/Admin/AdminUserController.php`, and `backend/routes/api.php`:
  - Grant full course & part exploration (`hasAccess = true`, `isUnlocked = true`) in `EntitlementService` when `$user->role === 'admin'`, `$user->is_influencer === true`, or `$user->hasAdminCapability('explore_all_courses')`.
  - Extend `AdminUserController::index()` search to match `display_name`, `email`, `id`, and `learner_code`, and add `PATCH /api/v1/admin/users/{id}/influencer` to toggle `is_influencer` (and lock `custom_commission_rate_bps = 4000` by default).
- [ ] **Task 2.3**: Update `backend/app/Http/Controllers/LessonPlaybackController.php` and `backend/app/Http/Controllers/MediaStreamController.php` to enforce strict `inline` disposition (`Content-Disposition: inline`) and forbid `attachment` downloads on all PDF, MP3, and video endpoints.
- [ ] **Task 2.4**: Update `backend/app/Services/AffiliateAttributionService.php`, `backend/app/Services/OrderService.php`, `backend/app/Services/AffiliateCommissionService.php`, `backend/app/Notifications/AffiliateCommissionEarnedNotification.php`, and `backend/app/Http/Controllers/AuthController.php`:
  - Add `$request->header('X-Referral-Code')` fallback in `AuthController` (`login`, `verifyOtp`, `googleCallback`, `googleVerifyToken`).
  - Normalize case in `AffiliateAttributionService::resolveReferralCode()`, persist `referred_by_user_id` and `locked_commission_rate_bps` on `users` at signup/attribution, and fall back to `$buyer->referred_by_user_id` + `$buyer->locked_commission_rate_bps` in `OrderService::createOrder()` for permanent multi-year attribution and commission immutability.
  - In `AffiliateCommissionService::creditCommission()`, synchronously write the `'database'` notification (`notifyNow(..., ['database'])`) and dispatch the `'mail'` notification (`notifyNow(..., ['mail'])`) inside an isolated `try/catch` so every referral purchase reliably delivers both 1 in-app notification and 1 email notification.
- [ ] **Task 2.5**: Update `backend/app/Http/Controllers/Admin/AdminDrawController.php`, `backend/app/Http/Controllers/DrawController.php`, and `backend/routes/api.php`:
  - Broadcast the active live belt spin payload (`Cache::put('knzin_live_belt_spin', ...)`) when the Admin triggers `executeSpin` / `startLiveBelt`, and expose `GET /api/v1/draws/live-belt` so normal users watching `/draws` see the live ticket reveal, belt spin, winner popup, and updated Last 10 Winners in real time.

---

## 4. Phase 3: UI Shell, Main Page Reordering, 5-Course Pagination & Saved Courses

- [ ] **Task 3.1**: Remove WhatsApp completely:
  - Unmount `FloatingWhatsAppButton` from `frontend/src/components/layout/SiteFrame.tsx`.
  - Remove WhatsApp inputs from `frontend/src/app/[locale]/admin/landing/site-shell/page.tsx`.
- [ ] **Task 3.2**: Update `frontend/src/components/layout/ActivityTicker.tsx` and `frontend/src/components/catalog/CatalogClientView.tsx`:
  - Remove the `"Live"` (`مباشر`) indicator pill from `ActivityTicker.tsx`, keeping the news belt as is.
  - Reorder `CatalogClientView.tsx` to match `media_1793083145880_9ed11432.jpg`: (1) `LatestThreeWinnersRow` directly under the news belt, (2) Stacked Active Draw Tier Bars (`Monthly`, `Weekly`, `Daily`, `Hourly` with live timers), (3) Courses section (`INITIAL_VISIBLE_COURSES = 5`, `COURSES_MORE_STEP = 5`, dynamic remaining count on `عرض المزيد (N)`), (4) Duplicated Dark Partner 40% Card above FAQ, and (5) `FaqAccordion`.
- [ ] **Task 3.3**: Create `frontend/src/hooks/useSavedCourses.ts` (`localStorage` key `knzin_saved_courses_v1`) and wire it into `CourseCard.tsx`, `CourseDetailClientView.tsx`, `CoursePartList.tsx`, `LessonHeader.tsx`, and `frontend/src/components/dashboard/LearnerDashboardView.tsx` (adding the dedicated **Saved Courses / الدورات المحفوظة** section in `/[locale]/dashboard`).

---

## 5. Phase 4: Feature Integration — Course/Part Inline View, Checkout, Mobile Partner & Public Live Belt

- [ ] **Task 4.1**: Update `frontend/src/components/course/LearningOutcomes.tsx`, `frontend/src/components/course/CourseDetailClientView.tsx`, `frontend/src/components/catalog/CoursePartList.tsx`, `frontend/src/components/lesson/LessonHeader.tsx`, `frontend/src/components/lesson/LessonSidebar.tsx`, and `frontend/src/components/lesson/LessonPlayerClientView.tsx`:
  - Remove the 4 outcome icons in `LearningOutcomes.tsx`.
  - Remove all part duration/timer (`45 دقيقة` / `duration_minutes`) displays.
  - Simplify `/[locale]/courses/[slug]` to show Course Title, Golden Full-Package Banner at the top, and clean Part rows (`الجزء 1: العنوان ($2 = 1 تذكرة)`).
  - When an entitled user, Admin, or Influencer clicks a part row on `/courses/[slug]`, expand an inline stage rendering the Admin's part description + inline non-downloadable PDF viewer (`#toolbar=0&navpanes=0`) + inline non-downloadable Audio/Video player (`controlsList="nodownload"`).
  - Wire universal `?ref=${learner_code}` affiliate link sharing on all course and part Share buttons.
- [ ] **Task 4.2**: Update `frontend/src/app/[locale]/admin/courses/page.tsx` and `frontend/src/app/[locale]/admin/users/page.tsx`:
  - Add `Up`, `Down`, `Top`, `Bottom` course sorting buttons in `/admin/courses` and remove `duration_minutes` from part forms.
  - Add Influencer Status toggle (`صلاحية مؤثر — استكشاف جميع الدورات`) and username/email/ID search support in `/admin/users`.
- [ ] **Task 4.3**: Update `frontend/src/components/checkout/CheckoutBottomSheet.tsx` to remove `<PaymentGatewaySelector />` so clicking Buy shows only the item summary, `LegalShieldCheckbox`, and `المتابعة للدفع` (`Proceed to Pay`).
- [ ] **Task 4.4**: Redesign `frontend/src/components/affiliate/AffiliateDashboardView.tsx`, `AffiliateKpiCards.tsx`, `ReferralLinkCard.tsx` (`3` signups = 1 free ticket), and `AffiliateLedgerTable.tsx` for mobile screens, featuring the dark Partner 40% card (`media_1793085465315_9a8ccaed.png`).
- [ ] **Task 4.5**: Update `frontend/src/components/draws/AdminMovingBeltStudio.tsx` so normal users on `/[locale]/draws` see **only** the Moving Belt viewport (`#KNZ-••••` dots when idle) and automatically watch live ticket reveals, belt spins, the 3D Winner Card popup, and the updated Last 10 Winners whenever the Admin clicks **Start Live Draw** on any tier (`Hourly`, `Daily`, `Weekly`, `Monthly`).

---

## 6. Phase 5: Quality Verification, Negative Testing & Pre-Flight Clearance

- [ ] **Task 5.1**: Create backend feature test `backend/tests/Feature/LandingCourseInfluencerAffiliateLiveDrawTest.php` testing:
  1. Free courses pinned at top + Admin course reorder (`up`, `down`, `top`, `bottom`).
  2. `duration_minutes` dropped from `course_parts` and absent from API responses.
  3. Admin & Influencer full course/part playback access without buying and without minting tickets.
  4. Strict `inline` media disposition (no `attachment` downloads).
  5. Permanent referral attribution (`?ref=` / `X-Referral-Code` / `referred_by_user_id`), multi-year commission rate lock (`locked_commission_rate_bps`), and dual notifications (2 courses purchased = 2 in-app notifications + 2 email notifications).
  6. Public live draw belt state broadcast (`GET /api/v1/draws/live-belt`) when Admin starts a live draw.
- [ ] **Task 5.2**: Create frontend invariant test `frontend/src/tests/LandingCourseInfluencerAffiliateLiveDrawInvariants.test.ts` verifying all 15 UI/UX requirements and 100% CSS Logical Properties.

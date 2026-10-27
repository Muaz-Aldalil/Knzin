# 01 — Product Requirements Document (PRD): Main Page Reordering, Simplified Course & Part Player, Influencer Permissions, Permanent Affiliate Attribution & Live Draw Belt (`032-landing-course-influencer-affiliate-and-live-draw`)

## 1. Executive Summary & Value Proposition

KNZiN (`كَنزين`) is a bilingual (Arabic/English) EdTech, Promotional Prize Draw, and 40% Instant Affiliate Commission platform where learners purchase educational courses (either individual parts or the full course bundle), receive complimentary raffle tickets, and earn cash commissions and draw prizes.

Based on direct stakeholder/client direction and full-stack audit across 15 product requirements, this feature (**`032-landing-course-influencer-affiliate-and-live-draw`**) delivers a comprehensive, cohesive set of UI, Backend, and Database adjustments that reuse existing infrastructure wherever possible:

1. **Complete Removal of WhatsApp Support**:
   - Unmount the floating WhatsApp support widget (`FloatingWhatsAppButton.tsx`) from `SiteFrame.tsx` and remove WhatsApp configuration fields from `/[locale]/admin/landing/site-shell/page.tsx`.
2. **Main Page (`/[locale]`) Reordering & Partner 40% Duplication**:
   - Replace the old Hero text banner with the client's requested top-to-bottom sequence matching `media_1793083145880_9ed11432.jpg`:
     1. **Scrolling News Belt (`ActivityTicker.tsx`)** WITHOUT the `"Live"` (`مباشر`) indicator text/badge.
     2. **Last 3 Winners Row (`LatestThreeWinnersRow.tsx`)** directly under the news belt, moving/sliding with its existing animation functionality (`أحمد ب. ($5,000)`, `سحر م. ($6,000)` with avatar & flag).
     3. **Stacked Active Draw Tier Bars** (`Monthly $100,000`, `Weekly $30,000`, `Daily $6,000`, `Hourly $100`) driven by the Admin Dashboard draws (`activeDraws`) with live countdown timers.
     4. **Certified Curriculum & Courses Catalog (`#catalog`)** directly under the draws.
     5. **Duplicate Partner 40% Promotional Card (`media_1793085465315_9a8ccaed.png`)** placed directly above the FAQ (`FaqAccordion.tsx`).
     6. **FAQ Accordion (`#faq-section`)** at the bottom.
3. **Admin Course Sorting (Up / Down / Top / Bottom) & Free Course Pinning**:
   - Allow the Admin in `/[locale]/admin/courses` to rearrange/sort courses (`Move Up`, `Move Down`, `Move to Top`, `Move to Bottom` / `sort_order`), just like the FAQ arrangement in `/[locale]/admin/landing/referral-faq`.
   - Whenever an Admin creates or updates a **free course** (`bundle_price_cents === 0`), it is automatically pinned to the **top** of the courses list (`ORDER BY CASE WHEN bundle_price_cents = 0 THEN 0 ELSE 1 END ASC, sort_order ASC`).
4. **Courses Pagination (`5 at a time`) + Dynamic Remaining Count on `More` Button**:
   - Render `5` courses initially (`INITIAL_VISIBLE_COURSES = 5`, `COURSES_MORE_STEP = 5`).
   - Display a **More (`عرض المزيد`)** button with the **dynamic remaining hidden courses count** beside it (e.g., `عرض المزيد (5)` / `Show More (5)` when 5 of 10 are visible) that reveals 5 more courses at a time, and a **Show Less (`عرض أقل`)** button to collapse back to 5.
5. **Simplified Course & Part UI (`media_1793083462338_c0ca1d15.jpg`), Removal of Outcome Icons (`media_1793084945580_145b87bb.png`), Removal of Part Timer (`media_1793084169937_69be3812.png`) & Strict No-Download Media**:
   - Simplify `/[locale]/courses/[slug]` (`CourseDetailClientView.tsx` & `CoursePartList.tsx`): Course Title at top, Golden Full-Package Offer banner at top (`العرض الذهبي: اشتر الباقة الكاملة بـ $X فقط واحصل على Y تذكرة`), and clean stacked part rows (`الجزء 1: العنوان ($2 = 1 تذكرة)`).
   - When an entitled user (or Admin / Influencer) clicks a part row on `/courses/[slug]`, open the Admin's part description (`syllabus_ar` / `syllabus_en`) + inline non-downloadable PDF viewer + inline non-downloadable Audio/Video player directly inside `/courses/[slug]` (and keep `/courses/[slug]/learn` simplified identically).
   - **No-Download Media Enforcement**: Users are strictly prohibited from downloading PDFs, audio clips (MP3), or videos. Disable `attachment` downloads on backend routes (`inline` stream only) and enforce `#toolbar=0&navpanes=0` + `controlsList="nodownload"` + `onContextMenu` prevention.
   - **Remove Part Timer (`duration_minutes`)**: Remove the part duration/timer (`45 دقيقة` / clock icon) completely from Frontend, Backend (`CoursePart.php`, `CoursePartResource.php`, `AdminCourseService.php`), and Database (migration dropping `duration_minutes` from `course_parts`), keeping only the Part Number (`الجزء 1`) and the Ticket Badge (`1 تذكرة`).
   - **Remove Icons from Course Learning Outcomes (`LearningOutcomes.tsx`)**: Remove the 4 icon boxes next to the outcome items and keep the text as is.
6. **Admin & Influencer Full Course Exploration Permission**:
   - **Admin**: Grant Admins (`role === 'admin'`) automatic access to explore/open any course and part without buying it (`EntitlementService::hasAccess()`).
   - **Influencer Status / Capability**: Normal users sign up normally; in `/[locale]/admin/users` (**Users & Permissions**), the Admin can search by **username (`display_name`), email, or ID (`id` / `learner_code`)** and toggle **Influencer Permission (`explore_all_courses` / `is_influencer`)** so the influencer can explore and open any course and part for free (without minting raffle tickets) to review content for their followers.
7. **Universal Course/Part Share = 40% Affiliation + Permanent Cookies & Multi-Year Rate Lock + Dual Notifications (In-App + Email)**:
   - Clicking **Copy / Share Link** on any course or part (`LessonHeader.tsx`, `CourseDetailClientView.tsx`, `CoursePartList.tsx`) embeds `?ref=${learner_code}`. Any follower entering via that link and buying that part, that course, or any course triggers the 40% partner commission.
   - **Permanent Browser Cookies & Multi-Year Attribution (1, 2, 3+ Years Later)**: Make user/admin browser auth and referral cookies permanent (`sanctum.php` `'expiration' => null`, non-expiring cookie TTL, `localStorage` backup `knzin_ref_backup`). Lock the referrer's commission rate (`locked_commission_rate_bps` on `users` / referral attribution) so even 1, 2, or 3+ years later—or if the global rate changes—both past ledger commissions and attributed follower purchases preserve their promised rate.
   - **Dual Notifications (In-App + Email)**: Whenever a referred friend or follower purchases 1 or 2 courses, the referrer (normal user, partner, or influencer) receives **1 notification inside the app (`NotificationBell`)** and **1 notification in their signup email inbox** per purchase.
8. **Saved Courses (`localStorage`) + Dedicated Section in My Learning Hub (`/dashboard`)**:
   - Fix the Save/Bookmark icon on courses and parts (`useSavedCourses` hook backed by `localStorage` key `knzin_saved_courses_v1`) and render a dedicated **Saved Courses (`الدورات المحفوظة`)** section inside `/[locale]/dashboard` (`LearnerDashboardView.tsx`) for any user, admin, or influencer.
9. **Simplified Checkout Modal (`media_1793085067604_eec9258c.png`) & Mobile Partner Page Redesign (`media_1793085465315_9a8ccaed.png`)**:
   - In `CheckoutBottomSheet.tsx`, remove the payment method selection box (`<PaymentGatewaySelector />`) so clicking Buy shows only the course/part summary, the explicit legal agreement & statutory disclaimer checkbox (`LegalShieldCheckbox.tsx`), and the **Proceed to Pay (`المتابعة للدفع`)** button.
   - Redesign `/[locale]/affiliate` (`AffiliateDashboardView.tsx`, `AffiliateKpiCards.tsx`, `ReferralLinkCard.tsx`, `AffiliateLedgerTable.tsx`) for mobile screens, featuring the dark Partner 40% card (`🤝 شارك واربح 40% + تذاكر مجانية!`, `دعوة كل 3 أشخاص تمنحك تذكرة مجانية 🎟️ + 40% عمولة مالية فورية من مشترياتهم! (الحد الأدنى للسحب 15$)`, gold balance box `رصيدك الحالي: $XX.XX`, and golden button `💳 طلب سحب الأموال`).
10. **Public Live Moving Belt for Normal Users + Full Admin Control (`media_1793085677830_4ac79640.png` & `media_1793085688131_3c321e01.png`)**:
    - On `/[locale]/draws` (`/raffle`), Admins see the full studio controls (`Start Live Draw ▼`, `Hourly $100`, `Daily $6,000`, `Weekly $30,000`, `Monthly $100,000`, `Tick Audio On`).
    - Normal users see **ONLY the Moving Belt viewport** (masked `#KNZ-••••` dots while idle). When the Admin clicks **Start Live Draw** on any tier, normal users watching live see the ticket serials type out on the cards, the belt spin and stop on the winning ticket, the 3D Winner Card popup, and click **Close (`إغلاق ومشاهدة الجدول`)** to see the updated **Last 10 Winners**.

---

## 2. Target Personas & User Journeys

- **Persona 1 — Learner & Referrer (`Normal User`)**:
  - Browses the reordered main page (`News Belt -> Last 3 Winners -> Draw Tiers -> 5 Courses at a time with More (N) -> Partner 40% Card -> FAQ`), saves favorite courses to `localStorage` (accessible in `/dashboard`), shares any course/part link (`?ref=KNZ-...`) with friends, buys a part or bundle through the 1-step legal disclaimer checkout, watches live ticket draws on `/draws`, and receives both an in-app notification and an email whenever a friend buys a course.
- **Persona 2 — Marketing Influencer (`User with Influencer Permission`)**:
  - Registers like a normal user; once granted Influencer permission by the Admin in `/admin/users`, can open and explore any course and part (inline PDF + Audio/Video without downloading) to evaluate and promote courses to their followers, earning permanent multi-year 40% commissions on every follower purchase.
- **Persona 3 — Platform Administrator (`Admin`)**:
  - Explores any course/part without purchasing, sorts courses (`Up / Down / Top / Bottom`) with free courses automatically pinned at the top, grants Influencer permissions in `/admin/users` by searching username/email/ID, and controls the live programmatic cash draw (`Hourly`, `Daily`, `Weekly`, `Monthly`) broadcasted live to all users on `/draws`.

---

## 3. Functional Requirements (`FR-301` – `FR-315`)

- **FR-301 (P0 — Remove WhatsApp Completely)**:
  - Unmount `FloatingWhatsAppButton` from `SiteFrame.tsx` and remove WhatsApp configuration fields from `frontend/src/app/[locale]/admin/landing/site-shell/page.tsx`.
- **FR-302 (P0 — Main Page Reordering & Partner 40% Card Duplication)**:
  - In `CatalogClientView.tsx` and `ActivityTicker.tsx`:
    - Remove the `"Live"` (`مباشر`) indicator pill from `ActivityTicker.tsx`, keeping the scrolling news belt.
    - Replace the old Hero text banner with: (1) News Belt, (2) `LatestThreeWinnersRow` (sliding Last 3 Winners with avatar, flag, prize `$ USD`), (3) Stacked Draw Tier Bars (`Monthly`, `Weekly`, `Daily`, `Hourly` based on Admin draws with live timers), (4) Courses Catalog (`#catalog`), (5) Dark Partner 40% promotional card duplicated above FAQ, and (6) `FaqAccordion`.
- **FR-303 (P0 — Admin Course Sorting & Free Course Top Pinning)**:
  - Add `Move Up`, `Move Down`, `Move to Top`, `Move to Bottom` sorting controls in `/[locale]/admin/courses/page.tsx` backed by `PATCH /api/v1/admin/courses/{id}/reorder` (or `sort_order` update in `AdminCourseService`).
  - Enforce in `CatalogController::index()`, `CatalogController::landing()`, and `AdminCourseService` that any free course (`bundle_price_cents = 0`) is always ordered at the very top (`CASE WHEN bundle_price_cents = 0 THEN 0 ELSE 1 END ASC, sort_order ASC`).
- **FR-304 (P0 — Courses Pagination `5 at a time` + Dynamic Remaining Count)**:
  - Set `INITIAL_VISIBLE_COURSES = 5` and `COURSES_MORE_STEP = 5` in `CatalogClientView.tsx`.
  - Render the dynamic remaining count beside the `More` button (`عرض المزيد (${remainingCount})` / `Show More (${remainingCount})`) and allow collapsing back to 5 when expanded.
- **FR-305 (P0 — Simplified Course & Part Inline View + Strict No-Download Media)**:
  - Redesign `CourseDetailClientView.tsx` and `CoursePartList.tsx` to match `media_1793083462338_c0ca1d15.jpg`: Course title at top, Golden Full Package offer banner at top, and clean stacked part rows (`الجزء 1: مقدمة ($2 = 1 تذكرة)`).
  - Clicking an unlocked part row opens the Admin's part description (`syllabus_ar`/`syllabus_en`) + inline non-downloadable PDF viewer + inline non-downloadable Audio/Video player directly inside `/courses/[slug]` (and keeps `/courses/[slug]/learn` simplified).
  - Disable `attachment` disposition on `LessonPlaybackController::downloadResource()` and `MediaStreamController::download()`, enforcing `inline` streaming only, `#toolbar=0&navpanes=0`, `controlsList="nodownload"`, and context-menu prevention.
- **FR-306 (P0 — Remove Part Timer `duration_minutes` Full-Stack)**:
  - Drop `duration_minutes` from `course_parts` via database migration (`2026_10_27_000001_drop_duration_minutes_from_course_parts_table.php`) and remove all `duration_minutes` references from `CoursePart.php`, `CoursePartResource.php`, `AdminCourseService.php`, `MediaProtectionService.php`, `CoursePartList.tsx`, `LessonHeader.tsx`, `LessonSidebar.tsx`, `LessonPlayerClientView.tsx`, and `/admin/courses/page.tsx`.
- **FR-307 (P0 — Admin & Influencer Full Course Exploration Permission)**:
  - Update `EntitlementService::hasAccess()` and `EntitlementService::getCourseEntitlements()` so users with `role === 'admin'`, `is_influencer === true`, or active admin capability `'explore_all_courses'` have full read/playback access to all courses and parts without purchasing and without minting raffle tickets.
  - Enhance `/[locale]/admin/users/page.tsx` and `AdminUserController::index()` so the Admin can search users by **username (`display_name`), email, or ID (`id` or `learner_code`)** and toggle **Influencer Status (`صلاحية مؤثر / استكشاف جميع الدورات`)** with 1 click.
- **FR-308 (P0 — Universal Course & Part Share = 40% Affiliation Link)**:
  - Wire `buildReferralShareUrl()` + `shareOrCopyReferralUrl()` into `LessonHeader.tsx`, `CourseDetailClientView.tsx`, and `CoursePartList.tsx` so sharing any course or part appends `?ref=${learner_code}` and attributes any subsequent purchase (that part, that course, or any course) to the sharer for the 40% commission.
- **FR-309 (P0 — Fix Course/Part Favorites in `localStorage` + Dedicated Section in `/dashboard`)**:
  - Create `frontend/src/hooks/useSavedCourses.ts` backed by `localStorage` (`knzin_saved_courses_v1`) with cross-component sync.
  - Wire the Save/Bookmark button in `CourseCard.tsx`, `CourseDetailClientView.tsx`, `CoursePartList.tsx`, and `LessonHeader.tsx`, and render a dedicated **Saved Courses (`الدورات المحفوظة`)** section in `LearnerDashboardView.tsx` (`/[locale]/dashboard`) for all users, admins, and influencers.
- **FR-310 (P0 — Permanent Browser Cookies, Multi-Year Referral Attribution & Commission Rate Lock)**:
  - Set `sanctum.php` `'expiration' => null`, extend frontend auth & referral cookie max-age to 10 years (`315360000` seconds) with `localStorage` self-healing (`knzin_ref_backup`).
  - Add `referred_by_user_id` and `locked_commission_rate_bps` on `users` (via migration) so once a follower clicks an influencer's/user's referral link and signs up (or buys 1, 2, or 3+ years later), the referrer and the promised commission rate (`4000` bps = `40%`) are permanently locked for that follower, and historical ledger entries remain 100% immutable.
- **FR-311 (P0 — Dual Referral Purchase Notifications: In-App + Email & End-to-End Attribution Fix)**:
  - Fix `AuthController.php` (`login`, `verifyOtp`, `googleCallback`, `googleVerifyToken`) to read `$request->header('X-Referral-Code')` fallback, pass `referral_code` in `useAuth.ts`, normalize case in `AffiliateAttributionService::resolveReferralCode()`, and dispatch `AffiliateCommissionEarnedNotification` with guaranteed synchronous `'database'` write + isolated `'mail'` send so buying 1 or 2 courses via a referral link reliably delivers 1 or 2 in-app notifications AND 1 or 2 emails to the referrer's signup email.
- **FR-312 (P0 — Remove Icons from Course Outcomes `LearningOutcomes.tsx`)**:
  - Remove the icon container (`size-7` icon box) from each outcome card in `frontend/src/components/course/LearningOutcomes.tsx`, keeping the outcome text as is.
- **FR-313 (P0 — Simplified Checkout Modal `CheckoutBottomSheet.tsx`)**:
  - Remove `<PaymentGatewaySelector />` from `frontend/src/components/checkout/CheckoutBottomSheet.tsx` so clicking Buy displays only the course/part summary, the explicit legal agreement & statutory disclaimer checkbox (`LegalShieldCheckbox.tsx`), and the `المتابعة للدفع` (`Proceed to Pay`) button.
- **FR-314 (P0 — Partner / Affiliate Page Mobile Redesign & Dark Card `media_1793085465315_9a8ccaed.png`)**:
  - Redesign `AffiliateDashboardView.tsx`, `AffiliateKpiCards.tsx`, `ReferralLinkCard.tsx` (fixing `5` -> `3` signups text), and `AffiliateLedgerTable.tsx` for mobile screens, featuring the dark Partner 40% card with the gold balance box (`رصيدك الحالي: $XX.XX`) and golden withdrawal button (`💳 طلب سحب الأموال`).
- **FR-315 (P0 — Public Live Moving Belt on `/draws` for Normal Users + Full Admin Control)**:
  - Update `AdminMovingBeltStudio.tsx`, `AdminDrawController.php`, and `DrawController.php` so:
    - Admins see the full control header (`Start Live Draw ▼`, `Hourly`, `Daily`, `Weekly`, `Monthly` tabs, `Tick Audio On`).
    - Normal users see **ONLY the Moving Belt viewport** (`#KNZ-••••` masked dots while idle).
    - When the Admin clicks **Start Live Draw**, the backend broadcasts the active spin payload (`live_spin_state` in cache/draw metadata) so normal users polling `/api/v1/draws/live-belt` see the ticket numbers type out live, the belt roll and stop on the winning ticket, the 3D Winner Card popup, and click **Close** to view the updated **Last 10 Winners**.

---

## 4. Formal User Stories with Acceptance Criteria (`Given / When / Then`)

### User Story 1: Reordered Main Page, 5-Course Pagination & Admin Course Sorting (US-1)
- **Given** a visitor opens `/ar` or `/en`,
- **When** the main page renders,
- **Then** there is no WhatsApp button and no `"Live"` badge on the news belt; the page displays in order: **News Belt → Last 3 Winners → Stacked Active Draw Tiers (Monthly, Weekly, Daily, Hourly) → 5 Courses with `عرض المزيد (N)` button (and free courses pinned first) → Partner 40% Dark Card → FAQ**.

### User Story 2: Simplified Inline Course & Part View, No-Download Media, No Part Timer & Saved Courses (US-2)
- **Given** a learner, Influencer, or Admin opens `/[locale]/courses/[slug]`,
- **When** they view the course and click a part row (`الجزء 1`),
- **Then** there are no outcome icons and no part duration timers (`45 دقيقة`); the Golden Full-Package offer appears at the top; clicking the part expands the Admin's part description + inline non-downloadable PDF and Audio/Video players; and clicking the Save icon persists the course/part to `localStorage` and displays it in `/[locale]/dashboard` under **Saved Courses (`الدورات المحفوظة`)**.

### User Story 3: Influencer Permission, Universal Share Affiliation, Permanent Cookies & Dual Notifications (US-3)
- **Given** an Admin searches a user by username, email, or ID in `/[locale]/admin/users` and grants **Influencer Permission**, or any user shares a course/part link (`?ref=KNZ-...`),
- **When** a follower clicks that link (even 1–3+ years later) and purchases 1 or 2 courses through the simplified legal-checkbox Checkout modal,
- **Then** the Influencer/referrer receives their locked 40% commission for each purchase, plus **1 in-app notification** and **1 email notification** per purchase.

### User Story 4: Public Live Moving Belt for Normal Users Under Admin Control (US-4)
- **Given** normal users are watching `/[locale]/draws` while an Admin is on `/[locale]/draws`,
- **When** the Admin selects a draw tier (`Hourly`, `Daily`, `Weekly`, or `Monthly`) and clicks **Start Live Draw**,
- **Then** normal users see only the Moving Belt viewport where `#KNZ-••••` dots reveal real ticket numbers, the belt spins and stops on the winning ticket, the Winner popup appears, and clicking **Close** reveals the Last 10 Winners list.

---

## 5. Explicitly Out of Scope

- Re-introducing WhatsApp buttons or `wa.me` links anywhere in the app.
- Allowing users to download course PDFs, MP3 audio files, or video files outside the in-app viewer.
- Minting raffle tickets for free Admin/Influencer course exploration.

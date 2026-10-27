# Feature Specification: Main Page Reordering, Simplified Course & Part Player, Influencer Permissions, Permanent Affiliate Attribution & Live Draw Belt (`032-landing-course-influencer-affiliate-and-live-draw`)

**Feature ID**: `032-landing-course-influencer-affiliate-and-live-draw`  
**Specification Version**: 1.0.0  
**Created**: 2026-10-27  
**Status**: Approved & Clarified (0 Open Ambiguities)  
**Pre-Coding Blueprint**: [`docs/precode/032-landing-course-influencer-affiliate-and-live-draw/`](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/032-landing-course-influencer-affiliate-and-live-draw/)

---

## 1. Executive Summary

This feature specification formalizes all 15 product, UI/UX, backend, and database requirements across Batches 1, 2, and 3:

1. **Remove WhatsApp Completely**: Remove the floating WhatsApp support widget (`FloatingWhatsAppButton.tsx`) from `SiteFrame.tsx` and remove WhatsApp settings from the Admin Site-Shell CMS.
2. **Main Page (`/[locale]`) Reordering & Partner 40% Card Duplication (`media_1793083145880_9ed11432.jpg`)**:
   - Remove the `"Live"` (`مباشر`) indicator text/badge from the scrolling news belt (`ActivityTicker.tsx`).
   - Replace the old Hero banner with the top-to-bottom sequence:
     1. **Scrolling News Belt** (without the `"Live"` badge)
     2. **Last 3 Winners Row (`LatestThreeWinnersRow.tsx`)** sliding/moving with its existing animation
     3. **Stacked Active Draw Tier Bars** (`Monthly`, `Weekly`, `Daily`, `Hourly` based on Admin draws with live timers)
     4. **Certified Curriculum & Courses (`#catalog`)**
     5. **Duplicated Dark Partner 40% Card (`media_1793085465315_9a8ccaed.png`)** placed directly above the FAQ
     6. **FAQ Accordion (`#faq-section`)**
3. **Admin Course Sorting & Free Course Top Pinning**:
   - Allow the Admin in `/[locale]/admin/courses` to rearrange/sort courses (`Up`, `Down`, `Top`, `Bottom`), just like FAQ arrangement.
   - Pin any **free course** (`bundle_price_cents = 0`) at the very **top** of the courses list automatically.
4. **Courses Pagination (`5 at a time`) + Dynamic Remaining Number on `More` Button**:
   - Render `5` courses at a time (`INITIAL_VISIBLE_COURSES = 5`, `COURSES_MORE_STEP = 5`).
   - Display the dynamic remaining hidden courses count beside the `More` button (`عرض المزيد (5)` / `Show More (5)`) and allow collapsing back to 5.
5. **Simplified Course & Inline Part Player (`media_1793083462338_c0ca1d15.jpg`), No Outcome Icons (`media_1793084945580_145b87bb.png`), No Part Timer (`media_1793084169937_69be3812.png`) & Strict No-Download Media**:
   - Simplify `/[locale]/courses/[slug]` to display the Course Title, the Golden Full-Package Offer at the top (`العرض الذهبي: اشتر الباقة الكاملة بـ $10 فقط واحصل على 12 تذكرة`), and clean stacked Part rows (`الجزء 1: العنوان ($2 = 1 تذكرة)`).
   - Clicking an unlocked part row opens the Admin's part description + inline non-downloadable PDF viewer + inline non-downloadable Audio/Video player directly inside `/courses/[slug]` (and keeps `/courses/[slug]/learn` simplified).
   - Prohibit downloading PDFs, MP3 audio clips, or videos by any means (`inline` stream only, `#toolbar=0&navpanes=0`, `controlsList="nodownload"`).
   - Remove the part duration timer (`45 دقيقة` / `duration_minutes`) completely from Frontend, Backend, and Database, leaving only the Part number and Ticket badge.
   - Remove the 4 icons next to the course outcomes in `LearningOutcomes.tsx`, keeping the text as is.
6. **Admin & Influencer Full Course Exploration Permission**:
   - Grant Admins (`role === 'admin'`) automatic permission to explore/enter any course and part without buying it.
   - Allow normal users to sign up normally and allow the Admin in `/[locale]/admin/users` (**Users & Permissions**) to search by **username (`display_name`), email, or ID (`id` / `learner_code`)** and grant **Influencer Permission (`is_influencer` / `explore_all_courses`)** so the influencer can explore/enter any course and part for free (without minting raffle tickets).
7. **Universal Course/Part Share = 40% Affiliation + Permanent Cookies & Multi-Year Rate Lock + Dual Notifications (In-App + Email)**:
   - Clicking **Copy / Share Link** on any course or part generates an affiliate link (`?ref=${learner_code}`). Any follower entering via that link and purchasing that part, that course, or any course triggers the 40% partner commission.
   - Make browser auth and referral cookies permanent (`sanctum.php` `'expiration' => null`, 10-year cookie + `localStorage` backup) and lock the referrer's commission rate (`locked_commission_rate_bps`) so even 1, 2, or 3+ years later—or if the global commission rate changes—both past ledger commissions and attributed follower purchases retain their promised commission rate.
   - Whenever a friend or follower purchases 1 or 2 courses via a user's or partner's referral link, send **2 notifications per purchase**: **1 inside the app (`NotificationBell`)** and **1 outside in the referrer's signup email inbox**.
8. **Saved Courses (`localStorage`) + Dedicated Section in My Learning Hub (`/dashboard`)**:
   - Fix the Save/Bookmark button on courses and parts using `localStorage` (`knzin_saved_courses_v1`) and render a dedicated **Saved Courses (`الدورات المحفوظة`)** section in `/[locale]/dashboard` for any user, admin, or influencer.
9. **Simplified Checkout Modal (`media_1793085067604_eec9258c.png`) & Mobile Partner Page Redesign (`media_1793085465315_9a8ccaed.png`)**:
   - Remove the payment method selection box from `CheckoutBottomSheet.tsx` so clicking Buy shows only the course/part summary, the explicit legal disclaimer checkbox (`LegalShieldCheckbox.tsx`), and `المتابعة للدفع` (`Proceed to Pay`).
   - Redesign `/[locale]/affiliate` for mobile screens featuring the dark Partner 40% card (`🤝 شارك واربح 40% + تذاكر مجانية!`, `دعوة كل 3 أشخاص تمنحك تذكرة مجانية 🎟️ + 40% عمولة مالية فورية من مشترياتهم! (الحد الأدنى للسحب 15$)`, gold balance box `رصيدك الحالي: $XX.XX`, and golden button `💳 طلب سحب الأموال`).
10. **Public Live Moving Belt on `/draws` for Normal Users + Full Admin Control (`media_1793085677830_4ac79640.png` & `media_1793085688131_3c321e01.png`)**:
    - Admins on `/[locale]/draws` see the full studio controls (`Start Live Draw ▼`, `Hourly`, `Daily`, `Weekly`, `Monthly` tabs, `Tick Audio On`).
    - Normal users see **only the Moving Belt viewport** (`#KNZ-••••` masked dots while idle). When the Admin starts a live draw on any tier, normal users see the ticket numbers type out live, the belt spin and stop on the winning ticket, the 3D Winner Card popup, and click **Close** to see the Last 10 Winners list.

---

## 2. User Stories & Acceptance Criteria (`Given / When / Then`)

### User Story 1: Reordered Main Page, 5-Course Pagination, Admin Course Sorting & Free Course Pinning (US-1 — Priority: P0)
- **Given** a visitor opens `/ar` or `/en`,
- **When** the main landing page renders,
- **Then** the floating WhatsApp button is gone, the `"Live"` badge on the news belt is removed, and the page renders in order: **News Belt → Last 3 Winners → Stacked Active Draw Tiers (Monthly, Weekly, Daily, Hourly) → 5 Courses (with free courses pinned first and `عرض المزيد (N)` showing the remaining hidden count) → Partner 40% Dark Card → FAQ**.

### User Story 2: Simplified Course & Inline Part View, No-Download Media, No Part Timer & Saved Courses in `/dashboard` (US-2 — Priority: P0)
- **Given** a learner, Influencer, or Admin opens `/[locale]/courses/[slug]`,
- **When** they inspect the course and click an accessible part row (`الجزء 1`),
- **Then** outcome icons and part duration timers (`45 دقيقة`) are completely removed, the Golden Full-Package banner appears at the top, the Admin's part description + inline non-downloadable PDF and Audio/Video players expand directly on the page, and clicking Save persists the course to `localStorage` and displays it under **Saved Courses (`الدورات المحفوظة`)** in `/[locale]/dashboard`.

### User Story 3: Influencer Permission, Universal Share Affiliation, Permanent Multi-Year Cookies & Dual Notifications (US-3 — Priority: P0)
- **Given** an Admin searches a user by username, email, or ID in `/[locale]/admin/users` and grants **Influencer Permission**, or any user shares a course/part link (`?ref=KNZ-...`),
- **When** a follower clicks that link (even 1–3+ years later) and buys 1 or 2 courses through the simplified legal-checkbox Checkout modal,
- **Then** the referrer receives their locked 40% commission for each purchase, plus **1 in-app notification** and **1 email notification** per purchase.

### User Story 4: Public Live Moving Belt for Normal Users Under Admin Control (US-4 — Priority: P0)
- **Given** normal users are on `/[locale]/draws` while an Admin starts a live draw (`Hourly`, `Daily`, `Weekly`, or `Monthly`),
- **When** the Admin clicks **Start Live Draw**,
- **Then** normal users see only the Moving Belt viewport where `#KNZ-••••` dots reveal real ticket numbers, the belt spins and stops on the winning ticket, the Winner popup appears, and clicking **Close** shows the updated Last 10 Winners list.

---

## 3. Functional Requirements (`FR-301` – `FR-315`)

- **FR-301**: Unmount `FloatingWhatsAppButton` from `SiteFrame.tsx` and remove WhatsApp settings from `/admin/landing/site-shell/page.tsx`.
- **FR-302**: Remove the `"Live"` (`مباشر`) badge from `ActivityTicker.tsx`, replace the old Hero banner on `/[locale]` with `LatestThreeWinnersRow` $\rightarrow$ Stacked Active Draw Tier Bars $\rightarrow$ `#catalog`, and duplicate the Dark Partner 40% card above `FaqAccordion`.
- **FR-303**: Add `Up`, `Down`, `Top`, `Bottom` course sorting in `/admin/courses` (`PATCH /api/v1/admin/courses/{id}/reorder`) and pin free courses (`bundle_price_cents = 0`) at the top of all course queries.
- **FR-304**: Render `5` courses at a time (`INITIAL_VISIBLE_COURSES = 5`, `COURSES_MORE_STEP = 5`) in `CatalogClientView.tsx` with the dynamic remaining count beside `More` (`عرض المزيد (N)`).
- **FR-305**: Simplify `CourseDetailClientView.tsx` & `CoursePartList.tsx` to show Course Title, Golden Full-Package Offer at top, and Part rows that expand the Admin's part description + inline non-downloadable PDF/Audio/Video directly on `/courses/[slug]` (and `/courses/[slug]/learn`), enforcing `Content-Disposition: inline` on all media endpoints.
- **FR-306**: Drop `duration_minutes` from `course_parts` via migration and remove all part timer references across Backend and Frontend, keeping only Part Number and Ticket badge.
- **FR-307**: Grant Admins (`role === 'admin'`) and Influencers (`is_influencer === true` / `explore_all_courses`) full course/part playback access in `EntitlementService`, and add username/email/ID search + Influencer permission toggle in `/[locale]/admin/users`.
- **FR-308**: Ensure all course and part Share buttons (`LessonHeader.tsx`, `CourseDetailClientView.tsx`, `CoursePartList.tsx`) generate `?ref=${learner_code}` affiliate links attributing any purchased part or course for the 40% commission.
- **FR-309**: Persist saved courses/parts in `localStorage` (`useSavedCourses.ts`) and render a dedicated **Saved Courses (`الدورات المحفوظة`)** section in `/[locale]/dashboard` (`LearnerDashboardView.tsx`).
- **FR-310**: Make browser auth and referral cookies permanent (`sanctum.php` `'expiration' => null`, 10-year cookies + `localStorage` backup) and lock `referred_by_user_id` + `locked_commission_rate_bps` on `users` so multi-year referrals and past commissions retain their promised rate even if the global rate changes.
- **FR-311**: Fix `X-Referral-Code` fallback in `AuthController.php`, pass `referral_code` in `useAuth.ts`, normalize case in `AffiliateAttributionService.php`, and dispatch `AffiliateCommissionEarnedNotification` with synchronous `'database'` + isolated `'mail'` delivery so every referral purchase triggers 1 in-app notification + 1 email notification.
- **FR-312**: Remove the 4 outcome icon boxes from `frontend/src/components/course/LearningOutcomes.tsx`, keeping the text as is.
- **FR-313**: Remove `<PaymentGatewaySelector />` from `frontend/src/components/checkout/CheckoutBottomSheet.tsx` so clicking Buy shows only the summary, `LegalShieldCheckbox`, and `Proceed to Pay`.
- **FR-314**: Redesign `/[locale]/affiliate` (`AffiliateDashboardView.tsx`, `AffiliateKpiCards.tsx`, `ReferralLinkCard.tsx`, `AffiliateLedgerTable.tsx`) for mobile screens featuring the dark Partner 40% card (`media_1793085465315_9a8ccaed.png`).
- **FR-315**: Render only the Moving Belt viewport (`#KNZ-••••` idle dots) for normal users on `/[locale]/draws` and synchronize it with `GET /api/v1/draws/live-belt` so normal users see live ticket numbers, belt spin, winner popup, and Last 10 Winners whenever the Admin clicks `Start Live Draw`.

---

## 4. Success Criteria (`SC-301` – `SC-306`)

- **SC-301**: Zero WhatsApp components, zero `"Live"` badge on the news belt, zero outcome icons in `LearningOutcomes.tsx`, zero `duration_minutes` columns/labels on `course_parts`, and zero `<PaymentGatewaySelector />` in `CheckoutBottomSheet.tsx`.
- **SC-302**: Free courses (`bundle_price_cents = 0`) always appear at index `0` of `/api/v1/courses`, and `CatalogClientView.tsx` renders `5` courses initially with `عرض المزيد (N)` showing the exact remaining count.
- **SC-303**: Admins and Influencers (`is_influencer = true`) can open and play any course part (`GET /api/v1/courses/{slug}/parts/{partId}/playback` returns `200 OK`) without purchasing and without minting raffle tickets.
- **SC-304**: Purchasing 2 courses via a friend's or influencer's `?ref=` link creates 2 immutable `sales_commission` ledger entries at the locked rate (`40%`), 2 in-app notifications in `notifications`, and 2 email dispatches to the referrer's signup email.
- **SC-305**: When an Admin triggers `Start Live Draw` on `/draws`, `GET /api/v1/draws/live-belt` returns the active spin state so normal users watching `/draws` see the live ticket serials, belt spin, winner popup, and Last 10 Winners.
- **SC-306**: All automated backend PHPUnit tests, TypeScript checks (`npx tsc --noEmit`), and frontend invariant tests pass (`0` errors).

# 02 — Technical Requirements Document (TRD): Main Page Reordering, Simplified Course & Part Player, Influencer Permissions, Permanent Affiliate Attribution & Live Draw Belt (`032-landing-course-influencer-affiliate-and-live-draw`)

## 1. System Topology & Rendering Strategy

- **Frontend Architecture (Next.js 16 App Router + React 19 + TypeScript)**:
  - **Shell & Global Layout (`SiteFrame.tsx`, `ActivityTicker.tsx`)**:
    - Unmounts `FloatingWhatsAppButton` from `SiteFrame.tsx`.
    - Removes the `"Live"` (`مباشر`) badge box from `ActivityTicker.tsx`, leaving the scrolling news marquee.
  - **Main Landing Page (`CatalogClientView.tsx`, `LatestThreeWinnersRow.tsx`)**:
    - Replaces the old Hero text banner with the reordered top-to-bottom stack:
      1. `ActivityTicker` (rendered via `SiteFrame`)
      2. `LatestThreeWinnersRow` (sliding Last 3 Winners with avatar, country flag, and `$ USD` prize)
      3. Stacked Draw Tier Bars (`Monthly`, `Weekly`, `Daily`, `Hourly` from `activeDraws` with live countdown timers matching `media_1793083145880_9ed11432.jpg`)
      4. Courses Catalog (`#catalog`) with `INITIAL_VISIBLE_COURSES = 5`, `COURSES_MORE_STEP = 5`, and dynamic remaining counter on the `More` button (`عرض المزيد (${remainingCount})`)
      5. Duplicated Dark Partner 40% Card (`PartnerPromoDarkCard`) directly above the FAQ
      6. `FaqAccordion` (`#faq-section`)
  - **Simplified Course & Inline Part Player (`CourseDetailClientView.tsx`, `CoursePartList.tsx`, `LearningOutcomes.tsx`, `LessonPlayerClientView.tsx`, `LessonHeader.tsx`)**:
    - Removes the 4 outcome icon boxes in `LearningOutcomes.tsx`.
    - Removes `duration_minutes` (`45 دقيقة`) from all course/part/lesson components.
    - Simplifies `/[locale]/courses/[slug]` to show the Course Title, the Golden Full-Package Offer banner at the top, and clean stacked part rows (`الجزء 1: العنوان ($2 = 1 تذكرة)`).
    - Clicking an entitled part row (or any part when logged in as Admin or Influencer) expands an inline stage inside `CourseDetailClientView.tsx` / `CoursePartList.tsx` that fetches `GET /api/v1/courses/{slug}/parts/{partId}/playback` and renders the Admin's part description (`syllabus`) + non-downloadable inline PDF (`LessonPdfStage` / `LessonAudioPdfStage`) + non-downloadable inline Audio/Video (`LessonVideoPlayer`).
  - **Saved Courses (`useSavedCourses.ts` & `LearnerDashboardView.tsx`)**:
    - Stores saved courses/parts in `localStorage` (`knzin_saved_courses_v1`), syncs across tabs/components via a custom window event (`knzin-saved-courses-changed`), wires the Save button on `CourseCard`, `CourseDetailClientView`, `CoursePartList`, and `LessonHeader`, and renders a dedicated **Saved Courses (`الدورات المحفوظة`)** section in `/[locale]/dashboard`.
  - **Simplified Checkout Modal (`CheckoutBottomSheet.tsx`)**:
    - Removes `<PaymentGatewaySelector />` so the user sees only the item summary, the explicit `LegalShieldCheckbox` agreement, and the `المتابعة للدفع` (`Proceed to Pay`) button.
  - **Mobile-First Partner Page (`AffiliateDashboardView.tsx`, `AffiliateKpiCards.tsx`, `ReferralLinkCard.tsx`, `AffiliateLedgerTable.tsx`)**:
    - Integrates the dark Partner 40% card (`media_1793085465315_9a8ccaed.png`) with the gold balance box (`رصيدك الحالي: $XX.XX`) and golden `💳 طلب سحب الأموال` button opening `PayoutRequestModal`, and optimizes the layout for mobile viewports.
  - **Public Live Moving Belt (`AdminMovingBeltStudio.tsx`)**:
    - Renders the full studio controls for Admins (`isAdmin === true`) and renders **only the Moving Belt viewport** (`#KNZ-••••` masked dots when idle) for normal users.
    - Polls `GET /api/v1/draws/live-belt` (every 2.5s while on `/draws`) so when the Admin triggers `Start Live Draw` on `Hourly`, `Daily`, `Weekly`, or `Monthly`, normal users' belts automatically receive the active spin broadcast, type out the ticket numbers, roll the belt to the winning ticket, display the 3D Winner Card popup, and refresh the Last 10 Winners list on Close.

---

## 2. Tech Stack Matrix

| Layer | Technology | Role in Feature `032` |
| :--- | :--- | :--- |
| **Frontend Framework** | Next.js 16 (App Router) + React 19 + TypeScript | Landing page, Course/Part inline player, Checkout modal, Affiliate mobile view, Live Draw belt |
| **Styling & Tokens** | Tailwind CSS v4 + `MASTER.md` Obsidian/Gold Tokens | 60-30-10 surface hierarchy, Dark Partner 40% card, 100% CSS Logical Properties |
| **State & Persistence** | TanStack React Query v5 + `localStorage` + Permanent Cookies | `useSavedCourses` (`localStorage`), `referral-cookie.ts` (10-year cookie + `localStorage` backup) |
| **Backend Framework** | Laravel 12 (PHP 8.3/8.4) | `CatalogController`, `AdminCourseController`, `EntitlementService`, `AffiliateAttributionService`, `AffiliateCommissionService`, `AdminDrawController`, `DrawController` |
| **Database** | MySQL 8 / MariaDB 10.11 / SQLite (Test) via Eloquent ORM | Migration dropping `duration_minutes` on `course_parts`; migration adding `is_influencer`, `referred_by_user_id`, `locked_commission_rate_bps` on `users` |
| **Notifications & Auth** | Laravel Sanctum (Non-Expiring) + Database & Mail Channels | Permanent auth sessions (`expiration => null`), synchronous in-app notification + resilient email notification |

---

## 3. Third-Party APIs & External Dependencies

- **Stripe Checkout (`StripeService`)**: Single default payment method in `CheckoutBottomSheet.tsx` (`selectedGateway = 'stripe'`).
- **Outbound Email (`Resend` / `SMTP`)**: Used by `AffiliateCommissionEarnedNotification` to deliver external referral purchase emails to the referrer's signup email address, isolated inside a `try/catch` so SMTP latency never blocks the in-app database notification.

---

## 4. Security Boundary Invariants

1. **Strict No-Download Media Enforcement**:
   - `LessonPlaybackController::downloadResource()` and `MediaStreamController::download()` never return `Content-Disposition: attachment` for learner resources; all PDF, MP3, and video streams enforce `Content-Disposition: inline` and `X-Content-Type-Options: nosniff`.
   - Frontend PDF viewers (`LessonPdfStage`, `LessonAudioPdfStage`) load documents into an `iframe` with `#toolbar=0&navpanes=0&scrollbar=1` and block right-click context menus (`onContextMenu={(e) => e.preventDefault()}`). Audio and video elements enforce `controlsList="nodownload noplaybackrate"` and `disablePictureInPicture`.
2. **Admin & Influencer Exploration Without Ticket Minting**:
   - `EntitlementService::hasAccess()` grants read/playback access when `$user->role === 'admin'`, `$user->is_influencer === true`, or `$user->hasAdminCapability('explore_all_courses')`.
   - This read-only exploration never creates `orders` or `tickets` rows, ensuring raffle pool integrity.
3. **Permanent Referral Attribution & Anti-Self-Referral Guard**:
   - `AffiliateAttributionService` prevents self-referral (`referrer->id === buyer->id`), persists `referred_by_user_id` and `locked_commission_rate_bps` on the referred user's record, and writes append-only `affiliate_ledger_entries` rows (`ImmutableLedgerException` on mutation).
4. **Live Draw Admin-Only Trigger Guard**:
   - Only authenticated Admins (`admin` middleware + `execute_draw` / `role === 'admin'`) can trigger `POST /api/v1/admin/draws/live-belt/start` or `executeSpin`; normal users have read-only access to `GET /api/v1/draws/live-belt` to watch the live belt spin.

---

## 5. Performance Budgets

- **LCP (Largest Contentful Paint)**: $\le 2.5\text{s}$ on `/[locale]` (rendering 5 initial courses instead of 20 reduces initial DOM nodes by 75%).
- **INP (Interaction to Next Paint)**: $\le 200\text{ms}$ on `More (N)` course pagination, inline part expansion, and `localStorage` course saving.
- **CLS (Cumulative Layout Shift)**: $\le 0.1$ across the main page winners row, draw tier bars, and live moving belt viewport.

# Technical Requirements Document (TRD): 018-draw-tracks-and-marketing-ui

## 1. System Architecture & Topology
- **Rendering Architecture**: Next.js 16 App Router (`frontend/src/app/[locale]`) with Server Components for route shells and Client Components (`CatalogClientView.tsx`, `DrawsArena.tsx`, `AffiliateDashboardView.tsx`, `profile/page.tsx`, `admin/page.tsx`, `admin/payouts/page.tsx`, `admin/affiliates/page.tsx`, `WinnerMetadataForm.tsx`, `HeaderHUD.tsx`) for live countdowns, 3-track pointer animations, financial analytics, and manual payout zeroing.
- **State Management**: Custom React hooks (`useActiveDraws`, `useConcludedDraws`, `useLearnerTickets`, `usePublicLandingCms`, `useAdminDrawDetail`, `useAdminSettings`, `useAdminPayouts`, `useAdminAffiliates`, `useAuth`) communicating with the Laravel 11 REST API.
- **API Convention**: RESTful JSON API (`/api/v1/*` and `/api/v1/admin/*`) returning standardized `{ status, data, error }` envelopes.
- **Execution Runtime**: Node.js 22+ (Frontend on `http://localhost:3000`) and PHP 8.3+ / Laravel 11 (Backend on `http://127.0.0.1:8001`) connected to MySQL `knzin_db` (`127.0.0.1:3306`).

---

## 2. Technology Stack Selection & Rationale

| Layer | Selected Technology | Version | Rationale & Trade-offs |
| :--- | :--- | :--- | :--- |
| **Frontend** | Next.js App Router + React + `next-intl` | `16.x` / `19.x` | Bilingual routing (`/ar`, `/en`), instant client transitions, and deterministic SSR/CSR hydration. |
| **Styling** | Tailwind CSS v4 | `4.x` | CSS variables, RTL/LTR logical properties (`ms-*`, `me-*`, `ps-*`, `pe-*`), and hardware-accelerated pointer transitions. |
| **Backend / API** | Laravel 11 REST API | `11.x` | Brownfield controllers (`DrawController`, `AdminDrawController`, `AdminDrawWinnerController`, `AdminSettingsController`, `AdminPayoutController`, `AdminAffiliateController`) and `DrawLifecycleService`. |
| **Database** | MySQL / MariaDB (`knzin_db`) | `8.0+` / `10.6+` | ACID transactions (`DB::transaction` + `lockForUpdate()`) for draw winner upsert, manual balance zeroing, and `platform_settings` CMS persistence. |
| **ORM / Query** | Laravel Eloquent | `11.x` | Type-safe models (`Draw`, `DrawWinner`, `Prize`, `Ticket`, `Order`, `OrderItem`, `AffiliatePayout`, `AffiliateLedgerEntry`, `PlatformSetting`). |
| **Authentication** | Laravel Sanctum | `4.x` | Bearer token / session authentication with `admin.principal` and capability middleware guards. |

---

## 3. Verified Codebase Integration & Architectural Solutions

1. **Course Ticket Allocation Audit (`12` Tickets per Full 6-Part Bundle vs `1` Ticket per Part)**:
   - Update `CourseCatalogSeeder.php` and active rows in `courses` (`knzin_db`) so `bundle_promotional_tickets = 12` (for buying all `6` parts at once at `$10.00`) and `part_promotional_tickets = 1` (for buying `1` part at `$2.00`), while keeping both fields editable by the Admin in `/[locale]/admin/courses`.
2. **3-Track Draw Arena + Inline "Last 10 Winners (`آخر 10 فائزين`)"**:
   - `DrawController::concluded()` returns the latest `10` concluded draws with winner records (`limit(10)`).
   - `DrawsArena.tsx` renders the 3-Track Programmatic Draw Visualizer (`🔵` Daily `500+`, `🟢` Weekly U-Track `4,000+`, `🟡` Monthly Gold U-Track `120,000`) at the top and displays the **Last 10 Winners (`آخر 10 فائزين`)** directly underneath on the same page so visitors never have to switch tabs to see recent winners.
3. **Admin Financial & Distributed Commission Analytics with Period Filtration (`7d` / `15d` / `30d` / `Month`) + Live Daily Breakdown**:
   - Extend `AdminSettingsController::show(Request $request)` (`GET /api/v1/admin/settings?period=7d|15d|30d|this_month|last_month|month|all&month=YYYY-MM`) to return a live `financial_analytics` payload filtered by the selected time window:
     - `period_meta`: `{ period, month, start_date, end_date, available_months }`
     - `gross_course_sales_cents`: Total paid course & part order revenue in the selected window.
     - `bundle_sales_cents` (`12`-ticket full course bundles) vs `part_sales_cents` (`1`-ticket individual parts) + `total_course_tickets_issued`.
     - `promoter_commission_40_cents`: Total `40%` commission distributed to promoters (`مجموع النسب اللي اتوزعت للمروجين — النفقات`) in the selected window, plus `promoter_paid_cents` (`مدفوع ومصفر`), `promoter_unpaid_cents` (`متاح للسحب`), and `benefited_promoters_count` (`عدد المروجين المستفيدين`).
     - `platform_net_profit_cents`: Real net profit (`100%` of direct unreferred sales + `60%` of promoter-referred sales).
     - `daily_series`: Day-by-day array (`[{ date: 'YYYY-MM-DD', gross_sales_cents, promoter_commission_40_cents, platform_net_profit_cents, orders_count }]`) inside the selected week/15-day/30-day/month filter so the Admin sees both the period total and how the numbers change daily (`التغير اليومي`).
     - `winners_breakdown`:
       - `triggered_count` & `triggered_valuation_cents` (`draw_winners.selection_mode = 'targeted'`)
       - `auto_random_count` & `auto_random_valuation_cents` (`draw_winners.selection_mode = 'random_real'`)
       - `last_10_winners`: Each of the last 10 winners enriched with `selection_mode` (`targeted` vs `random_real`) and the ticket/course revenue generated.
   - Render this **Financial & Ticket Revenue Command Center** with its period filter bar (`7 أيام`, `15 يوم`, `30 يوم`, `هذا الشهر`, `الشهر السابق`, `اختيار الشهر`, `الكل`) and live daily breakdown directly at the top of `/[locale]/admin/page.tsx`.
4. **Manual Contact / Western Union Payouts & 1-Click Balance Zeroing**:
   - **Promoter Request (`PayoutRequestModal.tsx`)**: Simplifies the withdrawal request to **Manual Transfer (`ويسترن يونيون / تواصل يدوي من الإدارة`)** where the promoter enters their Full Legal Name, WhatsApp/Phone Number, and City/Transfer Note.
   - **Optional Receipt & Reference on Settle (`SettlePayoutRequest.php` & `PayoutSettleDialog.tsx`)**: Makes `receipt` file upload and `reference_number` optional (defaulting reference to `'MANUAL-TRANSFER-' . now()->format('YmdHis')` when omitted) so the Admin can confirm manual payment and zero the balance with 1 click.
   - **Direct 1-Click Balance Zeroing on Affiliates Table (`POST /api/v1/admin/affiliates/{userId}/zero-balance`)**: Allows the Admin on `/[locale]/admin/affiliates` to zero out a promoter's available balance in 1 click after transferring their money manually (creating a settled `AffiliatePayout` + negative `payout_debit` ledger entry atomically).
5. **3-Layer Persistent Referral Cookie & Delayed-Purchase Attribution (`ضمان نسبة المروج 40% عند الشراء اللاحق`)**:
   - **Layer 1 — Automatic Global URL Capture + Dual Storage (`SiteFrame.tsx` & `referral-cookie.ts`)**: Invoke `captureReferralFromUrl()` automatically inside `SiteFrame.tsx` on every public route entry (`?ref=CODE` or `?referral=CODE`), saving the referral code in **both** a 90-day first-party browser cookie (`knzin_ref`, `max-age=7776000; path=/; SameSite=Lax`) **and** `localStorage` (`knzin_ref_backup`). `getReferralData()` reads the cookie first and falls back to `localStorage`.
   - **Layer 2 — Account-Level Referrer Binding on Signup OR Login (`AuthController.php`, `OtpAuthService.php`, `GoogleAuthService.php`)**: If a user registers or logs in while carrying a referral code (`referral_code` payload or `knzin_ref` cookie) and `users.referred_by_user_id` is `NULL`, persist `referred_by_user_id` permanently on the `users` row (blocking self-referral).
   - **Layer 3 — Checkout 3-Layer Fallback (`OrderService.php`)**: During `OrderService::createOrder()`, if `$data['referral_code']` is empty, automatically fall back to `request()->cookie('knzin_ref')` and then to `$user->referred_by_user_id` (`User::find($user->referred_by_user_id)?->learner_code`). If a valid referrer is resolved and `$user->referred_by_user_id` was not yet set, backfill `$user->referred_by_user_id` as well so every subsequent purchase by that referred buyer also credits the promoter's `40%` share.

---

## 4. Third-Party Integrations & External Services
- **Auth Provider**: Laravel Sanctum + Google OAuth redirect (`/api/v1/auth/google/redirect`).
- **Transactional Email**: Deferred to separate feature `019-email-automation-and-broadcasts`.
- **Object / File Storage**: Local & public storage for course thumbnails and optional payout receipts.
- **Payments / Billing**: `$10.00` full course (`12` tickets) / `$2.00` part (`1` ticket) checkout with `40%` promoter / `60%` platform split and manual off-platform promoter payout settlement (Western Union / manual contact).

---

## 5. Security Architecture & Boundary Invariants
- **Authentication Derivation**: Never trust client-provided `user_id` on learner/affiliate endpoints; always derive identity from `$request->user()` server-side via `auth:sanctum`.
- **Authorization & Anti-IDOR**: Admin draw winner trigger (`PATCH /api/v1/admin/draws/{drawId}/winner`), financial analytics (`GET /api/v1/admin/settings`), and manual balance zeroing (`POST /api/v1/admin/affiliates/{userId}/zero-balance`) are strictly guarded by `auth:sanctum`, `admin.principal`, and capability middleware, with every mutation recorded via `AdminAuditWriter`.
- **Input Sanitization & Validation**: Validated via Laravel FormRequests (`UpdateWinnerMetadataRequest`, `SettlePayoutRequest`).
- **Network Security**: Public endpoints (`GET /api/v1/draws/active`, `GET /api/v1/draws/concluded`) never expose `selection_mode` (`targeted` vs `random_real`), internal `admin_reserve` flags, or financial revenue metrics; those fields are strictly restricted to authenticated `/api/v1/admin/*` responses.

---

## 6. Performance Budgets & Core Web Vitals
- **Largest Contentful Paint (LCP)**: `<= 2.5s` across `/[locale]`, `/[locale]/draws`, `/[locale]/affiliate`, and `/[locale]/profile`.
- **Interaction to Next Paint (INP)**: `<= 200ms` (`60fps` pointer movement using windowed track slots).
- **Cumulative Layout Shift (CLS)**: `<= 0.1`.
- **Bundle Budget**: Zero new third-party dependencies added.

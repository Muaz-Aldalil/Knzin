# Feature Specification: 3-Track Programmatic Draw System, Marketing Hero & Financial Command Center (`018-draw-tracks-and-marketing-ui`)

**Feature Branch**: `018-draw-tracks-and-marketing-ui`  
**Created**: 2026-10-15  
**Status**: Approved Specification (Gate 2 — Awaiting Owner Review Before Code Execution)  
**Pre-Code Blueprint**: [docs/precode/018-draw-tracks-and-marketing-ui/](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/018-draw-tracks-and-marketing-ui/)

---

## 1. Summary & Product Intent

Deliver the complete KNZiN Marketing Hero, 10-Minute Pre-Draw Interactive Alert, 3-Track In-Platform Programmatic Draw System (`🔵` Daily Straight Track, `🟢` Weekly U-Track, `🟡` Monthly Gold U-Track) with inline **Last 10 Winners (`آخر 10 فائزين`)**, `12`-Ticket Full Course Bundle Audit (`1` ticket per part × `6` parts vs `12` tickets when buying all `6` parts at once), **3-Layer Persistent Referral Cookie Attribution (`ضمان نسبة المروج 40% عند الشراء اللاحق`)**, **Time-Filtered Admin Financial & Distributed Commission Analytics (`7d / 15d / 30d / Month` + Live Daily Breakdown)**, and **Manual Western Union Payouts with 1-Click Balance Zeroing (`تصفير الرصيد يدوياً`)**.

### Core Product & Business Invariants
1. **Official KNZiN Hook & Legacy Test Data Purge**:
   - Overwrite all legacy test strings (`"اربح سيارة أحلامك"`, `"في العراق"`, `"15 تذكرة"`, `"25% عمولة"`, `"50$"`) in `platform_settings` (`landing.*`) and `LandingCmsService.php` with the official KNZiN Hook:
     - **Primary**: `«كنزين : حيث تلتقي خبرة المستشارين الاقتصاديين بفرصة الفوز لتمويل مشروعك الشخصي»`
     - **Supporting**: `«نحن نؤمن بأن الشباب يحتاجون إلى المهارة ورأس المال معاً. لذلك في كنزين، نمنحك التدريب التطبيقي وندعمك بفرصة ربح تمويل مالي حقيقي لتبدأ رحلتك الخاصة»`
   - Enforce 100% USD (`$`) pricing and zero country names across all public and admin screens (including removing the 3 remaining `currencyIqd` occurrences in `HeaderHUD.tsx`).
2. **Course Ticket Allocation Audit (`12` Tickets for Full 6-Part Course vs `1` Ticket per Part)**:
   - Every course consists of **`6` parts**.
   - Buying **`1` part at a time (`$2.00`)** grants **`1` ticket** (`part_promotional_tickets = 1`).
   - Buying the **Full Course Bundle (`6` parts at once, `$10.00`)** grants **`12` tickets** (`bundle_promotional_tickets = 12`, replacing the old `15` default), while keeping both fields editable by the Admin in `/[locale]/admin/courses`.
3. **10-Minute Pre-Draw Interactive Pulse & Watch Live Draws CTA**:
   - When any active draw is within `<= 10` minutes (`600` seconds) of its scheduled execution time (or in preview mode), the Hero stage activates a visual pulse and displays a prominent **`[ مشاهدة السحوبات المباشرة ]`** (`Watch Live Draws`) button routing directly to `/[locale]/draws`.
4. **3-Track Programmatic Draw Arena + Inline "Last 10 Winners (`آخر 10 فائزين`)"**:
   - Replace external YouTube broadcast links with the in-platform **3-Track Programmatic Draw System** matching the client's reference diagram (`media_1792085202749_ff9099e2.png`):
     - **🔵 Daily Draw (`$6,000` — Blue Straight Track)**: Straight horizontal ticket ribbon (`500+` display pool) with a moving blue pointer arrow (`▼`).
     - **🟢 Weekly Draw (`$30,000` — Green U-Shaped Track)**: Curved U-shaped ticket ribbon (`4,000+` display pool) with a moving green pointer arrow (`▼`).
     - **🟡 Monthly Grand Draw (`$100,000` — Gold U-Shaped Track)**: Extended golden U-shaped ticket ribbon (`120,000` display pool) with a moving golden pointer arrow (`▼`).
   - Injects the authenticated learner's real ticket serial (`#KNZ-...`) onto the track, animates the pointer arrow (`▼`) to stop on `winning_ticket_serial`, displays the **Programmatic Selection Transparency Box (`آلية الاختيار البرمجي`)**, and renders the **Last 10 Winners (`آخر 10 فائزين`)** section directly below the tracks on `/[locale]/draws`.
5. **Admin Target Ticket Trigger, `5,000` Admin Reserve Pool & Unlimited Re-Selection**:
   - Seeds `5,000` Admin Reserve Tickets (`#KNZ-ADM-0001`..`#KNZ-ADM-5000`, `source_type = 'admin_reserve'`).
   - Any ticket (`admin_reserve` or learner ticket) can be targeted or randomly selected by the Admin **at any time across unlimited draws** (dropping the `uq_draw_winners_serial` unique constraint and never locking a winning ticket).
   - Stores `selection_mode` (`'targeted'` vs `'random_real'`) on `draw_winners`.
6. **Time-Filtered Financial & Distributed Commission Analytics (`7d / 15d / 30d / Month` + Live Daily Breakdown)**:
   - Placed at the top of `/[locale]/admin` with a **Period Filter Bar** (`آخر 7 أيام`, `آخر 15 يوم`, `آخر 30 يوم`, `هذا الشهر`, `الشهر السابق`, `اختيار شهر محدد YYYY-MM`, `الكل`).
   - Shows for the selected period:
     - **Gross Course & Ticket Sales (`إجمالي المبيعات`)**: Broken down by `12`-ticket bundles (`$10`) vs `1`-ticket parts (`$2`).
     - **Total Distributed Promoter Commissions (`مجموع النسب اللي اتوزعت للمروجين 40% — النفقات`)**: Total `$` distributed to promoters, number of promoters credited, Paid & Zeroed (`مدفوع ومصفر`) vs Available (`متاح للسحب`).
     - **Real Net Platform Profit (`مجموع أرباحنا الصافية`)**: `100%` of direct sales + `60%` of promoter-referred sales.
     - **Live Daily Breakdown (`التغير اليومي للأرباح والنسب الموزعة يوماً بيوم`)**: Day-by-day rows inside the selected week/15-day/30-day/month window showing how numbers change daily.
     - **Triggered vs. Auto Random Winners (`فائزون محددون إدارياً مقابل فائزون بالسحب العشوائي`)** + **Last 10 Winners Revenue Audit Table**.
7. **3-Layer Persistent Referral Cookie & Delayed-Purchase Attribution (`ضمان نسبة المروج 40% عند الشراء اللاحق`)**:
   - Captures `?ref=CODE` globally on any page entry (`SiteFrame.tsx`), storing `knzin_ref` in both a **90-day cookie** and **`localStorage` (`knzin_ref_backup`)**, binds `users.referred_by_user_id` permanently on signup/login, and resolves attribution across all 3 layers at checkout (`OrderService.php`) so a visitor who buys days or weeks later still credits the celebrity/promoter's `40%` commission.
8. **Manual Western Union Payouts + 1-Click Balance Zeroing + Unified Navigation & Mobile `/[locale]/profile`**:
   - Promoter submits a simple **Western Union / Manual Contact** payout request (Full Name + WhatsApp/Phone + Transfer Note).
   - Admin gets a **1-Click "Zero Balance / Mark Paid (`تصفير الرصيد بعد التحويل اليدوي`)"** action on both `/[locale]/admin/payouts` (receipt upload optional) and `/[locale]/admin/affiliates`.
   - Unifies duplicate partner links into **`شركاء الـ 40%`** (`40% Partners`), routes Mobile Tab 5 (`حسابي` / `Profile`) to a dedicated `/[locale]/profile` page, and enforces **icon-free, borderless, background-free badges**.

---

## 2. User Stories & Acceptance Criteria (`Given / When / Then`)

### User Story 1 (`US1`) — Marketing Hero Hook, `12`-Ticket Full Course Bundle & 10-Minute Pre-Draw Alert (Priority: P1)
* **Given** a visitor lands on `/ar` or `/en`,
* **When** the home page renders,
* **Then** the Hero displays the official KNZiN Hook, the 3 USD Cash Draw Timers (`$100,000` Monthly, `$30,000` Weekly, `$6,000` Daily), the `$2` (`1` ticket) part vs `$10` (`12` tickets) full 6-part course bundle offer, and when any draw is within `<= 10` minutes of execution, activates the pre-draw pulse and **`[ مشاهدة السحوبات المباشرة ]`** CTA button routing to `/[locale]/draws`.

### User Story 2 (`US2`) — 3-Track Programmatic Draw Arena + Inline "Last 10 Winners (`آخر 10 فائزين`)" (Priority: P1)
* **Given** a learner opens `/[locale]/draws`,
* **When** the page loads,
* **Then** they see the 3-Track Programmatic Draw Arena (`🔵` Blue Straight Daily Track `500+`, `🟢` Green U-Shaped Weekly Track `4,000+`, `🟡` Gold U-Shaped Monthly Track `120,000`) with the moving pointer arrow (`▼`), their own `#KNZ-...` ticket serial on the track, the Programmatic Selection Transparency Box (`آلية الاختيار البرمجي`), and the **Last 10 Winners (`آخر 10 فائزين`)** section directly below the tracks.

### User Story 3 (`US3`) — Admin Target Ticket Trigger, Unlimited Re-Selection & Time-Filtered Financial/Commission Analytics with Daily Breakdown (Priority: P1)
* **Given** an Administrator views `/[locale]/admin` or `/[locale]/admin/draws/[id]`,
* **When** they trigger a draw winner or select a time filter (`7d`, `15d`, `30d`, `this_month`, `last_month`, `YYYY-MM`, or `all`),
* **Then** any ticket (`admin_reserve` or learner ticket) can be selected at any time across unlimited draws with `selection_mode` (`targeted` vs `random_real`), and `/[locale]/admin` displays for the selected period: Gross Sales, Total Distributed Promoter Commissions (`40%` expenses + Paid vs Available), Net Platform Profit (`60%` referred + `100%` direct), the **Live Daily Breakdown Table (`التغير اليومي`)**, and Triggered vs. Auto Random Winners + Last 10 Winners Revenue Audit.

### User Story 4 (`US4`) — Manual Western Union Payouts & 1-Click Balance Zeroing (Priority: P1)
* **Given** a promoter requests a manual payout (Name + WhatsApp/Phone) or has an available balance,
* **When** the Admin transfers the money manually (e.g., via Western Union) and clicks **"Confirm Manual Transfer & Zero Balance (`تأكيد التحويل اليدوي وتصفير الرصيد`)"** on `/[locale]/admin/payouts` or `/[locale]/admin/affiliates`,
* **Then** the promoter's available balance is immediately zeroed (`$0.00`) via an audited `payout_debit` ledger entry without requiring a file upload.

### User Story 5 (`US5`) — 3-Layer Persistent Referral Cookie Attribution, Unified `شركاء الـ 40%` Link & Dedicated Mobile `/[locale]/profile` (Priority: P1)
* **Given** a visitor clicks a celebrity/promoter referral link (`?ref=CODE`), leaves without buying, and returns days or weeks later to buy a course or part,
* **When** the order is created and paid,
* **Then** the 3-Layer Attribution Chain (90-day `knzin_ref` cookie + `localStorage` backup -> HTTP cookie -> `users.referred_by_user_id`) attributes the order to the promoter and credits their `40%` commission automatically; and across the UI, the partner nav link is unified as **`شركاء الـ 40%`**, Mobile Tab 5 navigates to `/[locale]/profile`, and all badges are icon-free, borderless, and background-free.

---

## 3. Functional Requirements (`FR-001` – `FR-016`)

* **FR-001**: Overwrite legacy test strings in `platform_settings` (`landing.*`) and `LandingCmsService.php` with the official KNZiN Hook and USD-only (`$`) copy.
* **FR-002**: Set full 6-part course bundle tickets to **`12` tickets (`$10.00`)** and single part tickets to **`1` ticket (`$2.00`)** across `courses`, `CourseCatalogSeeder.php`, `LandingCmsService.php`, and `ar.json`/`en.json`, while keeping both editable in `/[locale]/admin/courses`.
* **FR-003**: Trigger an interactive pre-draw pulse and **`[ مشاهدة السحوبات المباشرة ]`** CTA on the Home Hero when any active draw is within `<= 600` seconds (`10` minutes) of `scheduled_at`.
* **FR-004**: Render the 3-Track Programmatic Draw Visualizer (`🔵` Blue Straight `500+`, `🟢` Green U-Track `4,000+`, `🟡` Gold U-Track `120,000`) with a moving pointer arrow (`▼`), learner `#KNZ-...` ticket injection, and `آلية الاختيار البرمجي` transparency box in `DrawsArena.tsx`.
* **FR-005**: Display the **Last 10 Winners (`آخر 10 فائزين`)** directly on `/[locale]/draws` below the 3-Track Arena (`DrawController::concluded()` returning `limit(10)`).
* **FR-006**: Seed `5,000` Admin Reserve Tickets (`#KNZ-ADM-0001`..`#KNZ-ADM-5000`, `source_type = 'admin_reserve'`).
* **FR-007**: Drop `uq_draw_winners_serial` on `draw_winners.winning_ticket_serial`, make `winner_governorate` nullable with default `''`, and allow any ticket to be selected or re-selected across unlimited draws without locking.
* **FR-008**: Add `selection_mode` (`'targeted'` | `'random_real'`) to `draw_winners` and support both Targeted Ticket Mode (manual serial or 1-click Admin Reserve pick) and Auto Random Mode in `AdminDrawWinnerController` and `WinnerMetadataForm.tsx`.
* **FR-009**: Support period filtration (`?period=7d|15d|30d|this_month|last_month|month|all&month=YYYY-MM`) on `GET /api/v1/admin/settings`, returning period totals (`gross_course_sales_cents`, `promoter_commission_40_cents`, `promoter_paid_cents`, `promoter_unpaid_cents`, `benefited_promoters_count`, `platform_net_profit_cents`) AND a **`daily_series` (`التغير اليومي يوماً بيوم`)** array inside the selected window.
* **FR-010**: Display Triggered vs. Auto Random Winners counters/valuations and the **Last 10 Winners Ticket Revenue Audit Table** on `/[locale]/admin`.
* **FR-011**: Capture `?ref=CODE` automatically on any public page entry (`SiteFrame.tsx` -> `captureReferralFromUrl()`), storing `knzin_ref` in both a 90-day cookie and `localStorage` (`knzin_ref_backup`).
* **FR-012**: Bind `users.referred_by_user_id` on signup or login if `NULL`, and resolve checkout referral attribution via 3 layers in `OrderService::createOrder()` (`$data['referral_code']` -> `$request->cookie('knzin_ref')` -> `$user->referred_by_user_id`) so delayed purchases always credit the promoter's `40%` commission.
* **FR-013**: Simplify `PayoutRequestModal.tsx` to a **Manual Transfer / Western Union** request form (Full Name + WhatsApp/Phone + Transfer Note) and make receipt file upload & reference number optional in `SettlePayoutRequest.php` and `PayoutSettleDialog.tsx`.
* **FR-014**: Provide a 1-Click Balance Zeroing endpoint (`POST /api/v1/admin/affiliates/{userId}/zero-balance`) and UI button on `/[locale]/admin/affiliates` and `/[locale]/admin/payouts`.
* **FR-015**: Unify duplicate partner links into **`شركاء الـ 40%`** (`40% Partners`) in `HeaderHUD.tsx` and `user-menu.ts`, and route Mobile Tab 5 (`حسابي` / `Profile`) to a dedicated `/[locale]/profile` page.
* **FR-016**: Remove leading icons, borders, and backgrounds from all badges and section kickers across touched components (`NO-TEXT-BADGES`), and remove the 3 remaining `currencyIqd` strings in `HeaderHUD.tsx`.

---

## 4. Success Criteria (`SC-001` – `SC-006`)

* **SC-001**: `php artisan test` passes all feature tests for `12`-ticket course bundles, unlimited ticket re-selection, `targeted` vs `random_real` winner recording, period-filtered financial + daily breakdown analytics (`60%`/`40%`), 3-layer delayed-purchase referral attribution, and 1-click manual balance zeroing.
* **SC-002**: `npx tsc --noEmit` and `npm run build` in `frontend/` complete with `0` errors.
* **SC-003**: Zero `IQD` / `د.ع` strings, zero country names, and zero legacy test strings (`"اربح سيارة أحلامك"`, `"15 تذكرة"`, `"25% عمولة"`) in user-facing output.
* **SC-004**: Zero leading icons, borders, or backgrounds on informational badges/kickers (`NO-TEXT-BADGES`).
* **SC-005**: Zero physical directional CSS classes (`left-*`, `right-*`, `ml-*`, `mr-*`, `pl-*`, `pr-*`) in modified files (`/rtl-logical-guard`).
* **SC-006**: Public `/api/v1/draws/*` responses never leak `selection_mode` (`targeted` vs `random_real`) or `admin_reserve` flags.

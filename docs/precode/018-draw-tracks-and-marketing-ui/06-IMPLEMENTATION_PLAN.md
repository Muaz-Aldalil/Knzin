# 06 — Implementation Plan (`018-draw-tracks-and-marketing-ui`)

## Phase 1: Database Migration, `12`-Ticket Course Update & `5,000` Admin Reserve Seeding
- [ ] **T1.1 — Create Migration [`2026_10_15_000001_update_draw_winners_courses_and_tickets_for_draw_tracks.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/database/migrations/2026_10_15_000001_update_draw_winners_courses_and_tickets_for_draw_tracks.php)**:
  - Update `courses.bundle_promotional_tickets` default from `15` to `12` (`1` ticket per part × `6` parts when bought individually; `12` tickets when buying all `6` parts at once) and backfill existing `courses` rows.
  - Drop unique index `uq_draw_winners_serial` on `draw_winners.winning_ticket_serial` and add non-unique index `idx_draw_winners_serial` for unlimited ticket re-selection.
  - Add `selection_mode` (`'targeted'` | `'random_real'`, default `'targeted'`) to `draw_winners`.
  - Make `draw_winners.winner_governorate` nullable with default `''`.
  - Ensure `tickets.order_id` is nullable and indexed by `(source_type, status)`.
- [ ] **T1.2 — Update [`CourseCatalogSeeder.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/database/seeders/CourseCatalogSeeder.php) & Create `AdminReserveTicketSeeder.php`**:
  - Update `bundle_promotional_tickets` in `CourseCatalogSeeder.php` from `15` to `12`.
  - Seed `5,000` Admin Reserve Tickets (`#KNZ-ADM-0001` through `#KNZ-ADM-5000`, `source_type = 'admin_reserve'`, `status = 'active'`).
  - Seed the 3 active Draw Tracks (`daily` `$6,000` / `500+` display pool, `weekly` `$30,000` / `4,000+` display pool, `monthly` `$100,000` / `120,000` display pool).

## Phase 2: Backend Services, Financial Analytics (`60%`/`40%` + Triggered vs. Auto) & 1-Click Balance Zeroing
- [ ] **T2.1 — Overwrite [`LandingCmsService.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/Cms/LandingCmsService.php) & `platform_settings`**:
  - Replace legacy test strings (`"اربح سيارة أحلامك"`, `"في العراق"`, `"15 تذكرة"`, `"25% عمولة"`, `"50$"`) with the official KNZiN Hook, `12` tickets for the full 6-part course (`$10`), `1` ticket per part (`$2`), `40%` partner commission, and USD-only (`$`) copy.
- [ ] **T2.2 — Update [`DrawLifecycleService.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/Draws/DrawLifecycleService.php), [`SelectDrawWinnerRequest.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Requests/Admin/SelectDrawWinnerRequest.php), [`AdminDrawWinnerController.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Controllers/Api/V1/Admin/AdminDrawWinnerController.php), [`DrawController.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Controllers/Api/V1/DrawController.php), and [`DrawResource.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Resources/DrawResource.php)**:
  - Support `selection_mode` (`'targeted'` vs `'random_real'`), `target_ticket_serial`, and `pick_from_admin_reserve` when triggering a winner.
  - Never mark or lock a winning ticket as unselectable after winning; allow unlimited re-selection.
  - Update `DrawController::concluded()` to return the **Last 10 Winners (`limit(10)`)**.
  - Expose `track_config` (`ribbon_shape`, `theme_color`, `display_pool_size`, `pointer_target_serial`) in `DrawResource.php`.
- [ ] **T2.3 — Enhance [`AdminSettingsController.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Controllers/Admin/AdminSettingsController.php) for Period-Filtered Financial, Commission & Winner Analytics (`?period=7d|15d|30d|this_month|last_month|month|all&month=YYYY-MM`)**:
  - Return `financial_breakdown` filtered by the requested time window (`gross_course_revenue_cents`, `full_bundle_sales_count`, `single_part_sales_count`, `paid_learner_tickets_count`, `direct_sales_revenue_cents`, `affiliate_referred_revenue_cents`, `promoter_share_40_percent_cents`, `benefited_promoters_count`, `promoter_paid_cents`, `promoter_unpaid_cents`, `net_platform_profit_cents`).
  - Return `daily_series` (`[{ date, orders_count, gross_sales_cents, promoter_commission_40_cents, net_platform_profit_cents }]`) so the Admin sees day-by-day changes inside any week, 15-day, 30-day, or monthly filter.
  - Return `winners_breakdown` (`triggered_winners_count`, `triggered_winners_prize_total_usd`, `auto_random_winners_count`, `auto_random_winners_prize_total_usd`, and `last_10_winners_audit` with `order_revenue_cents`).
- [ ] **T2.4 — Update Promoter Payouts & 1-Click Balance Zeroing ([`SettlePayoutRequest.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Requests/Admin/SettlePayoutRequest.php), [`PayoutWorkflowService.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/Affiliates/PayoutWorkflowService.php), [`AdminAffiliateController.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Controllers/Admin/AdminAffiliateController.php))**:
  - Make `receipt` file and `transaction_reference` optional (`nullable`) in `SettlePayoutRequest.php`.
  - Accept `'western_union'` and `'manual_contact'` in promoter payout requests (`AffiliateController::storePayout()`).
  - Add `POST /api/v1/admin/affiliates/{userId}/zero-balance` (`AdminAffiliateController::zeroBalance()`) so the Admin can zero out a promoter's `available_balance_cents` in 1 click after manual payment.
- [ ] **T2.5 — Implement 3-Layer Delayed-Purchase Referral Attribution ([`AuthController.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Controllers/AuthController.php), [`OtpAuthService.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/OtpAuthService.php), [`GoogleAuthService.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/GoogleAuthService.php), [`OrderService.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/OrderService.php))**:
  - Bind `users.referred_by_user_id` on signup or login if `referred_by_user_id` is `NULL` and a valid referral code (`referral_code` or `knzin_ref` cookie) is present.
  - In `OrderService::createOrder()`, resolve referral attribution via 3 layers: (1) `$data['referral_code']`, (2) `$request->cookie('knzin_ref')`, (3) `$user->referred_by_user_id` (`User::find($user->referred_by_user_id)?->learner_code`), guaranteeing `40%` promoter commission even when a visitor buys days or weeks later without `?ref=` in the URL.

## Phase 3: Frontend Navigation, Hero Hook, 10-Min Pre-Draw Alert, Persistent Referral Cookie & `/[locale]/profile`
- [ ] **T3.1 — Update [`HeaderHUD.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/layout/HeaderHUD.tsx), [`user-menu.ts`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/lib/user-menu.ts), [`ar.json`](file:///d:/Work%20Projects/Knzin%20Project/frontend/messages/ar.json), and [`en.json`](file:///d:/Work%20Projects/Knzin%20Project/frontend/messages/en.json)**:
  - Unify the partner navigation link into **`شركاء الـ 40%`** (`40% Partners`) routing to `/[locale]/affiliate`.
  - Route Mobile Tab 5 (`حسابي` / `Profile`) directly to `/[locale]/profile` instead of opening `MobileNavSheet.tsx`.
  - Remove the 3 remaining `currencyIqd` (`د.ع`) fallback strings in `HeaderHUD.tsx` and update all `15` ticket references in `ar.json`/`en.json` to `12` tickets.
- [ ] **T3.2 — Build Dedicated [`frontend/src/app/[locale]/profile/page.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/app/%5Blocale%5D/profile/page.tsx)**:
  - Render learner identity, active ticket counter, quick links (Dashboard, Tickets, Orders, `شركاء الـ 40%`), language switcher, and logout button.
- [ ] **T3.3 — Update Hero Stage & 10-Minute Pre-Draw Interactive Alert ([`CatalogClientView.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/catalog/CatalogClientView.tsx), [`HeroGrandPrizeCountdown.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/landing/HeroGrandPrizeCountdown.tsx), [`TheHookSection.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/landing/TheHookSection.tsx))**:
  - Match `Ali/knzin_final_ui_desktop_screen.png` & `Ali/knzin_final_ui_mobile_screens.png` with the official KNZiN Hook in the Hero stage, the 3 Cash Draw Timers (`$100,000` Monthly, `$30,000` Weekly, `$6,000` Daily), and the 10-minute pre-draw pulse + **`[ مشاهدة السحوبات المباشرة ]`** (`Watch Live Draws`) CTA.
  - Enforce icon-free, borderless, background-free badges across all public and admin components.
- [ ] **T3.4 — Global Referral Cookie + `localStorage` Capture on Entry ([`SiteFrame.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/layout/SiteFrame.tsx), [`referral-cookie.ts`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/lib/referral-cookie.ts), [`LoginModal.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/auth/LoginModal.tsx))**:
  - Invoke `captureReferralFromUrl()` automatically inside `SiteFrame.tsx` on every public page load (`?ref=CODE` or `?referral=CODE`).
  - Persist `knzin_ref` in both a 90-day first-party cookie (`max-age=7776000`) and `localStorage` (`knzin_ref_backup`), and pass `getReferralData().referralCode` during OTP/guest/Google login and checkout.

## Phase 4: 3-Track Draw Arena + Last 10 Winners & Admin Time-Filtered Financial / Payout Controls
- [ ] **T4.1 — Rebuild [`DrawsArena.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/draws/DrawsArena.tsx)**:
  - Implement the **3-Track Programmatic Draw System** matching the client diagram (`media_1792085202749_ff9099e2.png`):
    - **Blue Straight Track (`$6,000` Daily — `500+` tickets)**
    - **Green U-Shaped Track (`$30,000` Weekly — `4,000+` tickets)**
    - **Gold U-Shaped Track (`$100,000` Monthly — `120,000` tickets)**
  - Render the moving pointer arrow (`▼`), authenticated learner ticket injection, **Programmatic Selection Transparency Box (`آلية الاختيار البرمجي`)**, and the **Last 10 Winners (`آخر 10 فائزين`)** section below the tracks.
- [ ] **T4.2 — Upgrade Admin Overview Dashboard with Period Filters & Live Daily Breakdown ([`frontend/src/app/[locale]/admin/page.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/app/%5Blocale%5D/admin/page.tsx))**:
  - Add the **Financial & Ticket Revenue Command Center** with Period Filter Bar (`7 أيام`, `15 يوم`, `30 يوم`, `هذا الشهر`, `الشهر السابق`, `اختيار الشهر YYYY-MM`, `الكل`).
  - Display Period Totals (`Gross Course & Ticket Revenue`, `40% Distributed Promoter Commissions / Expenses`, `60% Net Platform Profit`, `Triggered vs. Auto Random Winners`), the **Live Daily Breakdown Table (`التغير اليومي للأرباح والنسب الموزعة يوماً بيوم`)**, and the `Last 10 Winners Ticket Revenue Audit Table`.
- [ ] **T4.3 — Upgrade Admin Winner Selector ([`WinnerMetadataForm.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/admin/WinnerMetadataForm.tsx)) & Manual Payout Zeroing ([`PayoutRequestModal.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/affiliate/PayoutRequestModal.tsx), [`PayoutSettleDialog.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/admin/PayoutSettleDialog.tsx), [`/admin/affiliates/page.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/app/%5Blocale%5D/admin/affiliates/page.tsx))**:
  - Allow the Admin to trigger any ticket (`Targeted` vs `Auto Random`) or 1-click pick from the `5,000` Admin Reserve pool with unlimited re-selection.
  - Update `PayoutRequestModal.tsx` to a simple **Western Union / Manual Contact** request form (Full Name + WhatsApp/Phone + Transfer Note).
  - Enable **1-Click "Zero Balance / Mark Paid (`تصفير الرصيد بعد التحويل اليدوي`)"** on both `/admin/payouts` and `/admin/affiliates`.

## Phase 5: Automated Testing & Gate Verification
- [ ] **T5.1 — Backend PHPUnit Verification**:
  - `12` tickets minted for full 6-part course bundle (`$10`) vs `1` ticket per part (`$2`).
  - Unlimited re-selection of the same ticket serial across multiple draws + `selection_mode` (`'targeted'` vs `'random_real'`).
  - Admin Financial Overview period filtration (`7d`, `15d`, `30d`, `this_month`, `last_month`, `YYYY-MM`), `daily_series` breakdown, `60%`/`40%` net profit math, and Triggered vs. Auto winner separation.
  - 3-Layer Delayed-Purchase Referral Attribution (visitor lands with `?ref=CODE`, does not buy immediately, returns later without `?ref=` and buys -> promoter receives `40%` commission).
  - 1-Click Manual Balance Zeroing on both `affiliate_payouts` and `affiliate_profiles`.
- [ ] **T5.2 — Frontend TypeScript & Production Build Verification**:
  - Run `npx tsc --noEmit` and `npm run build` in `frontend/`.

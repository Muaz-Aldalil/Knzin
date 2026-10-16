# Tasks: 3-Track Programmatic Draw System, Marketing Hero & Financial Command Center (`018-draw-tracks-and-marketing-ui`)

**Input**: Design documents from `/specs/018-draw-tracks-and-marketing-ui/`, `/docs/precode/018-draw-tracks-and-marketing-ui/`, [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [design-system/knzin/MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/design-system/knzin/MASTER.md), and [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md)  
**Prerequisites**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/018-draw-tracks-and-marketing-ui/spec.md), [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/018-draw-tracks-and-marketing-ui/plan.md), [01-PRD.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/018-draw-tracks-and-marketing-ui/01-PRD.md), [02-TRD.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/018-draw-tracks-and-marketing-ui/02-TRD.md), [03-APP_FLOW.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/018-draw-tracks-and-marketing-ui/03-APP_FLOW.md), [04-DESIGN_BRIEF.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/018-draw-tracks-and-marketing-ui/04-DESIGN_BRIEF.md), [05-BACKEND_SCHEMA.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/018-draw-tracks-and-marketing-ui/05-BACKEND_SCHEMA.md), [06-IMPLEMENTATION_PLAN.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/018-draw-tracks-and-marketing-ui/06-IMPLEMENTATION_PLAN.md)

## Execution Matrix: Design Locks (`MASTER.md` & `DESIGN.md`), Skills, CLI Tools & MCPs

Every frontend task (`T008`–`T014`) is governed by [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md) and [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), including the hard visual laws:
1. **Law 1 (`NO-TEXT-BADGES` & `NO-BADGE-ICONS`)**: All badges, section kickers, counters, and ticket inclusions must render as **icon-free, borderless, background-free inline typography (`inline-flex items-center bg-transparent border-0 p-0`)** — zero leading icons (`<Sparkles />`, `<ShieldCheck />`), zero borders, zero pill backgrounds.
2. **Law 2 (`NO-MONOCHROME-TINT-SOUP`)**: Never place colored text/icons inside a background of the same color family (`bg-primary/12 text-primary`, `bg-emerald-500/10 text-emerald-400`, `bg-amber-500/10 text-amber-400` are banned).
3. **Law 3 (3-Track Draw Arena Geometry & Colors)**:
   - `🔵` **Daily Draw (`$6,000`)**: Straight horizontal ribbon (`border-blue-500/70`, `500+` tickets) with moving blue pointer (`▼`).
   - `🟢` **Weekly Draw (`$30,000`)**: Curved U-shaped ribbon (`border-emerald-500/70`, `4,000+` tickets) with moving green pointer (`▼`).
   - `🟡` **Monthly Grand Draw (`$100,000`)**: Extended U-shaped golden ribbon (`border-amber-500/80`, `120,000` tickets) with moving gold pointer (`▼`).
   - Inline **Last 10 Winners (`آخر 10 فائزين`)** grid rendered directly below the 3 tracks.

---

## Phase 1: Database Migration, `12`-Ticket Course Update & `5,000` Admin Reserve Pool (`[DB]`)

- [X] T001 [US1, US3] Create migration `backend/database/migrations/2026_10_15_000001_update_draw_winners_courses_and_tickets_for_draw_tracks.php` to: (a) update `courses.bundle_promotional_tickets` default from `15` to `12` and backfill existing rows, (b) drop unique index `uq_draw_winners_serial` on `draw_winners.winning_ticket_serial` and add non-unique index `idx_draw_winners_serial`, (c) add `draw_winners.selection_mode` (`VARCHAR(32) NOT NULL DEFAULT 'targeted'`), (d) make `draw_winners.winner_governorate` nullable with default `''`, and (e) ensure `tickets.order_id` is nullable and indexed on `(source_type, status)`.
  - **Skills**: [`/database`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/database/SKILL.md), [`/backend-data`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-data/SKILL.md)
  - **Tools**: `php artisan migrate --pretend`, `php artisan migrate --force`
- [X] T002 [P] [US1, US3] Update `backend/database/seeders/CourseCatalogSeeder.php` (`bundle_promotional_tickets = 12`, `part_promotional_tickets = 1`, `total_parts = 6`), create `backend/database/seeders/AdminReserveTicketSeeder.php` to seed `5,000` Admin Reserve Tickets (`#KNZ-ADM-0001`..`#KNZ-ADM-5000`, `source_type = 'admin_reserve'`), and update `backend/app/Models/DrawWinner.php` `$fillable`.
  - **Skills**: [`/laravel-mastery`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/laravel-mastery/SKILL.md), [`/backend-data`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-data/SKILL.md)
  - **Tools**: `php artisan db:seed --class=CourseCatalogSeeder`, `php artisan db:seed --class=AdminReserveTicketSeeder`

---

## Phase 2: Backend Services — CMS Hook Overwrite, Unlimited Ticket Trigger, Time-Filtered Financial Analytics (`60%`/`40%` + Daily Breakdown), 3-Layer Referral Attribution & 1-Click Balance Zeroing (`[Backend]`)

- [X] T003 [US1] Overwrite legacy test defaults in `backend/app/Services/Cms/LandingCmsService.php` and active `landing.*` rows in `platform_settings` (`knzin_db`) with the official KNZiN Hook, `12` tickets for the `$10` 6-part bundle, `1` ticket per `$2` part, `40%` partner commission, and 100% USD (`$`) copy.
  - **Skills**: [`/laravel-mastery`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/laravel-mastery/SKILL.md), [`/backend-api`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-api/SKILL.md)
- [X] T004 [US2, US3] Update `backend/app/Services/Draws/DrawLifecycleService.php`, `backend/app/Http/Requests/Admin/UpdateWinnerMetadataRequest.php`, `backend/app/Http/Controllers/Admin/AdminDrawWinnerController.php`, `backend/app/Http/Controllers/DrawController.php`, and `backend/app/Http/Resources/DrawResource.php` to:
  - Support `selection_mode` (`'targeted'` vs `'random_real'`), `target_ticket_serial`, and `pick_from_admin_reserve`.
  - Allow unlimited re-selection of any ticket serial across multiple draws without locking.
  - Return `limit(10)` in `DrawController::concluded()` for the **Last 10 Winners (`آخر 10 فائزين`)** and expose `track_config` (`ribbon_shape`, `theme_color`, `display_pool_size`, `pointer_target_serial`) in `DrawResource.php`.
  - **Skills**: [`/laravel-mastery`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/laravel-mastery/SKILL.md), [`/backend-api`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-api/SKILL.md)
- [X] T005 [US3] Enhance `backend/app/Http/Controllers/Admin/AdminSettingsController.php` (`GET /api/v1/admin/settings?period=7d|15d|30d|this_month|last_month|month|all&month=YYYY-MM`) to return:
  - `financial_analytics`: Period-filtered `gross_course_sales_cents`, `bundle_sales_cents`, `part_sales_cents`, `total_course_tickets_issued`, `promoter_commission_40_cents` (`مجموع النسب اللي اتوزعت للمروجين`), `promoter_paid_cents` (`مدفوع ومصفر`), `promoter_unpaid_cents` (`متاح للسحب`), `benefited_promoters_count`, and `platform_net_profit_cents` (`100%` direct + `60%` referred).
  - `daily_series`: Day-by-day array (`[{ date, orders_count, gross_sales_cents, promoter_commission_40_cents, net_platform_profit_cents }]`) inside the selected period so daily changes are visible alongside the period summary.
  - `winners_breakdown`: `triggered_count`, `triggered_valuation_cents`, `auto_random_count`, `auto_random_valuation_cents`, and `last_10_winners` enriched with `selection_mode` and ticket/course order revenue.
  - **Skills**: [`/laravel-mastery`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/laravel-mastery/SKILL.md), [`/backend-data`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-data/SKILL.md)
- [X] T006 [US4] Update `backend/app/Http/Requests/Admin/SettlePayoutRequest.php`, `backend/app/Services/AffiliatePayoutService.php`, `backend/app/Http/Controllers/Admin/AdminAffiliateController.php`, and `backend/routes/api.php` to make `receipt` and `reference_number` optional when settling a payout and add `POST /api/v1/admin/affiliates/{userId}/zero-balance` for 1-click manual balance zeroing.
  - **Skills**: [`/backend-identity`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-identity/SKILL.md), [`/pest-security-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/pest-security-guard/SKILL.md)
- [X] T007 [US5] Update `backend/app/Http/Controllers/AuthController.php`, `backend/app/Services/OtpAuthService.php`, `backend/app/Services/GoogleAuthService.php`, and `backend/app/Services/OrderService.php` to implement the **3-Layer Delayed-Purchase Referral Attribution Chain** (`$data['referral_code']` -> `$request->cookie('knzin_ref')` -> `$user->referred_by_user_id`), guaranteeing `40%` commission even when a referred visitor buys days or weeks later without `?ref=` in the URL.
  - **Skills**: [`/backend-identity`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-identity/SKILL.md), [`/laravel-mastery`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/laravel-mastery/SKILL.md)

---

## Phase 3: Frontend Global Referral Capture, Navigation (`شركاء الـ 40%`), Mobile `/[locale]/profile` & Hero Stage (`[Frontend-UI]`)

- [X] T008 [US5] Update `frontend/src/lib/referral-cookie.ts`, `frontend/src/components/layout/SiteFrame.tsx`, and `frontend/src/components/auth/LoginModal.tsx` to automatically call `captureReferralFromUrl()` on every public page load, persist `knzin_ref` in both a 90-day cookie (`max-age=7776000`) and `localStorage` (`knzin_ref_backup`), and pass `getReferralData().referralCode` on signup/login/checkout.
  - **Skills**: [`/nextjs-fullstack`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/nextjs-fullstack/SKILL.md)
- [X] T009 [P] [US1, US5] Update `frontend/src/lib/user-menu.ts`, `frontend/src/components/layout/HeaderHUD.tsx`, `frontend/src/messages/ar.json`, and `frontend/src/messages/en.json` to unify the partner navigation link into **`شركاء الـ 40%`** (`40% Partners`), route Mobile Tab 5 (`حسابي` / `Profile`) to `/[locale]/profile`, remove the 3 remaining `currencyIqd` strings in `HeaderHUD.tsx`, and update all `15` ticket references to `12` tickets.
  - **Design Locks & Skills**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md), [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)
- [X] T010 [P] [US5] Create `frontend/src/app/[locale]/profile/page.tsx` for the dedicated mobile/desktop user profile experience (avatar, learner code, active ticket count, quick links to Dashboard, Tickets, and `شركاء الـ 40%`, language/theme toggles, and logout).
  - **Design Locks & Skills**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md), [`/design-taste-frontend`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/taste-skill/SKILL.md), [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)
- [X] T011 [US1] Update `frontend/src/components/catalog/CatalogClientView.tsx`, `frontend/src/components/landing/HeroGrandPrizeCountdown.tsx`, and `frontend/src/components/landing/TheHookSection.tsx` to render the official KNZiN Hook in the Hero stage, the 3 Cash Draw Timers (`$100k`, `$30k`, `$6k`), the 10-minute pre-draw pulse + **`[ مشاهدة السحوبات المباشرة ]`** (`Watch Live Draws`) CTA button, and icon-free borderless/background-free badges (`NO-TEXT-BADGES` & `NO-BADGE-ICONS`).
  - **Design Locks & Skills**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md), [`/design-taste-frontend`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/taste-skill/SKILL.md), [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)

---

## Phase 4: 3-Track Draw Arena + Last 10 Winners & Admin Time-Filtered Financial / Payout Controls (`[Frontend-UI]`)

- [X] T012 [US2] Upgrade `frontend/src/components/draws/DrawsArena.tsx` and `frontend/src/hooks/useDraws.ts` to render the **3-Track Programmatic Draw Visualizer** matching `media_1792085202749_ff9099e2.png`:
  - **🔵 Daily Draw (`$6,000` — Blue Straight Track, `500+` tickets)**
  - **🟢 Weekly Draw (`$30,000` — Green U-Shaped Track, `4,000+` tickets)**
  - **🟡 Monthly Grand Draw (`$100,000` — Gold U-Shaped Track, `120,000` tickets)**
  - Moving pointer arrow (`▼`), authenticated learner `#KNZ-...` ticket injection, **Programmatic Selection Transparency Box (`آلية الاختيار البرمجي`)**, and the **Last 10 Winners (`آخر 10 فائزين`)** section directly below the tracks.
  - **Design Locks & Skills**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md), [`/design-taste-frontend`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/taste-skill/SKILL.md), [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)
- [X] T013 [US3] Upgrade `frontend/src/hooks/admin/useAdminSettings.ts` and `frontend/src/app/[locale]/admin/page.tsx` to render the **Financial & Ticket Revenue Command Center** at the top of `/[locale]/admin`:
  - Period Filter Bar (`آخر 7 أيام`, `آخر 15 يوم`, `آخر 30 يوم`, `هذا الشهر`, `الشهر السابق`, `اختيار الشهر YYYY-MM`, `الكل`).
  - Period Summary Cards (`إجمالي المبيعات`, `مجموع النسب الموزعة للمروجين 40% — النفقات`, `مجموع أرباحنا الصافية 60%/100%`, `فائزون محددون إدارياً مقابل فائزون بالسحب العشوائي`).
  - **Live Daily Breakdown Table (`التغير اليومي للأرباح والنسب الموزعة يوماً بيوم`)** inside the selected period.
  - **Last 10 Winners Ticket Revenue Audit Table**.
  - **Design Locks & Skills**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md), [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)
- [X] T014 [US3, US4] Update `frontend/src/components/admin/WinnerMetadataForm.tsx`, `frontend/src/components/affiliate/PayoutRequestModal.tsx`, `frontend/src/components/admin/PayoutSettleDialog.tsx`, `frontend/src/app/[locale]/admin/payouts/page.tsx`, and `frontend/src/app/[locale]/admin/affiliates/page.tsx` to support Targeted vs. Auto Random winner selection with 1-click Admin Reserve pick, simplified Western Union / Manual Contact payout requests, and 1-Click Balance Zeroing (`تصفير الرصيد بعد التحويل اليدوي`).
  - **Design Locks & Skills**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md), [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)

---

## Phase 5: Automated Testing, Design Lint & Gate Verification (`[QA/Gate]`)

- [X] T015 [US1, US2, US3, US4, US5] Create and run `backend/tests/Feature/DrawTracksAndFinancialAnalyticsTest.php` verifying: (a) `12` tickets for `$10` 6-part bundle vs `1` ticket for `$2` part, (b) unlimited ticket re-selection across multiple draws + `selection_mode` (`targeted` vs `random_real`), (c) period-filtered financial + daily breakdown analytics (`7d`, `15d`, `30d`, `this_month`, `last_month`, `YYYY-MM`), (d) 3-layer delayed-purchase referral attribution, and (e) 1-click manual balance zeroing.
  - **Skills**: [`/test-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/test-guard/SKILL.md), [`/testing-qa`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/testing-qa/SKILL.md)
- [X] T016 [US1, US2, US3, US4, US5] Run `npx tsc --noEmit`, `npm run build`, and `node .agents/skills/taste-skill/scripts/lint.mjs` in `frontend/` and verify zero TypeScript, build, or design lock errors.
  - **Skills**: [`/design-taste-frontend`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/taste-skill/SKILL.md), [`/clean-code-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/clean-code-guard/SKILL.md)

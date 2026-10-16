# Implementation Plan: 3-Track Programmatic Draw System, Marketing Hero & Financial Command Center (`018-draw-tracks-and-marketing-ui`)

**Branch**: `018-draw-tracks-and-marketing-ui` | **Date**: 2026-10-15 | **Spec**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/018-draw-tracks-and-marketing-ui/spec.md)  
**Authoritative Design Locks**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md) | [design-system/knzin/MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/design-system/knzin/MASTER.md) | [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md) | [04-DESIGN_BRIEF.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/018-draw-tracks-and-marketing-ui/04-DESIGN_BRIEF.md)  
**Pre-Code Blueprint**: [docs/precode/018-draw-tracks-and-marketing-ui/](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/018-draw-tracks-and-marketing-ui/)

---

## 1. Executive Technical & Design Summary

This plan upgrades KNZiN (`frontend/` Next.js 16 + `backend/` Laravel 11 + `knzin_db` MySQL) across Database, Backend API, and Frontend UI while enforcing our **Authoritative Design Locks ([MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md) & [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md))**:

1. **Database & Seeder Layer (`[DB]`)**:
   - Migration [`2026_10_15_000001_update_draw_winners_courses_and_tickets_for_draw_tracks.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/database/migrations/2026_10_15_000001_update_draw_winners_courses_and_tickets_for_draw_tracks.php):
     - Updates `courses.bundle_promotional_tickets` default from `15` to `12` (`1` ticket per `$2` part × `6` parts; `12` tickets when buying all `6` parts at once for `$10`) and updates existing rows in `courses`.
     - Drops unique index `uq_draw_winners_serial` on `draw_winners.winning_ticket_serial` and replaces it with non-unique index `idx_draw_winners_serial` so any ticket can win unlimited times.
     - Adds `draw_winners.selection_mode` (`VARCHAR(32) NOT NULL DEFAULT 'targeted'`) to separate Admin-Triggered Winners (`targeted`) from Auto Random Winners (`random_real`).
     - Alters `draw_winners.winner_governorate` to `VARCHAR(120) NULL DEFAULT ''`.
   - Seeders (`CourseCatalogSeeder.php`, `AdminReserveTicketSeeder.php`, `LandingCmsService.php`):
     - Seeds `5,000` Admin Reserve Tickets (`#KNZ-ADM-0001`..`#KNZ-ADM-5000`, `source_type = 'admin_reserve'`, `order_id = null`).
     - Overwrites `platform_settings` (`landing.*`) with the official KNZiN Hook and `12`-ticket / `40%` partner USD-only copy.
2. **Backend API, Analytics & Referral Persistence Layer (`[Backend]`)**:
   - **Unlimited Ticket Trigger & 3-Track Metadata (`DrawLifecycleService.php`, `AdminDrawWinnerController.php`, `DrawController.php`, `DrawResource.php`)**:
     - Supports `selection_mode` (`'targeted'` vs `'random_real'`), `target_ticket_serial`, and `pick_from_admin_reserve` without ever locking or disqualifying a ticket after winning.
     - `DrawController::concluded()` returns `limit(10)` for the **Last 10 Winners (`آخر 10 فائزين`)**.
   - **Time-Filtered Financial & Commission Analytics + Live Daily Breakdown (`AdminSettingsController.php`)**:
     - `GET /api/v1/admin/settings?period=7d|15d|30d|this_month|last_month|month|all&month=YYYY-MM` returns:
       - `financial_analytics`: Period totals (`gross_course_sales_cents`, `bundle_sales_cents`, `part_sales_cents`, `total_course_tickets_issued`, `promoter_commission_40_cents`, `promoter_paid_cents`, `promoter_unpaid_cents`, `benefited_promoters_count`, `platform_net_profit_cents`), **`daily_series` (`التغير اليومي يوماً بيوم`)**, and `winners_breakdown` (`triggered` vs `random_real` + `last_10_winners` with ticket order revenue).
   - **3-Layer Delayed-Purchase Referral Attribution (`AuthController.php`, `OtpAuthService.php`, `GoogleAuthService.php`, `OrderService.php`)**:
     - Binds `users.referred_by_user_id` on signup or login if `NULL` when a referral code/cookie is present.
     - Resolves checkout attribution across 3 layers (`$data['referral_code']` -> `$request->cookie('knzin_ref')` -> `$user->referred_by_user_id`) so delayed purchases days or weeks later always credit the promoter's `40%` commission.
   - **Manual Payouts & 1-Click Balance Zeroing (`SettlePayoutRequest.php`, `AffiliatePayoutService.php`, `AdminAffiliateController.php`)**:
     - Makes receipt file upload and reference number optional when settling a payout, and adds `POST /api/v1/admin/affiliates/{userId}/zero-balance` for 1-click balance zeroing on `/[locale]/admin/affiliates`.
3. **Frontend UI & Design Style Guide Layer (`[Frontend-UI]`)**:
   - Governed by [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), **`/impeccable`**, and **`/design-taste-frontend`**:
     - **Law 1 (`NO-TEXT-BADGES` & `NO-BADGE-ICONS`)**: All badges, section kickers, counters, and ticket inclusions render as **icon-free, borderless, background-free inline typography (`inline-flex items-center bg-transparent border-0 p-0`)** — zero leading icons (`<Sparkles />`, `<ShieldCheck />`), zero borders, zero pill backgrounds.
     - **Law 2 (`NO-MONOCHROME-TINT-SOUP`)**: Never place colored text/icons inside a background of the same color family (`bg-primary/12 text-primary`, `bg-emerald-500/10 text-emerald-400`, `bg-amber-500/10 text-amber-400` are banned).
     - **3-Track Draw Arena Geometry & Color Calibration (`DrawsArena.tsx`)**:
       - `🔵` **Daily Draw (`$6,000`)**: Straight horizontal ribbon (`border-blue-500/70`, `500+` tickets) with moving blue pointer (`▼`).
       - `🟢` **Weekly Draw (`$30,000`)**: Curved U-shaped ribbon (`border-emerald-500/70`, `4,000+` tickets) with moving green pointer (`▼`).
       - `🟡` **Monthly Grand Draw (`$100,000`)**: Extended U-shaped golden ribbon (`border-amber-500/80`, `120,000` tickets) with moving gold pointer (`▼`).
       - Inline **Last 10 Winners (`آخر 10 فائزين`)** grid rendered directly below the 3 tracks.

---

## 2. Constitution Check (`.specify/memory/constitution.md` & `AGENTS.md`)

| Principle | Status | Verification Evidence |
| :--- | :---: | :--- |
| **I. Brownfield Reality & Reuse (`AGENTS.md` §3)** | **PASS** | Extends existing controllers (`AdminSettingsController`, `AdminDrawWinnerController`, `AdminAffiliateController`, `DrawController`) and components (`DrawsArena.tsx`, `CatalogClientView.tsx`, `admin/page.tsx`) without introducing redundant routes or dependencies. |
| **II. Source-of-Truth & Financial Integrity (`AGENTS.md` §11–12)** | **PASS** | `60%` platform net profit and `40%` distributed commissions are computed directly from authoritative `orders` (`status = 'completed'`) and `affiliate_ledger_entries` (`sales_commission` / `payout_debit`); `admin_reserve` tickets (`order_id = null`) never inflate financial revenue. |
| **III. Security & Anti-IDOR (`AGENTS.md` §13)** | **PASS** | Public draw endpoints never expose `selection_mode` (`targeted` vs `random_real`) or `admin_reserve`; all admin mutations require `auth:sanctum` + `admin.principal` + capability middleware and write immutable `AdminAuditLog` records. |
| **IV. Visual & RTL Discipline (`MASTER.md` & `DESIGN.md`)** | **PASS** | Enforces icon-free, borderless, background-free badges (`NO-TEXT-BADGES` & `NO-BADGE-ICONS`), `NO-MONOCHROME-TINT-SOUP`, and CSS Logical Properties (`ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`). |

---

## 3. Master Design Locks, Skills, CLI Tools & MCPs Orchestration Guide (`WHEN & HOW` per Layer)

Every task in [tasks.md](file:///d:/Work%20Projects/Knzin%20Project/specs/018-draw-tracks-and-marketing-ui/tasks.md) binds to [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), and the skills/tools below:

### 3.1 Frontend & UI Craft Layer (`[Frontend-UI]` — Main Locks: `MASTER.md`, `DESIGN.md`, `/impeccable` & `/design-taste-frontend`)

| Skill / Tool / MCP | Path / Command | **WHEN to Use** | **HOW to Use on This Codebase** |
| :--- | :--- | :--- | :--- |
| **`MASTER.md` & `DESIGN.md`** *(Authoritative Design Locks)* | [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md)<br>[design-system/knzin/MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/design-system/knzin/MASTER.md)<br>[DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md) | **Before and during every frontend task (`T008`–`T014`).** | Enforce **Law 1 (`NO-TEXT-BADGES` & `NO-BADGE-ICONS`)** (zero leading icons, zero borders, zero backgrounds on badges/kickers), **Law 2 (`NO-MONOCHROME-TINT-SOUP`)**, the 3-Track Draw Arena geometry (`🔵` Straight, `🟢` U-Track, `🟡` Extended Gold U-Track), and the Admin Period Filter + Daily Breakdown layout. |
| **`/impeccable`** *(Primary UI Skill)* | `d:\Work Projects\Knzin Project\.agents\skills\impeccable\SKILL.md`<br>CLI: `.\.agents\skills\impeccable\scripts\impeccable.cmd context --target <file>` | **Before and during every UI component edit** (`HeaderHUD.tsx`, `CatalogClientView.tsx`, `HeroGrandPrizeCountdown.tsx`, `DrawsArena.tsx`, `profile/page.tsx`, `admin/page.tsx`, `WinnerMetadataForm.tsx`, `PayoutRequestModal.tsx`, `PayoutSettleDialog.tsx`). | Enforce `tabular-nums` on all USD figures (`$100,000`, `$30,000`, `$6,000`, `$10`, `$2`, `$4.00`, `$0.80`), countdowns, daily revenue rows, and `#KNZ-...` serials; ensure `>= 44x44px` touch targets and all 5 UI states. |
| **`/design-taste-frontend`** *(Primary Anti-Slop Skill)* | `d:\Work Projects\Knzin Project\.agents\skills\taste-skill\SKILL.md`<br>CLI: `node .agents/skills/taste-skill/scripts/lint.mjs <file_or_dir>` | **Before writing JSX markup and after completing Frontend tasks (`T008`–`T014`).** | Preserve KNZiN's Polymarket dark/light surface tokens (`bg-surface`, `bg-surface-secondary`, `border-border-subtle`), keep headlines `<= 2` lines, and run `lint.mjs` on modified files. |
| **`/rtl-logical-guard`** | `d:\Work Projects\Knzin Project\.agents\skills\rtl-logical-guard\SKILL.md` | **On every Tailwind CSS class and bilingual text edit.** | Use only logical properties (`ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`, `text-start`, `text-end`, `inset-x-*`). Wrap USD figures, timers, dates, and `#KNZ-...` serials in `<bdi dir="ltr">`. |
| **`/muaz-skill`** | `d:\Work Projects\Knzin Project\.agents\skills\muaz-skill\SKILL.md`<br>CLIs: `token_audit.py`, `anti_slop.py`, `quality_gate.py` | **At the Phase 4–5 UI verification checkpoint.** | Verify 60-30-10 color token usage and responsive table/card density across mobile (`375px`), tablet (`768px`), and desktop (`1440px`). |

### 3.2 Database, Backend API & QA Layer (`[DB]`, `[Backend]`, `[QA/Gate]`)

| Skill / Tool / MCP | Path / Command | **WHEN to Use** | **HOW to Use on This Codebase** |
| :--- | :--- | :--- | :--- |
| **`/database`** & **`/backend-data`** | `d:\Work Projects\Knzin Project\.agents\skills\database\SKILL.md`<br>`d:\Work Projects\Knzin Project\.agents\skills\backend-data\SKILL.md` | **During Phase 1 (`T001`–`T002`) when writing the migration and seeders.** | Drop `uq_draw_winners_serial` cleanly, add `selection_mode` (`'targeted'` \| `'random_real'`), update `courses.bundle_promotional_tickets` default to `12`, and seed `5,000` Admin Reserve Tickets (`#KNZ-ADM-0001`..`#KNZ-ADM-5000`). |
| **`/laravel-mastery`** & **`/backend-api`** | `d:\Work Projects\Knzin Project\.agents\skills\laravel-mastery\SKILL.md`<br>`d:\Work Projects\Knzin Project\.agents\skills\backend-api\SKILL.md` | **During Phase 2 (`T003`–`T007`) when updating Laravel Services and Controllers.** | Enforce `DB::transaction()` + `lockForUpdate()` on draw winner selection and 1-click balance zeroing; aggregate `financial_analytics` and `daily_series` in `AdminSettingsController` without N+1 queries. |
| **`/test-guard`** & **`/clean-code-guard`** | `d:\Work Projects\Knzin Project\.agents\skills\test-guard\SKILL.md`<br>`d:\Work Projects\Knzin Project\.agents\skills\clean-code-guard\SKILL.md` | **During Phase 5 (`T015`–`T016`).** | Run `php artisan test`, `npx tsc --noEmit`, and `npm run build` to verify all invariants. |

---

## 4. Requirement-to-Implementation Mapping (`FR-001` – `FR-016`)

| Requirement ID | Technical Implementation Target |
| :--- | :--- |
| **FR-001** (KNZiN Hook & CMS Overwrite) | `backend/app/Services/Cms/LandingCmsService.php`, `platform_settings` (`landing.*`), `frontend/src/messages/{ar,en}.json` |
| **FR-002** (`12` Tickets Full Bundle vs `1` Ticket Part) | `2026_10_15_000001_update_draw_winners_courses_and_tickets_for_draw_tracks.php`, `CourseCatalogSeeder.php`, `ar.json`, `en.json` |
| **FR-003** (10-Min Pre-Draw Pulse & CTA) | `CatalogClientView.tsx`, `HeroGrandPrizeCountdown.tsx`, `DrawsArena.tsx` |
| **FR-004** (3-Track Programmatic Draw Visualizer) | `DrawsArena.tsx`, `DrawController.php`, `DrawResource.php` |
| **FR-005** (Inline Last 10 Winners on `/draws`) | `DrawController::concluded()` (`limit(10)`), `DrawsArena.tsx` |
| **FR-006** (`5,000` Admin Reserve Tickets) | `AdminReserveTicketSeeder.php` (`#KNZ-ADM-0001`..`#KNZ-ADM-5000`, `source_type = 'admin_reserve'`) |
| **FR-007** (Unlimited Ticket Re-Selection) | Drop `uq_draw_winners_serial` in migration; update `DrawLifecycleService.php` & `UpdateWinnerMetadataRequest.php` |
| **FR-008** (`selection_mode`: `targeted` vs `random_real`) | `draw_winners.selection_mode` column, `AdminDrawWinnerController.php`, `WinnerMetadataForm.tsx` |
| **FR-009** (Period Filtration `7d/15d/30d/Month` + `daily_series`) | `AdminSettingsController::show()`, `useAdminSettings.ts`, `frontend/src/app/[locale]/admin/page.tsx` |
| **FR-010** (Triggered vs Auto Winners + Last 10 Revenue Table) | `AdminSettingsController::show()`, `frontend/src/app/[locale]/admin/page.tsx` |
| **FR-011** (90-Day Referral Cookie + `localStorage` Auto-Capture) | `frontend/src/lib/referral-cookie.ts`, `frontend/src/components/layout/SiteFrame.tsx` |
| **FR-012** (3-Layer Delayed-Purchase Referral Attribution) | `AuthController.php`, `OtpAuthService.php`, `GoogleAuthService.php`, `OrderService.php`, `LoginModal.tsx` |
| **FR-013** (Manual Western Union Payout Form & Optional Receipt) | `PayoutRequestModal.tsx`, `SettlePayoutRequest.php`, `PayoutSettleDialog.tsx`, `AffiliatePayoutService.php` |
| **FR-014** (1-Click Admin Balance Zeroing) | `AdminAffiliateController::zeroBalance()`, `routes/api.php`, `admin/affiliates/page.tsx`, `admin/payouts/page.tsx` |
| **FR-015** (`شركاء الـ 40%` Unified Link & `/[locale]/profile`) | `HeaderHUD.tsx`, `user-menu.ts`, `frontend/src/app/[locale]/profile/page.tsx` |
| **FR-016** (Icon-Free Borderless Badges & Zero `IQD`) | `HeaderHUD.tsx`, `CatalogClientView.tsx`, `TheHookSection.tsx`, `DrawsArena.tsx`, `admin/page.tsx` |

---

## 5. Exact File Manifest (`CREATE` & `MODIFY`)

### 5.1 Backend Files (`backend/`)
1. `backend/database/migrations/2026_10_15_000001_update_draw_winners_courses_and_tickets_for_draw_tracks.php` **[CREATE]**
2. `backend/database/seeders/AdminReserveTicketSeeder.php` **[CREATE]**
3. `backend/database/seeders/CourseCatalogSeeder.php` **[MODIFY]**
4. `backend/app/Models/DrawWinner.php` **[MODIFY]**
5. `backend/app/Services/Cms/LandingCmsService.php` **[MODIFY]**
6. `backend/app/Services/Draws/DrawLifecycleService.php` **[MODIFY]**
7. `backend/app/Http/Requests/Admin/UpdateWinnerMetadataRequest.php` **[MODIFY]**
8. `backend/app/Http/Controllers/Admin/AdminDrawWinnerController.php` **[MODIFY]**
9. `backend/app/Http/Controllers/DrawController.php` & `backend/app/Http/Resources/DrawResource.php` **[MODIFY]**
10. `backend/app/Http/Controllers/Admin/AdminSettingsController.php` **[MODIFY]**
11. `backend/app/Http/Requests/Admin/SettlePayoutRequest.php` & `backend/app/Services/AffiliatePayoutService.php` **[MODIFY]**
12. `backend/app/Http/Controllers/Admin/AdminAffiliateController.php` & `backend/routes/api.php` **[MODIFY]**
13. `backend/app/Http/Controllers/AuthController.php`, `backend/app/Services/OtpAuthService.php`, `backend/app/Services/GoogleAuthService.php`, & `backend/app/Services/OrderService.php` **[MODIFY]**
14. `backend/tests/Feature/DrawTracksAndFinancialAnalyticsTest.php` **[CREATE]**

### 5.2 Frontend Files (`frontend/`)
1. `frontend/src/lib/referral-cookie.ts` & `frontend/src/components/layout/SiteFrame.tsx` **[MODIFY]**
2. `frontend/src/components/auth/LoginModal.tsx` **[MODIFY]**
3. `frontend/src/lib/user-menu.ts` & `frontend/src/components/layout/HeaderHUD.tsx` **[MODIFY]**
4. `frontend/src/app/[locale]/profile/page.tsx` **[CREATE]**
5. `frontend/src/messages/ar.json` & `frontend/src/messages/en.json` **[MODIFY]**
6. `frontend/src/components/catalog/CatalogClientView.tsx`, `frontend/src/components/landing/HeroGrandPrizeCountdown.tsx`, & `frontend/src/components/landing/TheHookSection.tsx` **[MODIFY]**
7. `frontend/src/components/draws/DrawsArena.tsx` & `frontend/src/hooks/useDraws.ts` **[MODIFY]**
8. `frontend/src/hooks/admin/useAdminSettings.ts` & `frontend/src/app/[locale]/admin/page.tsx` **[MODIFY]**
9. `frontend/src/components/admin/WinnerMetadataForm.tsx` & `frontend/src/hooks/admin/useAdminDraws.ts` **[MODIFY]**
10. `frontend/src/components/affiliate/PayoutRequestModal.tsx`, `frontend/src/components/admin/PayoutSettleDialog.tsx`, `frontend/src/app/[locale]/admin/payouts/page.tsx`, & `frontend/src/app/[locale]/admin/affiliates/page.tsx` **[MODIFY]**

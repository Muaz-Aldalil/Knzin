# Implementation Plan: Email Automation, Transactional Notifications & Marketing Broadcast List (`019-email-notifications`)

**Branch**: `019-email-notifications` | **Date**: 2026-10-17 | **Spec**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/019-email-notifications/spec.md)  
**Input**: Feature specification from `specs/019-email-notifications/spec.md` and Pre-Code Pillars `docs/precode/019-email-notifications/01-PRD.md` through `06-IMPLEMENTATION_PLAN.md`

---

## Summary

Deliver the complete KNZiN Email Automation, Transactional Notification Suite & Admin Marketing Broadcast / Subscriber List (`019-email-notifications`) across `backend/` (Laravel 12) and `frontend/` (Next.js 16) by:
1. **Automated Pre-Draw Email Engine (`FR-1901` – `FR-1903`)**: Upgrading existing `EvaluateDrawAlertsCommand` (`notifications:evaluate-draw-alerts`, scheduled every 5 minutes in `routes/console.php`) and `LiveDrawAlertNotification` so only active users holding eligible `tickets.status = 'active'` and `source_type != 'admin_reserve'` receive the 15-minute pre-draw email + in-app alert (`database` + `mail`) with active ticket count, sample `#KNZ-...` serials, and in-platform `/draws` CTA (`DEC-012`), deduplicated via deterministic UUIDv5 (`"draw_15m:{$draw->id}:{$user->id}"`).
2. **Transactional Email Suite Completion (`FR-1904` – `FR-1905`)**:
   - Creating `AffiliatePayoutStatusNotification` (`database` + `mail`, 100% USD `$`) and dispatching it inside `DB::afterCommit()` across `AffiliatePayoutService::settlePayout()`, `rejectPayout()`, and `zeroAffiliateBalance()`.
   - Creating `AffiliateCommissionEarnedNotification` (**"إشعار الفرحة الفوري"**, `database` + `mail`, 100% USD `$0.80` / `$4.00`) and dispatching it inside `DB::afterCommit()` in `AffiliateCommissionService::creditSalesCommission()` whenever a new `sales_commission` ledger entry is minted.
   - Hooking `WinnerKycNotification` inside `DB::afterCommit()` in `DrawLifecycleService::updateWinnerMetadata()` when a real non-reserve learner ticket is selected.
   - Hardening `OrderConfirmationNotification` to format order totals strictly in USD (`$XX.XX`) with zero `IQD`/`د.ع` leakage (`DEC-012`).
3. **Admin Segmented Broadcasts, Email Subscriber Directory & CSV Export (`FR-1906` – `FR-1910`)**:
   - Adding `target_segment` to `admin_broadcasts` via migration `2026_03_20_100000_add_target_segment_to_admin_broadcasts_table.php`.
   - Extending `AdminBroadcastController` (`POST /api/v1/admin/notifications/broadcast`, `GET /api/v1/admin/notifications/broadcasts`, `GET /api/v1/admin/notifications/subscribers`, `GET /api/v1/admin/notifications/subscribers/export`) under `admin.capability:manage_platform_settings` to support 5 canonical segments (`all_learners`, `course_buyers`, `ticket_holders`, `active_draw_ticket_holders`, `affiliates`), UTF-8 BOM (`\xEF\xBB\xBF`) streamed CSV export with OWASP formula-injection sanitization, and immutable `AdminAuditLog` entries.
   - Creating `frontend/src/app/[locale]/admin/broadcasts/page.tsx` with a 2-tab `@/components/ui/tabs` workspace (**Tab 1: Compose & History**, **Tab 2: Email Subscribers & CSV Export**) and registering `/admin/broadcasts` in `frontend/src/lib/admin/nav.ts` and `frontend/src/components/admin/AdminNav.tsx`.

---

## Technical Context

**Language/Version**: PHP 8.3+ / Laravel 12 (`backend/`), TypeScript 5.x / Next.js 16.1.6 / React 19.2.3 (`frontend/`)  
**Primary Dependencies**:
- Backend: Laravel Notifications (`database` + `mail` channels, `ShouldQueue`), `ramsey/uuid` (UUIDv5 deterministic notification IDs), Symfony `StreamedResponse` (CSV streaming).
- Frontend: `@/components/ui/tabs`, `@/components/ui/button`, `@/components/ui/sonner`, `lucide-react`, `next-intl` (`ar` default RTL, `en` LTR), Tailwind CSS v4.
**Storage**: MySQL/MariaDB (`notifications`, `notification_preferences`, `admin_broadcasts`, `admin_audit_logs`, `users`, `orders`, `tickets`, `draws`, `affiliate_payouts`)  
**Testing**: PHPUnit / Pest (`php backend/artisan test`) + Node test runner (`npm --prefix frontend test`)  
**Target Platform**: Web application (Admin Console `/[locale]/admin/broadcasts` + Backend API `/api/v1/admin/notifications/*` + Background Queue Worker / Scheduler)  
**Project Type**: Full-stack monorepo (`backend/` + `frontend/`)  
**Performance Goals**:
- `GET /api/v1/admin/notifications/subscribers`: `< 150ms` p95 via eager aggregate subqueries (`withCount`, `withSum`).
- `GET /api/v1/admin/notifications/subscribers/export`: Constant `O(1)` memory overhead via `chunkById(500)` streaming.
- `POST /api/v1/admin/notifications/broadcast`: Non-blocking HTTP `201 Created` by dispatching queued notifications via `chunkById(200)`.
**Constraints**:
- Strict compliance with `DEC-007` (`MASTER.md` Laws 1 & 2) and `DEC-012` (100% USD `$`, zero country/currency `IQD` leakage, in-platform `/draws` arena).
- Strict compliance with `AdminRoutesCapabilityCoverageTest.php` (`52` capability-guarded admin routes).

---

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Constitutional / Governance Principle | Status | Verification Evidence |
| :--- | :--- | :--- |
| **1. Reuse Before Creation (`AGENTS.md` §3)** | **PASS** | Reuses and upgrades existing `EvaluateDrawAlertsCommand`, `LiveDrawAlertNotification`, `WinnerKycNotification`, `OrderConfirmationNotification`, `AdminBroadcastNotification`, `AdminBroadcast`, `NotificationPreference`, and `AdminBroadcastController`. |
| **2. Financial & Currency Integrity (`DEC-012`, `AGENTS.md` §12)** | **PASS** | All monetary values in emails (`OrderConfirmationNotification`, `AffiliateCommissionEarnedNotification`, `AffiliatePayoutStatusNotification`), CSV exports (`total_spent_usd`), and UI tables use 100% USD (`$XX.XX`) derived from `total_amount_cents / 100` or `amount_cents / 100`, and all financial notifications dispatch strictly inside `DB::afterCommit()`. |
| **3. Security & Capability Isolation (`AGENTS.md` §13)** | **PASS** | All 4 endpoints under `/api/v1/admin/notifications/*` enforce `auth:sanctum`, `admin.principal`, and `admin.capability:manage_platform_settings`, log to `AdminAuditLog`, and sanitize CSV cells against OWASP formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`). |
| **4. Visual & Constitutional Laws (`MASTER.md` `DEC-007`)** | **PASS** | Law 1 (`NO-TEXT-BADGES`, `NO-BADGE-ICONS`) and Law 2 (`NO-MONOCHROME-TINT-SOUP`) enforced across `frontend/src/app/[locale]/admin/broadcasts/page.tsx`. |
| **5. Bilingual Parity & RTL/LTR Logical Layout** | **PASS** | Zero hardcoded UI strings; 100% parity between `ar.json` and `en.json`; 100% CSS Logical Properties (`ps-10`, `start-3.5`, `text-start`) and `<bdi dir="ltr">` on emails, `#KNZ-...` serials, and `$XX.XX` amounts. |

---

## Full-Stack Skill & Guard Matrix Bound to This Plan

| Domain | Bound Skills | Enforcement Target in `019-email-notifications` |
| :--- | :--- | :--- |
| **Core Priority 1: UI Craft, Responsiveness & Anti-Slop** | `/impeccable` (UI), `/muaz-skill` (Responsiveness), `/taste-design`, `/feature-febe` | `MASTER.md` Laws 1 & 2 on `/[locale]/admin/broadcasts`, AMOLED Obsidian surfaces (`#000000` / `#0a0d14` / `#121622`) with `'Tajawal'` (`--font-tajawal`), **Hybrid Executive Email Layout** (`#F8FAFC` outer frame + `#FFFFFF` card + `#0a0d14` header banner with `#f5b301` Gold title + `#FFFBEB`/`#F59E0B` callout box + `#1877f2` Primary Blue CTA), truncated responsive table cells (`max-w-[180px] truncate` + tooltip), and `min-h-11` (`44px`) touch targets. |
| **Core Priority 2: Shadcn UI & MCP** | `/shadcn-ui` (`frontend/.agy/mcp.json`, `frontend/components.json`) | `@/components/ui/tabs` (`Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`), `@/components/ui/button`, `@/components/ui/sonner`, and `AdminNav.tsx` + `nav.ts` sidebar item. |
| **Core Priority 3: Test Guard & QA** | `/test-guard` + `/testing-qa` | `DrawNotificationTest.php`, `TransactionalEmailSuiteTest.php`, `AdminEmailSubscribersAndBroadcastTest.php`, `AdminRoutesCapabilityCoverageTest.php`, and `AdminBroadcastsSubscribersInvariants.test.ts`. |
| **Backend & Database Architecture** | `/backend-api`, `/backend-http`, `/backend-identity`, `/backend-ops`, `/laravel-mastery`, `/database`, `/backend-data` | `EvaluateDrawAlertsCommand`, `LiveDrawAlertNotification`, `AffiliateCommissionEarnedNotification`, `AffiliatePayoutStatusNotification`, `AdminBroadcastController`, and migration `2026_03_20_100000_add_target_segment_to_admin_broadcasts_table.php`. |
| **Security, RTL & Code Quality** | `/pest-security-guard`, `/rtl-logical-guard`, `/clean-code-guard`, `/ponytail-review` | `admin.capability:manage_platform_settings`, OWASP CSV sanitization, `DB::afterCommit()`, and CSS Logical Properties. |

---

## Project Structure & Exact File Footprint (`7 CREATE + 15 MODIFY + 0 DELETE = 22 TOTAL`)

### Documentation (This SpecKit & Pre-Code Feature)

```text
docs/precode/019-email-notifications/
├── 01-PRD.md
├── 02-TRD.md
├── 03-APP_FLOW.md
├── 04-DESIGN_BRIEF.md
├── 05-BACKEND_SCHEMA.md
└── 06-IMPLEMENTATION_PLAN.md

specs/019-email-notifications/
├── SPECKIT_MASTER_PROMPT.md
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklist.md
├── tasks.md
├── analysis.md
├── checklists/
│   └── requirements.md
└── contracts/
    └── email-notifications-contracts.md
```

### Source Code Footprint (`backend/` & `frontend/`)

| # | Repository-Relative Path | Change Type | Layer | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `backend/database/migrations/2026_03_20_100000_add_target_segment_to_admin_broadcasts_table.php` | `[CREATE]` | Database | Adds `target_segment` (`VARCHAR(64)`, default `'all_learners'`) and composite index `admin_broadcasts_segment_created_idx` to `admin_broadcasts`. |
| 2 | `backend/app/Models/AdminBroadcast.php` | `[MODIFY]` | Backend Model | Adds `'target_segment'` to `$fillable`. |
| 3 | `backend/app/Notifications/LiveDrawAlertNotification.php` | `[MODIFY]` | Backend Notification | Adds `$activeTicketCount` and `$sampleSerials` to `toMail()` and `toArray()['metadata']`, and sets fallback `action_url` strictly to `/draws` (`DEC-012`). |
| 4 | `backend/app/Console/Commands/EvaluateDrawAlertsCommand.php` | `[MODIFY]` | Backend Console | Filters eligible draw recipients to `tickets.status = 'active'` and `source_type != 'admin_reserve'`, respects `NotificationPreference` (`prize_draw_promotions`), and passes active ticket count + sample serials to `LiveDrawAlertNotification`. |
| 5 | `backend/app/Notifications/AffiliatePayoutStatusNotification.php` | `[CREATE]` | Backend Notification | Queued dual-channel (`database` + `mail`) notification for affiliate payout `settled`, `rejected`, and `manual_zeroed` events with UUIDv5 idempotency, 100% USD (`$`) formatting, and `/affiliate` CTA. |
| 6 | `backend/app/Services/AffiliatePayoutService.php` | `[MODIFY]` | Backend Service | Dispatches `AffiliatePayoutStatusNotification` inside `DB::afterCommit()` in `settlePayout()`, `rejectPayout()`, and `zeroAffiliateBalance()`. |
| 7 | `backend/app/Notifications/AffiliateCommissionEarnedNotification.php` | `[CREATE]` | Backend Notification | Queued dual-channel (`database` + `mail`) **"إشعار الفرحة الفوري"** notification for instant `40%` referral commissions (`$0.80` / `$4.00`) with UUIDv5 `"affiliate_commission_earned:{$entry->id}"` and `/affiliate` CTA. |
| 8 | `backend/app/Services/AffiliateCommissionService.php` | `[MODIFY]` | Backend Service | Dispatches `AffiliateCommissionEarnedNotification` inside `DB::afterCommit()` in `creditSalesCommission()` whenever a new `sales_commission` ledger entry is minted. |
| 9 | `backend/app/Services/Admin/DrawLifecycleService.php` | `[MODIFY]` | Backend Service | Guards `source_type !== 'admin_reserve'` across `complete()` and `updateWinnerMetadata()` and dispatches `WinnerKycNotification` inside `DB::afterCommit()` when a real learner ticket is selected (clearing any prior `winner_kyc:{$winner->id}` row only when the winning serial changed). |
| 10 | `backend/app/Notifications/OrderConfirmationNotification.php` | `[MODIFY]` | Backend Notification | Enforces 100% USD (`$XX.XX`) price formatting in `toMail()` (`DEC-012`), neutralizing any legacy `IQD`/`د.ع` fallback strings. |
| 11 | `backend/app/Http/Controllers/Admin/AdminBroadcastController.php` | `[MODIFY]` | Backend Controller | Adds 5-segment filtering (`all_learners`, `course_buyers`, `ticket_holders`, `active_draw_ticket_holders`, `affiliates`), `index()`, `subscribers()`, and `exportSubscribersCsv()` with UTF-8 BOM and OWASP formula sanitization. |
| 12 | `backend/routes/api.php` | `[MODIFY]` | Backend Routes | Registers `GET /notifications/broadcasts`, `GET /notifications/subscribers`, and `GET /notifications/subscribers/export` under `admin.capability:manage_platform_settings`. |
| 13 | `backend/tests/Feature/DrawNotificationTest.php` | `[MODIFY]` | Backend Test | Updates fallback URL assertion to `/draws` (`DEC-012`) and adds assertions proving `'expired'` and `'admin_reserve'` tickets are excluded from pre-draw alerts. |
| 14 | `backend/tests/Feature/Admin/AdminRoutesCapabilityCoverageTest.php` | `[MODIFY]` | Backend Test | Updates expected capability-guarded admin route count from `49` to `52`. |
| 15 | `backend/tests/Feature/TransactionalEmailSuiteTest.php` | `[CREATE]` | Backend Test | Verifies `AffiliatePayoutStatusNotification` (`settled`, `rejected`, `manual_zeroed`), `AffiliateCommissionEarnedNotification` (`$0.80` / `$4.00` on `creditSalesCommission()`), `WinnerKycNotification` on `updateWinnerMetadata()`, and USD-pure `OrderConfirmationNotification`. |
| 16 | `backend/tests/Feature/AdminEmailSubscribersAndBroadcastTest.php` | `[CREATE]` | Backend Test | Verifies 5-segment filtering, subscriber pagination/search, broadcast history, RBAC `403`, and UTF-8 BOM CSV export with formula sanitization. |
| 17 | `frontend/src/app/[locale]/admin/broadcasts/page.tsx` | `[CREATE]` | Frontend Admin Page | Two-tab Admin Broadcasts & Email Subscribers workspace (`@/components/ui/tabs`) guarded by `<AdminGuard requiredCapability="manage_platform_settings">`. |
| 18 | `frontend/src/lib/admin/nav.ts` | `[MODIFY]` | Frontend Admin Nav | Adds `/admin/broadcasts` (`labelKey: 'navBroadcasts'`, `icon: 'megaphone'`, `requiredCapabilities: ['manage_platform_settings']`) to `ADMIN_NAV_ITEMS`. |
| 19 | `frontend/src/components/admin/AdminNav.tsx` | `[MODIFY]` | Frontend Admin Nav | Maps `'megaphone'` icon key to `Megaphone` from `lucide-react` in `NavIcon`. |
| 20 | `frontend/src/messages/ar.json` | `[MODIFY]` | Frontend i18n (AR) | Adds Arabic translations for `Admin.navBroadcasts` and `Admin.broadcasts.*` (tabs, 5 segments, subscriber table, CSV export, and channel checkboxes). |
| 21 | `frontend/src/messages/en.json` | `[MODIFY]` | Frontend i18n (EN) | Adds English translations with 100% key parity to `ar.json`. |
| 22 | `frontend/src/tests/AdminBroadcastsSubscribersInvariants.test.ts` | `[CREATE]` | Frontend Test | Verifies 2-tab layout, sidebar nav wiring, 5-segment filters, channel toggles, CSV export trigger, `MASTER.md` Laws 1 & 2, and CSS Logical Properties. |

**Mathematical Reconciliation**: `7 CREATE + 15 MODIFY + 0 DELETE = 22 TOTAL` (`16` Backend files + `6` Frontend files).

---

## Complexity Tracking

> No constitutional violations exist. All capabilities extend existing models (`AdminBroadcast`, `NotificationPreference`, `DatabaseNotification`) and existing controllers/commands without introducing redundant services or third-party dependencies.

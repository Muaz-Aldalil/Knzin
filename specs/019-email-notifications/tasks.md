# Tasks: Email Automation, Transactional Notifications & Marketing Broadcast List (`019-email-notifications`)

**Input**: Design documents from `specs/019-email-notifications/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/email-notifications-contracts.md`, `quickstart.md`) and `docs/precode/019-email-notifications/01-PRD.md` through `06-IMPLEMENTATION_PLAN.md`  
**Prerequisites**: `plan.md` (required), `spec.md` (required for user stories), `research.md`, `data-model.md`, `contracts/email-notifications-contracts.md`

**Tests**: Required by `/test-guard` and `/testing-qa` (The Nine Rules of Test Guard). Every user story includes behavioral verification tasks.

**Organization**: Tasks are grouped by foundational phase and user story (`US1` – `US3`) plus the final `/test-guard` & `/rtl-logical-guard` verification phase. Total planned implementation footprint: **`7 CREATE + 15 MODIFY + 0 DELETE = 22 TOTAL` files** (`16` Backend files + `6` Frontend files).

---

## Phase 1: Foundational Schema & Model Setup (Blocking Prerequisites)

**Purpose**: Add `target_segment` persistence to `admin_broadcasts` (`/database`, `/backend-data`).

- [X] **T001** `[CREATE]` Create additive migration `backend/database/migrations/2026_03_20_100000_add_target_segment_to_admin_broadcasts_table.php` adding `target_segment` (`string('target_segment', 64)->default('all_learners')->after('body_en')`) and composite index `admin_broadcasts_segment_created_idx` (`['target_segment', 'created_at']`) with clean `down()` rollback.
- [X] **T002** `[MODIFY]` Update `backend/app/Models/AdminBroadcast.php` to include `'target_segment'` in `$fillable`.

**Checkpoint**: `admin_broadcasts` schema and `AdminBroadcast` Eloquent model support all 5 canonical audience segments.

---

## Phase 2: User Story 1 — Automated 15-Minute Pre-Draw Reminder Email (Priority: P1) 🎯 MVP

**Goal**: Ensure every active learner holding at least one eligible active draw ticket (`tickets.status = 'active'` and `source_type != 'admin_reserve'`) automatically receives a deduplicated email + in-app alert (`database` + `mail`) 15 minutes before a published draw closes, containing their active ticket count, sample `#KNZ-...` serials, and in-platform `/draws` arena link (`DEC-012`).

**Independent Test**: `php backend/artisan test --filter=DrawNotificationTest`

### Implementation for User Story 1 (`/backend-ops`, `/laravel-mastery`, `/test-guard`)

- [X] **T003** [US1] `[MODIFY]` Update `backend/app/Notifications/LiveDrawAlertNotification.php` to accept `public readonly int $activeTicketCount = 1` and `public readonly array $sampleSerials = []`, render active ticket count and sample serials in `toMail()` and `toArray()['metadata']`, and set the default in-platform `action_url` strictly to `rtrim((string) config('app.frontend_url', 'http://localhost:3000'), '/') . '/draws'` (`DEC-012`).
- [X] **T004** [US1] `[MODIFY]` Update `backend/app/Console/Commands/EvaluateDrawAlertsCommand.php` (`notifications:evaluate-draw-alerts`) so recipient selection filters `users.status = 'active'`, requires `tickets.status = 'active'`, `source_type != 'admin_reserve'`, and `starts_at <= tickets.issued_at <= ends_at` for that draw (ensuring Daily, Weekly, and Monthly draws only notify their respective non-expired ticket holders), checks `NotificationPreference` (`prize_draw_promotions`), and passes `$activeTicketCount` + up to 5 `$sampleSerials` into `LiveDrawAlertNotification`.
- [X] **T005** [US1] `[MODIFY]` Update `backend/tests/Feature/DrawNotificationTest.php` (`test_evaluate_draw_alerts_uses_fallback_url_when_broadcast_url_is_null` and new eligibility assertions) to assert the `/draws` fallback URL (`DEC-012`), verify that `'expired'` tickets and `'admin_reserve'` (`#KNZ-ADM-*`) tickets are excluded, and verify that active ticket count + sample serials are populated in notification metadata.

**Checkpoint**: User Story 1 (`FR-1901` – `FR-1903`) is independently functional and verified by `DrawNotificationTest.php`.

---

## Phase 3: User Story 2 — Complete Transactional Email Suite in 100% USD (`$`) + "إشعار الفرحة الفوري" (`40%` Promoter Commission Email) (Priority: P1)

**Goal**: Complete all transactional lifecycle emails (`AffiliatePayoutStatusNotification` on settle/reject/zero, `AffiliateCommissionEarnedNotification` on `AffiliateCommissionService::creditSalesCommission()` for `$0.80` / `$4.00` `40%` commissions, `WinnerKycNotification` on `DrawLifecycleService::updateWinnerMetadata()`, and USD-pure `OrderConfirmationNotification`) dispatched strictly inside `DB::afterCommit()`.

**Independent Test**: `php backend/artisan test --filter=TransactionalEmailSuiteTest`

### Implementation for User Story 2 (`/backend-api`, `/laravel-mastery`, `/pest-security-guard`)

- [X] **T006** [P] [US2] `[CREATE]` Create `backend/app/Notifications/AffiliatePayoutStatusNotification.php` implementing `ShouldQueue` (`via: ['database', 'mail']`) with deterministic UUIDv5 `"affiliate_payout:{$this->payout->id}:{$this->eventType}"`, supporting `settled`, `rejected`, and `manual_zeroed` events with 100% USD (`$XX.XX`) formatting and `/affiliate` CTA.
- [X] **T007** [US2] `[MODIFY]` Update `backend/app/Services/AffiliatePayoutService.php` (`settlePayout`, `rejectPayout`, `zeroAffiliateBalance`) to dispatch `AffiliatePayoutStatusNotification` inside `DB::afterCommit()` (adding `bool $suppressNotification = false` to `settlePayout` so `zeroAffiliateBalance` dispatches a single consolidated `manual_zeroed` notification with `$totalZeroedCents`).
- [X] **T008** [US2] `[MODIFY]` Update `backend/app/Services/Admin/DrawLifecycleService.php` (`complete` and `updateWinnerMetadata`) to guard `$matchedTicket->source_type !== 'admin_reserve'` and dispatch `WinnerKycNotification` inside `DB::afterCommit()` whenever `$matchedTicket?->user` holds a real non-reserve ticket, deleting any prior `winner_kyc:{$winner->id}` notification row only when `winning_ticket_serial` changed.
- [X] **T009** [P] [US2] `[MODIFY]` Update `backend/app/Notifications/OrderConfirmationNotification.php` (`toMail`) so the order total always formats as `'$' . number_format($this->order->total_amount_cents / 100, 2)` whenever `display_price_label` is null or contains any legacy `IQD` / `د.ع` / `دينار` substring (`DEC-012`).
- [X] **T010** [US2] `[CREATE]` Create `backend/app/Notifications/AffiliateCommissionEarnedNotification.php` (**"إشعار الفرحة الفوري"**, `ShouldQueue`, `via: ['database', 'mail']`, UUIDv5 `"affiliate_commission_earned:{$this->entry->id}"`) formatting the `40%` commission (`$0.80` on a `$2.00` part or `$4.00` on a `$10.00` bundle) and live available USD balance with `/affiliate` CTA, and `[MODIFY]` update `backend/app/Services/AffiliateCommissionService.php` (`creditSalesCommission`) to dispatch it inside `DB::afterCommit()` whenever a new `sales_commission` ledger entry is minted.

**Checkpoint**: User Story 2 (`FR-1904` – `FR-1905`) dispatches all transactional emails after commit in 100% USD (`$`).

---

## Phase 4: User Story 3 — Admin Marketing Broadcasts & Email Subscriber List / CSV Export (Priority: P1)

**Goal**: Provide authorized admins (`manage_platform_settings`) with 5-segment multi-channel (`in_app` + `email`) broadcasts, a paginated/searchable Email Subscriber Directory, UTF-8 BOM CSV export with OWASP formula-injection protection, and the 2-tab `/[locale]/admin/broadcasts` console page.

**Independent Test**: `php backend/artisan test --filter="AdminEmailSubscribersAndBroadcastTest|AdminBroadcastAndPreferencesTest|AdminRoutesCapabilityCoverageTest"` and `npm --prefix frontend test -- src/tests/AdminBroadcastsSubscribersInvariants.test.ts`

### Backend Implementation for User Story 3 (`/backend-http`, `/backend-identity`, `/pest-security-guard`)

- [X] **T011** [US3] `[MODIFY]` Update `backend/app/Http/Controllers/Admin/AdminBroadcastController.php` to:
  - Support all 5 canonical segments (`all_learners`, `course_buyers`, `ticket_holders`, `active_draw_ticket_holders`, `affiliates`) via reusable `applySegmentFilter(Builder $query, string $segment): Builder` (enforcing `users.role = 'user'` and `source_type != 'admin_reserve'`).
  - Persist `target_segment` in `store()` and add `index(Request $request): JsonResponse` returning paginated `AdminBroadcast` history.
  - Add `subscribers(Request $request): JsonResponse` returning paginated subscribers (`withCount` for active/total tickets and completed orders, `withSum` for completed order USD cents) plus `segment_counts`.
  - Add `exportSubscribersCsv(Request $request): StreamedResponse` streaming UTF-8 BOM (`\xEF\xBB\xBF`) CSV via `chunkById(500)` with `sanitizeCsvCell()` formula-injection protection and recording `notification.subscribers_exported` in `AdminAuditLog`.
- [X] **T012** [US3] `[MODIFY]` Register `GET /notifications/broadcasts`, `GET /notifications/subscribers`, and `GET /notifications/subscribers/export` in `backend/routes/api.php` under `Route::middleware('admin.capability:' . AdminCapabilities::MANAGE_PLATFORM_SETTINGS)`, and `[MODIFY]` update `backend/tests/Feature/Admin/AdminRoutesCapabilityCoverageTest.php` from `49` to `52` capability-guarded admin routes.

### Frontend Implementation for User Story 3 (`/impeccable`, `/muaz-skill`, `/taste-design`, `/feature-febe`, `/shadcn-ui`, `/rtl-logical-guard`)

- [X] **T013** [P] [US3] `[MODIFY]` Add bilingual translation keys (`Admin.navBroadcasts` and `Admin.broadcasts.*`) in `frontend/src/messages/ar.json` and `frontend/src/messages/en.json`, and register `/admin/broadcasts` (`labelKey: 'navBroadcasts'`, `icon: 'megaphone'`, `requiredCapabilities: ['manage_platform_settings']`) in `frontend/src/lib/admin/nav.ts` and `frontend/src/components/admin/AdminNav.tsx`.
- [X] **T014** [US3] `[CREATE]` Create `frontend/src/app/[locale]/admin/broadcasts/page.tsx` guarded by `<AdminGuard requiredCapability="manage_platform_settings">` using `@/components/ui/tabs` and KNZiN's `MASTER.md` tokens (`bg-app-bg` `#000000`, `bg-surface` `#0a0d14`, `bg-surface-secondary` `#121622`, `'Tajawal'` `--font-tajawal`): **Tab 1: Compose & History** with 5 segments, `in_app` + `email` channel checkboxes, and solid `bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold min-h-11` Send CTA; **Tab 2: Email Subscribers & CSV Export** with 5 clickable segment KPI cards (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3`), logical `start-3.5` + `ps-10 pe-4` search input, responsive truncated table (`max-w-[180px] truncate` + `title` tooltip) adhering to `MASTER.md` Laws 1 & 2, and solid `bg-emerald-600 hover:bg-emerald-700 text-white font-bold min-h-11` authenticated Blob CSV download.

**Checkpoint**: User Story 3 (`FR-1906` – `FR-1910`) is complete across Backend API and Frontend Admin Console.

---

## Phase 5: Comprehensive Behavioral, UI & Security Verification (`/impeccable`, `/muaz-skill`, `/taste-design`, `/feature-febe`, `/test-guard`, `/testing-qa`, `/rtl-logical-guard`)

**Purpose**: Prove all functional requirements (`FR-1901` – `FR-1910`), security boundaries, financial invariants (`DEC-012`), and UI/RTL laws (`DEC-007`) pass with zero regressions.

- [X] **T015** [P] `[CREATE]` Create `backend/tests/Feature/TransactionalEmailSuiteTest.php` testing `AffiliatePayoutStatusNotification` (`settled`, `rejected`, `manual_zeroed` single-notification batching), `AffiliateCommissionEarnedNotification` (**"إشعار الفرحة الفوري"** on `AffiliateCommissionService::creditSalesCommission()` for `$0.80` on a `$2.00` part and `$4.00` on a `$10.00` bundle, plus zero duplicate notifications on idempotent replay), `WinnerKycNotification` on `DrawLifecycleService::updateWinnerMetadata()` (including re-dispatch when `winning_ticket_serial` changes and exclusion of `admin_reserve` serials), and USD-only `OrderConfirmationNotification`.
- [X] **T016** [P] `[CREATE]` Create `backend/tests/Feature/AdminEmailSubscribersAndBroadcastTest.php` testing all 5 audience segments (`all_learners`, `course_buyers`, `ticket_holders`, `active_draw_ticket_holders`, `affiliates`), search filtering, broadcast history pagination, `403` RBAC rejection for unauthorized users, UTF-8 BOM CSV streaming (`\xEF\xBB\xBF`), OWASP formula sanitization (`'=SUM(1,1)`), and `AdminAuditLog` creation.
- [X] **T017** [P] `[CREATE]` Create `frontend/src/tests/AdminBroadcastsSubscribersInvariants.test.ts` verifying the 2-tab workspace, `/admin/broadcasts` sidebar navigation item, 5-segment filter pills, channel checkboxes (`in_app`, `email`), CSV export trigger, `MASTER.md` Law 1 & Law 2 compliance (`#000000` / `#0a0d14` / `#121622` tokens, zero `#0B1220` or `bg-emerald-500/10 text-emerald-300` tint soup), and 100% CSS Logical Properties, plus run `.agents/skills/impeccable/scripts/impeccable.cmd detect --json frontend/src/app/[locale]/admin/broadcasts/page.tsx` and `python D:\Skills\.agents\skills\muaz-skill\scripts\anti_slop.py`.

---

## Dependencies & Execution Order

1. **Phase 1 (`T001` – `T002`)**: Must execute first so `admin_broadcasts.target_segment` exists before `T011` and `T016`.
2. **Phase 2 (`T003` – `T005`)** and **Phase 3 (`T006` – `T010`)**: Independent of Phase 1; can execute in parallel after `T002`.
3. **Phase 4 (`T011` – `T014`)**: `T011` depends on `T001`/`T002`; `T012` depends on `T011`; `T013` and `T014` can proceed in parallel and connect to the `T011`/`T012` endpoints.
4. **Phase 5 (`T015` – `T017`)**: Executes after Phases 1–4 to verify the full backend and frontend test suites.

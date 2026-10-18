# Pre-Implementation & Acceptance Checklist: Email Automation, Transactional Notifications & Marketing Broadcast List (`019-email-notifications`)

**Purpose**: Authoritative verification checklist across Requirements, Security, Financial Integrity (`DEC-012`), Visual Constitutional Laws (`DEC-007` / `MASTER.md`), Shadcn UI (`@/components/ui/tabs`), and Test Guard (`/test-guard`).  
**Created**: 2026-10-17  
**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/019-email-notifications/spec.md) | [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/019-email-notifications/plan.md)

---

## 1. Automated Pre-Draw Email Engine (`FR-1901` – `FR-1903`)

- [x] **CHK001**: `EvaluateDrawAlertsCommand` (`notifications:evaluate-draw-alerts`, scheduled every 5 minutes in `backend/routes/console.php`) queries published draws (`is_published = true`, `status IN ('upcoming', 'active')`) whose `ends_at` is within `[now(), now()->addMinutes(15)]`.
- [x] **CHK002**: Only active users (`users.status = 'active'`) holding at least one eligible ticket (`tickets.status = 'active'` AND `source_type != 'admin_reserve'`) for that draw are selected. Holders with only `status = 'expired'` tickets or `#KNZ-ADM-*` reserve tickets are strictly excluded.
- [x] **CHK003**: Users with `NotificationPreference` (`prize_draw_promotions = false`) are skipped cleanly without error.
- [x] **CHK004**: `LiveDrawAlertNotification` includes the learner's active ticket count (`$activeTicketCount`) and up to 5 sample serials (`$sampleSerials`) in both `toMail()` and `toArray()['metadata']`, and sets fallback `action_url` strictly to `/draws` (`DEC-012`).
- [x] **CHK005**: Deterministic UUIDv5 key `"draw_15m:{$draw->id}:{$user->id}"` guarantees zero duplicate emails or in-app rows when the scheduler runs repeatedly.

---

## 2. Transactional Email Suite (`FR-1904` – `FR-1905`)

- [x] **CHK006**: `AffiliatePayoutStatusNotification` (`via: ['database', 'mail']`, `ShouldQueue`, `/affiliate` CTA) is dispatched inside `DB::afterCommit()` across `AffiliatePayoutService::settlePayout()`, `rejectPayout()`, and `zeroAffiliateBalance()`.
- [x] **CHK006b**: `AffiliateCommissionEarnedNotification` (**"إشعار الفرحة الفوري"**, `via: ['database', 'mail']`, `ShouldQueue`, UUIDv5 `"affiliate_commission_earned:{$entry->id}"`, `/affiliate` CTA) is dispatched inside `DB::afterCommit()` in `AffiliateCommissionService::creditSalesCommission()` whenever a new `40%` `sales_commission` (`$0.80` or `$4.00`) is minted, with `0` duplicates on idempotent replay.
- [x] **CHK007**: When `zeroAffiliateBalance()` settles multiple pending payouts in one batch, internal `settlePayout(..., suppressNotification: true)` calls suppress per-item notifications so the affiliate receives a single consolidated `manual_zeroed` email + in-app notification.
- [x] **CHK008**: `DrawLifecycleService::complete()` and `updateWinnerMetadata()` guard `$matchedTicket->source_type !== 'admin_reserve'` and dispatch `WinnerKycNotification` inside `DB::afterCommit()` whenever `$matchedTicket?->user` is a real non-reserve learner, preserving UUIDv5 `"winner_kyc:{$winner->id}"` (and deleting any prior `winner_kyc:{$winner->id}` notification row only when `winning_ticket_serial` changed).
- [x] **CHK009**: `OrderConfirmationNotification::toMail()` formats monetary amounts strictly in USD (`$XX.XX`) and strips/replaces any legacy `IQD`/`د.ع` fallback strings (`DEC-012`).

---

## 3. Admin Segmented Broadcasts, Subscriber Directory & CSV Export (`FR-1906` – `FR-1909`)

- [x] **CHK010**: All 4 endpoints (`POST /api/v1/admin/notifications/broadcast`, `GET /api/v1/admin/notifications/broadcasts`, `GET /api/v1/admin/notifications/subscribers`, `GET /api/v1/admin/notifications/subscribers/export`) are protected by `auth:sanctum`, `admin.principal`, and `admin.capability:manage_platform_settings`.
- [x] **CHK011**: `AdminRoutesCapabilityCoverageTest.php` is updated from `49` to `52` capability-guarded admin routes and passes `100%`.
- [x] **CHK012**: All 5 canonical audience segments (`all_learners`, `course_buyers`, `ticket_holders`, `active_draw_ticket_holders`, `affiliates`) are supported across `store()`, `subscribers()`, and `exportSubscribersCsv()`, always filtering `users.role = 'user'` and excluding `source_type = 'admin_reserve'`.
- [x] **CHK013**: `exportSubscribersCsv()` streams UTF-8 BOM (`\xEF\xBB\xBF`) CSV via `chunkById(500)`, neutralizes OWASP CSV formula injection (`=`, `+`, `-`, `@`, `\t`, `\r` prefixed with `'`), and records `notification.subscribers_exported` in `AdminAuditLog`.

---

## 4. Admin UI, Constitutional Laws & RTL/LTR Parity (`FR-1910`)

- [x] **CHK014**: `frontend/src/app/[locale]/admin/broadcasts/page.tsx` uses `@/components/ui/tabs` (**Tab 1: Compose & History**, **Tab 2: Email Subscribers & CSV Export**) and is registered in `frontend/src/lib/admin/nav.ts` and `frontend/src/components/admin/AdminNav.tsx`.
- [x] **CHK015**: `MASTER.md` Law 1 (`NO-TEXT-BADGES`, `NO-BADGE-ICONS`), Law 2 (`NO-MONOCHROME-TINT-SOUP`), and `DEC-012` (100% USD `$`) are strictly enforced across all subscriber rows and KPI cards.
- [x] **CHK016**: 100% CSS Logical Properties (`ps-10`, `start-3.5`, `text-start`) and `<bdi dir="ltr">` on emails, `#KNZ-...` serials, and `$XX.XX` amounts across Arabic (`ar`) and English (`en`).

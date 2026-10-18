# Quickstart & Verification Runbook: Email Automation, Transactional Notifications & Marketing Broadcast List (`019-email-notifications`)

**Feature Branch / Directory**: `specs/019-email-notifications`  
**Pre-Code Authority**: `docs/precode/019-email-notifications/01-PRD.md` through `06-IMPLEMENTATION_PLAN.md`

---

## 1. Prerequisites & Environment Verification

Ensure your local `backend/.env` has valid database and queue settings (for local development, `MAIL_MAILER=log` or Mailpit `127.0.0.1:1025`):

```ini
MAIL_MAILER=log
MAIL_FROM_ADDRESS="noreply@knzin.com"
MAIL_FROM_NAME="KNZiN"
QUEUE_CONNECTION=database
```

Verify active ports before starting servers (multi-server port safety rule — never run blanket `taskkill /F /IM node.exe`):

```powershell
Get-NetTCPConnection -LocalPort 3000,8000 -ErrorAction SilentlyContinue
```

---

## 2. Database Migration Verification (Post-Approval Build Phase)

Once implementation is approved and `T001` is created:

```powershell
php backend/artisan migrate
```

Verify that `admin_broadcasts.target_segment` exists with composite index `admin_broadcasts_segment_created_idx`.

---

## 3. Automated Test Suite Verification (`/test-guard` & `/testing-qa`)

### 3.1 Backend Feature & Security Tests (`php backend/artisan test`)

1. **Automated Pre-Draw Email Engine (`FR-1901` – `FR-1903`)**:
   ```powershell
   php backend/artisan test --filter=DrawNotificationTest
   ```
   - Verifies `php backend/artisan notifications:evaluate-draw-alerts` (`EvaluateDrawAlertsCommand`) detects published draws (`is_published = true`, `status IN ('upcoming', 'active')`) whose `ends_at` is within `[now, now + 15m]`.
   - Verifies that only active users with `tickets.status = 'active'` and `source_type != 'admin_reserve'` receive `LiveDrawAlertNotification` (`database` + `mail`) with `/draws` CTA (`DEC-012`) and `#KNZ-...` serial summary.
   - Verifies that expired ticket holders (`status = 'expired'`), admin reserve tickets (`#KNZ-ADM-*`), and users who opted out (`prize_draw_promotions = false`) receive `0` emails.
   - Verifies deterministic UUIDv5 idempotency (`"draw_15m:{$draw->id}:{$user->id}"`) sends `0` duplicate emails when run repeatedly.

2. **Transactional Email Suite (`FR-1904` – `FR-1905`)**:
   ```powershell
   php backend/artisan test --filter=TransactionalEmailSuiteTest
   ```
   - Verifies `AffiliatePayoutStatusNotification` (`database` + `mail`, `/affiliate` CTA) dispatches inside `DB::afterCommit()` on `settlePayout()`, `rejectPayout()`, and `zeroAffiliateBalance()` with 100% USD (`$XX.XX`) formatting (`DEC-012`).
   - Verifies `AffiliateCommissionEarnedNotification` (**"إشعار الفرحة الفوري"**, `database` + `mail`, `/affiliate` CTA) dispatches inside `DB::afterCommit()` on `AffiliateCommissionService::creditSalesCommission()` for `$0.80` (`$2.00` part) and `$4.00` (`$10.00` bundle) `40%` commissions with zero duplicates on idempotent replay.
   - Verifies `WinnerKycNotification` dispatches inside `DB::afterCommit()` on `DrawLifecycleService::updateWinnerMetadata()` when a real non-reserve learner ticket is selected.
   - Verifies `OrderConfirmationNotification` formats order totals strictly in USD (`$XX.XX`) with zero `IQD`/`د.ع` leakage.

3. **Admin Segmented Broadcasts, Subscriber List & CSV Export (`FR-1906` – `FR-1909`)**:
   ```powershell
   php backend/artisan test --filter="AdminEmailSubscribersAndBroadcastTest|AdminBroadcastAndPreferencesTest|AdminRoutesCapabilityCoverageTest"
   ```
   - Verifies all `52` `api/v1/admin` routes enforce `admin.principal` and `admin.capability:<specific>`.
   - Verifies all 5 segments (`all_learners`, `course_buyers`, `ticket_holders`, `active_draw_ticket_holders`, `affiliates`), dual-channel (`in_app`, `email`) broadcast queuing, `manage_platform_settings` RBAC (`403` for unauthorized), UTF-8 BOM (`\xEF\xBB\xBF`) CSV streaming, and OWASP formula-injection sanitization (`'=SUM(1,1)`).

### 3.2 Frontend Unit & Architectural Invariant Tests

```powershell
npm --prefix frontend test -- src/tests/AdminBroadcastsSubscribersInvariants.test.ts
```

- Verifies `frontend/src/app/[locale]/admin/broadcasts/page.tsx` renders the 2-tab `@/components/ui/tabs` layout (**Tab 1: Compose & History**, **Tab 2: Email Subscribers & CSV Export**), registers `/admin/broadcasts` in `frontend/src/lib/admin/nav.ts` and `AdminNav.tsx`, enforces `MASTER.md` Laws 1 & 2, and uses 100% CSS Logical Properties (`ps-10`, `start-3.5`, `text-start`).

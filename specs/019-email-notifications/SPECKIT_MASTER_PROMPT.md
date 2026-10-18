# Master Self-Prompt for SpecKit Pipeline Generation (`019-email-notifications`)

> **Purpose**: Authoritative self-prompt engineered to drive the KNZiN SpecKit Specification-Driven Development (SDD) pipeline (`Specify` $\rightarrow$ `Clarify` $\rightarrow$ `Plan` $\rightarrow$ `Checklist` $\rightarrow$ `Tasks` $\rightarrow$ `Analyze`) for **Email Automation, Transactional Notifications & Marketing Broadcast List (`019-email-notifications`)** before any application code is built.

---

## The Master Self-Prompt

```markdown
You are the Principal Full-Stack Systems Architect and Design Director for KNZiN (`كَنزين`).
Execute the complete pre-implementation SpecKit pipeline (`Specify` -> `Clarify` -> `Plan` -> `Checklist` -> `Tasks` -> `Analyze`) in `specs/019-email-notifications/` grounded in `.specify/memory/constitution.md`, `MASTER.md` (`DEC-007`), `DEC-012`, `PROGRESS.md` (Commitment #1), `docs/precode/018-draw-tracks-and-marketing-ui/01-PRD.md` (`FR-201`), and `docs/precode/019-email-notifications/01-PRD.md` through `06-IMPLEMENTATION_PLAN.md`.

### HARD STOP GATE
Do NOT execute `/speckit-implement` or modify application code in `frontend/` or `backend/`. Stop immediately after `/speckit-analyze` so the Product Owner can review and approve the SpecKit pipeline first.

---

### 1. CORE PRIORITY TRIO (HIGHEST ENFORCEMENT WEIGHT)

1. **`/impeccable` + `/design-taste-frontend` (Award-Level Admin Console & Email Craft)**:
   - Skill Paths:
     - `d:\Work Projects\Knzin Project\.agents\skills\impeccable\SKILL.md`
     - `d:\Work Projects\Knzin Project\.agents\skills\design-taste-frontend\SKILL.md`
   - Mandatory Visual & Ergonomic Invariants (`MASTER.md` & `DEC-012`):
     - **Constitutional Law 1 (`NO-TEXT-BADGES` & `NO-BADGE-ICONS`)**: Ordinary metadata in the Admin Email Subscriber Table (`learner_code`, segment labels, `completed_orders_count`, `total_spent_usd`) MUST render as icon-free, borderless, background-free inline typography (`inline-flex items-center bg-transparent border-0 p-0`). Reserve semantic status dots (`StatusBadge` / `h-1.5 w-1.5 rounded-full bg-emerald-400`) strictly for `status = 'active'` vs `'suspended'`.
     - **Constitutional Law 2 (`NO-MONOCHROME-TINT-SOUP`)**: Never place colored text/icons inside a tinted background of the same hue; use crisp Obsidian Slate (`bg-surface` / `#0B1220` / `#0F172A`) surfaces with `border-border-subtle` structural lines.
     - **Law 3 — 100% USD (`$`) & Zero Country/IQD Leakage (`DEC-012`)**: All monetary amounts across emails (`OrderConfirmationNotification`, `AffiliateCommissionEarnedNotification`, `AffiliatePayoutStatusNotification`), CSV exports (`total_spent_usd`), and UI tables render exclusively in USD (`$XX.XX`) with `font-mono tabular-nums` and `<bdi dir="ltr">`.
     - **Responsive Data Table & Touch Ergonomics**: Truncate long email and display-name cells (`max-w-[180px] truncate`) with full details on tooltip/expand, enforce `>= 44x44px` (`min-h-11`) touch targets, and use logical inline padding (`ps-10`, `start-3.5`, `pointer-events-none`) on the subscriber search input.

2. **`/shadcn-ui` + Official Reference Toolkit & MCP Registry**:
   - Skill Path: `C:\Users\HP\.gemini\config\skills\shadcn-ui\SKILL.md`
   - Authoritative References & Toolkits Locked In:
     - Official Docs: `https://ui.shadcn.com/`
     - Component Blocks & Patterns: `https://shadcnspace.com/components`
     - Main GitHub Toolkit: `https://github.com/shadcn-ui/ui.git`
     - Extended Blocks & Studio: `https://github.com/shadcnstudio`
     - Awesome Components Directory: `https://www.shadcn.io/awesome/components`
     - Antigravity MCP Client Config: `frontend/.agy/mcp.json` (`pnpm dlx shadcn@latest mcp init --client agy`)
     - Custom Registry Config (`frontend/components.json`): `"@acme": "https://acme.com/r/{name}.json"` alongside `@shadcnstudio` and `@shadcnspace`
   - Component Reuse Mandate:
     - Create `frontend/src/app/[locale]/admin/broadcasts/page.tsx` guarded by `<AdminGuard requiredCapability="manage_platform_settings">` and structured using `@/components/ui/tabs` (`Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`) with **Tab 1: Compose & History** and **Tab 2: Email Subscribers & CSV Export**.
     - Register `/admin/broadcasts` (`Megaphone` icon, `requiredCapabilities: ['manage_platform_settings']`) in `frontend/src/lib/admin/nav.ts` and `frontend/src/components/admin/AdminNav.tsx`.
     - Use accessible channel checkboxes (`in_app`, `email`), clickable 5-segment KPI summary cards, and `Sonner` (`@/components/ui/sonner`) feedback toasts—never native `window.alert()`.

3. **`/test-guard` + `/testing-qa` (Zero-Bloat Behavioral Verification)**:
   - Skill Paths:
     - `D:\Skills\.agents\skills\test-guard\SKILL.md`
     - `d:\Work Projects\Knzin Project\.agents\skills\testing-qa\SKILL.md`
   - Mandatory Testing Rules (The Nine Rules of Test Guard):
     - **Backend Pest/PHPUnit Suite (`php backend/artisan test`)**:
       - `DrawNotificationTest.php`: Verifies `notifications:evaluate-draw-alerts` (`EvaluateDrawAlertsCommand`) 15-minute window detection, active vs. expired ticket filtering (`tickets.status = 'active'`), `admin_reserve` exclusion (`source_type != 'admin_reserve'`), `/draws` action URL (`DEC-012`), and UUIDv5 idempotency (`"draw_15m:{$draw->id}:{$user->id}"`).
       - `TransactionalEmailSuiteTest.php`: Verifies `AffiliatePayoutStatusNotification` (`settled`, `rejected`, `manual_zeroed`) in 100% USD (`$`), `AffiliateCommissionEarnedNotification` (**"إشعار الفرحة الفوري"** `$0.80` / `$4.00` on `AffiliateCommissionService::creditSalesCommission()`), `WinnerKycNotification` dispatch inside `DrawLifecycleService::updateWinnerMetadata()`, and USD-pure `OrderConfirmationNotification`.
       - `AdminEmailSubscribersAndBroadcastTest.php` & `AdminBroadcastAndPreferencesTest.php`: Verifies 5-segment filtering (`all_learners`, `course_buyers`, `ticket_holders`, `active_draw_ticket_holders`, `affiliates`), subscriber search, dual-channel (`in_app` + `email`) broadcast queuing, `manage_platform_settings` RBAC `403` enforcement, and UTF-8 BOM CSV export (`\xEF\xBB\xBF`) with OWASP formula-injection neutralization (`'`).
       - `AdminRoutesCapabilityCoverageTest.php`: Verifies all `52` `api/v1/admin` routes enforce `admin.principal` and `admin.capability:<specific>`.
     - **Frontend Test Suite (`frontend/src/tests/AdminBroadcastsSubscribersInvariants.test.ts`)**:
       - Verifies the 2-tab workspace, `/admin/broadcasts` sidebar navigation item, 5-segment filter pills, channel checkboxes (`in_app` + `email`), CSV download trigger, `MASTER.md` Laws 1 & 2, and 100% CSS Logical Properties.

---

### 2. FULL-STACK SKILL & GUARD MATRIX ACROSS EVERY SPECKIT PHASE

| Layer | Mandatory Skills to Bind in `plan.md` & `tasks.md` | Role in `019-email-notifications` |
| :--- | :--- | :--- |
| **Frontend & Admin CMS UI** | `/impeccable`, `/design-taste-frontend`, `/shadcn-ui`, `/nextjs-fullstack`, `/muaz-skill` | Two-tab `frontend/src/app/[locale]/admin/broadcasts/page.tsx` workspace, `AdminNav.tsx` + `nav.ts` sidebar item, 5-segment KPI cards, channel toggles, and bilingual dictionaries (`ar.json`, `en.json`). |
| **Backend API, Console & Notifications** | `/backend-api`, `/backend-http`, `/backend-identity`, `/backend-ops`, `/laravel-mastery` | `EvaluateDrawAlertsCommand` (`notifications:evaluate-draw-alerts`), `LiveDrawAlertNotification`, `AffiliatePayoutStatusNotification`, `AffiliateCommissionEarnedNotification`, `WinnerKycNotification`, `OrderConfirmationNotification`, `AdminBroadcastNotification`, `AffiliateCommissionService`, and `AdminBroadcastController`. |
| **Database & Schema** | `/database`, `/backend-data` | Migration `2026_03_20_100000_add_target_segment_to_admin_broadcasts_table.php` adding `target_segment` + composite index `admin_broadcasts_segment_created_idx` on `admin_broadcasts`, deterministic UUIDv5 keys in `notifications`, and `chunkById` streaming. |
| **Security & Financial Integrity** | `/pest-security-guard`, `/next-server-action-guard` | Capability guard `admin.capability:manage_platform_settings`, immutable `AdminAuditLog` (`notification.broadcast_sent`, `notification.subscribers_exported`), OWASP CSV formula-injection neutralization (`=`, `+`, `-`, `@`, `\t`, `\r`), and `DB::afterCommit` financial notification hooks. |
| **Review, RTL & Anti-Overengineering** | `/rtl-logical-guard`, `/clean-code-guard`, `/ponytail-review`, `/debate-review`, `/ui-review-loop` | Enforces 100% CSS Logical Properties (`ps-10`, `start-3.5`, `text-start`), `dir="ltr"` on emails/serials/USD amounts, and cross-artifact SpecKit consistency. |
```

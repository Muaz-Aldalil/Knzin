# 06 — Implementation Plan & Task Breakdown: KNZiN Universal Simple App (`@Prof.Ali` Edition)

**Project:** KNZiN (`كنزين`)  
**Feature Scope:** `universal-simple-app` (`specs/017-universal-simple-app/`)  
**Execution Status:** **HOLD MODE (Awaiting Owner `"proceed"` Command)**  
**Date:** 2026-10-15

---

## 1. Execution Dependency Graph

```mermaid
flowchart TD
    P1["Phase 1 [DB]: Brownfield Migration (country_code NULL), Config & USD Seeders (T001-T004)"] --> P2["Phase 2 [Backend]: Services, Controllers & Joy Notifications (T005-T010)"]
    P2 --> P3["Phase 3 [Frontend-UI]: Global Copy Purge (Zero Country Names/IQD/Free), Preserved Feature 016 Mobile Nav + Polymarket Dismissible Bar (T011-T013)"]
    P3 --> P4["Phase 4 [Frontend-UI]: Screen 1 — Polymarket Home Feed, News Ticker, Hall of Fame, 3 Cash Timers, First 20 Courses & Strikethrough Bundle (T014-T016)"]
    P3 --> P5["Phase 5 [Frontend-UI]: Screen 2 — Course Detail, Skippable 2-Q Modal & Post-Payment PDF + MP3 + YouTube Hub (T017-T019)"]
    P3 --> P6["Phase 6 [Frontend-UI]: Screen 3 (/[locale]/affiliate) & Screen 4 (/[locale]/raffle & MobileNavSheet) (T020-T021)"]
    P4 --> P7["Phase 7 [QA/Gate]: Pest Backend Tests, Vitest/Node Invariants, Taste Lint & Precode Audit (T022-T023)"]
    P5 --> P7
    P6 --> P7
```

---

## 2. Master Skills, CLI Tools & MCPs Matrix per Layer

| Layer | Mandatory Skills (`WHEN & HOW`) | CLI Tools & MCPs (`WHEN & HOW`) |
| :--- | :--- | :--- |
| **`[DB]` (Database & Seeders)** | • **`/database`** & **`/backend-data`**: Use when writing `2026_10_15_000001_upgrade_universal_simple_app_schema.php` and updating `CourseCatalogSeeder.php` & `PromotionalDrawSeeder.php`. Preserve `CHAR(36)` `foreignUuid` keys, keep `users.country_code` as `CHAR(2) NULL DEFAULT NULL` (no default country), make `tickets.order_id` nullable with `source_type` + unique `source_reference`, and add compound indexes. | • `php artisan migrate --pretend` (validate DDL before migrating)<br>• `php artisan migrate --force`<br>• `php artisan db:seed --class=CourseCatalogSeeder`<br>• `php artisan db:seed --class=PromotionalDrawSeeder` |
| **`[Backend]` (Laravel 11 Services & API)** | • **`/laravel-mastery`** & **`/backend-api`**: Use when editing `TicketMintingService`, `AffiliateCommissionService`, `AffiliatePayoutService`, `CatalogController`, `LessonPlaybackController`, and `AffiliateDashboardController`. Enforce `DB::transaction()` + `lockForUpdate()` and eager-load `parts` + `withCount` to prevent N+1.<br>• **`/backend-identity`** & **`/pest-security-guard`**: Enforce verified-only 3-signup bonus ticket minting, anti-self-referral, and `CourseEntitlement` anti-IDOR guards. | • `python "D:\Skills\.agents\scripts\agent_os.py" <symbol\|outline\|trace> <target>` (trace callers before editing)<br>• **MCP `sequential-thinking`**: Verify multi-row lock order (`users` → `orders` → `ticket_sequences` / `affiliate_ledger_entries`)<br>• **MCP `stripe`**: Verify USD integer-cent (`200`, `1000`, `1500`) conventions |
| **`[Frontend-UI]` (Next.js 16 Screens 1–4)** | • **`/impeccable`** *(Primary UI Skill)*: Run `impeccable.cmd context --target <file>` before editing; preserve 100% of the Waves 1–5 Polymarket UI and Feature 016 5-Tab Mobile Bottom Bar (`HeaderHUD.tsx` + `MobileNavSheet.tsx`); apply **Persuade Mode** on Screen 1 and **Operate Mode** (`reference/operate.md`, `craft-floor.md`, `distill.md`, `clarify.md`, `harden.md`) on Screens 2–4; enforce `tabular-nums`, `>= 44x44px` tap targets, and all 5 UI states.<br>• **`/design-taste-frontend`** *(Primary Anti-Slop Skill)*: Apply Existing Brand protocol (`--keep palette,type`), `< 2` line headlines, flat tone-stepped surfaces, and prominent `$10 = 12 tickets` vs muted strikethrough `<s>$12</s>` & `<s>6 تذاكر</s>`.<br>• **`/rtl-logical-guard`**, **`/muaz-skill`**, & **`/nextjs-fullstack`**: Enforce logical CSS (`ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`), `<bdi dir="ltr">`, and SSR hydration boundaries. | • `.\.agents\skills\impeccable\scripts\impeccable.cmd context --target <file>`<br>• `node .agents/skills/taste-skill/scripts/lint.mjs <file>` (run after every UI edit)<br>• `python D:\Skills\.agents\skills\muaz-skill\scripts\token_audit.py`<br>• `python D:\Skills\.agents\skills\muaz-skill\scripts\anti_slop.py`<br>• **MCP `context7`**: Query Next.js 16 / `next-intl` / Tailwind v4 docs if needed |
| **`[QA/Gate]` (Verification)** | • **`/test-guard`**, **`/testing-qa`**, **`/clean-code-guard`**, & **`/speckit-converge`**: Audit diffs and verify all backend & frontend invariant tests (including `MobileSocialNavigationInvariants.test.ts`). | • `php artisan test`<br>• `npx tsc --noEmit`<br>• `npm test -- --run`<br>• `python "D:\Skills\.agents\scripts\agent_os.py" precode audit "d:\Work Projects\Knzin Project\docs\precode\universal-simple-app"` |

---

## 3. Phased Task Checklist (`T001` – `T023`)

### Phase 1: Database Schema, Business Config & USD-Only Seeders (`[DB]`)
- [ ] **T001 `[DB]` `[Skills: /database, /laravel-mastery]` `[Tool: agent_os.py trace]`** — Update `backend/config/knzin.php` and `backend/app/Services/PlatformSettingsService.php` (`commission_rate_bps = 4000`, `payout_min_cents = 1500`, `maturation_hours = 0`, `cookie_duration_days = 30`, `signups_per_bonus_ticket = 3`).
- [ ] **T002 `[DB]` `[Skills: /database, /backend-data]` `[Tool: php artisan migrate --pretend]`** — Create additive brownfield migration `backend/database/migrations/2026_10_15_000001_upgrade_universal_simple_app_schema.php` (`draws.tier` adds `'weekly'`; `courses` default `12` tickets + `compare_at_price_cents = 1200` + `compare_at_tickets = 6` + `sales_base_count = 2397`; `course_parts` adds `audio_url`; `users` adds `country_code CHAR(2) NULL DEFAULT NULL` + referral/quiz columns; `tickets` makes `order_id` nullable and adds `source_type` + unique `source_reference`).
- [ ] **T003 `[DB]` `[Skills: /laravel-mastery, /backend-data]` `[Tool: agent_os.py outline]`** — Update Eloquent models `Course.php`, `CoursePart.php`, `User.php`, and `Ticket.php` with new fillables, casts, and relations.
- [ ] **T004 `[DB]` `[Skills: /database, /clean-code-guard]` `[Tool: php artisan db:seed]`** — Update `CourseCatalogSeeder.php` (20+ USD courses, `$2` part = `1` ticket, `$10` bundle = `12` tickets vs `$12`/`6`, `sales_base_count = 2397`, `pdf_url` + `audio_url`) and `PromotionalDrawSeeder.php` (3 USD cash draws: Monthly `$100,000`, Weekly `$30,000`, Daily `$6,000`; zero cars/phones; zero country names or local currency labels).

### Phase 2: Backend Services, Controllers & Instant Joy Notifications (`[Backend]`)
- [ ] **T005 `[Backend]` `[Skills: /laravel-mastery, /pest-security-guard]` `[MCP: sequential-thinking]`** — Update `backend/app/Services/TicketMintingService.php` (`12` bundle ticket fallback + `mintReferralSignupBonusTicket(User $referrer, int $batchNumber)`).
- [ ] **T006 `[Backend]` `[Skills: /backend-identity, /pest-security-guard]` `[Tool: agent_os.py symbol]`** — Update `OtpAuthService.php`, `GoogleAuthService.php`, and `AuthController.php` to link `referred_by_user_id` on verified signup, enforce anti-self-referral, increment `referral_signup_count`, and mint `1` bonus ticket every `3` signups.
- [ ] **T007 `[Backend]` `[Skills: /laravel-mastery, /backend-api]` `[MCP: sequential-thinking, stripe]`** — Update `AffiliateCommissionService.php` (`40%` instant `status = 'available'` when `maturation_hours <= 0` + immediate email & in-app joy notification) and `AffiliatePayoutService.php` (`$15.00` = `1500` cents minimum threshold across `mastercard`, `western_union`, `usdt`).
- [ ] **T008 `[Backend]` `[Skills: /laravel-mastery, /backend-api]` `[Tool: agent_os.py outline]`** — Upgrade `CatalogController.php` to eager-load active `parts`, compute `smart_sales_count` (`2397 + paid_orders_count`), and support `?sort=newest|bestselling&limit=20`.
- [ ] **T009 `[Backend]` `[Skills: /backend-api, /backend-identity]` `[Tool: agent_os.py trace]`** — Upgrade `LessonPlaybackController.php` and `DashboardController.php` to expose `pdf_url`, `audio_url` (`MP3/AAC`), `video_url` (reserved YouTube slot), and `POST /api/v1/learner/interest-quiz` (with `skipped: true` support).
- [ ] **T010 `[Backend]` `[Skills: /backend-api, /laravel-mastery]` `[Tool: agent_os.py outline]`** — Upgrade `AffiliateDashboardController.php` (3-signup progress, Ready Media Kit, Top 5 Weekly Leaderboard with flag icon only & zero country names) and `ActivityController.php` (moving news ticker + `صالة الشرف` Hall of Fame winners with flag icon only & USD prizes).

### Phase 3: Global Bilingual Copy Purge & Preserved Shell + Dismissible Bar (`[Frontend-UI]`)
- [ ] **T011 `[Frontend-UI]` `[Skills: /impeccable, /rtl-logical-guard]` `[Tool: Select-String zero-leakage check]`** — Purge all country names, local currency labels (`IQD` / `د.ع`), and `مجانية` / `ترويجية` from `frontend/src/messages/ar.json` and `en.json`, and add all 4-screen `@Prof.Ali` translation keys.
- [ ] **T012 `[Frontend-UI]` `[Skills: /impeccable, /design-taste-frontend, /rtl-logical-guard]` `[Tools: impeccable.cmd context, taste-skill/scripts/lint.mjs]`** — Create the Polymarket-style dismissible bar `frontend/src/components/layout/HowItWorksBottomBar.tsx` (`💡 كيف يعمل الموقع؟ [X]`) docked directly above the Feature 016 sticky bottom navigation bar (`bottom-16 lg:bottom-0`) and mount it in `SiteFrame.tsx`.
- [ ] **T013 `[Frontend-UI]` `[Skills: /impeccable, /design-taste-frontend, /rtl-logical-guard, /nextjs-fullstack]` `[Tools: taste-skill/scripts/lint.mjs, muaz-skill/scripts/token_audit.py]`** — Preserve 100% of `HeaderHUD.tsx` and `MobileNavSheet.tsx` (Feature 016 5-tab mobile bottom bar & sheet), updating only the wallet currency label from `currencyIqd` to USD (`$`), adding Legal Terms & FAQ link inside `MobileNavSheet.tsx`, and updating `HowItWorksModal.tsx` copy (`$2 = 1 ticket`, `$10 = 12 tickets`, `$100k/$30k/$6k` cash draws, `3` signups = `1` ticket + `40%` cash).

### Phase 4: Screen 1 — Polymarket Home Discovery Feed (`[Frontend-UI]`)
- [ ] **T014 `[Frontend-UI]` `[Skills: /impeccable, /design-taste-frontend, /rtl-logical-guard]` `[Tools: impeccable.cmd context, taste-skill/scripts/lint.mjs]`** — Upgrade `frontend/src/components/layout/ActivityTicker.tsx` to render both the Continuous Moving News Ticker (`الشريط الإخباري المتحرك`) and the Hall of Fame Winners Strip (`صالة الشرف` with photo/avatar, single name, flag icon only, and USD prize).
- [ ] **T015 `[Frontend-UI]` `[Skills: /impeccable, /design-taste-frontend, /rtl-logical-guard]` `[Tool: taste-skill/scripts/lint.mjs]`** — Upgrade `DrawsArena.tsx`, `DrawCard.tsx`, and `types/draws.ts` to render the 3 Cash-Only Urgency Countdown Cards (`Monthly $100,000`, `Weekly $30,000`, `Daily $6,000`) within the preserved Polymarket card design.
- [ ] **T016 `[Frontend-UI]` `[Skills: /impeccable, /design-taste-frontend, /rtl-logical-guard, /muaz-skill]` `[Tools: impeccable.cmd context, taste-skill/scripts/lint.mjs, muaz-skill/scripts/anti_slop.py]`** — Upgrade `CatalogClientView.tsx` and `CourseCard.tsx` (preserving `CourseCard`'s Polymarket layout while removing regional payment strips/hero bloat): render the Opening Tagline, First 20 Courses, Funnel Filter (`الأحدث` / `الأكثر شراءً`), `[➕ عرض المزيد من الكورسات]`, Smart Sales Counter (`2,397+`), `[مشاركة]` button, ownership badge (`✅ تم الشراء`), `$2 = 1 ticket` part CTA, and Golden Bundle CTA (`$10 = 12 tickets` with strikethrough on both `<s>$12</s>` and `<s>6 تذاكر</s>`).

### Phase 5: Screen 2 — Course Detail, Skippable 2-Question Prompt & Post-Payment Media Hub (`[Frontend-UI]`)
- [ ] **T017 `[Frontend-UI]` `[Skills: /impeccable, /design-taste-frontend, /rtl-logical-guard]` `[Tool: taste-skill/scripts/lint.mjs]`** — Upgrade `CourseDetailClientView.tsx`, `CoursePartList.tsx`, and `CheckoutBottomSheet.tsx` to highlight the Golden Bundle (`$10 = 12 tickets` vs `<s>$12</s>` & `<s>6 تذاكر</s>`), show `✅ تم شراء هذا الجزء` on owned parts, and provide 1-tap USD checkout.
- [ ] **T018 `[Frontend-UI]` `[Skills: /impeccable, /rtl-logical-guard]` `[Tool: taste-skill/scripts/lint.mjs]`** — Create `frontend/src/components/quiz/FirstPurchaseInterestModal.tsx` (1-time 2-question post-purchase prompt with an explicit **`[تخطي ⏭️]` (Skip)** button).
- [ ] **T019 `[Frontend-UI]` `[Skills: /impeccable, /design-taste-frontend, /rtl-logical-guard]` `[Tool: taste-skill/scripts/lint.mjs]`** — Create `frontend/src/components/lesson/LessonAudioStage.tsx` and update `LessonPlayerClientView.tsx` & `LearnerDashboardView.tsx` for `[📥 تحميل ملف الكورس (PDF)]`, `[🎧 مشغل صوتي مدمج (MP3/AAC)]`, and `[📺 مساحة مجهزة لفيديو يوتيوب خاص مستقبلاً]`.

### Phase 6: Screen 3 (`🤝 الإحالة`) & Screen 4 (`🏆 السحوبات` & `MobileNavSheet`) (`[Frontend-UI]`)
- [ ] **T020 `[Frontend-UI]` `[Skills: /impeccable, /design-taste-frontend, /rtl-logical-guard, /muaz-skill]` `[Tools: impeccable.cmd context, taste-skill/scripts/lint.mjs, muaz-skill/scripts/token_audit.py]`** — Upgrade `AffiliateDashboardView.tsx`, `AffiliateKpiCards.tsx`, `ReferralLinkCard.tsx`, and `PayoutRequestModal.tsx` (`30-day cookie`, `3 signups = 1 ticket`, `40% instant cash`, `$15.00` minimum payout via `MasterCard / Western Union / USDT`, Ready Media Kit, and Top 5 Weekly Promoters Leaderboard with flag icon only & zero country names).
- [ ] **T021 `[Frontend-UI]` `[Skills: /impeccable, /design-taste-frontend, /rtl-logical-guard]` `[Tool: taste-skill/scripts/lint.mjs]`** — Upgrade `frontend/src/app/[locale]/draws/page.tsx`, `raffle/page.tsx`, and `TicketsPageView.tsx` (reassurance banner *"تذاكرك فعالة لكل السحوبات القادمة"*, active `#KNZ-...` serials, 3 cash timers, past draw winners, and YouTube live link).

### Phase 7: End-to-End Automated Verification & Quality Gates (`[QA/Gate]`)
- [ ] **T022 `[QA/Gate]` `[Skills: /test-guard, /testing-qa, /pest-security-guard]` `[Tool: php artisan test]`** — Create `backend/tests/Feature/UniversalSimpleAppTest.php` and verify 100% backend test pass rate.
- [ ] **T023 `[QA/Gate]` `[Skills: /test-guard, /testing-qa, /impeccable, /design-taste-frontend, /speckit-converge]` `[Tools: npx tsc --noEmit, npm test -- --run, taste-skill/scripts/lint.mjs, muaz-skill/scripts/quality_gate.py, agent_os.py precode audit]`** — Create `frontend/src/tests/UniversalSimpleAppInvariants.test.ts` and verify 100% frontend typecheck, invariant test (including `MobileSocialNavigationInvariants.test.ts`), and anti-slop pass rate.

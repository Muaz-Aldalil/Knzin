# Tasks: KNZiN Universal 4-Screen Promotional & Interactive Ecosystem (`017-universal-simple-app`)

**Input**: Design documents from `/specs/017-universal-simple-app/`, `/docs/precode/universal-simple-app/`, [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [design-system/knzin/MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/design-system/knzin/MASTER.md), and [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md)
**Prerequisites**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/017-universal-simple-app/plan.md), [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/017-universal-simple-app/spec.md), [01-PRD.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/universal-simple-app/01-PRD.md), [02-TRD.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/universal-simple-app/02-TRD.md), [03-APP_FLOW.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/universal-simple-app/03-APP_FLOW.md), [04-DESIGN_BRIEF.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/universal-simple-app/04-DESIGN_BRIEF.md), [05-BACKEND_SCHEMA.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/universal-simple-app/05-BACKEND_SCHEMA.md), [06-IMPLEMENTATION_PLAN.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/universal-simple-app/06-IMPLEMENTATION_PLAN.md)

## Execution Matrix: Design Locks (`MASTER.md` & `DESIGN.md`), Skills, CLI Tools & MCPs

> **Lean Batch Execution Rule (Zero Tool/Context Exhaustion)**:
> - **Do NOT re-read `SKILL.md` files or run CLI linters/MCPs on every individual task.** All skill rules are already distilled into [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [data-model.md](file:///d:/Work%20Projects/Knzin%20Project/specs/017-universal-simple-app/data-model.md), and [quickstart.md](file:///d:/Work%20Projects/Knzin%20Project/specs/017-universal-simple-app/quickstart.md).
> - Apply the skill rules **inline while writing code** in parallel batches, and run CLI verification tools **only once at Phase Boundaries** (once after Backend `T001`–`T010`, and once after Frontend `T011`–`T020` in `Phase 7`). Only call MCPs if a genuine blocker arises.

Every frontend task (`T011`–`T020`, `T023`) is governed by [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md) and [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), including the two hard visual laws:
1. **Law 1 (`NO-TEXT-BADGES`)**: Ordinary informational text, counters (`🔥 تم الشراء 2,397+ مرة`), ticket counts (`+1 تذكرة سحب`, `+6 تذاكر سحب`), tier labels (`السحب الشهري`, `السحب الأسبوعي`, `السحب اليومي`), cookie notices, and ticket sources must render as **borderless, background-free inline typography (`inline-flex items-center gap-1.5 bg-transparent border-0 p-0`)** — NEVER wrapped in pill/box badges (`px-* py-* rounded-* bg-*`).
2. **Law 2 (`NO-MONOCHROME-TINT-SOUP`)**: Icons and text must **NEVER** sit on a background of the same color family (e.g., BANNED: `bg-primary/12 text-primary`, `bg-emerald-500/10 text-emerald-400`, `bg-amber-500/10 text-amber-400`, `bg-rose-500/10 text-rose-400`). Icons and text sit directly on neutral dark surfaces (`bg-transparent` or `bg-surface-secondary`), and primary CTAs use solid fills with contrasting text (`bg-primary text-white`, `bg-emerald-600 text-white`).

- **Primary UI Skills**:
  - [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md): Read alongside [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md) and [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md) before any frontend task (`T011`–`T020`) to enforce visual hierarchy, cognitive load reduction, responsive behavior, micro-interactions, and 5-state UI matrix coverage (`Loading`, `Empty`, `Error`, `Success`, `Partial/Locked`).
  - [`/design-taste-frontend`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/taste-skill/SKILL.md) & [`/stitch-design-taste`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/stitch-skill/SKILL.md): Read before building/refining Screen 1 (`T013`–`T015`), Screen 2 (`T016`–`T018`), Screen 3 (`T019`), and Screen 4 (`T020`) to preserve the `Polymarket / Kalshi` high-contrast dark obsidian + emerald + gold FOMO aesthetic with zero text badges and zero same-color icon/text background tints.
  - [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md): Enforce CSS logical properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`) across all RTL/LTR components and verify zero physical directional leaks.
  - [`/muaz-skill`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/muaz-skill/SKILL.md): Run `quality_gate.py`, `anti_slop.py`, and `token_audit.py` against `design-system/knzin/MASTER.md`.
  - [`/nextjs-fullstack`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/nextjs-fullstack/SKILL.md): Enforce Next.js 16 App Router Server vs Client Component boundaries and `next-intl` dictionary completeness.
- **Primary DB & Backend Skills**:
  - [`/database`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/database/SKILL.md) & [`/backend-data`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-data/SKILL.md): Read before writing migrations and seeders (`T001`–`T004`) to enforce expand-and-contract safety, foreign key integrity, idempotent unique keys, and zero N+1 queries.
  - [`/laravel-mastery`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/laravel-mastery/SKILL.md), [`/backend-api`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-api/SKILL.md), & [`/backend-identity`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-identity/SKILL.md): Read before modifying Laravel 12 services and controllers (`T005`–`T010`) to enforce `declare(strict_types=1);`, `DB::transaction()` + `lockForUpdate()`, and Sanctum RBAC.
  - [`/pest-security-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/pest-security-guard/SKILL.md), [`/test-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/test-guard/SKILL.md), & [`/clean-code-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/clean-code-guard/SKILL.md): Run after backend and frontend implementation (`T021`–`T023`).

---

## Phase 1: Database Schema Expand-and-Contract & Seeders (DB Layer)

**Purpose**: Extend existing brownfield MySQL/SQLite tables additively without destructive column drops and update seeders for the `$100k / $30k / $6k` cash draws and `2,397+` course base sales counters.

- [x] **T001** [US1, US2] Create additive migration `backend/database/migrations/2026_10_15_000001_add_universal_catalog_and_media_columns.php` expanding `courses` (`sales_base_count` default `2397`, `compare_at_price_cents` default `1200`, `compare_at_tickets` default `6`, `short_description_ar`, `short_description_en`) and `course_parts` (`pdf_url`, `audio_url`, `audio_title_ar`, `audio_title_en`, `video_url`, `preview_summary_ar`, `preview_summary_en`).
  - **Skills**: [`/database`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/database/SKILL.md), [`/backend-data`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-data/SKILL.md)
  - **Tools**: `python D:\Skills\.agents\scripts\agent_os.py sql`, `php artisan migrate --pretend`
  - **MCPs**: `sequential-thinking` (verify column nullability and index placement on `[is_published, sales_base_count]` and `[is_published, created_at]`)
  - **When & How**: Inspect `backend/database/migrations/2026_03_29_225444_create_courses_table.php` and `2026_03_29_225444_create_course_parts_table.php` first; use `Schema::hasColumn()` guards so migration is safely re-runnable across SQLite and MySQL.

- [x] **T002** [US2, US3] Create additive migration `backend/database/migrations/2026_10_15_000002_add_interest_quiz_and_nullable_order_tickets.php` expanding `users` (`country_code CHAR(2) NULL DEFAULT NULL`, `interest_answers_json JSON NULL`, `interest_quiz_completed_at TIMESTAMP NULL`), making `tickets.order_id` nullable (`NULL` for `referral_signup_bonus` tickets), and adding `tickets.source_type` (`VARCHAR(32) DEFAULT 'course_purchase'`) + `tickets.source_reference` (`VARCHAR(64) NULL UNIQUE`).
  - **Skills**: [`/database`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/database/SKILL.md), [`/backend-data`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-data/SKILL.md)
  - **Tools**: `python D:\Skills\.agents\scripts\agent_os.py sql`
  - **MCPs**: `sequential-thinking` (verify SQLite/MySQL foreign key compatibility when altering `tickets.order_id` to `nullable()`)
  - **When & How**: Ensure `users.country_code` has `NULL` default (`->nullable()->default(null)`) with zero hardcoded country defaults, and `tickets.source_reference` enforces database-level idempotency (`signup_bonus_{referrer_id}_batch_{n}`) so duplicate bonus tickets can never be minted under concurrent requests.

- [x] **T003** [US1] Update `backend/database/seeders/CourseCatalogSeeder.php` and `backend/app/Models/Course.php` + `backend/app/Models/CoursePart.php` (`$fillable` and `$casts`) to populate `sales_base_count` (`>= 2397`), `compare_at_price_cents` (`1200`), `compare_at_tickets` (`6`), `short_description_ar/en`, and part delivery metadata (`pdf_url`, `audio_url`, `audio_title_ar/en`, `video_url`, `preview_summary_ar/en`).
  - **Skills**: [`/laravel-mastery`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/laravel-mastery/SKILL.md), [`/backend-data`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-data/SKILL.md)
  - **Tools**: `php artisan db:seed --class=CourseCatalogSeeder`
  - **MCPs**: `context7` (Laravel 12 Eloquent casts & seeders if needed)
  - **When & How**: Preserve all 20 existing courses (`course-01`..`course-20`) and 100 parts (`5` parts per course at `$2.00` (`200` cents) / `$10.00` (`1000` cents) full bundle) while enriching each course and part with realistic bilingual summaries and audio/PDF/YouTube metadata.

- [x] **T004** [US1, US4] Update `backend/database/seeders/PromotionalDrawSeeder.php` so the 3 active draws represent the exact cash-only prize structure: Monthly `$100,000` (`10000000` cents), Weekly `$30,000` (`3000000` cents), and Daily `$6,000` (`600000` cents), removing any physical car/gold or `"مجانية / ترويجية"` prize copy.
  - **Skills**: [`/laravel-mastery`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/laravel-mastery/SKILL.md), [`/database`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/database/SKILL.md)
  - **Tools**: `php artisan db:seed --class=PromotionalDrawSeeder`
  - **MCPs**: None
  - **When & How**: Update `PromotionalDrawSeeder.php` prize `value_cents` and bilingual titles (`🏆 السحب الشهري — $100,000`, `🗓️ السحب الأسبوعي — $30,000`, `⏱️ السحب اليومي — $6,000`) with `currency = 'USD'`.

---

## Phase 2: Backend Services — Referral Dual-Track, 40% Instant Cash, $15 Payout & Ticket Minting (Backend Layer)

**Purpose**: Align backend business logic in `backend/app/Services/` and `backend/config/knzin.php` with the universal USD-only model, `3` verified signups = `1` bonus ticket, `40%` instant available cash commission + joy notification, and `$15.00` minimum payout across `MasterCard`, `Western Union`, and `USDT`.

- [x] **T005** [P] [US3] Update `backend/config/knzin.php` and `backend/app/Services/PlatformSettingsService.php` defaults: set `affiliate_commission_rate_bps` to `4000` (`40%`), `affiliate_maturation_hours` to `0` (instant credit to `available`), `affiliate_payout_min_cents` to `1500` (`$15.00`), `referral_signup_ticket_threshold` to `3`, and supported payout methods to `['mastercard', 'western_union', 'usdt']`. Remove all `IQD` exchange rate settings.
  - **Skills**: [`/laravel-mastery`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/laravel-mastery/SKILL.md), [`/backend-api`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-api/SKILL.md)
  - **Tools**: `python D:\Skills\.agents\scripts\agent_os.py symbol PlatformSettingsService`
  - **MCPs**: None
  - **When & How**: Inspect `PlatformSettingsService.php` and `config/knzin.php`; update fallback constants and seed values so any environment without DB overrides defaults to `4000` bps, `0` maturation hours, and `1500` cents (`$15.00`).

- [x] **T006** [US3, US4] Extend `backend/app/Services/TicketMintingService.php` with `mintReferralSignupBonusTicket(User $referrer, int $batchNumber): ?Ticket` and hook it into `backend/app/Services/OtpAuthService.php` (`verifyOtp`) and `backend/app/Services/GoogleAuthService.php` so every `3` verified referred user signups (`floor($verifiedReferredCount / 3)`) atomically mints `1` active `#KNZ-...` ticket (`order_id = null`, `source_type = 'referral_signup_bonus'`, `source_reference = "signup_bonus_{$referrer->id}_batch_{$b}"`).
  - **Skills**: [`/laravel-mastery`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/laravel-mastery/SKILL.md), [`/backend-identity`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-identity/SKILL.md), [`/backend-data`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-data/SKILL.md)
  - **Tools**: `python D:\Skills\.agents\scripts\agent_os.py trace TicketMintingService`
  - **MCPs**: `sequential-thinking` (verify race-condition safety using `DB::transaction()` + `lockForUpdate()` on referrer user row + unique `source_reference` index)
  - **When & How**: In `OtpAuthService::verifyOtp()` and `GoogleAuthService`, after a referred user's `ReferralAttribution` exists and the user is verified, invoke `TicketMintingService::checkAndMintReferralSignupBonus($referrer)` inside a database transaction.

- [x] **T007** [US3] Update `backend/app/Services/AffiliateCommissionService.php` and `backend/app/Services/AffiliatePayoutService.php` (+ `backend/app/Models/AffiliatePayout.php` constants):
  1. Credit `40%` (`4000` bps = `$0.80` on `$2.00` part, `$4.00` on `$10.00` full course) immediately with `status = 'available'` (`available_at = now()`) when `maturation_hours == 0`.
  2. Dispatch instant email & database notification (`AffiliateSaleJoyNotification`: *"مبروك! ربحك زاد $0.80 الآن بسبب عملية شراء جديدة"* / *"$4.00"* for full bundle).
  3. Enforce `$15.00` (`1500` cents) minimum withdrawal in `AffiliatePayoutService::requestPayout()` and validate `payout_method` in `['mastercard', 'western_union', 'usdt']` (keeping legacy constants readable for old rows only).
  - **Skills**: [`/laravel-mastery`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/laravel-mastery/SKILL.md), [`/backend-api`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-api/SKILL.md), [`/pest-security-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/pest-security-guard/SKILL.md)
  - **Tools**: `python D:\Skills\.agents\scripts\agent_os.py trace AffiliateCommissionService`
  - **MCPs**: `sequential-thinking` (verify idempotency of commission credit and refund reversal when `status` is `available`)
  - **When & How**: Inspect `AffiliateCommissionService.php` and `AffiliatePayoutService.php`; ensure `reverseCommissionForOrder()` also handles `available` entries if not yet attached to a payout (`affiliate_payout_id IS NULL`).

---

## Phase 3: Backend API Controllers & Resources (Catalog, Media Delivery, Interest Prompt & Affiliate Hub)

**Purpose**: Expose the updated data contracts across existing API v1 controllers (`CatalogController`, `CourseResource`, `CoursePartResource`, `LessonPlaybackController`, `DashboardController`, `AffiliateDashboardController`, `ActivityController`, `AuthController`).

- [x] **T008** [US1, US2] Update `backend/app/Http/Controllers/Api/V1/CatalogController.php`, `backend/app/Http/Resources/Api/V1/CourseResource.php`, and `backend/app/Http/Resources/Api/V1/CoursePartResource.php` (`GET /api/v1/courses` and `GET /api/v1/courses/{slug}`):
  - Support `?sort=newest|bestselling&limit=20` on `GET /api/v1/courses` (defaulting to first `20` courses).
  - Eager-load `parts` and paid orders count (`withCount(['orderItems as paid_orders_count' => ...])`) with zero N+1 queries.
  - Return `smart_sales_count` (`sales_base_count + paid_orders_count`), `compare_at_price_cents` (`1200`), `compare_at_tickets` (`6`), `short_description_ar/en`, and per-part preview metadata (`preview_summary_ar/en`, `has_pdf`, `has_audio`, `has_video_slot`) + authenticated user ownership flags (`is_owned`).
  - **Skills**: [`/backend-api`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-api/SKILL.md), [`/laravel-mastery`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/laravel-mastery/SKILL.md)
  - **Tools**: `python D:\Skills\.agents\scripts\agent_os.py trace CatalogController`
  - **MCPs**: None
  - **When & How**: Update `CatalogController::index()` cache key to include `sort` and `limit`, eager-load `parts`, and update `CourseResource` + `CoursePartResource` to serialize the new fields cleanly in USD cents.

- [x] **T009** [US2] Update `backend/app/Http/Controllers/Api/V1/LessonPlaybackController.php`, `backend/app/Services/MediaProtectionService.php`, and `backend/app/Http/Controllers/Api/V1/DashboardController.php` + add `POST /api/v1/learner/interest-quiz`:
  - Return the 3-item post-purchase payload for owned parts: signed `pdf_download_url`, `audio_stream_url` + `audio_title_ar/en`, and `youtube_embed_url` (nullable slot with `video_slot_ready: true`).
  - Add `POST /api/v1/learner/interest-quiz` (or `skipped: true`) storing `interest_answers_json` and `interest_quiz_completed_at = now()` on `users`, and expose `needs_interest_quiz` (`bool`: user has `>= 1` paid order and `interest_quiz_completed_at === null`) in `AuthController::me()` and `DashboardController::index()`.
  - **Skills**: [`/backend-api`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-api/SKILL.md), [`/backend-identity`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-identity/SKILL.md), [`/pest-security-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/pest-security-guard/SKILL.md)
  - **Tools**: `python D:\Skills\.agents\scripts\agent_os.py trace LessonPlaybackController`
  - **MCPs**: None
  - **When & How**: Enforce anti-IDOR ownership verification in `LessonPlaybackController::stream()` (`CourseEntitlement` check) so unentitled users receive `403 Forbidden` and never receive `pdf_download_url` or `audio_stream_url`.

- [x] **T010** [US1, US3] Update `backend/app/Http/Controllers/Api/V1/AffiliateDashboardController.php` (`GET /api/v1/affiliate/dashboard`) and `backend/app/Http/Controllers/Api/V1/ActivityController.php` (`GET /api/v1/activity/recent`):
  - In `AffiliateDashboardController::index()`: remove `unpaid_available_iqd`, update fallback constants to `payout_min_cents = 1500` (`$15.00`) and `commission_rate_bps = 4000` (`40%`), and return `signup_bonus` (`verified_referred_signups`, `progress_toward_next_ticket` (`0..2`), `signups_needed_for_next_ticket` (`1..3`), `bonus_tickets_earned`), `media_kit` (`3` videos, `3` images, `1` copyable promo text), and `weekly_leaderboard` (Top 5 promoters this week with `first_name`, optional `country_code` 2-letter ISO code only, zero country names, and `weekly_earned_cents`).
  - In `ActivityController`: sanitize `getCuratedBulletins()` (remove `'تذاكر سحب مجانية ترويجية'` on line 102 and replace with `'تذاكر سحب رسمية مرفقة'`), return `hall_of_fame_winners` (`صالة الشرف`: avatar, first name, optional 2-letter `country_code` flag code only, zero country names, and USD prize amount), and ensure all live ticker events output optional flag code + USD only with zero country name strings.
  - **Skills**: [`/backend-api`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-api/SKILL.md), [`/laravel-mastery`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/laravel-mastery/SKILL.md)
  - **Tools**: `python D:\Skills\.agents\scripts\agent_os.py trace AffiliateDashboardController`
  - **MCPs**: None
  - **When & How**: Inspect `AffiliateDashboardController.php` lines 74, 134, 145 and `ActivityController.php` line 102 before editing.

---

## Phase 4: Frontend Shell, Sticky Bottom Explainer & Bilingual Dictionaries (UI Foundation)

**Purpose**: Preserve the Feature 016 5-Tab Mobile Bottom Navigation and Polymarket dark UI while removing country names, removing `"مجانية / ترويجية"` terminology, and adding the persistent `"How the Website Works"` bottom explainer bar + modal in strict compliance with [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md) and [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md).

- [x] **T011** [P] [US1, US2, US3, US4] Update `frontend/messages/ar.json` and `frontend/messages/en.json` + audit `frontend/src/` for country names and `"مجانية / ترويجية"` terminology:
  - Add the exact opening tagline: `«كنزين : حيث تلتقي خبرة المستشارين الاقتصاديين بفرصة الفوز لتمويل مشروعك الشخصي»`.
  - Replace all occurrences of `"تذكرة مجانية"` / `"تذاكر سحب مجانية"` / `"ترويجية"` with `"تذكرة سحب مرفقة"` (`Included Draw Ticket`) or `"تذكرة مكافأة دعوة"` (`Invite Bonus Ticket`).
  - Remove all country names (`العراق`, `السعودية`, `مصر`, `الإمارات`, `الأردن`, `Iraq`, `IQD`, `د.ع`, `ar-IQ`, Iraqi Consumer Protection Law references) from dictionaries, mocks, and components.
  - **Design Locks & Skills**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md), [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)
  - **Tools**: `python D:\Skills\.agents\scripts\agent_os.py regex`
  - **MCPs**: None
  - **When & How**: Search across `frontend/messages/` and `frontend/src/` for `مجانية`, `ترويجية`, `IQD`, `د.ع`, `العراق`, `Iraq`, `ar-IQ` and replace cleanly in both locales (`ar` and `en`).

- [x] **T012** [US1] Create `frontend/src/components/layout/HowItWorksBottomBar.tsx` and `frontend/src/components/layout/HowItWorksModal.tsx`, and mount inside `frontend/src/components/layout/SiteFrame.tsx` while preserving `HeaderHUD.tsx` and `MobileNavSheet.tsx` (Feature 016 5-tab mobile bottom nav):
  - Position `HowItWorksBottomBar` cleanly (`bottom-16 lg:bottom-0`) so it never overlaps the `h-16` 5-tab mobile bottom navigation bar (`MobileNavSheet.tsx`).
  - Enforce **Law 1 (`NO-TEXT-BADGES`)** and **Law 2 (`NO-MONOCHROME-TINT-SOUP`)**: render step indicators and icons on neutral dark surfaces (`bg-surface-secondary` / `bg-transparent`) with zero same-color background tinting.
  - Clicking `[ 💡 كيف يعمل الموقع؟ اضغط هنا للشرح السريع ]` opens `HowItWorksModal.tsx` with the 3-step visual summary (`1. اشترِ وتعلّم ($2 / $10)` → `2. استلم تذاكر السحب المرفقة فوراً` → `3. ادخل السحب اليومي $6,000 والأسبوعي $30,000 والشهري $100,000 أو اربح 40% كاش من الإحالة`).
  - **Design Locks & Skills**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md), [`/design-taste-frontend`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/taste-skill/SKILL.md), [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)
  - **Tools**: `python D:\Skills\.agents\scripts\agent_os.py ui-audit`
  - **MCPs**: None
  - **When & How**: Inspect `SiteFrame.tsx` and `MobileNavSheet.tsx` first; ensure logical properties (`ps-*`, `pe-*`, `start-*`, `end-*`) and keyboard `Esc` / backdrop close accessibility.

---

## Phase 5: Screen 1 (`/`) — Promotional & Interactive FOMO Storefront

**Purpose**: Implement the exact `@Prof.Ali` Screen 1 visual hierarchy on `/[locale]/page.tsx`: Opening Brand Tagline → Live News Ticker → Hall of Fame Strip (`صالة الشرف`) → 3 Cash Countdown Timers (`$100k` Monthly, `$30k` Weekly, `$6k` Daily) → Funnel Filter + First 20 Courses (`2,397+` smart sales counter, `$2` part / `$10` bundle with strikethrough `$12` & `6` vs `5` tickets) → Unified Referral & Cash Promo Banner.

- [x] **T013** [US1] Update `frontend/src/components/catalog/ActivityTicker.tsx` and create `frontend/src/components/catalog/HallOfFameStrip.tsx`:
  - `ActivityTicker.tsx`: Render continuous live purchases (`20 كورس تم شراؤه...`) and winner alerts showing first name, optional flag emoji/icon only (zero country names), and USD amount (`$...`) as **borderless inline text (`NO-TEXT-BADGES`, `NO-MONOCHROME-TINT-SOUP`)**.
  - `HallOfFameStrip.tsx` (`صالة الشرف`): Directly below the ticker, render winner cards (`bg-surface border border-border-subtle rounded-xl p-3`) with avatar image, first name, optional flag emoji only (zero country names), and borderless inline USD prize (`+$5,000` in `font-mono font-bold text-emerald-400` with **zero emerald background pill**).
  - **Design Locks & Skills**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md), [`/design-taste-frontend`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/taste-skill/SKILL.md), [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)
  - **Tools**: `python D:\Skills\.agents\skills\muaz-skill\scripts\anti_slop.py`
  - **MCPs**: None
  - **When & How**: Consume `GET /api/v1/activity/recent` (`events` + `hall_of_fame_winners`); render flag icon only when `country_code` is a valid 2-letter ISO code (`countryCodeToFlagEmoji(code)`), never rendering any country name text or pill badges.

- [x] **T014** [US1, US4] Update `frontend/src/components/draws/DrawsArena.tsx` and `frontend/src/components/draws/DrawCard.tsx`:
  - Display the 3 cash-only FOMO countdown cards side-by-side (`grid-cols-1 md:grid-cols-3`) directly below the Hall of Fame strip:
    1. **Monthly (`🏆 السحب الشهري`)**: **`$100,000`** (`tabular-nums` live countdown)
    2. **Weekly (`🗓️ السحب الأسبوعي`)**: **`$30,000`** (`tabular-nums` live countdown)
    3. **Daily (`⏱️ السحب اليومي`)**: **`$6,000`** (`tabular-nums` live countdown)
  - Enforce **Law 1 (`NO-TEXT-BADGES`)** and **Law 2 (`NO-MONOCHROME-TINT-SOUP`)**:
    - Remove pill badges on tier titles (`DrawCard.tsx` lines 75–85) and render tier titles as clean borderless eyebrow text (`inline-flex items-center gap-1.5 text-xs font-bold`).
    - Replace `bg-primary/12 text-primary` on `DrawCard.tsx` line 158 with solid `bg-primary hover:bg-primary-hover text-white`.
    - Remove any car/gold prize imagery, `IQD` approximations (`approxIqd` on line 93), or `"سحب ترويجي مجاني"` text.
  - **Design Locks & Skills**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md), [`/design-taste-frontend`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/taste-skill/SKILL.md), [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)
  - **Tools**: `python D:\Skills\.agents\skills\muaz-skill\scripts\token_audit.py`
  - **MCPs**: None
  - **When & How**: Inspect `DrawsArena.tsx` and `DrawCard.tsx` lines 50–165 before editing.

- [x] **T015** [US1] Update `frontend/src/components/catalog/CatalogClientView.tsx` and `frontend/src/components/catalog/CourseCard.tsx`:
  - Render the opening brand tagline (`«كنزين : حيث تلتقي خبرة المستشارين الاقتصاديين بفرصة الفوز لتمويل مشروعك الشخصي»`) at the top of the storefront.
  - Add the Funnel Filter (`⏳ الأحدث (Newest)` | `🔥 الأكثر شراءً (Best-Selling)`) and display the **First 20 Courses**.
  - On each `CourseCard.tsx`, enforce **Law 1 (`NO-TEXT-BADGES`)** and **Law 2 (`NO-MONOCHROME-TINT-SOUP`)**:
    - Remove `px-2 py-0.5 rounded-md bg-surface-secondary` around the ticket count on `CourseCard.tsx` line 60; render parts count, ticket count, and smart purchase counter (`🔥 تم الشراء 2,397+ مرة`) as clean borderless inline text (`inline-flex items-center gap-1.5 text-xs font-semibold`).
    - Replace `bg-primary/12 hover:bg-primary text-primary` on `CourseCard.tsx` line 126 with solid `bg-primary hover:bg-primary-hover text-white font-bold`.
    - Render the two high-contrast action buttons:
      1. Secondary (`bg-surface-secondary hover:bg-surface-elevated text-content-primary border border-border-subtle`): `[شراء جزء بـ $2 + 1 تذكرة سحب]`
      2. Primary (`bg-primary hover:bg-primary-hover text-white`): `[⚡ الكورس كامل بـ $10 (بدل $12) + 6 تذاكر سحب (بدل 5)]` (with visible `<del>` strikethrough on `$12` and `5`).
  - Below the 20 courses, render the unified Referral & Cash Promo Banner (`ادعُ 3 أصدقاء = 1 تذكرة مكافأة دعوة | أو اربح 40% كاش فوري بالدولار`) linking to `/[locale]/affiliate`.
  - **Design Locks & Skills**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md), [`/design-taste-frontend`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/taste-skill/SKILL.md), [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md), [`/muaz-skill`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/muaz-skill/SKILL.md)
  - **Tools**: `python D:\Skills\.agents\skills\muaz-skill\scripts\quality_gate.py`
  - **MCPs**: None
  - **When & How**: Inspect `CourseCard.tsx` lines 55–130 and `CatalogClientView.tsx` before editing.

---

## Phase 6: Screen 2 (`/courses/[slug]` & `/dashboard`), Screen 3 (`/affiliate`) & Screen 4 (`/raffle` & `/draws`)

**Purpose**: Complete the remaining 3 core screens of the 4-screen ecosystem in strict compliance with [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md) and [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md): Course Detail & Post-Purchase 3-Item Media Hub + 1-Time Skippable Interest Modal (Screen 2), Unified Referral Hub (Screen 3), and My Tickets & Live Draws Arena (Screen 4).

- [x] **T016** [US2] Update `frontend/src/components/catalog/CourseDetailClientView.tsx` and `frontend/src/components/catalog/CoursePartList.tsx`:
  - Show full course overview, what the learner will gain, and the 5 parts (`الأجزاء 1–5`).
  - Enforce **Law 1 (`NO-TEXT-BADGES`)** and **Law 2 (`NO-MONOCHROME-TINT-SOUP`)**: indicate already-purchased parts with borderless inline status (`<CheckCircle2 className="w-4 h-4 text-emerald-400" /> تم الشراء — افتح المحتوى الآن` with zero emerald background tint) vs unowned parts (`[شراء هذا الجزء بـ $2 + 1 تذكرة سحب]`).
  - Display the full-bundle FOMO comparison card (`$10` instead of `~$12~` + `6` Included Draw Tickets instead of `~5~`, or dynamic remaining parts calculation when partially owned).
  - **Design Locks & Skills**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md), [`/design-taste-frontend`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/taste-skill/SKILL.md), [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)
  - **Tools**: `python D:\Skills\.agents\skills\muaz-skill\scripts\quality_gate.py`
  - **MCPs**: None
  - **When & How**: Inspect `CourseDetailClientView.tsx` and `CoursePartList.tsx`; remove any pill badges or same-color icon/text background tints.

- [x] **T017** [US2] Update `frontend/src/components/checkout/CheckoutBottomSheet.tsx` and create `frontend/src/components/checkout/FirstPurchaseInterestModal.tsx`:
  - In `CheckoutBottomSheet.tsx`: **Remove** the pre-checkout `AntiPiracyQuizModal` blocking step so USD checkout is 1-tap, and replace `'zaincash'` with universal USD payment methods (`card`, `usdt`, `simulator`).
  - Create `FirstPurchaseInterestModal.tsx`: Trigger **only once** after the user's first completed purchase (`needs_interest_quiz === true`) with `2` tap-only elementary interest questions (no typing, no pass/fail grading) and an explicit **`[تخطي ⏭️]` (Skip)** button that calls `POST /api/v1/learner/interest-quiz`.
  - Enforce **Law 1 (`NO-TEXT-BADGES`)** and **Law 2 (`NO-MONOCHROME-TINT-SOUP`)** on all modal elements and payment selector cards.
  - **Design Locks & Skills**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md), [`/design-taste-frontend`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/taste-skill/SKILL.md), [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)
  - **Tools**: `python D:\Skills\.agents\scripts\agent_os.py trace CheckoutBottomSheet`
  - **MCPs**: None
  - **When & How**: Inspect `CheckoutBottomSheet.tsx` lines 69–118; remove `setIsQuizOpen(true)` before `executeCheckout()`, and trigger `FirstPurchaseInterestModal` after order confirmation when `needs_interest_quiz` is true.

- [x] **T018** [US2] Update `frontend/src/components/learning/LessonAudioStage.tsx`, `frontend/src/components/learning/LessonPlayerClientView.tsx`, and `frontend/src/components/dashboard/LearnerDashboardView.tsx`:
  - Render the **3-Item Post-Payment Content Delivery Hub** for every owned course part:
    1. **`[📥 تحميل ملف الكورس (PDF)]`**: Direct one-click PDF summary download/viewer button (`bg-primary hover:bg-primary-hover text-white`).
    2. **`[🎧 مشغل صوتي مدمج (MP3/AAC)]`**: Built-in custom HTML5 audio player (`play/pause`, seek bar, `1x / 1.25x / 1.5x / 2x` speed toggle, duration) on neutral `bg-surface-secondary`.
    3. **`[📺 مساحة مجهزة لفيديو يوتيوب خاص مستقبلاً]`**: Dedicated responsive 16:9 container for private YouTube embed (`video_url` iframe when populated, or clean *"مساحة مجهزة لفيديو يوتيوب خاص"* card when null).
  - Remove any mandatory per-part grading quiz lock and ensure zero text badges or same-color icon/text background tints.
  - **Design Locks & Skills**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md), [`/design-taste-frontend`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/taste-skill/SKILL.md), [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)
  - **Tools**: `python D:\Skills\.agents\skills\muaz-skill\scripts\quality_gate.py`
  - **MCPs**: None
  - **When & How**: Inspect `LessonAudioStage.tsx`, `LessonPlayerClientView.tsx`, and `LearnerDashboardView.tsx`; ensure all 3 delivery blocks render cleanly on mobile (`375px`) and desktop (`1440px`).

- [x] **T019** [US3] Update Screen 3 (`/[locale]/affiliate`) in `frontend/src/components/affiliate/AffiliateDashboardView.tsx`, `frontend/src/components/affiliate/AffiliateKpiCards.tsx`, `frontend/src/components/affiliate/ReferralLinkCard.tsx`, and `frontend/src/components/affiliate/PayoutRequestModal.tsx`:
  - **Remove all IQD secondary displays** (`unpaid_available_iqd` in `AffiliateKpiCards.tsx` line 40).
  - **Enforce Law 1 (`NO-TEXT-BADGES`) and Law 2 (`NO-MONOCHROME-TINT-SOUP`)**: icons sit directly on the card header (`bg-transparent`) or on neutral `bg-surface-secondary` with zero colored background tinting, and labels/notices render as clean borderless inline typography.
  - **Track 1 Card (`تذكرة مكافأة دعوة لكل 3 مسجلين`)**: Visual progress bar (`0/3`, `1/3`, `2/3`, `3/3`) showing verified referred signups and total Invite Bonus Tickets minted.
  - **Track 2 Card (`عمولة كاش فورية 40% بالدولار`)**: Show `$0.80` instant cash per `$2` part and `$4.00` per `$10` bundle, plus in-app joy toast/banner for new sales (`"مبروك! ربحك زاد $0.80 الآن بسبب عملية شراء جديدة"`).
  - **30-Day Smart Cookie Notice** in `ReferralLinkCard.tsx` (`كوكيز ذكي لمدة 30 يوماً — عمولتك محفوظة تلقائياً` as borderless inline text + icon).
  - **`$15.00` Minimum Payout Progress Bar & Modal (`PayoutRequestModal.tsx`)**: Visual progress toward `$15.00` (`1500` cents) and withdrawal selector supporting **`MasterCard`**, **`Western Union`**, and **`USDT`**.
  - **Ready Media Kit (`الحقيبة التسويقية الجاهزة`)**: `3` downloadable promo videos, `3` promo images, and `1` one-click copyable marketing text block.
  - **Top 5 Weekly Promoters Leaderboard (`لوحة شرف أعلى المروجين هذا الأسبوع`)**: Top 5 promoters with first name, optional flag emoji only (zero country names), and USD earned.
  - **Design Locks & Skills**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md), [`/design-taste-frontend`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/taste-skill/SKILL.md), [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)
  - **Tools**: `python D:\Skills\.agents\skills\muaz-skill\scripts\quality_gate.py`
  - **MCPs**: None
  - **When & How**: Inspect `AffiliateDashboardView.tsx`, `AffiliateKpiCards.tsx`, `ReferralLinkCard.tsx`, and `PayoutRequestModal.tsx` before editing.

- [x] **T020** [US4] Update Screen 4 (`/[locale]/raffle` and `/[locale]/draws`) in `frontend/src/components/tickets/TicketsPageView.tsx` and `frontend/src/app/[locale]/draws/page.tsx`:
  - Render the prominent reassurance banner at the top: **`«تذاكرك فعالة لكل السحوبات القادمة (اليومي $6,000، الأسبوعي $30,000، والشهري $100,000)»`** on a neutral card surface (`bg-surface border border-border-subtle`, zero same-color background tint).
  - Display all active `#KNZ-...` ticket serial cards with borderless inline source text (`تذكرة مرفقة مع كورس` vs `تذكرة مكافأة دعوة 3 أصدقاء`), universal locale date formatting (`'ar'` / `'en-US'` instead of `'ar-IQ'` on line 317), and zero `"مجانية / ترويجية"` or Iraqi Law references (sanitize lines 78, 123, 129, 133, 215, 270, 368 in `TicketsPageView.tsx`).
  - Display the 3 cash countdown timers (`$100,000` Monthly, `$30,000` Weekly, `$6,000` Daily), past draw winners with optional flag emoji only (zero country names) + USD prize won, and the official YouTube live draw broadcast link/embed.
  - **Design Locks & Skills**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md), [`/design-taste-frontend`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/taste-skill/SKILL.md), [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)
  - **Tools**: `python D:\Skills\.agents\skills\muaz-skill\scripts\quality_gate.py`
  - **MCPs**: None
  - **When & How**: Inspect `TicketsPageView.tsx` lines 65–375 and `frontend/src/app/[locale]/draws/page.tsx` before editing.

---

## Phase 7: Automated Verification, Guard Audits & Convergence (QA & Security Layer)

**Purpose**: Prove backend financial/ticket invariants via Pest 3 and frontend build/RTL/UI quality via Next.js typecheck and Agent OS guards against [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md) and [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md).

- [x] **T021** [US1, US2, US3, US4] Write and execute Pest 3 feature tests in `backend/tests/Feature/Api/V1/UniversalSimpleAppTest.php` and update existing affiliate/catalog tests:
  1. `GET /api/v1/courses?sort=bestselling&limit=20` returns 20 courses ordered by `smart_sales_count` (`>= 2397`), `compare_at_price_cents = 1200`, `compare_at_tickets = 6`, and zero `IQD` fields.
  2. Full course checkout (`$10.00` = `1000` cents) mints `6` Included Draw Tickets (`1.2x` bonus); single part checkout (`$2.00` = `200` cents) mints `1` Included Draw Ticket.
  3. Referring `3` verified users mints exactly `1` Invite Bonus Ticket (`order_id = null`, `source_type = 'referral_signup_bonus'`) idempotently (`source_reference` unique constraint prevents duplicates).
  4. Referred purchase credits `40%` (`4000` bps = `$0.80` on `$2`, `$4.00` on `$10`) immediately as `available` (`maturation_hours = 0`) and dispatches the joy notification.
  5. Payout request below `$15.00` (`1500` cents) is rejected (`422`), and `>= $15.00` succeeds for `mastercard`, `western_union`, and `usdt`.
  6. `POST /api/v1/learner/interest-quiz` saves answers or skip timestamp and flips `needs_interest_quiz` to `false`.
  7. `GET /api/v1/lessons/{part}/stream` returns PDF + MP3/AAC + YouTube slot for owned parts and `403` for unowned parts.
  - **Skills**: [`/pest-security-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/pest-security-guard/SKILL.md), [`/test-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/test-guard/SKILL.md)
  - **Tools**: `php artisan test --filter=UniversalSimpleAppTest`
  - **MCPs**: None
  - **When & How**: Run targeted Pest suite first, then full backend suite to verify zero regressions.

- [x] **T022** [P] [US1, US2, US3, US4] Run frontend TypeScript check, production build, and Vitest unit tests (`frontend/`):
  - Verify `npx tsc --noEmit` and `npm run build` pass with zero errors.
  - Update/add unit tests in `frontend/src/` for `formatCurrency` (USD-only), `CourseCard` (`2,397+` borderless counter & `$10` vs `~$12~`), and `FirstPurchaseInterestModal` (skip button & 2-question tap flow).
  - **Skills**: [`/test-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/test-guard/SKILL.md), [`/nextjs-fullstack`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/nextjs-fullstack/SKILL.md)
  - **Tools**: `npx tsc --noEmit`, `npm run test`
  - **MCPs**: None
  - **When & How**: Execute inside `frontend/` without killing any running node processes on other ports.

- [x] **T023** [US1, US2, US3, US4] Run full guard verification suite (`rtl-logical-guard`, `clean-code-guard`, `muaz-skill` quality gate, and regex audit for zero text badges, zero same-color icon/text background tints (`bg-primary/12 text-primary`, `bg-emerald-500/10 text-emerald-400`, etc.), zero country names, and zero `"مجانية / ترويجية"` strings):
  - **Design Locks & Skills**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md), [`/clean-code-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/clean-code-guard/SKILL.md), [`/muaz-skill`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/muaz-skill/SKILL.md)
  - **Tools**: `python D:\Skills\.agents\scripts\agent_os.py ui-audit`, `python D:\Skills\.agents\skills\muaz-skill\scripts\quality_gate.py`, `python D:\Skills\.agents\scripts\agent_os.py regex`
  - **MCPs**: `playwright` / `chrome-devtools-mcp` (only if browser visual inspection is explicitly requested by the Owner; otherwise provide Manual Browser Acceptance Checklist)
  - **When & How**: Verify all 22 items in `specs/017-universal-simple-app/checklist.md` (`CHK-01`–`CHK-22`) pass before presenting final convergence report.

---

## Dependencies & Execution Order

1. **Phase 1 (`T001`–`T004`)**: Must complete first so schema columns (`sales_base_count`, `compare_at_price_cents`, `pdf_url`, `audio_url`, `video_url`, `interest_quiz_completed_at`, nullable `tickets.order_id`, `source_reference`) and seeders (`$100k/$30k/$6k` draws) exist.
2. **Phase 2 (`T005`–`T007`)**: Depends on Phase 1; establishes the `40%` instant commission, `$15` payout threshold, and `3`-signup bonus ticket minting services.
3. **Phase 3 (`T008`–`T010`)**: Depends on Phases 1–2; exposes the updated JSON contracts from Laravel controllers.
4. **Phase 4 (`T011`–`T012`)**: Can run in parallel with Phase 3; prepares bilingual dictionaries, terminology cleanup, and the sticky `"How It Works"` bottom bar.
5. **Phase 5 (`T013`–`T015`) & Phase 6 (`T016`–`T020`)**: Depend on Phases 3–4 and strictly lock onto [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md) + [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md).
6. **Phase 7 (`T021`–`T023`)**: Final verification gate across Pest, TypeScript/Vitest, and Agent OS guards.

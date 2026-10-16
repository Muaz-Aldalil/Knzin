# 01 — Product Requirements Document (PRD): KNZiN Universal Simple App & Polymarket-Style Discovery Feed

**Project:** KNZiN (`كنزين`)  
**Feature Scope:** `universal-simple-app` (`017-universal-simple-app`)  
**Classification:** Approved Client & Owner Specification (Plan-Only Hold Mode Active)  
**Date:** 2026-10-15

---

## 1. Executive Summary & Value Proposition

**KNZiN (`كنزين`)** is a universal, borderless, mobile-first vocational micro-learning and entrepreneurial funding platform anchored by its opening brand mission:
> **«كنزين : حيث تلتقي خبرة المستشارين الاقتصاديين بفرصة الفوز لتمويل مشروعك الشخصي»**  
> *(KNZiN: Where the expertise of economic consultants meets the opportunity to win personal project funding.)*

Built on top of KNZiN's **Polymarket-inspired (`polymarket.com`) UI craft** and **Feature 016 5-Tab Mobile Social Bottom Navigation**, this release transforms the product into an instant, universal **USD (`$`)** discovery and learning experience for users worldwide:
1. **100% Global & Country-Agnostic Positioning (Zero Country Names, Zero Local Currency, Zero Free/Promo Labels)**:
   - Priced, displayed, and settled exclusively in **US Dollars (`$`)**.
   - **Zero country names** anywhere in the UI, copy, personas, seeders, or database defaults (no default country; `country_code` is strictly optional/nullable `NULL` for flag-icon display only, with zero country name text).
   - **Zero `"مجانية / ترويجية"` (free/promotional)** labels: course tickets are framed as **Included Draw Tickets (`تذاكر السحب المرفقة`)** and 3-signup referral rewards as **Invite Bonus Tickets (`تذاكر مكافأة الدعوة`)**.
2. **Above-the-Fold FOMO & Conversion Feed**:
   - Replacing the long marketing hero on `/[locale]` with the opening brand tagline, the **continuous moving news ticker (`الشريط الإخباري المتحرك`)**, the **Hall of Fame (`صالة الشرف`)** winners strip (avatar + first name + flag icon only + USD cash prize), the **3 Cash-Only Urgency Countdown Cards** (`Monthly $100,000`, `Weekly $30,000`, `Daily $6,000`), and the **First 20 Courses** with a **Funnel Sort Icon (`أيقونة القمع: الأحدث / الأكثر شراءً`)**, a smart purchase counter starting at **`2,397`** (`2,397 + real orders`), clear ownership badges (`✅ تم الشراء`), 1-tap single-part checkout (`$2 = 1 ticket`), and the **Golden Bundle (`$10 = 12 tickets` with explicit strikethrough on both `<s>$12</s>` and `<s>6 تذاكر</s>`)**.
3. **Preserved Polymarket UI & Feature 016 Mobile Navigation + Dismissible Explainer Bar**:
   - Preserves 100% of the approved Waves 1–5 Polymarket surface aesthetic and the **Feature 016 5-Tab Mobile Bottom Bar** (`HeaderHUD.tsx` + `MobileNavSheet.tsx`), while docking the Polymarket-style dismissible **`💡 كيف يعمل الموقع؟ [X]`** bar directly above the bottom navigation bar.
4. **Frictionless Delivery & 40% Promoter Engine**:
   - Purchased courses unlock a **1-time skippable 2-question interest prompt (`[تخطي ⏭️]`)** followed immediately by **`[📥 تحميل ملف الكورس (PDF)]`**, **`[🎧 مشغل صوتي مدمج (MP3/AAC)]`**, and **`[📺 مساحة مجهزة لفيديو يوتيوب خاص مستقبلاً]`**.
   - The Unified Referral Hub (`/[locale]/affiliate`) rewards every user with **`1` Invite Bonus Ticket for every `3` verified referred signups** plus **`40%` instant cash commission** (`$0.80` per `$2` part, `$4.00` per `$10` bundle; `0h` hold) and a **`$15.00` minimum withdrawal** (`MasterCard`, `Western Union`, `USDT`).

---

## 2. Target Personas & User Journeys

### 2.1 The Global Aspiring Entrepreneur (Learner & Draw Participant)
- **Pain Points**: Dislikes long text-heavy landing pages, regional payment restrictions, local currency conversions, and mandatory pre-checkout quizzes.
- **Core Journey**: Lands on `/[locale]` anywhere in the world → sees the opening tagline, moving news ticker, and Hall of Fame winners strip → sees the 3 USD cash countdown timers (`$100,000` Monthly, `$30,000` Weekly, `$6,000` Daily) → sorts the first 20 courses via the funnel icon (`الأحدث` / `الأكثر شراءً`) → sees the smart sales counter (`2,397+`) and buys a single part (`$2 = 1 ticket`) or the Golden Bundle (`$10 = 12 tickets` vs strikethrough `<s>$12</s>` and `<s>6 تذاكر</s>`) → answers or skips (`[تخطي ⏭️]`) the 1-time 2-question interest prompt → downloads the PDF and listens to the built-in MP3/AAC lesson immediately.

### 2.2 The Global Digital Promoter (`المروّج`)
- **Pain Points**: High `$50` withdrawal thresholds, 24-hour maturation holds, and complex affiliate tracking.
- **Core Journey**: Opens `/[locale]/affiliate` → copies their 30-day smart link (`knzin.com/ref/{code}`) and downloads creatives from the **Ready Media Kit (`3 videos, 3 images, copy text`)** → earns `1` Invite Bonus Ticket for every `3` verified signups and `40%` instant USD cash (`$0.80` on `$2` part, `$4.00` on `$10` bundle) with an immediate email + in-app joy notification → withdraws at **`$15.00`** via MasterCard, Western Union, or USDT while competing on the **Top 5 Weekly Promoters Leaderboard**.

---

## 3. Functional Requirements (Prioritized P0 / P1 / P2)

### P0 — Must Have (Core Release Gate)
* **FR-P0-01 (100% Universal USD, Zero Country Names & Commercial Terminology)**:
  * Denominate all prices, prizes, commissions, wallets, and thresholds exclusively in **USD (`$`)**.
  * Remove all country names, regional payment strips, local currency references (`IQD` / `د.ع`), and `"مجانية / ترويجية"` labels across all UI components, translation dictionaries, and database seeders.
  * Store `users.country_code` as optional `CHAR(2) NULL DEFAULT NULL` (never defaulting to any specific country) and render only a flag icon badge when present (never country name text).
* **FR-P0-02 (Preserve Approved Polymarket UI & Feature 016 Mobile Navigation)**:
  * Preserve 100% of the existing `HeaderHUD.tsx` 5-tab mobile bottom navigation (`Home`, `Draws`, `My Learning`, `Notifications`, `Account/Menu` `MobileNavSheet`) and Waves 1–5 Polymarket card/surface styling, updating only the remaining local currency label in `HeaderHUD.tsx` and `MobileNavSheet.tsx` to USD (`$`).
  * Dock the Polymarket-style dismissible bar (`💡 كيف يعمل الموقع؟ [X]`) directly above the bottom navigation bar (`bottom-16 lg:bottom-0`); clicking opens `HowItWorksModal.tsx`, and clicking `[X]` dismisses the bar cleanly.
* **FR-P0-03 (Screen 1 — Home Discovery Feed `/[locale]`)**:
  * Opening Brand Tagline Bar: *"كنزين : حيث تلتقي خبرة المستشارين الاقتصاديين بفرصة الفوز لتمويل مشروعك الشخصي"*.
  * Continuous Moving News Ticker (`الشريط الإخباري المتحرك`): Displays purchase milestones (`20 كورس تم شراؤه...`) and cash wins (`أحمد ربح 500$...` with flag icon only), supporting daily updates.
  * Hall of Fame Strip (`صالة الشرف`): Directly below the news ticker, displaying winner photo/avatar, single name, flag icon only (no country name), and USD cash amount won.
  * 3 Cash-Only Urgency Countdown Cards (`العدادات التنازلية`):
    1. `🏆 السحب الشهري`: **`$100,000`** Cash (Days & Hours remaining).
    2. `🗓️ السحب الأسبوعي`: **`$30,000`** Cash (Days & Hours remaining).
    3. `⏱️ السحب اليومي`: **`$6,000`** Cash (Hours, Minutes & Seconds remaining).
  * First 20 Courses Grid + Funnel Filter (`أيقونة القمع: الأحدث / الأكثر شراءً`) + `[➕ عرض المزيد من الكورسات]` linking to `/[locale]/courses`.
  * `CourseCard` Enhancements (preserving existing Polymarket card layout): Cover image, concise title, short description, `[مشاركة]` referral button, Smart Sales Counter starting at **`2,397`** (`2,397 + paid_orders_count`), ownership badge (`✅ تم الشراء`), single-part CTA (`2$ = 1 تذكرة`), and Golden Bundle CTA (`10$ = 12 تذكرة` with explicit strikethrough on both `<s>12$</s>` and `<s>6 تذاكر</s>`).
* **FR-P0-04 (Screen 2 — Course Detail, Part Ownership Clarity, 1-Time Prompt & Post-Payment Delivery)**:
  * Clearly distinguishes purchased parts (`✅ تم شراء هذا الجزء`) from unpurchased parts (`$2 = 1 ticket`) and highlights the 6-part Golden Bundle (`$10 = 12 tickets` vs strikethrough `<s>$12</s>` and `<s>6 تذاكر</s>`).
  * Triggers a 1-time 2-question interest prompt only after the user's first purchase, with an explicit **`[تخطي ⏭️]` (Skip)** button.
  * Delivers post-payment content via `[📥 تحميل ملف الكورس (PDF)]`, `[🎧 مشغل صوتي مدمج (MP3/AAC)]`, and `[📺 مساحة مجهزة لفيديو يوتيوب خاص مستقبلاً]`.
* **FR-P0-05 (Screen 3 — Unified Referral Hub `/[locale]/affiliate`)**:
  * 30-day cookie attribution (`knzin_ref`).
  * **Track 1**: Every `3` verified referred user registrations automatically mints `1` Invite Bonus Ticket (`تذكرة مكافأة دعوة`).
  * **Track 2**: Every referred purchase credits **`40%` instant available USD commission** (`$0.80` on `$2` part, `$4.00` on `$10` bundle; `0h` hold) and dispatches an immediate email + in-app joy notification.
  * **`$15.00` Minimum Withdrawal** (`1500` cents) via `MasterCard`, `Western Union`, or `USDT`.
  * **Ready Media Kit (`الحقيبة التسويقية الجاهزة`: 3 videos, 3 images, copy text)** & **Top 5 Weekly Promoters Leaderboard (`لوحة شرف أعلى المروجين هذا الأسبوع` with flag icon only & USD earned)**.
* **FR-P0-06 (Screen 4 — Draws `/[locale]/raffle` & `/[locale]/draws` + Mobile Account/Menu Sheet)**:
  * Displays *"تذاكرك فعالة لكل السحوبات القادمة"*, active `#KNZ-...` ticket serials, the 3 cash countdowns, past draw winners, and the YouTube live broadcast link.
  * Preserves the Feature 016 `MobileNavSheet` (`Account/Menu` tab) providing Language toggle (`العربية / English`), Theme toggle (`فاتح / داكن`), Personal Account, How It Works, Wallet & Tickets, and Legal Terms & FAQ.

### P1 — Should Have
* **FR-P1-01**: Deep course-specific referral share links (`/[locale]/courses/{slug}?ref={code}`) from the `[مشاركة]` button on any `CourseCard`.
* **FR-P1-02**: Admin CMS controls for daily ticker items, Media Kit assets, and unlisted YouTube lesson URLs.

### P2 — Post-v1
* **FR-P2-01**: Automated on-chain USDT payout settlement webhook.

---

## 4. Formal User Stories with Acceptance Criteria (`Given / When / Then`)

### US-01: Above-the-Fold FOMO Feed, First 20 Courses & Strikethrough Golden Bundle
* **As a** global visitor landing on the homepage, **I want** to immediately see live social proof, cash draw countdowns, and the first 20 courses with clear USD pricing, **So that** I can evaluate and purchase a course part or Golden Bundle with zero friction.
* **Given** a visitor lands on `/ar` or `/en`,
* **When** the home screen renders,
* **Then** the user sees the opening tagline, the continuous moving news ticker, the Hall of Fame winners strip (`صالة الشرف` with photo, single name, flag icon only, and USD prize), the 3 USD cash countdowns (`$100,000` Monthly, `$30,000` Weekly, `$6,000` Daily), and the first 20 courses inside the Polymarket card grid with a funnel sort icon (`الأحدث` / `الأكثر شراءً`), smart purchase count (`2,397+`), single-part price (`$2 = 1 ticket`), and Golden Bundle (`$10 = 12 tickets` with strikethrough on `<s>$12</s>` and `<s>6 تذاكر</s>`), plus the Polymarket-style `💡 كيف يعمل الموقع؟ [X]` bar docked above the preserved Feature 016 5-tab mobile bottom navigation.

### US-02: Clear Part Ownership, Skippable 2-Question Prompt & PDF/MP3 Delivery
* **As a** student purchasing a course part or Golden Bundle, **I want** clear ownership badges, an optional 2-question prompt, and instant access to course materials, **So that** I never accidentally re-buy a part and can start learning immediately.
* **Given** a learner purchases a `$2` part or `$10` 6-part bundle,
* **When** payment succeeds,
* **Then** the purchased part/course clearly displays `✅ تم الشراء`, the 1-time 2-question interest modal appears with an explicit `[تخطي ⏭️]` button (if not previously answered/skipped), and the learner immediately unlocks `[📥 تحميل ملف الكورس (PDF)]`, `[🎧 مشغل صوتي مدمج (MP3/AAC)]`, and `[📺 مساحة مجهزة لفيديو يوتيوب خاص مستقبلاً]`.

### US-03: 3-Signup Bonus Ticket, 40% Instant Commission & $15 Withdrawal
* **As a** digital promoter sharing my referral link, **I want** to earn 1 bonus draw ticket per 3 verified signups and 40% instant USD cash commission with a $15 withdrawal threshold, **So that** I am rewarded for both free signups and paid conversions.
* **Given** a user shares their referral link (`knzin.com/ref/{code}`),
* **When** 3 referred users complete verified registration and 1 referred user purchases a `$10` bundle,
* **Then** the referrer automatically receives `1` Invite Bonus Ticket (`تذكرة مكافأة دعوة`) for the 3 registrations, receives `$4.00` (`40%`) immediately in their available USD balance (`0h` hold) along with an email and in-app notification, and can withdraw via MasterCard, Western Union, or USDT once their available balance reaches `$15.00`.

### US-04: Zero Country Names, Zero Local Currency & Zero Free-Ticket Terminology
* **As a** global user from any region, **I want** the platform to operate 100% in USD (`$`) with zero country names or regional restrictions, **So that** the experience feels universally accessible to everyone.
* **Given** any public or authenticated screen in `/ar` or `/en`,
* **When** the DOM, translation dictionaries, and database seeders are inspected,
* **Then** there are zero country names, zero local currency labels (`IQD` / `د.ع`), and zero occurrences of `مجانية` or `ترويجية`.

---

## 5. Out-of-Scope Boundaries (Out of Scope)

1. **Country-Specific Defaults or Regional Payment Strips**: No country is set as default (`country_code` defaults to `NULL`), and no country-specific payment strips or country names are shown.
2. **Physical Non-Cash Prizes**: Cars, smartphones, or any physical goods are excluded—all draws award USD cash only.
3. **Replacing Feature 016 Mobile Navigation or Polymarket UI**: The approved Feature 016 5-tab mobile bottom navigation bar and Waves 1–5 Polymarket surface styling are strictly preserved.

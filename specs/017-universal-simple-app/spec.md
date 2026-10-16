# Feature Specification: KNZiN Universal Simple App & Polymarket-Style Discovery Feed (`017-universal-simple-app`)

**Feature Branch**: `017-universal-simple-app`  
**Created**: 2026-10-15  
**Status**: Approved Specification (Plan-Only Hold Gate Active)  
**Pre-Code Blueprint**: [docs/precode/universal-simple-app/](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/universal-simple-app/)

---

## 1. Summary & Product Intent

Upgrade KNZiN (`كنزين`) into a **universal, borderless, USD-only (`$`) discovery and learning application** built directly upon our approved **Waves 1–5 Polymarket UI craft** and **Feature 016 5-Tab Mobile Bottom Navigation** (`HeaderHUD.tsx` + `MobileNavSheet.tsx`), anchored by the client's opening brand tagline:

> **«كنزين : حيث تلتقي خبرة المستشارين الاقتصاديين بفرصة الفوز لتمويل مشروعك الشخصي»**  
> *(KNZiN: Where the expertise of economic consultants meets the opportunity to win personal project funding.)*

### Core Product & Architectural Invariants:
1. **100% Global & Country-Agnostic (`Zero Country Names, Zero Default Country, Zero Local Currency, Zero Free/Promo Labels`)**:
   - All prices, draw prizes, commissions, wallets, and payout thresholds operate exclusively in **US Dollars (`$`)**.
   - **Zero country names** anywhere in the UI, translation dictionaries, database defaults (`users.country_code` is strictly `CHAR(2) NULL DEFAULT NULL`), or seeders. Where a winner or promoter appears in `صالة الشرف` or the Weekly Leaderboard, **only a flag icon badge** is displayed alongside their first name and USD amount—never country name text.
   - **Zero `"مجانية / ترويجية"` (free/promotional)** labels: course tickets are framed as **Included Draw Tickets (`تذاكر السحب المرفقة`)** and 3-signup referral rewards as **Invite Bonus Tickets (`تذاكر مكافأة الدعوة`)**.
2. **100% Preservation of Feature 016 Mobile Navigation & Polymarket UI**:
   - Retains the approved Feature 016 5-tab mobile bottom bar (`Home` `/`, `Draws` `/raffle`, `My Learning` `/dashboard`, `Notifications` drawer, `Account/Menu` `MobileNavSheet`) and Waves 1–5 Polymarket card/surface styling (`CourseCard.tsx`, `DrawsArena.tsx`, `HeaderHUD.tsx`), while docking the Polymarket-style dismissible **`💡 كيف يعمل الموقع؟ [X]`** bar directly above the bottom navigation bar (`bottom-16 lg:bottom-0`).
3. **4-Screen Functional Flow**:
   - **Screen 1 (`🏠 الرئيسية` — `/[locale]`)**: Opening brand tagline, continuous moving news ticker (`الشريط الإخباري المتحرك`), Hall of Fame winners strip (`صالة الشرف` — avatar, single name, flag icon only, USD cash prize), **3 Cash-Only Urgency Countdown Cards** (`Monthly $100,000`, `Weekly $30,000`, `Daily $6,000`), and the **First 20 Courses** with a **Funnel Filter (`أيقونة القمع: الأحدث / الأكثر شراءً`)**, Smart Sales Counter starting at **`2,397`** (`2,397 + real orders`), ownership badge (`✅ تم الشراء`), 1-tap single-part CTA (`$2 = 1 ticket`), and **Golden Bundle CTA (`$10 = 12 tickets` with explicit strikethrough on both `<s>$12</s>` and `<s>6 تذاكر</s>`)**.
   - **Screen 2 (`📚 دوراتي / كورساتي` & Course Detail `/[locale]/courses/[slug]`)**: 6 modular parts (`$2 = 1 ticket` each) + Golden Bundle (`$10 = 12 tickets`), a **1-time 2-question interest prompt** on first purchase with an explicit **`[تخطي ⏭️]` (Skip)** button, and **Post-Payment Content Delivery** featuring `[📥 تحميل ملف الكورس (PDF)]`, `[🎧 مشغل صوتي مدمج (MP3/AAC)]`, and `[📺 مساحة مجهزة لفيديو يوتيوب خاص مستقبلاً]`.
   - **Screen 3 (`🤝 الإحالة` — `/[locale]/affiliate`)**: Unified Referral Hub with a 30-day smart cookie link (`knzin.com/ref/{code}`), **Track 1 (`Every 3 Verified Referred Signups = 1 Invite Bonus Ticket`)**, **Track 2 (`40% Instant Cash Commission` = `$0.80` per `$2` part, `$4.00` per `$10` bundle with `0h` hold + instant email & in-app joy notification)**, **`$15.00` minimum withdrawal** (`MasterCard`, `Western Union`, `USDT`), **Ready Media Kit (`3 videos, 3 images, copy text`)**, and **Top 5 Weekly Promoters Leaderboard** (flag icon only + USD earned).
   - **Screen 4 (`🏆 السحوبات` `/[locale]/raffle` & `/draws` + `MobileNavSheet`)**: Active ticket serials (`#KNZ-...`) with reassurance banner (*"تذاكرك فعالة لكل السحوبات القادمة"*), past draw results, YouTube live broadcast link, and `MobileNavSheet` controls (`العربية / English`, `فاتح / داكن`, `حسابي الشخصي`, `كيف يعمل الموقع؟`, `الشروط والأحكام والأسئلة الشائعة`).

---

## 2. User Stories & Acceptance Criteria (`Given / When / Then`)

### User Story 1 — Above-the-Fold FOMO Feed, First 20 Courses & Strikethrough Golden Bundle (Priority: P1) 🎯 MVP
* **Given** a visitor lands on `/ar` or `/en`,
* **When** the home feed renders,
* **Then** they immediately see:
  1. The opening tagline (*"كنزين : حيث تلتقي خبرة المستشارين الاقتصاديين بفرصة الفوز لتمويل مشروعك الشخصي"*),
  2. The continuous moving news ticker (`الشريط الإخباري المتحرك`) showing purchase volume and cash wins,
  3. The Hall of Fame strip (`صالة الشرف`) showing winner photo/avatar, single name, flag icon badge only (zero country name), and USD cash prize,
  4. The 3 USD Cash-Only Countdown Cards (`Monthly $100,000`, `Weekly $30,000`, `Daily $6,000`),
  5. The first 20 courses inside the Polymarket card grid with a funnel sort icon (`الأحدث` / `الأكثر شراءً`), smart purchase count (`2,397+`), `[مشاركة]` button, single-part button (`2$ = 1 تذكرة`), and Golden Bundle button (`10$ = 12 تذكرة` with strikethrough on `<s>12$</s>` and `<s>6 تذاكر</s>`), plus `[➕ عرض المزيد من الكورسات]`,
  6. The Polymarket-style dismissible `💡 كيف يعمل الموقع؟ [X]` bar docked directly above the preserved Feature 016 5-tab mobile bottom navigation bar.

### User Story 2 — Part Ownership Clarity, 1-Time Skippable 2-Question Prompt & PDF/MP3 Delivery (Priority: P1)
* **Given** a learner purchases a `$2` course part (`1` ticket) or `$10` 6-part bundle (`12` tickets),
* **When** payment succeeds,
* **Then** the purchased part/course clearly displays `✅ تم الشراء`, the 1-time 2-question interest modal appears with an explicit **`[تخطي ⏭️]` (Skip)** button (only on first purchase), and the learner immediately unlocks `[📥 تحميل ملف الكورس (PDF)]`, `[🎧 مشغل صوتي مدمج (MP3/AAC)]`, and `[📺 مساحة مجهزة لفيديو يوتيوب خاص مستقبلاً]`.

### User Story 3 — Unified Referral Hub: 3-Signup Ticket Bonus, 40% Instant Cash & $15 Payout (Priority: P1)
* **Given** an authenticated user shares their 30-day referral link (`knzin.com/ref/{code}`),
* **When** `3` referred users complete verified registration and `1` referred user purchases a `$2` part (or `$10` bundle),
* **Then** the referrer automatically receives `1` Invite Bonus Ticket (`تذكرة مكافأة دعوة`) for the 3 registrations, receives `$0.80` (or `$4.00`) (`40%`) immediately in their available USD balance (`0h` maturation hold) with an instant email and in-app joy notification, and can submit a payout request via `MasterCard`, `Western Union`, or `USDT` as soon as their available balance reaches **`$15.00`**.

### User Story 4 — Draws Wallet & Preserved Feature 016 Mobile Navigation (Priority: P1)
* **Given** a user navigates via the preserved Feature 016 5-tab mobile bottom bar (`Home`, `Draws`, `My Learning`, `Notifications`, `Account/Menu`),
* **When** they open `Draws` or `Account/Menu` (`MobileNavSheet`),
* **Then** `Draws` displays *"تذاكرك فعالة لكل السحوبات القادمة"*, their `#KNZ-...` ticket serials, the 3 cash timers, past draw winners, and the YouTube live broadcast link; and `MobileNavSheet` provides 1-tap controls for Language (`العربية / English`), Theme (`فاتح / داكن`), Personal Account, Affiliate Hub, How It Works, and Legal Terms & FAQ.

### User Story 5 — 100% Global USD, Zero Country Names & Commercial Terminology Compliance (Priority: P1)
* **Given** any public or authenticated screen in `/ar` or `/en`,
* **When** UI copy, seed data, and API payloads are inspected,
* **Then** zero country names, zero local currency labels (`IQD` / `د.ع`), and zero instances of `مجانية` or `ترويجية` appear anywhere in user-facing output, and `users.country_code` defaults to `NULL`.

---

## 3. Functional Requirements (`FR-001` – `FR-020`)

* **FR-001**: All pricing, draw prizes, referral commissions, wallets, and payout thresholds MUST be denominated exclusively in **USD (`$`)**.
* **FR-002**: Purge all country names, regional payment strips, local currency labels (`IQD` / `د.ع`), and `مجانية` / `ترويجية` strings from frontend dictionaries, components, and backend seeders; set `users.country_code` as `CHAR(2) NULL DEFAULT NULL`.
* **FR-003**: Render the opening brand tagline (*"كنزين : حيث تلتقي خبرة المستشارين الاقتصاديين بفرصة الفوز لتمويل مشروعك الشخصي"*) at the top of the home discovery feed.
* **FR-004**: Render the continuous moving news ticker (`الشريط الإخباري المتحرك`) displaying purchase milestones and cash winners (flag icon only, no country name), supporting daily updates.
* **FR-005**: Render the Hall of Fame (`صالة الشرف`) directly beneath the news ticker, displaying winner photo/avatar, single name, flag icon only, and USD amount won.
* **FR-006**: Seed and display 3 Cash-Only Urgency Countdown Cards: **Monthly (`$100,000`)**, **Weekly (`$30,000`)**, and **Daily (`$6,000`)**, with zero car or smartphone prizes.
* **FR-007**: Display the **First 20 Courses** on the home screen (`?limit=20`) with a **Funnel Sort Icon (`أيقونة القمع`)** supporting **Newest (`الأحدث`)** and **Best-Selling (`الأكثر شراءً`)**, plus a `[➕ عرض المزيد من الكورسات]` button linking to `/[locale]/courses`.
* **FR-008**: Display a Smart Sales Counter on every course card starting at baseline **`2,397`** and incrementing with every completed order (`2397 + paid_orders_count`).
* **FR-009**: Price single course parts at **`$2.00` (`200` cents) = `1` Included Draw Ticket** and clearly badge owned parts with `✅ تم شراء هذا الجزء`.
* **FR-010**: Price the full 6-part Golden Bundle at **`$10.00` (`1000` cents) = `12` Included Draw Tickets** and display explicit strikethrough formatting on both **`<s>$12</s>`** and **`<s>6 تذاكر</s>`**.
* **FR-011**: Dock the Polymarket-style dismissible bar (`💡 كيف يعمل الموقع؟ [X]`) directly above the sticky bottom navigation bar (`bottom-16 lg:bottom-0`); clicking opens `HowItWorksModal`, and clicking `[X]` dismisses the bar cleanly.
* **FR-012**: Preserve 100% of the Feature 016 5-tab mobile bottom navigation (`HeaderHUD.tsx` + `MobileNavSheet.tsx`) and Waves 1–5 Polymarket surface styling, updating only the wallet currency label in `HeaderHUD.tsx` and `MobileNavSheet.tsx` to USD (`$`).
* **FR-013**: Trigger a 1-time 2-question interest prompt after a user's first completed purchase, including an explicit **`[تخطي ⏭️]` (Skip)** button.
* **FR-014**: Deliver purchased course content via `[📥 تحميل ملف الكورس (PDF)]`, `[🎧 مشغل صوتي مدمج (MP3/AAC)]`, and `[📺 مساحة مجهزة لفيديو يوتيوب خاص مستقبلاً]`.
* **FR-015**: Persist referral attribution in a **30-day cookie (`knzin_ref`)** when a visitor lands via `/ref/{code}` or `?ref={code}`.
* **FR-016**: Automatically mint **`1` Invite Bonus Ticket (`تذكرة مكافأة دعوة`)** (`tickets.order_id = null`, `source_type = 'referral_signup_bonus'`) for every **`3` verified referred user registrations**.
* **FR-017**: Credit **`40%` (`4000` bps) instant available USD commission** (`$0.80` on `$2` part, `$4.00` on `$10` bundle; `maturation_hours = 0`) on every referred purchase and dispatch an immediate email + in-app joy notification.
* **FR-018**: Enforce a **`$15.00` (`1500` cents)** minimum payout threshold supporting `MasterCard`, `Western Union`, and `USDT`.
* **FR-019**: Provide a Ready Media Kit (`3` videos, `3` images, copyable promotional text) and a Top 5 Weekly Promoters Leaderboard (`لوحة شرف أعلى المروجين هذا الأسبوع` with flag icon only & USD earned) inside `/[locale]/affiliate`.
* **FR-020**: Display active `#KNZ-...` ticket serials, the reassurance banner (*"تذاكرك فعالة لكل السحوبات القادمة"*), past draw winners, and the YouTube live broadcast link inside `/[locale]/raffle` and `/[locale]/draws`.

---

## 4. Success Criteria (`SC-001` – `SC-006`)

* **SC-001**: `npx tsc --noEmit` exits with `0` TypeScript errors.
* **SC-002**: All frontend unit/invariant tests (`npm test -- --run`, including `MobileSocialNavigationInvariants.test.ts` and the new `UniversalSimpleAppInvariants.test.ts`) pass with `0` failures.
* **SC-003**: All backend feature/unit tests (`php artisan test`) pass, including new tests for `$2`/`$10` (`1`/`12` tickets), `3` signups = `1` bonus ticket, `40%` instant commission, `$15.00` payout floor, and `country_code = null` default.
* **SC-004**: Zero country names, zero `IQD` / `د.ع` strings, and zero `مجانية` / `ترويجية` strings in user-facing dictionaries, UI components, and database seeders.
* **SC-005**: `node .agents/skills/taste-skill/scripts/lint.mjs` and `muaz-skill` token/anti-slop audits pass with `0` violations on all modified UI files.
* **SC-006**: Zero physical directional CSS classes (`left-*`, `right-*`, `ml-*`, `mr-*`, `pl-*`, `pr-*`, `text-left`, `text-right`) in modified components (`/rtl-logical-guard`).

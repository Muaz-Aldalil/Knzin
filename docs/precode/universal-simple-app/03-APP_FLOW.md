# 03 — App Flow & UX State Machine (`03-APP_FLOW.md`)

**Project:** KNZiN (`كنزين`)  
**Feature Scope:** `universal-simple-app` (`017-universal-simple-app`)  
**Date:** 2026-10-15

---

## 1. Route Map (Preserved Feature 016 5-Tab Mobile Bar + Supporting Flows)

All existing Next.js `[locale]` routes and the **Feature 016 5-Tab Mobile Bottom Navigation (`HeaderHUD.tsx` + `MobileNavSheet.tsx`)** are 100% preserved:

| Tab / Route | Path (`/[locale]/...` or Drawer) | Access Level | Primary Purpose |
| :--- | :--- | :---: | :--- |
| **Tab 1: `🏠 الرئيسية` (Home)** | `/[locale]` | Public | Opening tagline bar, continuous moving news ticker (`الشريط الإخباري المتحرك`), Hall of Fame winners strip (`صالة الشرف` — avatar + single name + flag icon only + USD prize), 3 cash draw countdowns (`$100k / $30k / $6k`), first 20 courses with funnel filter (`الأحدث` / `الأكثر شراءً`), and dismissible `💡 كيف يعمل الموقع؟ [X]` bar docked above the bottom nav. |
| **Catalog All (`عرض المزيد`)** | `/[locale]/courses` | Public | Full catalog of all courses with search and funnel sort (`الأحدث` / `الأكثر شراءً`). |
| **Course Detail & Parts** | `/[locale]/courses/[slug]` | Public / Hybrid | Golden Bundle (`$10 = 12 tickets` vs strikethrough `<s>$12</s>` and `<s>6 تذاكر</s>`), 6 modular parts (`$2 = 1 ticket` each) with `✅ تم شراء هذا الجزء` ownership indicators, and post-payment PDF + MP3 + YouTube slot delivery. |
| **Tab 2: `🏆 السحوبات` (Draws)** | `/[locale]/raffle` & `/[locale]/draws` | Public / Hybrid | Reassurance banner (*"تذاكرك فعالة لكل السحوبات القادمة"*), active ticket serials (`#KNZ-...`), 3 cash draw countdowns, past winners log, and YouTube live broadcast link. |
| **Tab 3: `📚 دوراتي / كورساتي` (My Learning)** | `/[locale]/dashboard` | Authenticated | Purchased courses & parts with direct 1-tap access to `[📥 تحميل ملف الكورس (PDF)]`, `[🎧 مشغل صوتي مدمج (MP3/AAC)]`, and `[📺 مساحة مجهزة لفيديو يوتيوب خاص مستقبلاً]`. |
| **Tab 4: `🔔 الإشعارات` (Alerts)** | `NotificationDrawer` (in `HeaderHUD.tsx`) | Hybrid | Instant referral commission joy alerts (`"مبروك! ربحك زاد 0.80$ الآن..."`), draw alerts, and guest sign-in prompt. |
| **Tab 5: `👤 حسابي / القائمة` (Account & Menu Sheet)** | `MobileNavSheet` (in `HeaderHUD.tsx`) | Public / Hybrid | Unified mobile sheet providing 1-tap access to **Referral Hub (`/[locale]/affiliate`)**, **Wallet & Tickets (`TicketLedgerDrawer`)**, **Language toggle (`العربية / English`)**, **Theme toggle (`فاتح / داكن`)**, **How It Works (`HowItWorksModal`)**, **Interactive Tour**, and **Legal Terms & FAQ**. |
| **Unified Referral Hub (`🤝 الإحالة`)** | `/[locale]/affiliate` | Public / Hybrid | Accessible from Header Wallet Pill, `MobileNavSheet`, and Home Referral section: available USD balance, invite bonus ticket tracker (`كل 3 تسجيلات = 1 تذكرة مكافأة`), `40%` instant cash commission (`$0.80` / `$4.00`), `$15.00` payout request (`MasterCard / Western Union / USDT`), 30-day smart link, Ready Media Kit (`3 videos, 3 images, copy text`), and Top 5 Weekly Promoters Leaderboard. |
| **Referral Shortlink** | `/[locale]/ref/[code]` | Public | Captures 30-day `knzin_ref` attribution cookie and redirects cleanly to `/[locale]`. |

---

## 2. Visual UX State Machine (Mermaid Flowchart)

```mermaid
flowchart TD
    Start["Visitor Lands on /[locale] (or via /[locale]/ref/{code} 30-Day Cookie)"] --> Home["🏠 الرئيسية: Tagline + Moving News Ticker + Hall of Fame Winners + 3 Cash Timers ($100k/$30k/$6k) + First 20 Courses"]
    
    Home -->|Tap '💡 كيف يعمل الموقع؟'| Explainer["HowItWorksModal (Courses, Included Tickets, 40% Referral)"]
    Home -->|Tap '[X]' on Explainer Bar| DismissBar["Dismiss Bar Cleanly for Session"]
    Home -->|Tap Funnel Icon 'فلترة'| SortCourses["Sort First 20 Courses: الأحدث (Newest) or الأكثر شراءً (Best-Selling)"]
    Home -->|Tap '➕ عرض المزيد'| AllCourses["/[locale]/courses (Full Catalog)"]
    Home -->|Tap Course or '[شراء جزء 2$]' / '[البكج 10$ = 12 تذكرة]'| CourseOrCheckout{"Direct Buy or View Details?"}

    CourseOrCheckout -->|View Details| CourseDetail["📱 Screen 2: /[locale]/courses/{slug} (Golden Bundle + 6 Parts with Owned Badges)"]
    CourseOrCheckout -->|Direct Buy| Checkout["CheckoutBottomSheet ($2 Part = 1 Ticket or $10 Bundle = 12 Tickets vs <s>$12 / 6</s>)"]
    CourseDetail -->|Tap '[شراء]'| Checkout

    Checkout -->|Payment Succeeded| FirstBuyCheck{"First Purchase for User?"}
    FirstBuyCheck -->|Yes| InterestPrompt["1-Time 2-Question Interest Modal (Answer or Tap '[تخطي ⏭️]')"]
    FirstBuyCheck -->|No| Delivery["✅ Post-Payment Content View (/[locale]/dashboard & Lesson Player)"]
    InterestPrompt -->|Submit or Skip| Delivery

    Delivery --> PDF["📥 Download Course PDF"]
    Delivery --> MP3["🎧 Play Built-in MP3/AAC Audio Lesson"]
    Delivery --> YT["📺 Reserved Private YouTube Video Slot"]

    Home -->|Header Wallet Pill / MobileNavSheet / Home CTA| ReferralHub["📱 Screen 3: /[locale]/affiliate ($15 Min Payout, 40% Cash, 3 Signups = 1 Ticket, Media Kit, Top 5 Leaderboard)"]
    Home -->|Bottom Tab 2: السحوبات| DrawsHub["📱 Screen 4A: /[locale]/raffle & /draws (Active Tickets #KNZ-... + 3 Cash Timers + Past Draws + YouTube Live)"]
    Home -->|Bottom Tab 5: حسابي / القائمة| MoreSheet["📱 Screen 4B: MobileNavSheet (Language AR/EN + Theme Light/Dark + Account + Referral + Legal & FAQ)"]
```

---

## 3. The 5-State UI Matrix

Every core screen (`🏠 الرئيسية`, `📚 دوراتي / كورساتي`, `🏆 السحوبات`, `🤝 الإحالة`, `👤 حسابي / القائمة`) implements all 5 deterministic UI states:

| View / Component | 1. Idle (Default Ready State) | 2. Loading / Pending | 3. Success (Populated / Completed) | 4. Error / Rejection | 5. Empty (Zero-Data State) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Home Feed & First 20 Courses (`/[locale]`)** | Displays SSR-hydrated top 20 courses, 3 cash countdowns (`$100k / $30k / $6k`), moving news ticker, Hall of Fame strip, and funnel sort (`الأحدث` / `الأكثر شراءً`). | Renders 3 `rounded-xl` pulse skeleton cards while re-sorting or refreshing. | Updates course order smoothly; shows `✅ تم الشراء` on owned courses/parts; `[مشاركة]` copies referral link with toast. | Displays calm surface error card with `[إعادة المحاولة]` button while preserving cached courses. | Renders `BookOpen` surface card with `[تحديث القائمة]` CTA. |
| **Checkout & 1-Time Prompt (`CheckoutBottomSheet`)** | Shows selected `$2` part (`1` ticket) or `$10` Golden Bundle (`12` tickets with strikethrough `<s>$12</s>` and `<s>6 تذاكر</s>`) and USD payment selector. | Locks submit button (`disabled`), shows spinner, and attaches `idempotency_key`. | Shows minted `#KNZ-...` ticket serials, triggers 1-time 2-question modal (with `[تخطي ⏭️]`), and unlocks PDF/MP3 delivery. | Displays inline `422` / payment error banner with retry button without losing selection. | N/A (Sheet only opens with a valid `CheckoutItemData` payload). |
| **My Courses & Player (`/[locale]/dashboard`)** | Lists purchased courses and parts with `[📥 تحميل ملف الكورس (PDF)]`, `[🎧 مشغل صوتي مدمج (MP3/AAC)]`, and `[📺 مساحة فيديو يوتيوب]`. | Shows audio buffering state or signed PDF download spinner. | Streams MP3/AAC audio inline with seek bar, downloads PDF, and records lesson progress. | Displays signed-URL refresh button if media token expired (`15m` TTL). | Shows *"لم تشترِ أي كورس بعد"* with a primary CTA linking to `/[locale]` to pick a `$2` part or `$10` bundle. |
| **Unified Referral Hub (`/[locale]/affiliate`)** | Displays available USD balance, `0/3` signup progress toward next bonus ticket, smart link, Ready Media Kit, and Top 5 Weekly Leaderboard. | Shows skeleton rows on ledger/payout submission and locks `[طلب سحب الأرباح]` button during POST. | Displays payout confirmation toast (`MasterCard / Western Union / USDT`) and updates available USD balance. | Inline alert if withdrawal amount `< $15.00` or recipient details are invalid. | Shows starter card (*"انسخ رابطك أو حمل الحقيبة التسويقية وابدأ بربح 40% فوري وتذكرة لكل 3 تسجيلات"*). |
| **Draws & Tickets (`/[locale]/raffle` & `/draws`)** | Shows *"تذاكرك فعالة لكل السحوبات القادمة"*, active `#KNZ-...` serials, 3 cash timers (`$100k / $30k / $6k`), past draws log, and YouTube live link. | Pulse skeletons for ticket serial pills while fetching `/api/v1/user/tickets`. | Renders all `#KNZ-...` serial pills (tagging purchase vs. invite bonus tickets) and live countdowns synced to `server_time_utc`. | Displays retry button if live draw endpoint fails while keeping fallback countdowns active. | Shows *"لا توجد تذاكر فعالة حالياً — اشترِ جزء كورس بـ 2$ أو ادعُ 3 أصدقاء للتسجيل للحصول على تذكرتك الأولى"*. |

---

## 4. Session & Auth Sequence

1. **30-Day Referral Cookie Capture**:
   * Visiting `/[locale]?ref={code}` or `/[locale]/ref/{code}` stores `knzin_ref={code}` in a first-party cookie (`Max-Age=2592000`, 30 days) and `localStorage`.
2. **Verified Signup Attribution & 3-Signup Bonus Ticket Minting**:
   * When a new user completes OTP verification (`/api/v1/auth/otp/verify`) or Google OAuth (`/api/v1/auth/google/verify`), the client passes the stored `referral_code`.
   * Inside a DB transaction, if the user is newly verified and not self-referred, the backend sets `users.referred_by_user_id = $referrer->id`, increments `$referrer->referral_signup_count`, and whenever `intdiv($referrer->referral_signup_count, 3) > $referrer->referral_bonus_tickets_awarded`, mints `1` Invite Bonus Ticket via `TicketMintingService::mintReferralSignupBonusTicket()`.
3. **Protected Route Redirection**:
   * Accessing authenticated actions in `/[locale]/dashboard` or `[طلب سحب الأرباح]` in `/[locale]/affiliate` while unauthenticated opens the OTP/Google sign-in prompt and returns the user to their exact screen after authentication.

---

## 5. Edge & Resilience Protocols

* **Server-Time Clock Drift Compensation**: All 3 cash draw countdowns calculate `offsetMs = Date.parse(server_time_utc) - Date.now()` so manipulated client clocks never skew the countdown timers.
* **Polymarket Dismissible Explainer Bar**: Docked directly above the sticky Feature 016 bottom navigation bar (`bottom-16 lg:bottom-0`, `💡 كيف يعمل الموقع؟ [X]`). Clicking the text opens `HowItWorksModal`; clicking `[X]` dismisses the bar cleanly for the session while keeping `"كيف يعمل الموقع؟"` accessible inside `MobileNavSheet` and the desktop header dropdown.
* **Optimistic Mutation Rollback**: Submitting or skipping (`[تخطي ⏭️]`) the 1-time 2-question interest prompt closes the modal immediately and persists `interest_quiz_completed_at` asynchronously.

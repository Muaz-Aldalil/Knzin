# 03 — App Flow & UX State Machine (`03-APP_FLOW.md`): Main Page Reordering, Simplified Course & Part Player, Influencer Permissions, Permanent Affiliate Attribution & Live Draw Belt (`032-landing-course-influencer-affiliate-and-live-draw`)

## 1. Route & Endpoint Map

| Surface / Layer | Route / Endpoint | Access Guard | Purpose |
| :--- | :--- | :--- | :--- |
| **Main Landing Page** | `/[locale]` | Public | Displays News Belt (no Live badge) $\rightarrow$ Last 3 Winners $\rightarrow$ Stacked Draw Tiers $\rightarrow$ Courses (5 at a time + `More (N)`) $\rightarrow$ Partner 40% Dark Card $\rightarrow$ FAQ. |
| **Simplified Course & Inline Part Page** | `/[locale]/courses/[slug]` | Public + Entitled / Admin / Influencer for Inline Part Content | Shows Course Title, Golden Full-Package Banner, Outcomes (no icons), and Part Rows (no timer). Clicking an accessible part opens the Admin description + inline non-downloadable PDF & Audio/Video directly on the page. |
| **Simplified Lesson Player** | `/[locale]/courses/[slug]/learn` | Entitled Learner / Admin / Influencer | Simplified player showing Admin part description + non-downloadable inline PDF/Audio/Video, Save to `localStorage`, and `?ref=` Share link. |
| **My Learning Hub + Saved Courses** | `/[locale]/dashboard` | Authenticated User / Admin / Influencer | Displays enrolled courses plus the dedicated **Saved Courses (`الدورات المحفوظة`)** section backed by `localStorage`. |
| **Mobile-First Partner Page** | `/[locale]/affiliate` | Authenticated User / Influencer | Displays the dark Partner 40% card (`رصيدك الحالي: $XX.XX` + `💳 طلب سحب الأموال`), mobile-optimized KPIs, Referral Link card (3 signups = 1 free ticket + 40% commission), and Ledger. |
| **Public & Admin Live Draw Arena** | `/[locale]/draws` | Public (Belt Only) / Admin (Full Studio Controls) | Normal users see only the Moving Belt (`#KNZ-••••` idle $\rightarrow$ live ticket numbers $\rightarrow$ spin $\rightarrow$ winner popup $\rightarrow$ Close to see Last 10 Winners). Admins see full tier tabs & `Start Live Draw`. |
| **Admin Courses Sorting** | `/[locale]/admin/courses` | `AdminGuard` (`manage_courses`) | Allows sorting courses (`Up`, `Down`, `Top`, `Bottom`) while pinning free courses (`bundle_price_cents = 0`) at the top. |
| **Admin Users & Influencer Permission** | `/[locale]/admin/users` | `AdminGuard` (`manage_users`) | Search by username, email, or ID (`id` / `learner_code`) and grant/revoke **Influencer Permission (`is_influencer` / `explore_all_courses`)**. |
| **Admin Course Reorder API** | `PATCH /api/v1/admin/courses/{id}/reorder` | `auth:sanctum`, `admin` | Moves a course `up`, `down`, `top`, or `bottom` in `sort_order`. |
| **Admin User Influencer Toggle API** | `PATCH /api/v1/admin/users/{id}/influencer` | `auth:sanctum`, `admin` | Grants or revokes `is_influencer` (`explore_all_courses`) on a user account. |
| **Public Live Belt State API** | `GET /api/v1/draws/live-belt` | Public | Returns active/recent live spin broadcast (`status`, `tier`, `prize_usd`, `tickets`, `winner`, `started_at`) so normal users watch the Admin's live draw spin in real time. |

---

## 2. Mermaid UX & System State Machine

```mermaid
flowchart TD
    A["Visitor / Follower Clicks Shared Course or Part Link (?ref=KNZ-XXXX)"] -->|"SiteFrame captures ?ref"| B["Permanent 10-Year Cookie + localStorage Backup (knzin_ref_backup)"]
    B --> C["Main Page: News Belt -> Last 3 Winners -> Draw Tiers -> 5 Courses (More +N) -> Partner 40% -> FAQ"]
    C -->|"Opens /courses/[slug]"| D{"User Role / Entitlement?"}
    D -->|"Admin or Influencer or Purchased"| E["Clicks Part Row -> Opens Admin Description + Inline Non-Downloadable PDF & Audio/Video"]
    D -->|"Not Purchased"| F["Clicks Buy Part ($2) or Golden Full Package ($10)"]
    F --> G["CheckoutBottomSheet: Summary + Legal Disclaimer Checkbox + Proceed to Pay"]
    G -->|"Order Paid (OrderService)"| H["Locks Referrer Commission Rate (40%) + Credits AffiliateLedgerEntry"]
    H --> I["Dispatches 2 Notifications to Referrer: 1 In-App (NotificationBell) + 1 Email (Signup Inbox)"]
    C -->|"Opens /draws"| J{"Is User Admin?"}
    J -->|"Admin"| K["Full Studio Header + Hourly/Daily/Weekly/Monthly Tabs + Start Live Draw"]
    J -->|"Normal User"| L["Moving Belt Viewport Only (#KNZ-•••• Idle Dots)"]
    K -->|"Admin Clicks Start Live Draw"| M["Broadcasts Live Spin -> Normal Users See Ticket Numbers Type Out -> Belt Spins & Stops on Winner -> Winner Popup -> Close to View Last 10 Winners"]
```

---

## 3. The 5-State UI Matrix

Every modified surface explicitly implements all 5 UI states (`Idle`, `Loading`, `Success`, `Error`, `Empty`):

| UI State | Visual & Behavioral Specification |
| :--- | :--- |
| **1. Idle** | **Main Page**: Renders News Belt (no Live badge), Last 3 Winners, Stacked Draw Tiers, first 5 Courses (with free courses at the top) + `عرض المزيد (N)` button, Partner 40% Dark Card, and FAQ. **Course Page**: Shows Golden Full Package banner and Part rows without timers. **Draws Page (User)**: Shows Moving Belt with `#KNZ-••••` masked ticket cards ready for live broadcast. |
| **2. Loading / Pending** | **Course Inline Part**: Displays skeleton loader while fetching `/api/v1/courses/{slug}/parts/{partId}/playback` and streaming inline PDF/Audio blob. **Checkout Modal**: Disables `Proceed to Pay` button with spinner while creating checkout session. **Live Draw Belt**: Shows typewriter ticket reveal (`#KNZ-26-XXXX-YYYY`) and smooth 8.8s conveyor physics animation during live spin. |
| **3. Success** | **Save Course**: Toggles bookmark icon to filled gold, persists to `localStorage`, and shows toast (`تم حفظ الدورة في قائمتك` / `Course saved to your list`). **Share Course/Part**: Copies URL with `?ref=${learner_code}` and shows toast (`تم نسخ رابط المشاركة والعمولة (40%)`). **Live Draw Stop**: Displays 3D Winner Card overlay and refreshes Last 10 Winners table upon clicking Close. |
| **4. Error / Rejection** | **Checkout Legal Checkbox Unchecked**: Keeps `Proceed to Pay` disabled and highlights legal disclaimer requirement if clicked. **Playback/Network Error**: Displays inline retry button (`إعادة المحاولة` / `Retry`) without crashing the page. **Unauthorized Course Part**: Prompts non-entitled user to open the Checkout modal for that part or full bundle. |
| **5. Empty** | **Saved Courses in `/dashboard`**: When `savedCourses.length === 0`, renders an empty-state card (`لم تقم بحفظ أي دورات بعد` / `No saved courses yet`) with a CTA link to `/#catalog`. **Catalog Search**: When no courses match a filter, shows empty state with a `Reset` button. |

---

## 4. Session, Permanent Cookie & Multi-Year Attribution Sequence

1. **Permanent Browser Session & Auth Cookie**:
   - Backend `config/sanctum.php` sets `'expiration' => null` so API tokens do not expire automatically.
   - Frontend `knzin_auth_token` cookie and `knzin_ref` referral cookie use a 10-year `max-age=315360000` (`SameSite=Lax; Path=/`) mirrored in `localStorage` (`knzin_ref_backup`).
2. **Multi-Year Attribution & Commission Rate Lock**:
   - When a visitor clicks `?ref=KNZ-XXXX` today and registers (or buys 1, 2, or 3+ years later), `AffiliateAttributionService` links `users.referred_by_user_id` to the referrer and locks `users.locked_commission_rate_bps` (default `4000` = `40%`) at attribution time.
   - Whenever that referred user purchases any course or part in the future—even if the platform's global commission rate was later increased or decreased—`OrderService` uses the locked commission rate (`$buyer->locked_commission_rate_bps ?? $referrer->custom_commission_rate_bps ?? $globalRateBps`) and records it immutably on `orders.commission_rate_bps` and `affiliate_ledger_entries.amount_cents`.

---

## 5. Edge & Resilience Protocols

- **Isolated Dual Notification Dispatch (In-App + Email)**:
  - In `AffiliateCommissionService::creditCommission()`, the referrer notification is written synchronously to the `notifications` table (`notifyNow(..., ['database'])`) so the **in-app notification** is 100% guaranteed immediately, followed by an isolated `try / catch` `'mail'` dispatch (`notifyNow(..., ['mail'])`) so the referrer also receives the **email notification** in their inbox without any queue-worker dependency or transaction rollback risk.
- **Offline / Cross-Tab `localStorage` Sync for Saved Courses**:
  - `useSavedCourses` catches `QuotaExceededError` / SSR `window === undefined` gracefully and dispatches a custom DOM event so saving a course on `/courses/[slug]` or inside `LessonHeader` immediately reflects in `/dashboard`.

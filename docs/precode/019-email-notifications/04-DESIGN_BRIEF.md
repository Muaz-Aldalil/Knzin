# 04 — Design Brief & 60-30-10 Token Specification (`019-email-notifications`)

> **Companion Global Lock**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md) | [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md)
> **Enforced Skill Governance Hierarchy**:
> - **Primary UI Craft & Anti-Slop Direction**: `/impeccable` (paired with `/taste-design`; KNZiN's ratified `#000000` AMOLED Obsidian Canvas and `'Tajawal'` `--font-tajawal` override generic `/taste-design` defaults per `/impeccable` *"The brief wins"*)
> - **Responsiveness, Mobile Ergonomics & Touch Physics**: `/muaz-skill` (mobile-first `< 768px` layout adaptation, `44x44px` `min-h-11` touch targets, responsive tables with 2–4 word cell truncation + tooltips)
> - **Full-Stack CMS, Admin Workspace, Data Table & Form Armor**: `/feature-febe` + `/rtl-logical-guard` (Sticky Admin Sidebar `h-dvh`, 5-State UI Matrix `Idle / Loading / Success / Error / Empty`, single primary CTA per view, Toast/Modal confirmations with zero `window.alert()`, 100% CSS Logical Properties)

---

## 1. Aesthetic Direction & `MASTER.md` Anti-Slop Laws

All UI surfaces in `/[locale]/admin/broadcasts` and all transactional/marketing HTML email templates strictly obey [`MASTER.md`](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md) (`DEC-007`) and `DEC-012`:

1. **Law 1 — Badge Minimalism (`NO-TEXT-BADGES`, `NO-BADGE-ICONS`)**:
   - Ordinary informational metadata in the Subscriber Table (`learner_code`, `active_draw_ticket_holders` segment label, `completed_orders_count`, `total_spent_usd`) MUST be rendered as clean typographic text (`text-xs font-mono text-content-secondary` or `text-sm font-medium text-content-primary`) with **zero pill backgrounds, zero decorative borders, and zero icons inside badges**.
   - Reserve semantic status indicators solely for genuine user account state (`status = 'active'` vs `'suspended'`) using a minimal `6px` status dot (`h-1.5 w-1.5 rounded-full bg-emerald-400`).
2. **Law 2 — Intentional Dark Mode & Anti-Tint-Soup (`NO-MONOCHROME-TINT-SOUP`)**:
   - Admin surfaces use KNZiN's ratified AMOLED Obsidian Canvas (`#000000` `bg-app-bg`) and Carbon Slate Cards (`#0a0d14` `bg-surface` / `#121622` `bg-surface-secondary`) with crisp `1px` structural borders (`#18202d` `border-border-subtle`) — never washed-out low-opacity amber-on-amber or emerald-on-emerald tint soup (`bg-emerald-500/10 text-emerald-300` is strictly banned; use solid `bg-emerald-600 hover:bg-emerald-700 text-white font-bold` for action buttons).
3. **Law 3 — 100% USD (`$`) & Zero Country/IQD Leakage (`DEC-012`)**:
   - All monetary cells (`total_spent_usd`, order totals, affiliate commissions `$0.80` / `$4.00`, affiliate payout amounts) render strictly in **USD (`$XX.XX`)** with `tabular-nums` (`<bdi dir="ltr">`).

---

## 2. 60-30-10 Color Token Architecture (`MASTER.md` Inheritance)

| Allocation | Role | Token / Hex | Tailwind / CSS Usage |
| :--- | :--- | :--- | :--- |
| **60% Dominant Surface** | Admin Workspace Canvas & Email Outer Frame | `#000000` (`--bg-app`) / `#0a0d14` (`--surface-primary`) in Admin; `#F8FAFC` Outer + `#FFFFFF` Card in HTML Emails | `bg-app-bg` and `bg-surface border border-border-subtle rounded-2xl` in `/[locale]/admin/broadcasts`; `#F8FAFC` wrapper with `#FFFFFF` content card (`border: 1px solid #E2E8F0; border-radius: 16px`) in HTML Emails for universal Gmail/Apple Mail/Outlook light & dark mode readability. |
| **30% Secondary Structural Surface** | Secondary Wells, Tabs, Table Headers & Subscriber Rows | `#121622` (`--surface-secondary`) / `#161c28` (`--surface-elevated`) / `#18202d` (`--border-subtle`) | `bg-surface-secondary border border-border-subtle` for inputs, table header bar, and segment KPI cards; `#0a0d14` Obsidian Dark Brand Header Banner at the top of HTML emails. |
| **10% Accent & Semantic Action** | Primary Blue, Brand Gold & Emerald Action States | `#1877f2` (`--color-primary`), `#f5b301` (`--color-brand-gold`), `#10b981` (`--color-success`) | Primary Campaign Send CTA (`bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold min-h-11`), CSV Export CTA (`bg-emerald-600 hover:bg-emerald-700 text-white font-bold min-h-11`), Email Primary Action Button (`background-color: #1877f2; color: #FFFFFF;`), and Email Financial/Serial Callout Box (`background-color: #FFFBEB; border: 1px solid #F59E0B;`). |

### Semantic Status Tokens
- **Success / Settled Payout / Active Subscriber**: `#10B981` (`text-emerald-400`)
- **Warning / Pre-Draw Countdown Alert**: `#F59E0B` (`text-amber-400`)
- **Danger / Rejected Payout / Validation Error**: `#EF4444` (`text-rose-400`)

---

## 3. Typography & Bidirectional (`RTL` / `LTR`) Rules

- **Unified Font Stack (`ar` & `en`)**: `'Tajawal'` (`var(--font-tajawal)`, weights `400`, `500`, `700`, `800`, `900`) across all in-app Admin Broadcast views, paired with `'JetBrains Mono', monospace` (`font-mono tabular-nums`) for `#KNZ-...` ticket serials, order numbers (`KNZ-ORD-...`), payout numbers (`KNZ-PAY-...`), and USD amounts (`$0.80`, `$2.00`, `$4.00`, `$10.00`).
- **Logical CSS Properties Only (`/rtl-logical-guard`)**:
  - Search input icon inside the Subscriber Directory MUST use `start-3.5` and `ps-10 pe-4 pointer-events-none` so the magnifying glass never overlaps placeholder text in either RTL (`/ar/admin/broadcasts`) or LTR (`/en/admin/broadcasts`).
  - Table cell alignment uses `text-start` and `text-end` (never `text-left` or `text-right`), while email addresses, serial codes (`#KNZ-...`), and USD currency values (`$10.00`) are wrapped in `<bdi dir="ltr" className="inline-block font-mono tabular-nums">`.

---

## 4. `/shadcn-ui`, `/muaz-skill` & `/feature-febe` Component Mapping

Using the locked `/shadcn-ui` toolkit (`frontend/components.json`) and `/feature-febe` + `/muaz-skill` layout rules:

1. **Workspace Navigation (`@/components/ui/tabs`)**:
   - Top-level `Tabs` (`defaultValue="compose"`) switching cleanly between:
     - `TabsTrigger value="compose"`: **إرسال حملة وسجل الإشعارات / Compose & History**
     - `TabsTrigger value="subscribers"`: **قائمة المشتركين وتصدير CSV / Email Subscribers & CSV Export**
2. **5-Segment KPI Selector Row**:
   - Responsive grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3`) displaying live counts for:
     1. `all_learners` (`جميع المتعلمين / All Learners`)
     2. `course_buyers` (`مشترو الدورات / Course Buyers`)
     3. `ticket_holders` (`حاملو التذاكر / All Ticket Holders`)
     4. `active_draw_ticket_holders` (`تذاكر السحب النشطة / Active Draw Ticket Holders`)
     5. `affiliates` (`المسوقون بالعمولة / Affiliates`)
   - Clicking any KPI card in Tab 2 immediately filters the subscriber table and updates the CSV export target.
3. **Responsive Subscriber Data Table (`/muaz-skill` & `/feature-febe`)**:
   - Wraps inside `overflow-x-auto` container with sticky header and mobile-friendly density.
   - Long `display_name` and `email` cells apply `max-w-[180px] truncate` with `title={fullValue}` tooltip so mobile and tablet viewports never break horizontally.
   - All interactive controls (Tab triggers, Segment cards, Channel checkboxes, Pagination buttons, CSV Export CTA) enforce a minimum `44x44px` (`min-h-11`) touch target and never use `window.alert()`.

---

## 5. Hybrid Executive HTML Email Specification (All 7 Transactional & Marketing Notifications)

All 7 Laravel `MailMessage` notifications follow the ratified **Hybrid Executive Email Layout** (Obsidian Dark `#0a0d14` KNZiN Brand Header Banner with `#f5b301` Gold title over a `#FFFFFF` content card inside a `#F8FAFC` outer frame, `#FFFBEB` / `#F59E0B` callout box for USD figures & serials, and `#1877f2` Primary Blue CTA button):

1. **`LiveDrawAlertNotification` (`draws:notify-upcoming` — 10-Min Pre-Draw Alert)**:
   - Draw prize name (`$6,000` / `$30,000` / `$100,000`), eligible active ticket count, up to 5 sample `#KNZ-...` serials, and CTA to `{FRONTEND_URL}/draws`.
2. **`OrderConfirmationNotification` (100% USD Receipt)**:
   - Order `#KNZ-ORD-...`, USD total (`$2.00` or `$10.00`), purchased items summary, and CTA to `{FRONTEND_URL}/orders/{id}`.
3. **`TicketIssuanceNotification` (1 or 12 Included Draw Tickets)**:
   - Ticket count (`1` or `12`), sample `#KNZ-...` serials, and CTA to `{FRONTEND_URL}/tickets`.
4. **`WinnerKycNotification` (Winner Announcement & KYC Verification)**:
   - Winning serial `#KNZ-...`, draw title & USD prize, required KYC verification steps, and CTA to `{FRONTEND_URL}/account/kyc`.
5. **`AffiliatePayoutStatusNotification` (`settled` / `rejected` / `manual_zeroed`)**:
   - Payout `#KNZ-PAY-...`, USD amount (`$XX.XX USD`), settlement reference or rejection reason, and CTA to `{FRONTEND_URL}/affiliate`.
6. **`AffiliateCommissionEarnedNotification` ("إشعار الفرحة الفوري" — Instant `40%` Promoter Commission Alert)**:
   - Dispatched inside `DB::afterCommit()` in `AffiliateCommissionService::creditSalesCommission()`.
   - Celebratory bilingual subject (`"🎉 مبروك! ربحت عمولة فورية 40% (${amount} USD) من منصة كنزين | Instant 40% Commission Earned"`), exact USD commission earned (`$0.80` on a `$2.00` part or `$4.00` on a `$10.00` full course), order number (`KNZ-ORD-...`), updated available USD balance, and CTA to `{FRONTEND_URL}/affiliate`.
7. **`AdminBroadcastNotification` (Segmented Admin Email & In-App Campaign)**:
   - Bilingual subject/body authored by Admin in `/[locale]/admin/broadcasts`, optional action URL CTA, and unified KNZiN footer.

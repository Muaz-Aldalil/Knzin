# 04 — Design Brief & Visual Tokens (`04-DESIGN_BRIEF.md`): Cash Prize Wallet, Promotional Award Ledger & Admin-Coordinated Withdrawal (`031-cash-prize-wallet-and-withdrawal`)

## 1. Design Aesthetic & Mood

- **Aesthetic Direction**: Executive FinTech & EdTech Trust (`MASTER.md` Obsidian Dark & Clean Light Mode).
- **Visual Hierarchy on `/[locale]/tickets`**:
  1. **Section 1 (`#wallet`) — My Cash Wallet & Prizes (`محفظتي النقدية والجوائز`)**: High-trust emerald and gold financial card styling displaying the user's available `$ USD` cash balance, a prominent emerald **"Request Cash Withdrawal & Contact Admin (`طلب سحب الرصيد النقدي والتواصل مع الإدارة`)"** CTA button, granted promotional prize cards (`🎁 you won — $10.00 USD`), and submitted withdrawal request status rows.
  2. **Section 2 — Promotional Draw Tickets (`دفتر تذاكر السحب الترويجية`)**: Preserves the existing 4 draw countdown stat cards, serial search bar, and ticket cards grid directly beneath the Wallet section.

---

## 2. The 60-30-10 Color Rule & Semantic Tokens

| Proportion | Role | Token / Utility Class | Hex Equivalent (Dark / Light) |
| :--- | :--- | :--- | :--- |
| **60% Dominant Background** | Page canvas (`bg-background` / `bg-app-bg`) | `bg-app-bg text-content-primary` | `#000000` (Dark) / `#F8FAFC` (Light) |
| **30% Structural Surface** | Wallet container, prize cards, modal surface (`bg-card`, `bg-muted`) | `bg-surface` / `bg-surface-secondary` / `border-border-subtle` | `#0A0D14` & `#121622` (Dark) / `#FFFFFF` & `#F1F5F9` (Light) |
| **10% Accent CTA** | Primary Withdraw CTA & Prize Highlights (`bg-primary`) | `bg-emerald-600 hover:bg-emerald-500 text-white`, `bg-primary text-white`, `text-brand-gold` | `#059669` (Emerald CTA) / `#F59E0B` (Brand Gold) |
| **Semantic: Available Cash** | Available withdrawable USD balance & settled status | `text-emerald-400`, `bg-emerald-500/10` | `#10B981` / `#34D399` |
| **Semantic: Pending Request** | Pending Admin review & transfer coordination | `text-amber-400`, `bg-amber-500/10` | `#FBBF24` / `#F59E0B` |
| **Semantic: Error / Rejected** | Validation error or rejected withdrawal request | `text-rose-400`, `bg-rose-500/10` | `#F43F5E` |

---

## 3. Typography Hierarchy & Scale

- **Display & UI Font**: **Tajawal** (`var(--font-tajawal), sans-serif`) for Arabic and English headings, labels, and descriptions.
- **Monospace Financial Figures**: `font-mono tabular-nums` wrapped in `<bdi dir="ltr">` for all USD currency values (`$10.00 USD`), request numbers (`KNZ-PAY-2026-...`), and dates.
- **Sizing Scale**:
  - **Section Heading (`h2`)**: `text-xl sm:text-2xl font-extrabold text-content-primary`
  - **Wallet Balance Figure**: `text-3xl sm:text-4xl font-black font-mono tabular-nums text-emerald-400`
  - **Prize Card Title**: `text-sm sm:text-base font-bold text-content-primary`
  - **Body & Policy Notice**: `text-xs text-content-secondary leading-relaxed`

---

## 4. Component Tokens & Interactive Affordances

- **Card Radii & Elevation**: `rounded-2xl` / `rounded-3xl` with `border border-border-subtle bg-surface p-5 sm:p-6 shadow-xs`.
- **Minimum Touch Targets**: All interactive buttons (`Withdraw Cash`, payout channel pills, modal submit/close buttons) enforce at least `44x44px` (`py-2.5 px-4`) and `cursor-pointer`.
- **Borderless Inline Status Indicators (`Law 1`)**: Status labels inside cards use borderless inline dot indicators (`inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-xs font-bold`).
- **Inline Per-Field Error Feedback**: Reuses `FieldError`, `fieldInputClass`, and `scrollToFieldError` from `frontend/src/components/ui/field-error.tsx` inside `PayoutRequestModal.tsx` so any validation error renders directly beneath the input field and scrolls smoothly into the user's viewport.

---

## 5. RTL/LTR CSS Logical Properties Invariant (`/rtl-logical-guard`)

1. **100% Logical Properties**:
   - Strictly enforce `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, and `text-end`.
   - Zero physical directional classes (`ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right`).
2. **Bidirectional Isolation**:
   - Every `$ USD` amount (`$10.00`), `KNZ-PAY-...` reference number, and phone/account identifier is wrapped in `<bdi dir="ltr">`.

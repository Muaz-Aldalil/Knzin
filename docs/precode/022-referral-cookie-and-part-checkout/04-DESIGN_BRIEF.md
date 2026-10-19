# 04 — Design Brief & Visual Tokens: 400-Day Referral Cookie Persistence, Individual Course-Part Purchases & Checkout Dialog Redesign (`022-referral-cookie-and-part-checkout`)

> **Companion Global Lock**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md) | [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md)
> **Enforced Skill Governance**: `/impeccable`, `/muaz-skill`, `/taste-design`, `/shadcn-ui`, `/rtl-logical-guard`

---

## 1. Design Aesthetic & Simplified 4-Element Checkout Ergonomics
Feature `022-referral-cookie-and-part-checkout` streamlines the purchase experience inside `CheckoutBottomSheet.tsx` (`ResponsiveModal`: Vaul bottom-sheet `Drawer` on `< 768px` mobile, centered Radix `Dialog` on `>= 768px` desktop) to maximize conversion clarity:

- **Strict 4-Element Vertical Hierarchy (`CheckoutBottomSheet.tsx` — Req 11)**:
  1. **Element 1 — Course or Part Summary & Price (`data-testid="checkout-step-summary"`)**:
     - Compact surface card (`rounded-2xl border border-border-subtle bg-surface-secondary p-4 flex items-center justify-between gap-4`) displaying the localized course/part title and tabular USD price (`$10` bundle or `$2` part in `font-mono tabular-nums text-xl font-extrabold text-primary`).
  2. **Element 2 — Payment Method Selection (`data-testid="checkout-step-payment-methods"`)**:
     - Tactile 3-option radio grid (`Visa / Mastercard`, `PayPal`, `USDT TRC20`) with `min-h-12 rounded-xl border` active selection states (`border-primary bg-primary/10`).
  3. **Element 3 — Required Acknowledgment Checkbox (`data-testid="checkout-step-acknowledgment"`)**:
     - Accessible label + checkbox (`id="checkout-digital-ack"`, `min-h-11`) confirming immediate digital access and promotional draw ticket terms.
  4. **Element 4 — Single Primary Action (`data-testid="checkout-submit-button"`)**:
     - Full-width high-contrast CTA button (`w-full min-h-12 rounded-xl bg-primary text-white font-extrabold`): **`المتابعة للدفع`** (`Continue to Payment`).
- **Removed Clutter (Req 11 Options 11.1A & 11.2A)**:
  - Zero username/email input fields or identity display box inside the checkout dialog.
  - Zero secondary demo-unlock button (`فتح فوري للجزء للتجربة` / `فتح فوري للكورس للتجربة`).

---

## 2. The 60-30-10 Color Rule

| Ratio | Architectural Role | CSS Variable / Token | Light Mode Hex | Dark Mode (AMOLED) Hex |
|---|---|---|---|---|
| **60% Dominant Canvas** | Course Detail & Lesson Player Backdrop | `--bg-app` (`bg-app-bg`) | `#f8fafc` | `#000000` |
| **30% Structural Surface** | `CheckoutBottomSheet` Modal/Drawer Surface, Summary Card & Syllabus Rows | `--surface-primary` / `--surface-secondary` (`bg-surface` / `bg-surface-secondary`) | `#ffffff` / `#f1f5f9` | `#0a0d14` / `#121622` |
| **10% Primary Accent & CTA** | **`المتابعة للدفع`** Primary Button, Selected Payment Method Border & Part Buy Button | `--color-primary` / `--color-brand-gold` (`bg-primary` / `text-brand-gold`) | `#1877f2` / `#f5b301` | `#1877f2` / `#f5b301` |
| **Semantic Statuses** | Unlocked Part Indicator & Checkout Validation Alert | `--color-success` / `--destructive` | `#10b981` / `#ef4444` | `#10b981` / `#f87171` |

---

## 3. Typography Hierarchy
- **Primary Arabic & UI Font (`--font-sans`)**: `'Tajawal', system-ui, -apple-system, sans-serif` (weights `400`, `500`, `700`, `800`).
- **Monospace / Tabular Numerals (`font-mono tabular-nums`)**: Used for `$2.00` part price, `$10.00` bundle price, part numbers (`01`–`06`), and ticket counts.
- **Typographic Scale**:
  - Dialog Title: `text-lg sm:text-xl font-extrabold tracking-tight text-content-primary`
  - Summary Item Title & Payment Method Label: `text-sm sm:text-base font-bold text-content-primary`
  - Acknowledgment Checkbox Copy: `text-xs sm:text-sm text-content-secondary leading-relaxed`

---

## 4. RTL/LTR CSS Logical Properties Mandate
All modified files (`CheckoutBottomSheet.tsx`, `CoursePartList.tsx`, `CourseDetailClientView.tsx`, `LessonPlayerClientView.tsx`) must pass `/rtl-logical-guard` with **0 physical directional classes**:
- Use `ms-*` / `me-*` (never `ml-*` / `mr-*`)
- Use `ps-*` / `pe-*` (never `pl-*` / `pr-*`)
- Use `start-*` / `end-*` (never `left-*` / `right-*`)
- Use `text-start` / `text-end` (never `text-left` / `text-right`)

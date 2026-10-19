# 04 — Design Brief & Visual Tokens: UI Cleanup, Navigation Fixes, Homepage Reorganization & Footer Redesign (`021-ui-navigation-and-landing-cleanup`)

> **Companion Global Lock**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md) | [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md)
> **Enforced Skill Governance**: `/impeccable`, `/muaz-skill`, `/taste-design`, `/shadcn-ui`, `/rtl-logical-guard`

---

## 1. Design Aesthetic, Layout Hierarchy & Visual Cleanup
Feature `021-ui-navigation-and-landing-cleanup` enforces KNZiN's ratified **AMOLED Obsidian Dark (`#000000`) & Facebook-Blue Trust (`#1877f2`)** design system while eliminating visual clutter, duplicate sections, and z-index collisions:
- **Visitor vs. Authenticated Header Ergonomics (Req 1 & Req 2)**:
  - Unauthenticated visitors see a high-contrast primary Sign-In CTA (`bg-primary text-white rounded-xl min-h-10 px-4 font-bold`) paired with a compact `min-h-10 min-w-10 rounded-xl border border-border-subtle bg-surface-secondary/70` Preferences icon button (`SlidersHorizontal`).
  - Authenticated users retain `#user-menu-trigger` with their avatar badge and full role-aware menu.
- **Focused 3-Stage Homepage Rhythm (Reqs 3, 4 & 5)**:
  - **Stage 1 (Hero)**: Clean typographic hierarchy + single primary CTA (`استكشف الدورات المتاحة`), with the cluttered bottom bullet bar, payment method list, and secondary scroll link completely removed.
  - **Stage 2 (Main Prize/Draw Card)**: The single authoritative grand-prize/draw card (`HeroGrandPrizeCountdown.tsx`) immediately below the Hero, without the lower 3-card track row or the lower Ticket Ladder (`ladderCms`) + 2 promo cards.
  - **Stage 3 (Courses Catalog)**: Immediately follows the main draw card, starting with `<ResumeHeroCard />` for signed-in learners who have in-progress lessons, followed by the course catalog grid and `<FaqAccordion />`.
- **Streamlined 4-Part Footer (Req 6)**:
  - Vertical stack ordered strictly as:
    1. **KNZiN Section**: Brand identity (`كَنزين` / `KNZiN`) + navigation & legal links (`border-0 bg-transparent`).
    2. **Social Media Links**: Tactile `min-h-10 min-w-10 rounded-xl` social icons.
    3. **Copyright Notice**: Muted secondary typography (`text-xs text-content-secondary`).
    4. **Company Attribution**: **DigAge Solutions / ديجتال أيج** (`"Dig"` in `#00bcd4` + `"Age"` in `#e91e63`, linking to `https://digagesolutions.com/`).
- **Mobile Bottom Navigation & Course Detail Stacking (Reqs 7 & 9)**:
  - Mobile bottom navigation bar (`HeaderHUD.tsx`): `fixed bottom-0 inset-x-0 z-[45] h-16 pb-[env(safe-area-inset-bottom)]`.
  - Sticky `CourseProgressBar.tsx` on `/[locale]/courses/[slug]`: `fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] lg:bottom-0 z-30`.

---

## 2. The 60-30-10 Color Rule

| Ratio | Architectural Role | CSS Variable / Token | Light Mode Hex | Dark Mode (AMOLED) Hex |
|---|---|---|---|---|
| **60% Dominant Canvas** | Storefront Page Background, Catalog Canvas & Footer Backdrop | `--bg-app` (`bg-app-bg`) | `#f8fafc` | `#000000` |
| **30% Structural Surface** | `HeaderHUD`, Dropdown Menus, Main Draw Card, Course Cards, `CourseProgressBar` & Footer Surface | `--surface-primary` / `--surface-secondary` (`bg-surface` / `bg-surface-secondary`) | `#ffffff` / `#f1f5f9` | `#0a0d14` / `#121622` |
| **10% Primary Accent & CTA** | Sign-In CTA, Hero Primary CTA, Main Draw Accent & Active Nav Indicator | `--color-primary` / `--color-brand-gold` (`bg-primary` / `text-brand-gold`) | `#1877f2` / `#f5b301` | `#1877f2` / `#f5b301` |
| **Semantic Statuses** | Notification Unread Count, Progress Completion & Error Alerts | `--color-success` / `--color-warning` / `--destructive` | `#10b981` / `#f59e0b` / `#ef4444` | `#10b981` / `#fbbf24` / `#f87171` |

---

## 3. Typography Hierarchy
- **Primary Arabic & UI Font (`--font-sans`)**: `'Tajawal', system-ui, -apple-system, sans-serif` (weights `400`, `500`, `700`, `800`).
- **Monospace / Tabular Numerals (`font-mono tabular-nums`)**: Used for draw countdown timers, prize amounts (`$100,000`), notification counts, and course progress percentages (`17%`–`100%`).
- **Typographic Scale**:
  - Hero Headline: `text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-content-primary`
  - Section Headings (Main Draw Card & Courses Catalog): `text-2xl sm:text-3xl font-extrabold tracking-tight text-content-primary`
  - Navigation, Dropdown & Footer Links: `text-sm font-bold text-content-secondary hover:text-content-primary`
  - Footer Copyright & Attribution: `text-xs font-medium text-content-secondary`

---

## 4. RTL/LTR CSS Logical Properties Mandate
All modified files (`globals.css`, `HeaderHUD.tsx`, `NotificationDrawer.tsx`, `CatalogClientView.tsx`, `HeroGrandPrizeCountdown.tsx`, `Footer.tsx`, `CourseProgressBar.tsx`, `CourseDetailClientView.tsx`) must pass `/rtl-logical-guard` with **0 physical directional classes**:
- Use `ms-*` / `me-*` (never `ml-*` / `mr-*`)
- Use `ps-*` / `pe-*` (never `pl-*` / `pr-*`)
- Use `start-*` / `end-*` (never `left-*` / `right-*`)
- Use `text-start` / `text-end` (never `text-left` / `text-right`)

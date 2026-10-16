# 04 — Design Brief & Visual Tokens: Installable PWA & Standalone Mobile App Mode (`020-installable-pwa`)

## 1. Design Aesthetic & Mood
Feature `020-installable-pwa` strictly adheres to KNZiN's ratified **AMOLED Obsidian Dark (`#000000`) & Facebook-Blue Trust (`#1877f2`)** design system (`MASTER.md` & `DESIGN.md`), engineered specifically for a **Standalone Mobile App (`display: "standalone"`)**:
- **Chromeless Full-Screen Framing**: In standalone mode, the browser URL bar and bottom browser toolbar disappear completely. The top sticky `HeaderHUD` (`h-16`) and bottom 5-tab mobile navigation bar anchor the viewport edges with native safe-area inset awareness (`viewport-fit=cover`).
- **Swipeable Native Bottom Sheet (`ResponsiveModal` / `vaul`)**: On mobile viewports (`< 768px`), the install guide (`InstallPwaModal.tsx`) opens as a physics-driven swipeable bottom sheet with a top grabber handle (`h-1.5 w-12 rounded-full bg-border-subtle`) and `pb-[calc(1.5rem+env(safe-area-inset-bottom))]`.
- **Constitutional Visual Laws (`MASTER.md` Section 2.5)**:
  - **`NO-TEXT-BADGES` (Law 1)**: All status labels (such as `تطبيق الهواتف الذكية` or `متاح بدون إنترنت`) render as borderless inline typographic text (`bg-transparent border-0 p-0`)—never inside bordered pill containers.
  - **`NO-BADGE-ICONS` (Law 2)**: Zero decorative icons inside status text labels; functional action buttons (`تثبيت التطبيق`, `حفظ للوصول بدون إنترنت`) use clean `lucide-react` icons (`Download`, `Share`, `PlusSquare`, `CheckCircle2`, `WifiOff`).

---

## 2. The 60-30-10 Color Rule

| Ratio | Architectural Role | CSS Variable / Token | Light Mode Hex | Dark Mode (AMOLED) Hex |
|---|---|---|---|---|
| **60% Dominant Canvas** | Standalone Window Background, Splash Screen & `/offline.html` Canvas | `--bg-app` (`bg-app-bg`) | `#f8fafc` | `#000000` |
| **30% Structural Surface** | Install Prompt Card, `InstallPwaModal` Drawer, Offline Recovery Card | `--surface-primary` / `--surface-secondary` (`bg-surface` / `bg-surface-secondary`) | `#ffffff` / `#f1f5f9` | `#0a0d14` / `#121622` |
| **10% Primary Accent & CTA** | Primary Install Button, Manifest `theme_color`, Active Offline Vault State | `--color-primary` / `--color-brand-gold` (`bg-primary` / `text-brand-gold`) | `#1877f2` / `#f5b301` | `#1877f2` / `#f5b301` |
| **Semantic Statuses** | Offline Warning / Online Restored / Saved Offline Confirmation | `--color-success` / `--color-warning` / `--destructive` | `#10b981` / `#f59e0b` / `#ef4444` | `#10b981` / `#fbbf24` / `#f87171` |

---

## 3. Typography Hierarchy
- **Primary Arabic & UI Font (`--font-sans`)**: `'Tajawal', system-ui, -apple-system, sans-serif` (weights `400`, `500`, `700`, `800`).
- **Monospace / Tabular Numerals (`font-mono tabular-nums`)**: Used for step numbers (`01`, `02`), file sizes, and playback speeds (`1x`, `1.25x`, `1.5x`, `2x`).
- **Typographic Scale**:
  - Drawer / Offline Screen Title: `text-lg sm:text-xl font-extrabold tracking-tight text-content-primary` (`18px–20px`)
  - Profile Install Card Heading: `text-sm sm:text-base font-extrabold text-content-primary` (`14px–16px`)
  - Step Instructions & Body Copy: `text-xs sm:text-sm text-content-secondary leading-relaxed` (`12px–14px`, max `65ch`)

---

## 4. Component Tokens & Standalone Safe-Area Ergonomics
- **Border Radii**:
  - Bottom Sheet Drawer (`< 768px`): `rounded-t-3xl` (`24px`)
  - Cards & Desktop Modal (`>= 768px`): `rounded-2xl` (`16px`)
  - Primary & Secondary Action Buttons: `rounded-xl` (`12px`)
- **Touch Target & Press Physics**:
  - Every interactive button (`Install`, `Dismiss`, `Save for Offline Access`, `Retry`) enforces a minimum `44x44px` hit target (`min-h-11 px-4 py-2.5`) and native tactile press feedback (`active:scale-[0.98] transition-transform`).
- **Safe-Area Insets (`viewport-fit=cover`)**:
  - Standalone top inset: `pt-[env(safe-area-inset-top)]`
  - Standalone bottom inset: `pb-[env(safe-area-inset-bottom)]`

---

## 5. RTL/LTR CSS Logical Properties Mandate
All components and static HTML (`PwaProvider.tsx`, `InstallPwaModal.tsx`, `LessonAudioPdfStage.tsx`, and `public/offline.html`) must pass `rtl-logical-guard` with **0 physical directional classes**:
- Use `ms-*` / `me-*` (never `ml-*` / `mr-*`)
- Use `ps-*` / `pe-*` (never `pl-*` / `pr-*`)
- Use `start-*` / `end-*` (never `left-*` / `right-*`)
- Use `text-start` / `text-end` (never `text-left` / `text-right`)

# 04 — Design Brief & Visual Tokens: Installable PWA, Embedded Anti-Piracy Player & Pre-Written Referral Share (`020-installable-pwa`)

> **Companion Global Lock**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md) | [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md)
> **Enforced Skill Governance Hierarchy**:
> - **Primary UI Craft & Anti-Slop Direction**: `/impeccable` (paired with `/taste-design`; KNZiN's ratified `#000000` AMOLED Obsidian Canvas and `'Tajawal'` `--font-tajawal` override generic `/taste-design` defaults per `/impeccable` *"The brief wins"*)
> - **Responsiveness, Mobile Ergonomics & Touch Physics**: `/muaz-skill` (mobile-first `< 768px` layout adaptation, `44x44px` `min-h-11` touch targets, `viewport-fit=cover` safe-area insets)
> - **Full-Stack CMS, Admin Workspace & Form Armor**: `/feature-febe` + `/rtl-logical-guard` (Sticky Public Navbar `top-0`, Sticky Admin Sidebar `h-dvh`, 5-State UI Matrix `Idle / Loading / Success / Error / Empty`, single primary Save CTA in `/admin/landing/affiliate-portal`, Toast/Modal confirmations with zero `window.alert()`, 100% CSS Logical Properties)

---

## 1. Design Aesthetic, Mood & Mobile Lesson Stage Architecture
Feature `020-installable-pwa` strictly adheres to KNZiN's ratified **AMOLED Obsidian Dark (`#000000`) & Facebook-Blue Trust (`#1877f2`)** design system ([`MASTER.md`](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md) & [`DESIGN.md`](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md)), engineered specifically for a **Standalone Mobile App (`display: "standalone"`)** and **In-Platform Embedded Learning & Viral Sharing**:
- **Chromeless Full-Screen Framing**: In standalone mode, the browser URL bar and bottom browser toolbar disappear completely. The top sticky `HeaderHUD` (`h-16`) and bottom 5-tab mobile navigation bar anchor the viewport edges with native safe-area inset awareness (`viewport-fit=cover`).
- **Swipeable Native Bottom Sheet (`ResponsiveModal` / `vaul`)**: On mobile viewports (`< 768px`), the install guide (`InstallPwaModal.tsx`) opens as a physics-driven swipeable bottom sheet with a top grabber handle (`h-1.5 w-12 rounded-full bg-border-subtle`) and `pb-[calc(1.5rem+env(safe-area-inset-bottom))]`.
- **Mobile-Optimized Embedded Audio + PDF + `40%` Referral Stage (`/[locale]/courses/[slug]/learn` — `LessonAudioPdfStage.tsx` & `LessonPdfStage.tsx` — Locked Decision Q3)**:
  1. **Compact Sticky Audio Bar**: Docked at the top of the lesson stage (`sticky top-16 z-20 bg-surface/95 backdrop-blur-md border border-border-subtle rounded-2xl p-3`) with play/pause button (`min-h-11 min-w-11`), interactive progress scrubber, playback speed pills (`1x`, `1.25x`, `1.5x`, `2x`), and `<audio controlsList="nodownload noplaybackrate">` (**zero download button**).
  2. **Full-Viewport Embedded PDF Stage**: Directly below the sticky audio bar (`min-h-[65dvh] sm:min-h-[680px] rounded-2xl border border-border-subtle bg-surface overflow-hidden`), rendering `${resolvedPdfUrl}#toolbar=0&navpanes=0&scrollbar=1` (`/api/v1/media/download/{courseSlug}/{partNumber}/{resourceId}`, `Content-Disposition: inline`) with **zero `<a download>` buttons**, maximizing PDF reading space while listening on mobile (`< 768px`).
  3. **Inline 1-Row `"شارك الكورس واكسب 40%"` Strip**: Compact high-conversion action strip (`min-h-11 rounded-2xl border border-border-subtle bg-surface-secondary px-4 py-2.5 flex items-center justify-between gap-3`) anchored below the stage that shares/copies the pre-written promotional message (`buildReferralShareMessage()`) on tap and optionally expands the full message preview on demand.
- **Constitutional Visual Laws (`MASTER.md` Section 1)**:
  - **`NO-TEXT-BADGES` (Law 1)**: All status labels (such as `تطبيق الهواتف الذكية`, `عرض واستماع مباشر داخل المنصة`, or `عمولة فورية 40%`) render as borderless inline typographic text (`bg-transparent border-0 p-0`)—never inside bordered pill containers.
  - **`NO-BADGE-ICONS` (Law 2)**: Zero decorative icons inside status text labels; functional action buttons (`تثبيت التطبيق`, `نسخ الرسالة الجاهزة مع الرابط`, `شارك واكسب 40%`) use clean `lucide-react` icons (`Download`, `Share2`, `Copy`, `Check`, `BookOpen`, `Headphones`, `WifiOff`).

---

## 2. The 60-30-10 Color Rule

| Ratio | Architectural Role | CSS Variable / Token | Light Mode Hex | Dark Mode (AMOLED) Hex |
|---|---|---|---|---|
| **60% Dominant Canvas** | Standalone Window Background, Splash Screen & `/offline.html` Canvas | `--bg-app` (`bg-app-bg`) | `#f8fafc` | `#000000` |
| **30% Structural Surface** | Install Prompt Card, `InstallPwaModal` Drawer, Compact Sticky Audio Bar, Embedded PDF Stage, Referral Message Preview Box & Admin CMS Editor Card | `--surface-primary` / `--surface-secondary` (`bg-surface` / `bg-surface-secondary`) | `#ffffff` / `#f1f5f9` | `#0a0d14` / `#121622` |
| **10% Primary Accent & CTA** | Primary Install Button, Manifest `theme_color`, Pre-Written Referral Share CTA & Admin CMS Save CTA | `--color-primary` / `--color-brand-gold` (`bg-primary` / `text-brand-gold`) | `#1877f2` / `#f5b301` | `#1877f2` / `#f5b301` |
| **Semantic Statuses** | Offline Warning / Online Restored / Copied Message Confirmation | `--color-success` / `--color-warning` / `--destructive` | `#10b981` / `#f59e0b` / `#ef4444` | `#10b981` / `#fbbf24` / `#f87171` |

---

## 3. Typography Hierarchy
- **Primary Arabic & UI Font (`--font-sans`)**: `'Tajawal', system-ui, -apple-system, sans-serif` (weights `400`, `500`, `700`, `800`).
- **Monospace / Tabular Numerals (`font-mono tabular-nums`)**: Used for step numbers (`01`, `02`), playback speeds (`1x`, `1.25x`, `1.5x`, `2x`), referral URLs (`<bdi dir="ltr">`), and `$100,000` / `40%` figures.
- **Typographic Scale**:
  - Drawer / Offline Screen Title: `text-lg sm:text-xl font-extrabold tracking-tight text-content-primary` (`18px–20px`)
  - Profile Install Card & Referral Template Heading: `text-sm sm:text-base font-extrabold text-content-primary` (`14px–16px`)
  - Step Instructions & Pre-Written Share Message Preview: `text-xs sm:text-sm text-content-secondary leading-relaxed whitespace-pre-line` (`12px–14px`, max `65ch`)

---

## 4. Component Tokens & Standalone Safe-Area Ergonomics
- **Border Radii**:
  - Bottom Sheet Drawer (`< 768px`): `rounded-t-3xl` (`24px`)
  - Cards, Compact Sticky Audio Bar, Embedded PDF Frame (`min-h-[65dvh] sm:min-h-[680px]`) & Desktop Modal (`>= 768px`): `rounded-2xl` (`16px`)
  - Primary & Secondary Action Buttons: `rounded-xl` (`12px`)
- **Touch Target & Press Physics**:
  - Every interactive button (`Install`, `Dismiss`, `Copy Ready Message`, `Share & Earn 40%`, `Reset Default Template`, `Retry`) enforces a minimum `44x44px` hit target (`min-h-11 px-4 py-2.5`) and native tactile press feedback (`active:scale-[0.98] transition-transform`).
- **Safe-Area Insets (`viewport-fit=cover`)**:
  - Standalone top inset: `pt-[env(safe-area-inset-top)]`
  - Standalone bottom inset: `pb-[env(safe-area-inset-bottom)]`

---

## 5. RTL/LTR CSS Logical Properties Mandate
All components and static HTML (`PwaProvider.tsx`, `InstallPwaModal.tsx`, `LessonAudioPdfStage.tsx`, `LessonPdfStage.tsx`, `ReferralLinkCard.tsx`, `EnrolledCourseCard.tsx`, `CourseDetailClientView.tsx`, `admin/landing/affiliate-portal/page.tsx`, and `public/offline.html`) must pass `rtl-logical-guard` with **0 physical directional classes**:
- Use `ms-*` / `me-*` (never `ml-*` / `mr-*`)
- Use `ps-*` / `pe-*` (never `pl-*` / `pr-*`)
- Use `start-*` / `end-*` (never `left-*` / `right-*`)
- Use `text-start` / `text-end` (never `text-left` / `text-right`)

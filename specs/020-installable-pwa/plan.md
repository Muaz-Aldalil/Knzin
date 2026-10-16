# Implementation Plan: Installable PWA & Standalone Mobile App Mode (`020-installable-pwa`)

**Branch**: `020-installable-pwa` | **Date**: 2026-10-16 | **Spec**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/020-installable-pwa/spec.md)  
**Authoritative Design Locks**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md) | [design-system/knzin/MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/design-system/knzin/MASTER.md) | [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md) | [04-DESIGN_BRIEF.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/020-installable-pwa/04-DESIGN_BRIEF.md)  
**Pre-Code Blueprint**: [docs/precode/020-installable-pwa/](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/020-installable-pwa/)  
**Master Orchestration Prompt**: [SPECKIT_MASTER_PROMPT.md](file:///d:/Work%20Projects/Knzin%20Project/specs/020-installable-pwa/SPECKIT_MASTER_PROMPT.md)

---

## 1. Executive Technical & Design Summary

This plan engineers **Installable PWA & Standalone Mobile App Mode (`020-installable-pwa`)** across KNZiN's Next.js 16 App Router frontend while preserving 100% server authority on the Laravel 11 + MySQL 8 backend:

1. **PWA Manifest, Branded Icons & iOS WebKit Standalone Layer (`[PWA-Core]`)**:
   - Generates branded KNZiN (`كَنزين`) icons in `frontend/public/icons/` (`icon-192x192.png`, `icon-512x512.png`, `icon-maskable-512x512.png`, `apple-touch-icon.png`).
   - Implements `frontend/src/app/manifest.ts` serving `/manifest.webmanifest` (`display: "standalone"`, `start_url: "/ar?source=pwa"`, `scope: "/"`, `dir: "rtl"`, `lang: "ar"`, `background_color: "#000000"`, `theme_color: "#1877f2"`).
   - Configures `Viewport` (`viewportFit: "cover"`, dual theme colors) and `appleWebApp` (`capable: true`, `statusBarStyle: "black-translucent"`, `title: "كَنزين"`) in [`frontend/src/app/[locale]/layout.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/app/%5Blocale%5D/layout.tsx).
2. **Service Worker, `NetworkOnly` Financial/Auth Guard & Offline Recovery Layer (`[SW-Security]`)**:
   - Creates `frontend/public/offline.html` (bilingual AR/EN, RTL-first, AMOLED `#000000` / `#0a0d14` / `#1877f2` recovery screen with 1-tap retry).
   - Creates `frontend/public/sw.js` managing two isolated `CacheStorage` namespaces:
     - `knzin-shell-v1`: Pre-caches `/offline.html`, `/manifest.webmanifest`, and `/icons/*`; caches `/_next/static/*` via `StaleWhileRevalidate`.
     - `knzin-course-media-v1`: Serves offline-saved unlocked course MP3 audio summaries and PDF workbooks (including synthesizing HTTP `206 Partial Content` byte ranges when an offline `<audio>` tag seeks).
   - **Hard Security Boundary (`NetworkOnly`)**: `public/sw.js` immediately bypasses any non-`GET` request and any URL path matching `/api/`, `/sanctum/`, `/auth/`, `/admin/`, or `/checkout/`.
3. **Shadcn Mobile UX, `PwaProvider` & On-Demand Offline Course Vault Layer (`[Frontend-UI]`)**:
   - Creates `frontend/src/components/pwa/PwaProvider.tsx` and `frontend/src/components/pwa/InstallPwaModal.tsx` built on our `shadcn/ui` + `vaul` [`ResponsiveModal`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/ui/responsive-modal.tsx) (swipeable bottom-sheet [`Drawer`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/ui/drawer.tsx) on mobile `< 768px`, Radix [`Dialog`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/ui/dialog.tsx) on desktop `>= 768px`) and top-drop [`Toaster`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/ui/sonner.tsx) (`sonner`).
   - Upgrades [`frontend/src/components/lesson/LessonAudioPdfStage.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/lesson/LessonAudioPdfStage.tsx) so unlocked course parts (`isUnlocked === true`) provide a **"حفظ للوصول بدون إنترنت" (`Save for Offline Access`) / "محفوظ بدون إنترنت ✓" (`Saved Offline ✓`)** toggle button that caches/removes the full `200 OK` MP3 (`audioUrl`) and PDF (`pdfUrl`) files in `caches.open('knzin-course-media-v1')`.
   - Integrates persistent install entry points into [`frontend/src/app/[locale]/profile/page.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/app/%5Blocale%5D/profile/page.tsx) and [`frontend/src/components/layout/MobileNavSheet.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/layout/MobileNavSheet.tsx) whenever `!isStandalone`.

---

## 2. Constitution Check (`.specify/memory/constitution.md` & `AGENTS.md`)

| Principle | Status | Verification Evidence |
| :--- | :---: | :--- |
| **I. Brownfield Reality & Reuse (`AGENTS.md` §3)** | **PASS** | Reuses existing `ResponsiveModal`, `Drawer`, `Dialog`, `Sonner`, `LessonAudioPdfStage.tsx`, `profile/page.tsx`, and `MobileNavSheet.tsx` without introducing external Service Worker build plugins. |
| **II. Source-of-Truth & Financial Integrity (`AGENTS.md` §11–12)** | **PASS** | `public/sw.js` enforces `NetworkOnly` for all `/api/*`, `/sanctum/*`, `/auth/*`, `/admin/*`, and `/checkout/*` routes. Orders, wallets, tickets, and entitlements (`CourseEntitlement`) are never cached or faked offline. |
| **III. Security & Entitlement Gate (`AGENTS.md` §13)** | **PASS** | Offline media caching in `LessonAudioPdfStage.tsx` is strictly gated behind `isUnlocked === true`. In-window `InputOTP` + `GoogleIdentityButton` prevent standalone OAuth redirect breakout. |
| **IV. Visual & RTL Discipline (`MASTER.md` & `DESIGN.md`)** | **PASS** | Enforces Law 1 (`NO-TEXT-BADGES` & `NO-BADGE-ICONS`), Law 2 (`NO-MONOCHROME-TINT-SOUP`), 60-30-10 color balance, and 100% CSS Logical Properties (`ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`). |

---

## 3. Master Skills, Shadcn Toolkit/MCP, Impeccable & Test-Guard Orchestration Matrix (`WHEN & HOW` per Layer)

Every task in [tasks.md](file:///d:/Work%20Projects/Knzin%20Project/specs/020-installable-pwa/tasks.md) is governed by the skills, references, and verification tools below:

### 3.1 Priority Trio: `/impeccable`, `/shadcn-ui` (with GitHub & MCP Links) & `/test-guard`

| Skill / Toolkit / MCP | Path / Reference / Command | **WHEN to Use** | **HOW to Use on `020-installable-pwa`** |
| :--- | :--- | :--- | :--- |
| **`/impeccable`** *(Primary UI Craft Director)* | [`.agents/skills/impeccable/SKILL.md`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md)<br>CLI: `.\.agents\skills\impeccable\scripts\impeccable.cmd context --target <file>`<br>Refs: `reference/craft-floor.md`, `reference/adapt.native.md`, `reference/audit.native.md` | **Before and during every UI edit (`T004`, `T006`–`T009`).** | Enforce `MASTER.md` Law 1 (`NO-TEXT-BADGES` & `NO-BADGE-ICONS`), Law 2 (`NO-MONOCHROME-TINT-SOUP`), `tabular-nums` on step numbers/playback speeds, `>= 44x44px` (`min-h-11`) touch targets, `active:scale-[0.98]` press physics, and safe-area insets (`env(safe-area-inset-top/bottom)`). |
| **`/shadcn-ui` + Official GitHub & MCP Toolkit** *(Primary Component Architecture)* | [`C:\Users\HP\.gemini\config\skills\shadcn-ui\SKILL.md`](file:///C:/Users/HP/.gemini/config/skills/shadcn-ui/SKILL.md)<br>• Docs: `https://ui.shadcn.com/`<br>• Blocks: `https://shadcnspace.com/components`<br>• Core Repo: `https://github.com/shadcn-ui/ui.git`<br>• Studio: `https://github.com/shadcnstudio`<br>• Awesome: `https://www.shadcn.io/awesome/components`<br>• MCP: [`frontend/.agy/mcp.json`](file:///d:/Work%20Projects/Knzin%20Project/frontend/.agy/mcp.json) (`pnpm dlx shadcn@latest mcp init --client agy`)<br>• Config: [`frontend/components.json`](file:///d:/Work%20Projects/Knzin%20Project/frontend/components.json) (`@acme` registry) | **During `T006`–`T009` when building `PwaProvider.tsx`, `InstallPwaModal.tsx`, and integrating `/profile` & `MobileNavSheet.tsx`.** | Compose `InstallPwaModal.tsx` using [`ResponsiveModal`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/ui/responsive-modal.tsx) (swipeable `vaul` [`Drawer`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/ui/drawer.tsx) on mobile `< 768px`, [`Dialog`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/ui/dialog.tsx) on desktop `>= 768px`); surface offline/online and media-vault feedback via top-drop [`Sonner`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/ui/sonner.tsx) toasts. |
| **`/test-guard` + `/testing-qa`** *(Primary Test Quality Gate)* | [`D:\Skills\.agents\skills\test-guard\SKILL.md`](file:///D:/Skills/.agents/skills/test-guard/SKILL.md)<br>[`.agents/skills/testing-qa/SKILL.md`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/testing-qa/SKILL.md)<br>Runner: `node --import tsx --test src/tests/*.test.ts` | **During `T010`–`T011` when authoring and reviewing `InstallablePwaInvariants.test.ts`.** | Enforce Test Guard Rules 1–9: test real behavioral contracts (`manifest.ts` output, `sw.js` `NetworkOnly` API guard, `LessonAudioPdfStage.tsx` `knzin-course-media-v1` vault, RTL logical properties, and badge laws) with zero fragile implementation-detail mocks. |

### 3.2 Full-Stack Supporting Skills (Frontend, Backend, Database, Security & Review)

| Domain | Skills Bound | Path | Enforcement Scope in `020-installable-pwa` |
| :--- | :--- | :--- | :--- |
| **Frontend & Anti-Slop** | `/design-taste-frontend`, `/nextjs-fullstack`, `/muaz-skill` | [`.agents/skills/design-taste-frontend/SKILL.md`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/design-taste-frontend/SKILL.md)<br>[`.agents/skills/nextjs-fullstack/SKILL.md`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/nextjs-fullstack/SKILL.md) | Next.js 16 `MetadataRoute.Manifest`, `Viewport` exports, Server vs. Client Component boundaries, and `node .agents/skills/taste-skill/scripts/lint.mjs`. |
| **Backend & Identity** | `/backend-api`, `/backend-http`, `/backend-identity`, `/backend-ops`, `/laravel-mastery` | [`.agents/skills/backend-api/SKILL.md`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-api/SKILL.md)<br>[`.agents/skills/backend-identity/SKILL.md`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-identity/SKILL.md)<br>[`.agents/skills/laravel-mastery/SKILL.md`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/laravel-mastery/SKILL.md) | Preserves Sanctum bearer token auth, GIS + 6-slot OTP standalone auth continuity, and `CourseEntitlement::scopeEffective` server authority. |
| **Database & Storage** | `/database`, `/backend-data` | [`.agents/skills/database/SKILL.md`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/database/SKILL.md)<br>[`.agents/skills/backend-data/SKILL.md`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-data/SKILL.md) | Zero destructive MySQL migrations; aligns `course_parts` (`pdf_url`, `audio_url`) with `CacheStorage` (`knzin-shell-v1`, `knzin-course-media-v1`) and `localStorage` keys (`knzin_pwa_prompt_dismissed_v1`, `knzin_offline_saved_parts_v1`). |
| **Security Guards** | `/next-server-action-guard`, `/pest-security-guard` | [`.agents/skills/next-server-action-guard/SKILL.md`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/next-server-action-guard/SKILL.md)<br>[`.agents/skills/pest-security-guard/SKILL.md`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/pest-security-guard/SKILL.md) | Guarantees zero caching of `/api/*`, `/sanctum/*`, `/auth/*`, `/admin/*`, and `/checkout/*` in `public/sw.js` and blocks offline media caching on locked parts (`!isUnlocked`). |
| **Review & Quality Gates** | `/rtl-logical-guard`, `/clean-code-guard`, `/ponytail-review`, `/debate-review`, `/ui-review-loop` | [`.agents/skills/rtl-logical-guard/SKILL.md`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)<br>[`D:\Skills\.agents\skills\clean-code-guard\SKILL.md`](file:///D:/Skills/.agents/skills/clean-code-guard/SKILL.md)<br>[`.agents/skills/ponytail-review/SKILL.md`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/ponytail-review/SKILL.md) | Eliminates physical CSS directional classes (`ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`), enforces `<bdi dir="ltr">` on technical identifiers, and prevents over-engineered dependencies. |

---

## 4. Requirement-to-Implementation Mapping (`FR-001` – `FR-008`)

| Requirement ID | Technical Implementation Target |
| :--- | :--- |
| **FR-001** (Branded PWA Icon Suite) | `frontend/public/icons/icon-192x192.png`, `frontend/public/icons/icon-512x512.png`, `frontend/public/icons/icon-maskable-512x512.png`, `frontend/public/icons/apple-touch-icon.png` |
| **FR-002** (W3C Web App Manifest Route) | `frontend/src/app/manifest.ts` (`display: "standalone"`, `start_url: "/ar?source=pwa"`, `scope: "/"`) |
| **FR-003** (iOS WebKit Standalone & Safe-Area Viewport) | [`frontend/src/app/[locale]/layout.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/app/%5Blocale%5D/layout.tsx) (`viewport: Viewport`, `metadata.manifest`, `metadata.appleWebApp`) |
| **FR-004** (Bilingual Offline Recovery Page) | `frontend/public/offline.html` |
| **FR-005** (Service Worker & `NetworkOnly` API Guard) | `frontend/public/sw.js` (`knzin-shell-v1`, `knzin-course-media-v1`, `NetworkOnly` for `/api/*`, `/auth/*`, `/admin/*`, `/checkout/*`) |
| **FR-006** (`PwaProvider` & `InstallPwaModal` Drawer/Dialog) | `frontend/src/components/pwa/PwaProvider.tsx`, `frontend/src/components/pwa/InstallPwaModal.tsx` (using [`ResponsiveModal`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/ui/responsive-modal.tsx) + [`Sonner`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/ui/sonner.tsx)) |
| **FR-007** (On-Demand Offline Course Audio & PDF Vault) | [`frontend/src/components/lesson/LessonAudioPdfStage.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/lesson/LessonAudioPdfStage.tsx) (`knzin-course-media-v1` `200 OK` blob caching & `knzin_offline_saved_parts_v1` tracking) |
| **FR-008** (Profile & Mobile Navigation Install Shortcuts + i18n) | [`frontend/src/app/[locale]/profile/page.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/app/%5Blocale%5D/profile/page.tsx), [`frontend/src/components/layout/MobileNavSheet.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/layout/MobileNavSheet.tsx), [`frontend/src/messages/ar.json`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/messages/ar.json), [`frontend/src/messages/en.json`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/messages/en.json) |

---

## 5. Exact File Manifest (`CREATE` & `MODIFY`)

### 5.1 Files to `CREATE` (`10` Files)
1. `frontend/public/icons/icon-192x192.png` **[CREATE]** — Branded `192x192` KNZiN home screen icon.
2. `frontend/public/icons/icon-512x512.png` **[CREATE]** — Branded `512x512` KNZiN splash & high-DPI icon.
3. `frontend/public/icons/icon-maskable-512x512.png` **[CREATE]** — Adaptive Android maskable `512x512` icon (`purpose: "maskable"`).
4. `frontend/public/icons/apple-touch-icon.png` **[CREATE]** — iOS Safari `180x180` Add-to-Home-Screen touch icon.
5. `frontend/src/app/manifest.ts` **[CREATE]** — Next.js W3C Web App Manifest route (`/manifest.webmanifest`).
6. `frontend/public/offline.html` **[CREATE]** — Self-contained bilingual (AR/EN) offline recovery screen.
7. `frontend/public/sw.js` **[CREATE]** — Zero-dependency Service Worker (`knzin-shell-v1`, `knzin-course-media-v1`, `NetworkOnly` API guard).
8. `frontend/src/components/pwa/PwaProvider.tsx` **[CREATE]** — Client context managing SW registration, `isStandalone`, `beforeinstallprompt`, iOS detection, 7-day dismissal cooldown, and `Sonner` network status toasts.
9. `frontend/src/components/pwa/InstallPwaModal.tsx` **[CREATE]** — Mobile Vaul bottom-sheet / desktop Dialog (`ResponsiveModal`) for 2-step iOS Safari guided install and 1-tap Android install.
10. `frontend/src/tests/InstallablePwaInvariants.test.ts` **[CREATE]** — Automated behavioral & architectural invariant test suite governed by `/test-guard`.

### 5.2 Files to `MODIFY` (`6` Files)
1. [`frontend/src/app/[locale]/layout.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/app/%5Blocale%5D/layout.tsx) **[MODIFY]** — Add `viewport: Viewport` export (`themeColor`, `viewportFit: "cover"`), `appleWebApp` metadata, and mount `<PwaProvider>`.
2. [`frontend/src/components/lesson/LessonAudioPdfStage.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/lesson/LessonAudioPdfStage.tsx) **[MODIFY]** — Add **"حفظ للوصول بدون إنترنت" (`Save for Offline Access`)** toggle button for unlocked course MP3 audio and PDF workbooks (`knzin-course-media-v1`).
3. [`frontend/src/app/[locale]/profile/page.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/app/%5Blocale%5D/profile/page.tsx) **[MODIFY]** — Add persistent **"تثبيت تطبيق كَنزين" (`Install KNZiN App`)** card when `!isStandalone`.
4. [`frontend/src/components/layout/MobileNavSheet.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/layout/MobileNavSheet.tsx) **[MODIFY]** — Add **"تثبيت تطبيق كَنزين"** quick action row when `!isStandalone`.
5. [`frontend/src/messages/ar.json`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/messages/ar.json) **[MODIFY]** — Add Arabic `Pwa` translation namespace.
6. [`frontend/src/messages/en.json`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/messages/en.json) **[MODIFY]** — Add English `Pwa` translation namespace.

**Total Planned Implementation Footprint**: `10 CREATE + 6 MODIFY + 0 DELETE = 16 TOTAL`.

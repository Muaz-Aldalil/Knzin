# Tasks: Installable PWA & Standalone Mobile App Mode (`020-installable-pwa`)

**Input**: Design documents from `/specs/020-installable-pwa/`, `/docs/precode/020-installable-pwa/`, [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [design-system/knzin/MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/design-system/knzin/MASTER.md), and [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md)  
**Prerequisites**: [SPECKIT_MASTER_PROMPT.md](file:///d:/Work%20Projects/Knzin%20Project/specs/020-installable-pwa/SPECKIT_MASTER_PROMPT.md), [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/020-installable-pwa/spec.md), [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/020-installable-pwa/plan.md), [checklist.md](file:///d:/Work%20Projects/Knzin%20Project/specs/020-installable-pwa/checklist.md), [01-PRD.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/020-installable-pwa/01-PRD.md) – [06-IMPLEMENTATION_PLAN.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/020-installable-pwa/06-IMPLEMENTATION_PLAN.md)

## Execution Matrix: Priority Trio (`/impeccable`, `/shadcn-ui` + GitHub/MCP Toolkit, `/test-guard`) & Supporting Skills

Every task below enforces:
1. **`/impeccable` + `/design-taste-frontend` + `MASTER.md` Visual Laws**:
   - **Law 1 (`NO-TEXT-BADGES` & `NO-BADGE-ICONS`)**: All status labels and kickers render as icon-free, borderless, background-free inline typography (`inline-flex items-center bg-transparent border-0 p-0`).
   - **Law 2 (`NO-MONOCHROME-TINT-SOUP`)**: Zero same-hue tinted pill backgrounds (`bg-primary/10 text-primary` is banned).
   - **Standalone Mobile Ergonomics**: `viewport-fit=cover`, safe-area insets (`env(safe-area-inset-top/bottom)`), `>= 44x44px` (`min-h-11`) tap targets, `active:scale-[0.98]`, and `font-mono tabular-nums`.
2. **`/shadcn-ui` + Official Reference Toolkit & MCP Registry**:
   - Grounded in `https://ui.shadcn.com/`, `https://shadcnspace.com/components`, `https://github.com/shadcn-ui/ui.git`, `https://github.com/shadcnstudio`, `https://www.shadcn.io/awesome/components`, [`frontend/.agy/mcp.json`](file:///d:/Work%20Projects/Knzin%20Project/frontend/.agy/mcp.json), and [`frontend/components.json`](file:///d:/Work%20Projects/Knzin%20Project/frontend/components.json).
   - Uses [`ResponsiveModal`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/ui/responsive-modal.tsx) (Vaul [`Drawer`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/ui/drawer.tsx) on `< 768px`, Radix [`Dialog`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/ui/dialog.tsx) on `>= 768px`) and top-drop [`Sonner`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/ui/sonner.tsx) toasts.
3. **`/test-guard` + `/testing-qa`**:
   - Enforces the Nine Rules of Test Guard in `frontend/src/tests/InstallablePwaInvariants.test.ts`.

---

## Phase 1: Foundations, Branded PWA Icons & W3C Web App Manifest (`[PWA-Core]`)

- [ ] T001 [P] [US1, US2] Generate branded KNZiN (`كَنزين`) PNG app icons in `frontend/public/icons/icon-192x192.png` (`192x192`), `frontend/public/icons/icon-512x512.png` (`512x512`), `frontend/public/icons/icon-maskable-512x512.png` (`512x512` maskable with safe-zone padding), and `frontend/public/icons/apple-touch-icon.png` (`180x180`) using KNZiN's `#000000` / `#1877f2` / `#f5b301` palette.
  - **Skills**: [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md), [`/brandkit`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/brandkit/SKILL.md)
- [ ] T002 [P] [US1, US2] Create `frontend/src/app/manifest.ts` returning `MetadataRoute.Manifest` with `name: "كَنزين | KNZiN"`, `short_name: "كَنزين"`, `id: "/ar"`, `start_url: "/ar?source=pwa"`, `scope: "/"`, `display: "standalone"`, `dir: "rtl"`, `lang: "ar"`, `orientation: "portrait"`, `background_color: "#000000"`, `theme_color: "#1877f2"`, and the icon definitions.
  - **Skills**: [`/nextjs-fullstack`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/nextjs-fullstack/SKILL.md), [`/clean-code-guard`](file:///D:/Skills/.agents/skills/clean-code-guard/SKILL.md)
- [ ] T003 [US1, US2] Update `frontend/src/app/[locale]/layout.tsx` to export `viewport: Viewport` (`themeColor`, `viewportFit: "cover"`) and configure `metadata.manifest: "/manifest.webmanifest"`, `metadata.appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "كَنزين" }`, and `metadata.icons.apple: "/icons/apple-touch-icon.png"`.
  - **Skills**: [`/nextjs-fullstack`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/nextjs-fullstack/SKILL.md), [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md)

---

## Phase 2: Service Worker (`public/sw.js`), `NetworkOnly` Security Boundary & Offline Recovery Shell (`[SW-Security]`)

- [ ] T004 [P] [US4] Create `frontend/public/offline.html` providing a self-contained, bilingual (AR/EN), RTL-first offline recovery screen styled with KNZiN's 60-30-10 tokens (`#000000`, `#0a0d14`, `#1877f2`), CSS Logical Properties, and a 1-tap **"إعادة المحاولة" (`Try Again`)** button (`window.location.reload()`).
  - **Design Locks & Skills**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md), [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)
- [ ] T005 [US3, US4] Create `frontend/public/sw.js` implementing:
  - `knzin-shell-v1` pre-caching for `/offline.html`, `/manifest.webmanifest`, and `/icons/*`.
  - Strict **`NetworkOnly`** bypass for all non-`GET` methods and any URL path matching `/api/`, `/sanctum/`, `/auth/`, `/admin/`, or `/checkout/`.
  - Offline serving of saved course MP3/PDF assets from `knzin-course-media-v1` (including HTTP `206 Partial Content` byte-range slicing when an offline `<audio>` element sends a `Range` header).
  - `StaleWhileRevalidate` for `/_next/static/*` and `NetworkFirst` with `/offline.html` fallback for HTML navigation requests (`request.mode === 'navigate'`).
  - **Skills**: [`/next-server-action-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/next-server-action-guard/SKILL.md), [`/backend-ops`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-ops/SKILL.md), [`/clean-code-guard`](file:///D:/Skills/.agents/skills/clean-code-guard/SKILL.md)

---

## Phase 3: Shadcn Mobile UX — `PwaProvider`, `InstallPwaModal` (`ResponsiveModal`) & Bilingual Messages (`[Frontend-UI]`)

- [ ] T006 [P] [US1, US2, US4] Add the `Pwa` translation namespace to `frontend/src/messages/ar.json` and `frontend/src/messages/en.json` covering install banner copy, 2-step iOS Safari `Share -> Add to Home Screen` instructions, offline/online `Sonner` toast alerts, and `Save for Offline Access` / `Saved Offline` course media vault labels.
  - **Skills**: [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md), [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md)
- [ ] T007 [US1, US2, US4] Create `frontend/src/components/pwa/PwaProvider.tsx` and `frontend/src/components/pwa/InstallPwaModal.tsx` using `shadcn/ui` [`ResponsiveModal`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/ui/responsive-modal.tsx) (swipeable `vaul` `Drawer` on `< 768px`, `Dialog` on `>= 768px`) and top-drop [`Sonner`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/ui/sonner.tsx) toasts:
  - Register `/sw.js` after mount.
  - Track `isStandalone` (`display-mode: standalone` or `navigator.standalone === true`) and automatically suppress all install UI when `isStandalone` is true.
  - Capture `beforeinstallprompt` for 1-tap Android/Chromium installation and detect iOS Safari (`iPhone|iPad|iPod`) for the 2-step guided Vaul bottom-sheet drawer.
  - Enforce the 7-day dismissal cooldown (`knzin_pwa_prompt_dismissed_v1` in `localStorage`) and dispatch top-drop `Sonner` alerts on `offline` / `online` transitions.
  - **Design Locks & Skills**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [`/shadcn-ui`](file:///C:/Users/HP/.gemini/config/skills/shadcn-ui/SKILL.md), [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md), [`/design-taste-frontend`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/design-taste-frontend/SKILL.md), [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)

---

## Phase 4: On-Demand Offline Course Audio/PDF Vault & Profile / Mobile Nav Integration (`[Frontend-UI]`)

- [ ] T008 [US3] Upgrade `frontend/src/components/lesson/LessonAudioPdfStage.tsx` so unlocked course parts (`isUnlocked === true`) render a **"حفظ للوصول بدون إنترنت" (`Save for Offline Access`) / "محفوظ بدون إنترنت ✓" (`Saved Offline ✓`)** toggle button that fetches full `200 OK` responses for `audioUrl` (MP3) and `pdfUrl` (PDF), stores/removes them in `caches.open('knzin-course-media-v1')`, updates `localStorage` (`knzin_offline_saved_parts_v1`), and triggers a `Sonner` confirmation toast (handling `QuotaExceededError` gracefully).
  - **Design Locks & Skills**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md), [`/shadcn-ui`](file:///C:/Users/HP/.gemini/config/skills/shadcn-ui/SKILL.md), [`/database`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/database/SKILL.md), [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)
- [ ] T009 [US1, US2] Mount `<PwaProvider>` inside `frontend/src/app/[locale]/layout.tsx` and wire the persistent **"تثبيت تطبيق كَنزين" (`Install KNZiN App`)** action card/row into `frontend/src/app/[locale]/profile/page.tsx` and `frontend/src/components/layout/MobileNavSheet.tsx` whenever `!isStandalone`.
  - **Design Locks & Skills**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md), [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md), [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md), [`/shadcn-ui`](file:///C:/Users/HP/.gemini/config/skills/shadcn-ui/SKILL.md), [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)

---

## Phase 5: `/test-guard` Behavioral Invariant Suite & Pre-Flight Quality Gate (`[QA/Gate]`)

- [ ] T010 [US1, US2, US3, US4] Create `frontend/src/tests/InstallablePwaInvariants.test.ts` following `/test-guard` Rules 1–9 to verify:
  1. `manifest.ts` returns `display: "standalone"`, `start_url: "/ar?source=pwa"`, `scope: "/"`, `dir: "rtl"`, and valid icon entries (`192x192`, `512x512`, `maskable`).
  2. `public/sw.js` enforces `NetworkOnly` bypass on `/api/`, `/sanctum/`, `/auth/`, `/admin/`, and `/checkout/`, pre-caches `/offline.html` in `knzin-shell-v1`, and serves cached course media from `knzin-course-media-v1`.
  3. `LessonAudioPdfStage.tsx` gates offline `knzin-course-media-v1` caching strictly behind `isUnlocked === true`.
  4. `PwaProvider.tsx` and `InstallPwaModal.tsx` use `ResponsiveModal` and `Sonner`, hide prompts when `isStandalone`, and pass `/rtl-logical-guard` (zero physical directional CSS classes) and `MASTER.md` Laws 1 & 2 (`NO-TEXT-BADGES`, `NO-BADGE-ICONS`, `NO-MONOCHROME-TINT-SOUP`).
  - **Skills**: [`/test-guard`](file:///D:/Skills/.agents/skills/test-guard/SKILL.md), [`/testing-qa`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/testing-qa/SKILL.md)
- [ ] T011 [US1, US2, US3, US4] Run `npx tsc --noEmit`, `node .agents/skills/taste-skill/scripts/lint.mjs`, and `node --import tsx --test src/tests/*.test.ts` in `frontend/` to verify `0` TypeScript errors, `0` design-lock violations, and `100%` passing test suites (`10/10` suites).
  - **Skills**: [`/test-guard`](file:///D:/Skills/.agents/skills/test-guard/SKILL.md), [`/design-taste-frontend`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/design-taste-frontend/SKILL.md), [`/clean-code-guard`](file:///D:/Skills/.agents/skills/clean-code-guard/SKILL.md), [`/ponytail-review`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/ponytail-review/SKILL.md)

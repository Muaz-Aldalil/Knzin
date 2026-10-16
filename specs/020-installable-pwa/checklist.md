# Specification & Implementation Quality Checklist: `020-installable-pwa`

**Created**: 2026-10-16  
**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/020-installable-pwa/spec.md) | [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/020-installable-pwa/plan.md) | [tasks.md](file:///d:/Work%20Projects/Knzin%20Project/specs/020-installable-pwa/tasks.md) | [SPECKIT_MASTER_PROMPT.md](file:///d:/Work%20Projects/Knzin%20Project/specs/020-installable-pwa/SPECKIT_MASTER_PROMPT.md)

## 1. Standalone Manifest, Branded Icons & iOS WebKit Framing (`CHK-01` – `CHK-03`)
- [ ] **CHK-01 (W3C Manifest Completeness — `FR-001`, `FR-002`)**: Does `frontend/src/app/manifest.ts` serve `/manifest.webmanifest` with `display: "standalone"`, `start_url: "/ar?source=pwa"`, `scope: "/"`, `dir: "rtl"`, `lang: "ar"`, `background_color: "#000000"`, `theme_color: "#1877f2"`, and valid `192x192`, `512x512`, and `maskable` icons in `frontend/public/icons/`?
- [ ] **CHK-02 (iOS Safari Standalone & Safe-Area Viewport — `FR-003`)**: Does `frontend/src/app/[locale]/layout.tsx` export `viewport: Viewport` (`viewportFit: "cover"`, dual theme colors) and `metadata.appleWebApp` (`capable: true`, `statusBarStyle: "black-translucent"`, `title: "كَنزين"`) with `/icons/apple-touch-icon.png`?
- [ ] **CHK-03 (Referral Cookie Continuity — `CLR-003`)**: Does launching KNZiN via `start_url: "/ar?source=pwa"` preserve any existing 90-day `knzin_ref` referral cookie and `localStorage` (`knzin_ref_backup`) without overwriting them?

## 2. Service Worker Security Boundary & On-Demand Offline Course Vault (`CHK-04` – `CHK-06`)
- [ ] **CHK-04 (Strict `NetworkOnly` Financial & Auth Guard — `FR-005`)**: Does `frontend/public/sw.js` immediately bypass `CacheStorage` for all non-`GET` requests and every URL matching `/api/`, `/sanctum/`, `/auth/`, `/admin/`, or `/checkout/`?
- [ ] **CHK-05 (Unlocked Course MP3 & PDF Offline Vault — `FR-007`, `CLR-002`)**: Does `LessonAudioPdfStage.tsx` render the **"حفظ للوصول بدون إنترنت" (`Save for Offline Access`)** button strictly when `isUnlocked === true`, store full `200 OK` MP3 (`audioUrl`) and PDF (`pdfUrl`) blobs into `caches.open('knzin-course-media-v1')`, and support offline playback/viewing via `/sw.js` (including HTTP `206` byte-range slicing for `<audio>`)?
- [ ] **CHK-06 (Bilingual Offline Recovery Shell — `FR-004`)**: When a document navigation request (`request.mode === 'navigate'`) fails offline, does `/sw.js` serve the self-contained bilingual `/offline.html` screen with a functional 1-tap **"إعادة المحاولة" (`Try Again`)** button?

## 3. Shadcn Mobile UX, `/impeccable` Craft Floor & RTL Logical Guard (`CHK-07` – `CHK-10`)
- [ ] **CHK-07 (`shadcn/ui` + `vaul` `ResponsiveModal` & `Sonner` Integration — `FR-006`, `FR-008`)**: Does `InstallPwaModal.tsx` use `ResponsiveModal` (swipeable Vaul `Drawer` with grabber handle on `< 768px`, `Dialog` on `>= 768px`) for the 2-step iOS guide and 1-tap Android install, do `/[locale]/profile` and `MobileNavSheet.tsx` expose the install card when `!isStandalone`, and do `offline`/`online` events fire top-drop `Sonner` toasts?
- [ ] **CHK-08 (Automatic Standalone Suppression)**: Do all install banners, menu triggers, and profile install cards automatically hide (`return null`) when `display-mode: standalone` or `navigator.standalone === true`?
- [ ] **CHK-09 (`MASTER.md` Visual Laws — `/impeccable` & `/design-taste-frontend`)**: Are all created and modified components 100% free of bordered/tinted text pills (`NO-TEXT-BADGES`, Law 1), decorative badge icons (`NO-BADGE-ICONS`, Law 1), and monochrome tint soup (`NO-MONOCHROME-TINT-SOUP`, Law 2), with `>= 44x44px` (`min-h-11`) touch targets and `font-mono tabular-nums` on numeric elements?
- [ ] **CHK-10 (`/rtl-logical-guard` & Bilingual Isolation)**: Are all created and modified files 100% free of physical directional CSS classes (`ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right`)?

## 4. `/test-guard` Behavioral Verification & Zero-Error Build Gate (`CHK-11` – `CHK-12`)
- [ ] **CHK-11 (`/test-guard` Nine Rules Compliance)**: Does `frontend/src/tests/InstallablePwaInvariants.test.ts` test observable behaviors (`manifest.ts`, `sw.js` `NetworkOnly` bypass, `LessonAudioPdfStage.tsx` offline vault, `InstallPwaModal.tsx` `ResponsiveModal` wiring, and RTL/Badge invariants) without brittle implementation-detail mocks?
- [ ] **CHK-12 (TypeScript & Full Test Suite Pass)**: Do `npx tsc --noEmit` (`0` errors) and `node --import tsx --test src/tests/*.test.ts` (`10/10` test suites passing) succeed cleanly?

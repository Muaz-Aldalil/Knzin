# 06 — Implementation Plan: Installable PWA & Standalone Mobile App Mode (`020-installable-pwa`)

## 1. Execution Dependency Graph

```mermaid
flowchart LR
    P1["Phase 1: Branded Icons, Manifest & iOS Standalone Meta"] --> P2["Phase 2: Service Worker, API Guard & Offline Recovery Screen"]
    P2 --> P3["Phase 3: PwaProvider, Install Banner & iOS Vaul Drawer"]
    P3 --> P4["Phase 4: Offline Course Audio/PDF Vault & Profile/Nav Integration"]
    P4 --> P5["Phase 5: Automated Invariant Tests & Build Verification"]
```

---

## 2. Phased Task Battery

### Phase 1: Foundations, Branded PWA Icons & W3C Web App Manifest
- [ ] **T001**: Generate branded KNZiN (`كَنزين`) PNG icons in `frontend/public/icons/`:
  - `icon-192x192.png` (`192x192`, `purpose: "any"`)
  - `icon-512x512.png` (`512x512`, `purpose: "any"`)
  - `icon-maskable-512x512.png` (`512x512`, `purpose: "maskable"` with safe-zone padding)
  - `apple-touch-icon.png` (`180x180` for iOS Safari Home Screen)
- [ ] **T002**: Create `frontend/src/app/manifest.ts` using Next.js `MetadataRoute.Manifest` returning `name: "كَنزين | KNZiN"`, `short_name: "كَنزين"`, `id: "/ar"`, `start_url: "/ar?source=pwa"`, `scope: "/"`, `display: "standalone"`, `dir: "rtl"`, `lang: "ar"`, `orientation: "portrait"`, `background_color: "#000000"`, `theme_color: "#1877f2"`, and the icon array.
- [ ] **T003**: Update `frontend/src/app/[locale]/layout.tsx` to export `viewport: Viewport` (`themeColor`, `viewportFit: "cover"`) and enrich `generateMetadata` with `manifest: "/manifest.webmanifest"`, `appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "كَنزين" }`, and `icons.apple`.

### Phase 2: Service Worker (`public/sw.js`), `NetworkOnly` API Guard & Offline Recovery Screen
- [ ] **T004**: Create `frontend/public/offline.html` providing a self-contained, bilingual (AR/EN), RTL-first offline recovery screen matching KNZiN's `#000000` / `#1877f2` tokens with a 1-tap **"إعادة المحاولة" (`Try Again`)** button (`window.location.reload()`).
- [ ] **T005**: Create `frontend/public/sw.js` implementing:
  - `knzin-shell-v1` pre-caching for `/offline.html`, `/manifest.webmanifest`, and `/icons/*`.
  - Strict **`NetworkOnly`** bypass for all non-`GET` methods and any URL matching `/api/`, `/sanctum/`, `/auth/`, `/admin/`, or `/checkout/`.
  - Offline serving of cached course MP3/PDF files from `knzin-course-media-v1` (with HTTP `Range` support for offline `<audio>` playback).
  - `StaleWhileRevalidate` for `/_next/static/*` and `NetworkFirst` with `/offline.html` fallback for HTML navigation requests.

### Phase 3: `PwaProvider` Context, Mobile Install Prompt & iOS Guided Drawer
- [ ] **T006**: Create `frontend/src/components/pwa/PwaProvider.tsx` providing `usePwa()` context (`isStandalone`, `canInstall`, `isIosSafari`, `isOnline`, `triggerInstall()`, `openInstallModal()`), registering `/sw.js`, managing the 7-day dismissal cooldown (`knzin_pwa_prompt_dismissed_v1`), and firing top-drop `Sonner` toasts on `offline`/`online` transitions.
- [ ] **T007**: Create `frontend/src/components/pwa/InstallPwaModal.tsx` built on `ResponsiveModal` (swipeable Vaul `Drawer` on mobile `< 768px`, `Dialog` on desktop `>= 768px`) displaying the 2-step iOS Safari visual guide (`1. مشاركة -> 2. إضافة إلى الشاشة الرئيسية`) or the 1-tap Android install action.

### Phase 4: Offline Course Audio/PDF Vault & Navigation Integration
- [ ] **T008**: Upgrade `frontend/src/components/lesson/LessonAudioPdfStage.tsx` and `frontend/src/components/lesson/LessonPlayerClientView.tsx` so unlocked lessons (`isUnlocked === true`) include a **"حفظ للوصول بدون إنترنت" (`Save for Offline Access`) / "محفوظ بدون إنترنت ✓" (`Saved Offline ✓`)** toggle button that caches/removes the part's `audioUrl` (MP3) and `pdfUrl` (PDF) in `caches.open('knzin-course-media-v1')` and preserves offline access to saved parts when `navigator.onLine === false`.
- [ ] **T009**: Mount `<PwaProvider>` inside `frontend/src/app/[locale]/layout.tsx`, integrate the **"تثبيت تطبيق كَنزين" (`Install KNZiN App`)** action card into `frontend/src/app/[locale]/profile/page.tsx` and `frontend/src/components/layout/MobileNavSheet.tsx` whenever `!isStandalone`, and purge `knzin-course-media-v1` + `knzin_offline_saved_parts_v1` upon user logout.

### Phase 5: Automated Invariant Verification & Pre-Flight Quality Gate
- [ ] **T010**: Create `frontend/src/tests/InstallablePwaInvariants.test.ts` testing:
  1. `manifest.ts` `display: "standalone"`, `start_url`, `scope`, and icon definitions.
  2. `public/sw.js` `NetworkOnly` bypass for `/api/`, `/auth/`, `/admin/`, and `/checkout/`.
  3. `LessonAudioPdfStage.tsx` `knzin-course-media-v1` offline caching integration for unlocked audio/PDF assets.
  4. Zero physical directional CSS classes (`rtl-logical-guard`) and zero text/icon badge violations (`NO-TEXT-BADGES`, `NO-BADGE-ICONS`).
- [ ] **T011**: Run `npx tsc --noEmit` and the full Node test suite to confirm `0` TypeScript errors and `100%` passing tests.

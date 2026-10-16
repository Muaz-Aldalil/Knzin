# Phase 0 Research & Architectural Decisions: `020-installable-pwa`

**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/020-installable-pwa/spec.md) | **Plan**: [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/020-installable-pwa/plan.md)  
**Date**: 2026-10-16

---

## 1. Web App Manifest & Service Worker Architecture in Next.js 16

- **Decision**: Use Next.js 16 native `src/app/manifest.ts` (`MetadataRoute.Manifest`) paired with a zero-dependency vanilla W3C Service Worker (`public/sw.js`) registered via `PwaProvider.tsx`.
- **Rationale**:
  - Next.js 16 App Router natively compiles `src/app/manifest.ts` at `/manifest.webmanifest` with full TypeScript type safety.
  - A concise, auditable `public/sw.js` (`< 120` lines) gives KNZiN deterministic control over our two `CacheStorage` namespaces (`knzin-shell-v1` and `knzin-course-media-v1`) and guarantees our constitutional `NetworkOnly` bypass on `/api/*`, `/sanctum/*`, `/auth/*`, `/admin/*`, and `/checkout/*`.
- **Alternatives Considered**:
  - *`next-pwa` / `@ducanh2912/next-pwa`*: Rejected because third-party Webpack Workbox wrappers conflict with Next.js 16 / Turbopack builds, add ~45kB of opaque Workbox runtime scripts, and risk aggressive default route caching that could poison authenticated or financial responses.
  - *Separate Native Android `.apk` (Capacitor / React Native)*: Rejected for this milestone because it introduces Play Store/App Store review friction and an 80MB binary download barrier for Iraqi/Arab social-media learners, whereas a Standalone PWA (`display: "standalone"`) installs in 1 tap from the existing web URL.

---

## 2. Offline Course Audio (MP3) & PDF Caching vs. HTTP `206 Partial Content`

- **Decision**: Implement explicit, user-triggered `200 OK` blob caching into `caches.open('knzin-course-media-v1')` inside `LessonAudioPdfStage.tsx` (accompanied by offline byte-range slicing in `public/sw.js` and an offline saved-part fallback in `LessonPlayerClientView.tsx`).
- **Rationale**:
  - Browser `<audio>` elements send `Range: bytes=0-...` headers and receive `206 Partial Content` responses. The W3C `Cache.put()` API throws a `TypeError` on `206` status responses if intercepted passively during streaming.
  - Furthermore, passive background caching of every lesson's audio/PDF would waste mobile data for learners on metered Iraqi 3G/4G connections (`/save-data` rule).
  - By providing an explicit **"حفظ للوصول بدون إنترنت" (`Save for Offline Access`)** button on unlocked lessons (`isUnlocked === true`), the learner chooses which lessons to download, the client fetches the complete `200 OK` MP3 and PDF files once into `knzin-course-media-v1`, and `public/sw.js` slices byte ranges from the cached `200 OK` response when `<audio>` plays offline.
  - In `LessonPlayerClientView.tsx`, when `navigator.onLine === false`, `useLessonPlayback` (`POST /api/v1/lessons/.../playback-auth`) cannot reach the server; checking `knzin_offline_saved_parts_v1` allows previously unlocked and saved parts to render and play offline while keeping all unsaved/locked parts gated.
- **Alternatives Considered**:
  - *Passive Service Worker `CacheFirst` on all `.mp3`/`.pdf` URLs*: Rejected because it fails on `206 Partial Content` range requests and consumes mobile bandwidth without user consent.
  - *IndexedDB raw `ArrayBuffer` storage*: Rejected because `CacheStorage` works natively with `<audio src="...">` and `<a href="...">` URLs via the Service Worker `fetch` handler without requiring custom `Blob` object URL revocations.

---

## 3. Cross-Platform Installation UX (`shadcn/ui` + `vaul` `ResponsiveModal`)

- **Decision**: Build `InstallPwaModal.tsx` on top of KNZiN's `ResponsiveModal` (`frontend/src/components/ui/responsive-modal.tsx`), which renders a physics-driven swipeable Vaul `Drawer` (`frontend/src/components/ui/drawer.tsx`) on mobile (`< 768px`) and a Radix `Dialog` (`frontend/src/components/ui/dialog.tsx`) on desktop (`>= 768px`), paired with `Sonner` (`frontend/src/components/ui/sonner.tsx`) for top-drop network and installation toasts.
- **Rationale**:
  - Chromium browsers (Android Chrome, Samsung Internet, Edge) fire `beforeinstallprompt`, enabling a 1-tap native install dialog.
  - iOS Safari (`iPhone`, `iPad`) never fires `beforeinstallprompt`; users must tap the Safari **Share (`مشاركة`)** icon and select **"Add to Home Screen" (`إضافة إلى الشاشة الرئيسية`)**. Presenting those 2 steps inside a swipeable bottom sheet matches native iOS system sheets and adheres to our locked `shadcn/ui` toolkit (`https://ui.shadcn.com/`, `https://shadcnspace.com/components`, `https://github.com/shadcn-ui/ui.git`, `https://github.com/shadcnstudio`, `https://www.shadcn.io/awesome/components`).
- **Alternatives Considered**:
  - *Fixed non-dismissible top banner*: Rejected because it causes Cumulative Layout Shift (`CLS`) and annoys returning users.
  - *Browser `window.alert()` instructions*: Prohibited by `AGENTS.md` and global UI rules.

---

## 4. Standalone Authentication & Shared-Device Logout Hygiene

- **Decision**:
  1. Keep authentication inside `display: "standalone"` using KNZiN's in-window **6-slot `InputOTP`** (`frontend/src/components/ui/input-otp.tsx`) and **Google Identity Services (`GoogleIdentityButton.tsx`)**.
  2. Purge `knzin-course-media-v1` and `knzin_offline_saved_parts_v1` whenever `logout()` executes or the authenticated user session clears.
- **Rationale**:
  - Full-page OAuth redirects on iOS/Android standalone PWAs frequently break out into the system browser tab and lose standalone window context. XHR-based `InputOTP` and GIS credential exchange keep the learner 100% inside the standalone app window.
  - Clearing `knzin-course-media-v1` on logout prevents a second user on a shared phone/tablet from accessing paid course PDFs or MP3s downloaded by the previous user.
- **Alternatives Considered**:
  - *Retaining offline course files after logout*: Rejected as an entitlement leakage risk on shared family devices.

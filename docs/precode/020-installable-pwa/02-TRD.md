# 02 — Technical Requirements Document (TRD): Installable PWA & Standalone Mobile App Mode (`020-installable-pwa`)

## 1. System Topology & Rendering Strategy
KNZiN runs on **Next.js 16 (App Router)** with `next-intl` localized routing (`/[locale]/*`, default locale `ar`) and a **Laravel 11 + MySQL 8** authoritative backend API. Feature `020-installable-pwa` integrates cleanly into this architecture without adding heavy third-party Service Worker compilers (such as deprecated `next-pwa` Webpack plugins that conflict with Next.js 16):

1. **Server-Generated W3C Manifest (`frontend/src/app/manifest.ts`)**:
   - Uses Next.js native `MetadataRoute.Manifest` to serve `/manifest.webmanifest` at the root scope (`scope: "/"`), ensuring both `/ar/*` and `/en/*` routes stay inside the standalone application window (`display: "standalone"`, `start_url: "/ar?source=pwa"`).
2. **Root Viewport & iOS WebKit Standalone Metadata (`frontend/src/app/[locale]/layout.tsx`)**:
   - Exports `viewport: Viewport` with `viewportFit: "cover"` and dual theme colors (`#f8fafc` light / `#000000` dark) alongside `metadata.appleWebApp` (`capable: true`, `statusBarStyle: "black-translucent"`, `title: "كَنزين"`).
3. **Client PWA Context & Install Controller (`frontend/src/components/pwa/PwaProvider.tsx` & `InstallPwaModal.tsx`)**:
   - Registers `/sw.js` with `scope: "/"` after hydration.
   - Detects standalone execution via `window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true`.
   - Captures `beforeinstallprompt` on Android/Chromium and detects iOS WebKit (`iPhone|iPad|iPod`) to drive either a 1-tap native OS install prompt or the swipeable Vaul bottom-sheet iOS guide (`ResponsiveModal`).
   - Dispatches bilingual top-drop `Sonner` alerts on `window` `offline` / `online` transitions.
4. **Service Worker & Course Media Vault (`frontend/public/sw.js` + `LessonAudioPdfStage.tsx`)**:
   - **`knzin-shell-v1` Cache**: Pre-caches `/offline.html`, `/manifest.webmanifest`, and `/icons/*`, and caches static immutable Next.js build assets (`/_next/static/*`) using `StaleWhileRevalidate`.
   - **`knzin-course-media-v1` Cache (Offline Audio/PDF Vault)**:
     - Standard HTML5 `<audio>` elements send HTTP `Range: bytes=0-...` headers that return `206 Partial Content`. Because the browser `Cache.put()` specification rejects `206` responses, passive Service Worker interception fails or corrupts audio caching.
     - Instead, when a learner clicks **"حفظ للوصول بدون إنترنت" (`Save for Offline Access`)** in `LessonAudioPdfStage.tsx`, the client explicitly fetches the full `200 OK` MP3 (`audioUrl`) and PDF (`pdfUrl`) blobs and stores them in `caches.open('knzin-course-media-v1')`.
     - When `public/sw.js` intercepts a `GET` request for a URL stored in `knzin-course-media-v1`, it serves the cached response (including synthesizing byte-range slices if a `Range` header is present while offline).
   - **Strict `NetworkOnly` Bypass**: Any request with method $\neq \text{GET}$ or path matching `/api/`, `/sanctum/`, `/auth/`, `/admin/`, or `/checkout/` is never cached.

---

## 2. Tech Stack Matrix

| Layer | Technology | Role in `020-installable-pwa` |
|---|---|---|
| **Frontend Framework** | Next.js 16.2.1 (App Router) + React 19 + TypeScript | Native `src/app/manifest.ts` route & `Viewport` / `Metadata` exports |
| **Localization** | `next-intl` (`/[locale]/*`, `ar` & `en`) | Bilingual RTL/LTR install prompts, iOS guide, and offline recovery screen |
| **Mobile UI Primitives** | `shadcn/ui` + `vaul` (`ResponsiveModal`) + `sonner` | Swipeable bottom-sheet install guide on mobile (`< 768px`) & top-drop network toasts |
| **Service Worker & Offline Storage** | Native W3C Service Worker (`public/sw.js`) + `CacheStorage` | `knzin-shell-v1` (app shell + `/offline.html`) & `knzin-course-media-v1` (unlocked PDF/MP3 vault) |
| **Styling & Safe Areas** | Tailwind CSS v4 + CSS Logical Properties | `viewport-fit=cover`, `env(safe-area-inset-top/bottom)`, strict `ms-*/me-*/ps-*/pe-*` |
| **Backend API** | Laravel 11 + MySQL 8 (`127.0.0.1:8001` / `8000`) | Server-authoritative API (`NetworkOnly` in Service Worker) |
| **Authentication** | Laravel Sanctum Bearer Token + GIS + 6-Slot `InputOTP` | In-window authentication that stays inside `display: "standalone"` without browser breakout |

---

## 3. Third-Party APIs & Browser Platform Capabilities
- **W3C Web App Manifest (`manifest.webmanifest`)**: Standard installation manifest for Android Chrome, Samsung Internet, Edge, and iOS 16.4+ Safari.
- **`BeforeInstallPromptEvent` API**: Chromium event enabling custom in-app install triggers.
- **Cache Storage API (`window.caches`)**: Browser storage used by `public/sw.js` (`knzin-shell-v1`) and `LessonAudioPdfStage.tsx` (`knzin-course-media-v1`).
- **Navigator Storage Estimate (`navigator.storage.estimate`)**: Gracefully handles `QuotaExceededError` if a device has insufficient disk space when caching an MP3/PDF file.

---

## 4. Security Boundary Invariants
1. **Zero Caching of Financial, Entitlement, Draw, Auth, or Admin Traffic (`NetworkOnly`)**:
   - `public/sw.js` immediately returns early without calling `event.respondWith()` (or performs a pure pass-through `fetch`) whenever:
     - `event.request.method !== 'GET'`
     - `url.pathname.startsWith('/api/')` or `url.port === '8000'` or `url.port === '8001'`
     - `url.pathname.includes('/auth/')` or `url.pathname.includes('/admin')` or `url.pathname.includes('/checkout')`
2. **Entitlement Gate Before Offline Media Save**:
   - The **"حفظ للوصول بدون إنترنت" (`Save for Offline Access`)** button in `LessonAudioPdfStage.tsx` only renders when `isUnlocked === true` (verified via server-authoritative `CourseEntitlement` records). Locked parts never expose `audioUrl` or `pdfUrl` for offline caching.
3. **Standalone Authentication Continuity (No Full-Page OAuth Breakout)**:
   - Inside `display: "standalone"`, KNZiN's primary sign-in methods—**6-slot Email OTP (`InputOTP`)** and **Google Identity Services (`GoogleIdentityButton.tsx`)**—complete in-window via `/api/v1/auth/email/verify` and `/api/v1/auth/google/token`, keeping the user inside the standalone app window and preserving the `knzin_ref` referral attribution cookie.
4. **Logout Cache Hygiene**:
   - When a user signs out, `knzin-course-media-v1` can be cleared or scoped so shared devices do not retain another learner's downloaded course media.

---

## 5. Performance Budgets
- **LCP (Largest Contentful Paint)**: $\le 2.0\text{s}$ on 4G mobile; $< 0.8\text{s}$ repeat shell boot in standalone mode via cached `/_next/static/*` assets.
- **INP (Interaction to Next Paint)**: $\le 150\text{ms}$ on all install and offline-save controls.
- **CLS (Cumulative Layout Shift)**: $\le 0.05$ (`0.00` layout shift from install prompts; prompts use fixed bottom overlay or static profile card).
- **Client Bundle Overhead**: $< 4.5\text{kB}$ gzipped (`PwaProvider.tsx` + `InstallPwaModal.tsx`, zero external Workbox runtime bundle).

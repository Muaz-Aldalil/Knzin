# 02 — Technical Requirements Document (TRD): Installable PWA, Embedded Anti-Piracy Player & Pre-Written Referral Share (`020-installable-pwa`)

## 1. System Topology & Rendering Strategy
KNZiN runs on **Next.js 16 (App Router)** with `next-intl` localized routing (`/[locale]/*`, default locale `ar`) and a **Laravel 11 + MySQL 8** authoritative backend API. Feature `020-installable-pwa` integrates cleanly into this architecture without adding third-party Service Worker compilers:

1. **Server-Generated W3C Manifest (`frontend/src/app/manifest.ts`)**:
   - Uses Next.js native `MetadataRoute.Manifest` to serve `/manifest.webmanifest` at the root scope (`scope: "/"`), ensuring both `/ar/*` and `/en/*` routes stay inside the standalone application window (`display: "standalone"`, `start_url: "/ar?source=pwa"`).
2. **Root Viewport & iOS WebKit Standalone Metadata (`frontend/src/app/[locale]/layout.tsx`)**:
   - Exports `viewport: Viewport` with `viewportFit: "cover"` and dual theme colors (`#f8fafc` light / `#000000` dark) alongside `metadata.appleWebApp` (`capable: true`, `statusBarStyle: "black-translucent"`, `title: "كَنزين"`).
3. **Client PWA Context & Install Controller (`frontend/src/components/pwa/PwaProvider.tsx` & `InstallPwaModal.tsx`)**:
   - Registers `/sw.js` with `scope: "/"` after hydration.
   - Detects standalone execution via `window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true`.
   - Captures `beforeinstallprompt` on Android/Chromium and detects iOS WebKit (`iPhone|iPad|iPod`) to drive either a 1-tap native OS install prompt or the swipeable Vaul bottom-sheet iOS guide (`ResponsiveModal`).
   - Dispatches bilingual top-drop `Sonner` alerts on `window` `offline` / `online` transitions.
4. **Service Worker (`frontend/public/sw.js`) — Shell-Only Caching & Strict `NetworkOnly` Isolation**:
   - **`knzin-shell-v1` Cache**: Pre-caches `/offline.html`, `/manifest.webmanifest`, and `/icons/*`, and caches static immutable Next.js build assets (`/_next/static/*`) using `StaleWhileRevalidate`.
   - **Strict `NetworkOnly` Bypass**: Any request with method $\neq \text{GET}$ or path matching `/api/`, `/sanctum/`, `/auth/`, `/admin/`, `/checkout/`, `/storage/`, or `/media/` is never cached—protecting both financial/draw state and anti-piracy media streaming.
5. **In-Platform Embedded Audio & PDF Viewer Only (`LessonAudioPdfStage.tsx`, `LessonPdfStage.tsx`, `useLessonPlayback.ts`, `LessonPlayerClientView.tsx`)**:
   - **Paid Part (`part_number >= 2`) Playback-Auth Resolution**: `CoursePartResource.php` intentionally masks `audio_url` and `pdf_url` as `null` in the public catalog response for non-free parts, while `MediaProtectionService::generatePlaybackToken()` (`POST /api/v1/lessons/{courseSlug}/parts/{partNumber}/playback-auth`) returns `audio_url`, `pdf_url`, `has_audio`, and `has_pdf` once entitlement is verified. `useLessonPlayback.ts` and `LessonPlayerClientView.tsx` are updated to expose and merge these authorized fields so entitled learners can play parts `2..6` seamlessly.
   - **Zero-Download Embedded Controls**:
     - `<audio>` uses `controlsList="nodownload noplaybackrate"` and `onContextMenu={(e) => e.preventDefault()}`.
     - PDF workbooks render inside an in-page embedded `<iframe src={`${resolvedPdfUrl}#toolbar=0&navpanes=0&scrollbar=1`} />` with zero `<a download>` buttons, and `/api/v1/media/download/{courseSlug}/{partNumber}/{resourceId}` in `backend/routes/api.php` serves `Content-Disposition: inline` with `Cache-Control: no-store, private`.
6. **Admin-Adjustable Pre-Written `40%` Referral Share Template (`LandingCmsService.php`, `cms.ts`, `referral-share.ts`)**:
   - Extends `getDefaults('affiliate_portal')` in `backend/app/Services/LandingCmsService.php` and `AffiliatePortalSectionContent` in `frontend/src/types/cms.ts` with `share_message_template_ar` and `share_message_template_en`.
   - Exposes bilingual `<textarea>` editors and a `[رابط_الإحالة_هنا]` placeholder helper in `frontend/src/app/[locale]/admin/landing/affiliate-portal/page.tsx`.
   - Centralizes template resolution in `frontend/src/lib/referral-share.ts` (`buildReferralShareMessage`), consumed across `ReferralLinkCard.tsx`, `EnrolledCourseCard.tsx`, `CourseDetailClientView.tsx`, and `LessonAudioPdfStage.tsx`.

---

## 2. Tech Stack Matrix

| Layer | Technology | Role in `020-installable-pwa` |
|---|---|---|
| **Frontend Framework** | Next.js 16.3.6 (App Router) + React 19 + TypeScript | Native `src/app/manifest.ts` route, `Viewport` / `Metadata` exports, and embedded media stage components |
| **Localization** | `next-intl` (`/[locale]/*`, `ar` & `en`) | Bilingual RTL/LTR install prompts, iOS guide, embedded player labels, and offline recovery screen |
| **Mobile UI Primitives** | `shadcn/ui` + `vaul` (`ResponsiveModal`) + `sonner` | Swipeable bottom-sheet install guide on mobile (`< 768px`) & top-drop network/copy toasts |
| **Service Worker** | Native W3C Service Worker (`public/sw.js`) + `CacheStorage` | `knzin-shell-v1` (app shell + `/offline.html`) with strict `NetworkOnly` bypass for APIs and course media |
| **Styling & Safe Areas** | Tailwind CSS v4 + CSS Logical Properties | `viewport-fit=cover`, `env(safe-area-inset-top/bottom)`, strict `ms-*/me-*/ps-*/pe-*` |
| **Backend API & CMS** | Laravel 11 + MySQL 8 (`LandingCmsService`, `MediaProtectionService`) | Server-authoritative `playback-auth`, `inline` media streaming, and `affiliate_portal` CMS share template persistence |

---

## 3. Third-Party APIs & Browser Platform Capabilities
- **W3C Web App Manifest (`manifest.webmanifest`)**: Standard installation manifest for Android Chrome, Samsung Internet, Edge, and iOS 16.4+ Safari.
- **`BeforeInstallPromptEvent` API**: Chromium event enabling custom in-app 1-tap install triggers.
- **Web Share API (`navigator.share`) & Clipboard API (`navigator.clipboard.writeText`)**: Shares or copies the full pre-written referral message (`text` payload containing the persuasive pitch + live referral link).

---

## 4. Security & Anti-Piracy Boundary Invariants
1. **Zero Caching of Financial, Entitlement, Draw, Auth, Admin, or Course Media Traffic (`NetworkOnly`)**:
   - `public/sw.js` immediately bypasses caching whenever:
     - `event.request.method !== 'GET'`
     - `url.pathname.startsWith('/api/')` or `url.port === '8000'` or `url.port === '8001'`
     - `url.pathname.includes('/auth/')` or `url.pathname.includes('/admin')` or `url.pathname.includes('/checkout')`
     - `url.pathname.includes('/storage/')` or `url.pathname.includes('/media/')`
2. **Zero Direct Download Controls (In-App Embedded Playback Only)**:
   - `LessonAudioPdfStage.tsx` and `LessonPdfStage.tsx` never render `<a download>` or raw file download buttons.
   - Locked parts (`!isUnlocked`) never receive or render `audio_url` or `pdf_url`.
3. **Admin CMS Sanitization & Placeholder Guarantee**:
   - `LandingCmsService::sanitizeSectionData()` strips HTML/script tags from `share_message_template_ar` and `share_message_template_en`, and `buildReferralShareMessage()` guarantees the user's referral URL is always included even if an admin edits the template without `[رابط_الإحالة_هنا]`.

---

## 5. Performance Budgets
- **LCP (Largest Contentful Paint)**: $\le 2.0\text{s}$ on 4G mobile; $< 0.8\text{s}$ repeat shell boot in standalone mode via cached `/_next/static/*` assets.
- **INP (Interaction to Next Paint)**: $\le 150\text{ms}$ on all install, embedded playback, and referral share controls.
- **CLS (Cumulative Layout Shift)**: $\le 0.05$ (`0.00` layout shift from install prompts).
- **Client Bundle Overhead**: $< 4.5\text{kB}$ gzipped (`PwaProvider.tsx` + `InstallPwaModal.tsx` + `referral-share.ts`, zero external Workbox runtime bundle).

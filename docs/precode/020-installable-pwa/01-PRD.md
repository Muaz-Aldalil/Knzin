# 01 — Product Requirements Document (PRD): Installable PWA & Standalone Mobile App Mode (`020-installable-pwa`)

## 1. Executive Summary & Value Proposition
KNZiN (`كَنزين`) serves a predominantly mobile learner and affiliate audience in Iraq and across the Arab world who discover vocational micro-courses (`$2.00` per modular part, `$10.00` per full 6-part bundle) through TikTok, Instagram, Facebook, and WhatsApp links. Opening KNZiN inside social in-app browsers or cluttered mobile browser tabs introduces three major product bottlenecks:
1. **Browser Chrome Clutter & Lost Tabs**: Browser address bars and bottom navigation toolbars compete with KNZiN's sticky `HeaderHUD` and bottom navigation bar, and learners frequently lose track of the browser tab after purchasing a course.
2. **Store Friction vs. Instant Installation**: Forcing Iraqi and Arab learners to download an 80MB+ native `.apk` or navigate App Store restrictions causes steep drop-offs on metered mobile data.
3. **Intermittent 3G/4G Connectivity During Study**: As established in `PROJECT_CONTEXT.md` (Section 18, Phase 4: *"Launch PWA manifest for offline access to purchased audio/PDF courses"*), learners studying unlocked PDF workbooks and MP3 audio summaries need reliable access even when cellular coverage fluctuates, while financial transactions and live draw countdowns must remain strictly real-time and server-authoritative.

The **Installable PWA & Standalone Mobile App Mode (`020-installable-pwa`)** upgrades KNZiN into a standards-compliant **Progressive Web Application (PWA)** running in **`display: "standalone"`** mode:
- **What "Standalone Mobile App" Means in KNZiN**:
  1. **Not a Separate Java/Kotlin `.apk` or Swift App Store Binary**: It is the existing Next.js application installed directly to the user's Android or iOS Home Screen with a dedicated `كَنزين` icon, native splash screen, and a **full-screen standalone OS window (`display: "standalone"`)** with zero browser URL bar or browser navigation buttons.
  2. **Hybrid Offline Architecture (Offline Shell + Unlocked Course PDF/Audio Vault vs. Live-Only Financial APIs)**:
     - **Offline-Capable (`CacheStorage`)**: The static application shell (`knzin-shell-v1`), bilingual offline recovery screen (`/offline.html`), and **unlocked course PDF workbooks & MP3 audio summaries (`knzin-course-media-v1`)** explicitly saved by the learner for offline study.
     - **Strictly Online-Only (`NetworkOnly`)**: Checkout orders (`/api/v1/checkout/*`), payment webhooks, wallet/affiliate payouts (`/api/v1/affiliate/*`), live draw countdowns & SHA-256 seeds (`/api/v1/draws/*`), authentication (`/api/v1/auth/*`), and admin routes (`/admin/*`) are **never** cached or simulated offline.

---

## 2. Target Personas & User Journeys

### 2.1 Primary Personas
1. **Iraqi & Arab Mobile Learner (`المتدرب عبر الهاتف`)**:
   - **Goals**: Install KNZiN in one tap to the phone Home Screen, launch it full-screen like a native app, and save unlocked course PDF guides and MP3 audio summaries (`LessonAudioPdfStage.tsx`) for offline study during commutes or weak 3G/4G coverage.
   - **Journey**: Visits KNZiN on Android Chrome or iOS Safari $\rightarrow$ Taps **"تثبيت تطبيق كَنزين" (`Install KNZiN App`)** $\rightarrow$ Launches KNZiN from Home Screen in `display: "standalone"` mode $\rightarrow$ Opens an unlocked lesson part $\rightarrow$ Taps **"حفظ للوصول بدون إنترنت" (`Save for Offline Access`)** to cache the part's MP3 audio and PDF workbook.
2. **Affiliate Partner (`شريك الـ 40%`)**:
   - **Goals**: Pin KNZiN to the phone Home Screen for instant 1-tap access to live referral clicks, commission balances, and payout requests without re-typing the URL.
   - **Journey**: Launches installed KNZiN icon from Home Screen $\rightarrow$ Boots cached app shell in $< 1\text{s}$ $\rightarrow$ Fetches live server-authoritative affiliate metrics over `/api/v1/affiliate/*`.

---

## 3. Functional Requirements

### P0 (Must Have)
- **FR-001 (W3C Web App Manifest — `src/app/manifest.ts`)**:
  - Serve `/manifest.webmanifest` via Next.js Metadata API with `name: "كَنزين | KNZiN"`, `short_name: "كَنزين"`, `id: "/ar"`, `start_url: "/ar?source=pwa"`, `scope: "/"`, `display: "standalone"`, `dir: "rtl"`, `lang: "ar"`, `orientation: "portrait"`, `background_color: "#000000"`, `theme_color: "#1877f2"`, and multi-resolution icons (`192x192`, `512x512`, and `maskable` `512x512`).
- **FR-002 (Apple iOS WebKit Standalone Configuration)**:
  - Export `Viewport` (`themeColor`, `viewportFit: "cover"`) and `Metadata` (`manifest: "/manifest.webmanifest"`, `appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "كَنزين" }`, and Apple Touch Icon `/icons/apple-touch-icon.png`) in `src/app/[locale]/layout.tsx`.
- **FR-003 (Platform-Aware Install Prompt & iOS Guided Drawer — `PwaProvider.tsx` & `InstallPwaModal.tsx`)**:
  - **Android / Chromium (`beforeinstallprompt`)**: Intercept and store the deferred `BeforeInstallPromptEvent`, exposing a 1-tap native install trigger (`تثبيت تطبيق كَنزين` / `Install KNZiN App`).
  - **iOS Safari (`iPhone|iPad|iPod` when `!navigator.standalone`)**: Since Apple WebKit does not support `beforeinstallprompt`, open a swipeable Vaul bottom-sheet drawer (`ResponsiveModal`) presenting the 2-step visual guide: **1. Tap Share (`مشاركة`) $\rightarrow$ 2. Tap "Add to Home Screen" (`إضافة إلى الشاشة الرئيسية`)**.
  - **Standalone Suppression**: Automatically hide all install banners, menu items, and profile install cards when `window.matchMedia('(display-mode: standalone)').matches` or `(window.navigator as any).standalone === true`.
- **FR-004 (Service Worker & Strict `NetworkOnly` API Guard — `public/sw.js`)**:
  - Pre-cache the offline shell (`/offline.html`, `/manifest.webmanifest`, `/icons/*`) in `knzin-shell-v1`.
  - Enforce **`NetworkOnly`** for all non-`GET` requests and all URLs matching `/api/`, `/sanctum/`, `/auth/`, `/admin/`, or `/checkout/` so financial balances, orders, entitlements, and draw seeds are never served from stale cache.
  - Serve `/offline.html` when a document navigation request (`request.mode === 'navigate'`) fails due to network disconnection.
- **FR-005 (On-Demand Offline Caching for Unlocked Course PDF & MP3 Audio — `LessonAudioPdfStage.tsx`)**:
  - Inside unlocked course parts (`isUnlocked === true`), provide a **"حفظ للوصول بدون إنترنت" (`Save for Offline Access`)** toggle button that explicitly downloads and caches the full `200 OK` PDF workbook (`pdfUrl`) and MP3 audio summary (`audioUrl`) into `caches.open('knzin-course-media-v1')`, allowing learners to listen to audio summaries and open PDF workbooks offline.

### P1 (Should Have)
- **FR-006 (Persistent Install Entry Points in `/profile` & `MobileNavSheet`)**:
  - Render an install action card inside `/[locale]/profile` and `MobileNavSheet.tsx` whenever `!isStandalone`, allowing users who dismissed an earlier prompt to install KNZiN at any time.
- **FR-007 (Real-Time Offline / Online Status Toast)**:
  - Listen to `window` `offline` and `online` events in `PwaProvider.tsx` and surface a non-blocking top-drop `Sonner` alert (`أنت الآن في وضع عدم الاتصال` / `تم استعادة الاتصال بالإنترنت`).

### P2 (Post-v1 / Explicitly Deferred)
- **FR-008 (Web Push VAPID Notifications)**: Background push notifications for draw results and reminders (tracked separately alongside the **Email Automation & Marketing Broadcast List** milestone).

---

## 4. Formal User Stories with Acceptance Criteria

### User Story 1 — Android / Chromium 1-Tap Home Screen Installation (Priority: P0)
- **Given** a learner visiting KNZiN on Android Chrome in standard browser mode (`display-mode: browser`),
- **When** the browser fires `beforeinstallprompt` and the learner taps **"تثبيت تطبيق كَنزين" (`Install KNZiN App`)**,
- **Then** the native Android OS installation dialog opens, installs KNZiN to the device Home Screen with the `كَنزين` icon, and launching that icon opens KNZiN in full-screen `display: "standalone"` mode with zero browser URL bar.

### User Story 2 — iOS Safari Add-to-Home-Screen Guided Drawer (Priority: P0)
- **Given** a learner visiting KNZiN on iPhone Safari where `navigator.standalone` is `false`,
- **When** the learner taps **"تثبيت تطبيق كَنزين" (`Install KNZiN App`)** from the mobile banner, navigation sheet, or `/profile`,
- **Then** a swipeable bottom-sheet drawer (`ResponsiveModal`) opens with clear bilingual instructions (`1. اضغط على زر المشاركة -> 2. اختر إضافة إلى الشاشة الرئيسية`), and once added and launched from the iOS Home Screen, KNZiN runs full-screen with all install prompts hidden.

### User Story 3 — On-Demand Offline Access to Unlocked Course Audio & PDF (Priority: P0)
- **Given** an authenticated learner viewing an unlocked course part (`isUnlocked === true`) inside `LessonAudioPdfStage.tsx`,
- **When** the learner taps **"حفظ للوصول بدون إنترنت" (`Save for Offline Access`)**,
- **Then** the part's MP3 audio summary (`audioUrl`) and PDF workbook (`pdfUrl`) are stored in `CacheStorage` (`knzin-course-media-v1`), the button updates to **"محفوظ بدون إنترنت" (`Saved Offline`)**, and both files remain playable/accessible when the device goes offline.

### User Story 4 — Offline Recovery Shell & Strict Financial/Draw API Isolation (Priority: P0)
- **Given** a learner whose mobile internet connection drops completely,
- **When** the learner attempts an uncached page navigation or triggers an API request to `/api/v1/*`,
- **Then** uncached navigation renders the bilingual `/offline.html` recovery screen with a retry button, while `/api/v1/*` requests bypass Service Worker caching (`NetworkOnly`) so KNZiN never displays fabricated order completions, stale wallet balances, or fake draw results.

---

## 5. Explicitly Out of Scope
- Compiling or publishing a native Android `.apk`/`.aab` (Google Play) or iOS `.ipa` (Apple App Store) wrapper via Capacitor/React Native.
- Offline caching of YouTube Unlisted video streams (YouTube embeds require an active internet connection per YouTube ToS; offline course access applies specifically to unlocked KNZiN MP3 audio summaries and PDF workbooks).
- Offline mutation queuing (`BackgroundSync`) for financial checkouts or payout requests (all financial mutations require live server validation).

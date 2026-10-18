# 01 — Product Requirements Document (PRD): Installable PWA, Embedded Anti-Piracy Player & Pre-Written Referral Share (`020-installable-pwa`)

## 1. Executive Summary & Value Proposition
KNZiN (`كَنزين`) serves a predominantly mobile learner and affiliate audience in Iraq and across the Arab world who discover vocational micro-courses (`$2.00` per modular part, `$10.00` per full 6-part bundle) through TikTok, Instagram, Facebook, and WhatsApp links. To maximize learner retention, protect intellectual property, and drive daily `40%` affiliate viral loops, KNZiN requires three tightly coupled capabilities in `020-installable-pwa`:

1. **Installable Standalone Mobile App (`display: "standalone"`)**:
   - Eliminates browser address bars and bottom navigation toolbars that compete with KNZiN's sticky `HeaderHUD` and bottom navigation bar.
   - Installs directly to the user's Android or iOS Home Screen in one tap without forcing an 80MB+ store binary download.
2. **In-Platform Embedded Audio & PDF Viewer Only (Zero Download — Anti-Piracy & Daily Cross-Selling)**:
   - Per explicit client mandate, all purchased course PDFs and MP3 audio summaries must be **viewable and playable strictly inside the KNZiN platform (`كورساتي` / Lesson Player)** with **zero Download (`تحميل`) buttons** on the user's device.
   - **Business Objectives**:
     1. **Content Protection (Anti-Piracy)**: Prevent course PDFs and audio files from being downloaded and leaked into Telegram channels or WhatsApp groups.
     2. **Daily Return Visits & Cross-Selling**: Requiring learners to enter the KNZiN app/website daily to listen to audio lessons and read PDF guides exposes them continuously to new `$6,000` / `$30,000` / `$100,000` draw announcements and other vocational courses.
     3. **Continuous `40%` Referral Activation**: Keeping the learner inside the lesson player keeps them right next to the **"شارك واكسب 40%" (`Share & Earn 40%`)** action instead of downloading files and forgetting the platform.
3. **Admin-Adjustable Pre-Written Referral Share Message (`قالب رسالة المشاركة الجاهزة`)**:
   - When any regular customer or promoter clicks **Share / Copy Referral** across `/affiliate`, `كورساتي` (`EnrolledCourseCard.tsx`), Course Detail (`CourseDetailClientView.tsx`), or the Lesson Player (`LessonAudioPdfStage.tsx`), the platform provides a ready-made, high-converting persuasive message with their referral link automatically embedded, fully editable by the Admin from the CMS Dashboard (`/admin/landing/affiliate-portal`):
     > `صديقي، لا تفوت هذه الفرصة! منصة "كَنزَين" فتحت أبوابها لتقدم لك كنزين حقيقيين: "كنز المعرفة" لتأسيس مشروعك من الصفر، و"كنز الجائزة" لتربح تمويلاً لمشروعك بقيمة 100,000 دولار!`
     > `احصل على الكورس وتذكرة السحب المجانية الآن عبر هذا الرابط:`
     > `[رابط_الإحالة_هنا]`

---

## 2. Target Personas & User Journeys

### 2.1 Primary Personas
1. **Iraqi & Arab Mobile Learner (`المتدرب عبر الهاتف`)**:
   - **Goals**: Install KNZiN in one tap to the phone Home Screen, launch it full-screen like a native app, study unlocked course PDF guides and MP3 audio summaries inside the embedded in-app viewer (`LessonAudioPdfStage.tsx` & `LessonPdfStage.tsx`), and share a ready-made persuasive referral message from `كورساتي` to earn `40%` USD commissions (`$0.80` per part / `$4.00` per bundle).
   - **Journey**: Visits KNZiN on Android Chrome or iOS Safari $\rightarrow$ Taps **"تثبيت تطبيق كَنزين" (`Install KNZiN App`)** $\rightarrow$ Launches KNZiN from Home Screen in `display: "standalone"` mode $\rightarrow$ Opens an unlocked lesson part (`part=1..6`) to listen to the embedded audio and read the embedded PDF (with zero download buttons) $\rightarrow$ Taps **"شارك الكورس واكسب 40%"** to share the pre-written message with friends on WhatsApp/Telegram.
2. **Affiliate Partner (`شريك الـ 40%`) & Platform Admin (`مدير المنصة`)**:
   - **Goals**: Promoters copy or share the pre-written promotional message with their unique `?ref=` link in 1 tap; Platform Admins customize the Arabic and English referral share template anytime from `/admin/landing/affiliate-portal` using the `[رابط_الإحالة_هنا]` placeholder.

---

## 3. Functional Requirements

### P0 (Must Have)
- **FR-001 (W3C Web App Manifest — `src/app/manifest.ts`)**:
  - Serve `/manifest.webmanifest` via Next.js Metadata API with `name: "كَنزين | KNZiN"`, `short_name: "كَنزين"`, `id: "/ar"`, `start_url: "/ar?source=pwa"`, `scope: "/"`, `display: "standalone"`, `dir: "rtl"`, `lang: "ar"`, `orientation: "portrait"`, `background_color: "#000000"`, `theme_color: "#1877f2"`, and multi-resolution icons (`192x192`, `512x512`, and `maskable` `512x512`).
- **FR-002 (Apple iOS WebKit Standalone Configuration)**:
  - Export `Viewport` (`themeColor`, `viewportFit: "cover"`) and `Metadata` (`manifest: "/manifest.webmanifest"`, `appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "كَنزين" }`, and Apple Touch Icon `/icons/apple-touch-icon.png`) in `src/app/[locale]/layout.tsx`.
- **FR-003 (Platform-Aware Install Prompt & iOS Guided Drawer — `PwaProvider.tsx` & `InstallPwaModal.tsx`)**:
  - **Android / Chromium (`beforeinstallprompt`)**: Intercept and store the deferred `BeforeInstallPromptEvent`, exposing a 1-tap native install trigger (`تثبيت تطبيق كَنزين` / `Install KNZiN App`).
  - **iOS Safari (`iPhone|iPad|iPod` when `!navigator.standalone`)**: Open a swipeable Vaul bottom-sheet drawer (`ResponsiveModal`) presenting the 2-step visual guide: **1. Tap Share (`مشاركة`) $\rightarrow$ 2. Tap "Add to Home Screen" (`إضافة إلى الشاشة الرئيسية`)**.
  - **Standalone Suppression**: Automatically hide all install banners, menu items, and profile install cards when `window.matchMedia('(display-mode: standalone)').matches` or `(window.navigator as any).standalone === true`.
- **FR-004 (Service Worker & Strict `NetworkOnly` API/Media Guard — `public/sw.js`)**:
  - Pre-cache only the static application shell (`/offline.html`, `/manifest.webmanifest`, `/icons/*`) in `knzin-shell-v1`.
  - Enforce **`NetworkOnly`** for all non-`GET` requests and all URLs matching `/api/`, `/sanctum/`, `/auth/`, `/admin/`, `/checkout/`, `/storage/`, or `/media/` so financial balances, orders, entitlements, draw seeds, and protected course media are never cached or downloadable offline.
  - Serve `/offline.html` when a document navigation request (`request.mode === 'navigate'`) fails due to network disconnection.
- **FR-005 (In-Platform Embedded Audio & PDF Viewer Only — Zero Download)**:
  - Remove all `<a download>` and external file download buttons from `LessonAudioPdfStage.tsx` and `LessonPdfStage.tsx`, and update `CourseDetailClientView.tsx` copy to reflect embedded in-platform viewing.
  - Render PDFs inline inside an embedded `#toolbar=0&navpanes=0&scrollbar=1` viewer frame (`Content-Disposition: inline` on `/api/v1/media/download/...`) and enforce `controlsList="nodownload noplaybackrate"` + `onContextMenu={(e) => e.preventDefault()}` on `<audio>`.
  - Fix paid-part (`part_number >= 2`) media resolution in `useLessonPlayback.ts` and `LessonPlayerClientView.tsx` so `authData.audio_url` and `authData.pdf_url` returned by `POST /api/v1/lessons/{courseSlug}/parts/{partNumber}/playback-auth` are passed into `LessonAudioPdfStage` and `LessonPdfStage`.
- **FR-006 (Admin-Adjustable Pre-Written `40%` Referral Share Template)**:
  - Add `share_message_template_ar` and `share_message_template_en` to `affiliate_portal` in `backend/app/Services/LandingCmsService.php`, `frontend/src/types/cms.ts`, and `frontend/src/app/[locale]/admin/landing/affiliate-portal/page.tsx`.
  - Provide `buildReferralShareMessage()` (`frontend/src/lib/referral-share.ts`) that injects the user's live referral link into `[رابط_الإحالة_هنا]` (or `{url}`, with automatic append fallback if the placeholder is omitted) across `ReferralLinkCard.tsx`, `EnrolledCourseCard.tsx` (`كورساتي`), `CourseDetailClientView.tsx`, and `LessonAudioPdfStage.tsx`.

### P1 (Should Have)
- **FR-007 (Persistent Install Entry Points in `/profile` & `MobileNavSheet`)**:
  - Render an install action card inside `/[locale]/profile` and `MobileNavSheet.tsx` whenever `!isStandalone`.
- **FR-008 (Real-Time Offline / Online Status Toast)**:
  - Listen to `window` `offline` and `online` events in `PwaProvider.tsx` and surface a non-blocking top-drop `Sonner` alert (`أنت الآن في وضع عدم الاتصال` / `تم استعادة الاتصال بالإنترنت`).

---

## 4. Formal User Stories with Acceptance Criteria

### User Story 1 — Android / Chromium 1-Tap Home Screen Installation (Priority: P0)
- **Given** a learner visiting KNZiN on Android Chrome in standard browser mode (`display-mode: browser`),
- **When** the browser fires `beforeinstallprompt` and the learner taps **"تثبيت تطبيق كَنزين" (`Install KNZiN App`)**,
- **Then** the native Android OS installation dialog opens, installs KNZiN to the device Home Screen with the `كَنزين` icon, and launching that icon opens KNZiN in full-screen `display: "standalone"` mode with zero browser URL bar.

### User Story 2 — iOS Safari Add-to-Home-Screen Guided Drawer (Priority: P0)
- **Given** a learner visiting KNZiN on iPhone Safari where `navigator.standalone` is `false`,
- **When** the learner taps **"تثبيت تطبيق كَنزين" (`Install KNZiN App`)** from the mobile banner, navigation sheet, or `/profile`,
- **Then** a swipeable bottom-sheet drawer (`ResponsiveModal`) opens with clear bilingual instructions (`1. اضغط على زر المشاركة -> 2. اضغط على إضافة إلى الشاشة الرئيسية`), and once added and launched from the iOS Home Screen, KNZiN runs full-screen with all install prompts hidden.

### User Story 3 — In-Platform Embedded Audio/PDF Player (Zero Download) & Admin-Editable `40%` Referral Share Template (Priority: P0)
- **Given** an authenticated learner viewing any unlocked course part (`part=1..6`, including paid parts `part >= 2` authorized via `playback-auth`) in `LessonPlayerClientView.tsx` or browsing `كورساتي` (`EnrolledCourseCard.tsx`) and `/affiliate` (`ReferralLinkCard.tsx`),
- **When** the learner studies the lesson audio/PDF or taps **"شارك واكسب 40%" (`Share & Earn 40%`)**,
- **Then** the MP3 audio plays in-page with `controlsList="nodownload"` and right-click disabled, the PDF renders inside an embedded `#toolbar=0&navpanes=0` viewer with **zero Download (`تحميل`) buttons**, and tapping Share/Copy populates the Admin-configurable pre-written referral message (`share_message_template_ar` / `_en`) with `[رابط_الإحالة_هنا]` replaced by their live referral URL.

### User Story 4 — Offline Recovery Shell & Strict Financial/Draw/Media API Isolation (Priority: P0)
- **Given** a learner whose mobile internet connection drops completely,
- **When** the learner attempts an uncached page navigation or triggers an API request to `/api/v1/*`,
- **Then** uncached navigation renders the bilingual `/offline.html` recovery screen with a retry button, while `/api/v1/*` and `/storage/*` requests bypass Service Worker caching (`NetworkOnly`) so KNZiN never displays fabricated order completions, stale wallet balances, or downloadable offline course files.

---

## 5. Explicitly Out of Scope
- Compiling or publishing a native Android `.apk`/`.aab` (Google Play) or iOS `.ipa` (Apple App Store) binary wrapper.
- Direct file downloading (`<a download>`) or offline file saving of course PDFs and audio lessons onto the user's device (strictly prohibited by client anti-piracy and cross-selling policy).
- Offline mutation queuing (`BackgroundSync`) for financial checkouts or payout requests.

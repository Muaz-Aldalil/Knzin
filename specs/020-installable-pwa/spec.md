# Feature Specification: Installable PWA, Embedded Anti-Piracy Player & Pre-Written Referral Share

**Feature Branch**: `020-installable-pwa`

**Created**: 2026-10-16 | **Updated**: 2026-10-17

**Status**: Approved for Review (Pre-Implementation Gate — Do Not Build Until Approved)

**Input**: User description: "Installable PWA and standalone mobile app mode for KNZiN with native mobile Shadcn UX, impeccable craft, in-platform embedded-only audio/PDF viewer (zero download buttons to prevent piracy and boost daily cross-selling & referral activation), and an Admin-adjustable pre-written 40% referral share message template."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Android & Chromium 1-Tap Standalone Installation (Priority: P1)

A learner or `40%` affiliate partner visiting KNZiN on an Android phone or Chromium desktop browser can install KNZiN directly to their device Home Screen in one tap and launch it inside a dedicated, full-screen standalone window with zero browser address bar or navigation toolbar.

**Why this priority**: Over 75% of KNZiN's regional audience accesses the platform on Android devices via social links (TikTok, Instagram, WhatsApp). One-tap Home Screen installation eliminates browser tab loss and provides an instant native-app launch experience without an 80MB store download.

**Independent Test**: Can be fully tested by opening KNZiN in a Chromium browser (`display-mode: browser`), triggering the **"تثبيت تطبيق كَنزين" (`Install KNZiN App`)** action from the banner, mobile navigation sheet, or profile page, accepting the OS install prompt, and verifying that KNZiN launches in `display-mode: standalone` with all install prompts automatically hidden.

**Acceptance Scenarios**:

1. **Given** a visitor browsing KNZiN in standard browser mode where installation is supported, **When** the user taps **"تثبيت تطبيق كَنزين" (`Install KNZiN App`)**, **Then** the native operating system installation dialog appears with the official `كَنزين` name and icon.
2. **Given** a user who has installed KNZiN to their Home Screen, **When** they launch KNZiN from the Home Screen icon, **Then** the application opens in a full-screen standalone window without browser URL bars, and all install banners, menu items, and profile install cards are hidden.
3. **Given** a user who dismisses the mobile install prompt, **When** they continue browsing within the next 7 days, **Then** the automatic prompt remains suppressed for 7 days while the manual install card stays available inside the Profile page and Mobile Navigation Sheet.

---

### User Story 2 - iOS Safari Guided Home-Screen Installation & Safe-Area Framing (Priority: P2)

An iPhone or iPad learner visiting KNZiN in Safari can tap **"تثبيت تطبيق كَنزين" (`Install KNZiN App`)** to open a swipeable bottom-sheet guide showing the 2-step iOS installation flow (**1. Tap Share (`مشاركة`) $\rightarrow$ 2. Tap "Add to Home Screen" (`إضافة إلى الشاشة الرئيسية`)**), and when launched from the iOS Home Screen, KNZiN frames its top header and bottom navigation cleanly around the iOS notch/Dynamic Island and home indicator.

**Why this priority**: Apple WebKit does not support automated install prompts (`beforeinstallprompt`). Without a guided bottom sheet and iOS standalone metadata, iPhone users cannot discover how to install KNZiN as a full-screen app.

**Independent Test**: Can be tested independently on iOS Safari (`navigator.standalone === false`) by tapping the install button in the Profile page or Mobile Navigation Sheet, verifying the 2-step bilingual bottom-sheet drawer opens and swipes closed cleanly, and verifying standalone viewport framing when `navigator.standalone === true`.

**Acceptance Scenarios**:

1. **Given** a learner visiting KNZiN on iOS Safari outside standalone mode, **When** they tap **"تثبيت تطبيق كَنزين" (`Install KNZiN App`)**, **Then** a swipeable bottom-sheet drawer opens displaying the 2-step bilingual visual guide (`1. مشاركة -> 2. إضافة إلى الشاشة الرئيسية`).
2. **Given** a learner who has added KNZiN to their iOS Home Screen, **When** they launch the `كَنزين` icon, **Then** KNZiN opens full-screen without Safari toolbars, respects top and bottom safe-area insets, and hides all install prompts.

---

### User Story 3 - In-Platform Embedded Audio/PDF Player (Zero Download) & Admin-Adjustable `40%` Referral Share Template (Priority: P3)

An authenticated learner studying an unlocked course part (`part=1..6`, including paid parts `part >= 2`) views the PDF workbook inside an embedded in-page reader (`#toolbar=0&navpanes=0`) and listens to the MP3 audio summary inside an embedded player (`controlsList="nodownload"`) with **zero Download (`تحميل`) buttons**, while any learner or promoter tapping **Share / Copy Referral** across `/affiliate`, `كورساتي`, Course Detail, or the Lesson Player gets a ready-made, Admin-adjustable persuasive referral message with their live referral link automatically inserted.

**Why this priority**: Directly enforces the client's three strategic objectives: (1) prevent course piracy via Telegram/WhatsApp file sharing, (2) bring learners back into the platform daily to see new draws and cross-sell other courses, and (3) keep learners right next to the `40%` referral share button with a high-converting pre-written pitch that the Admin can edit anytime from the CMS Dashboard.

**Independent Test**: Can be tested independently by opening an unlocked course part (`part=1` and a purchased `part=2`), verifying both the MP3 player and embedded PDF viewer render inline with zero `<a download>` buttons, editing `share_message_template_ar` in `/admin/landing/affiliate-portal`, and clicking **"شارك واكسب 40%"** in `/affiliate`, `كورساتي`, Course Detail, or the Lesson Player to verify `[رابط_الإحالة_هنا]` is replaced by the user's live referral link.

**Acceptance Scenarios**:

1. **Given** an authenticated learner viewing an unlocked course part (`part=1..6`, including paid parts `part >= 2` authorized via `playback-auth`), **When** the lesson stage renders, **Then** the MP3 audio summary plays in-page with `controlsList="nodownload"` and right-click disabled, the PDF workbook renders inside an in-page `#toolbar=0&navpanes=0` embedded viewer, and **zero** Download (`تحميل`) buttons appear anywhere on the page.
2. **Given** a visitor viewing a locked course part (`isUnlocked === false`), **When** the locked paywall stage renders, **Then** neither `audio_url` nor `pdf_url` is exposed.
3. **Given** any customer or promoter clicking **Share / Copy Ready Message** in `/affiliate` (`ReferralLinkCard.tsx`), `كورساتي` (`EnrolledCourseCard.tsx`), Course Detail (`CourseDetailClientView.tsx`), or the Lesson Player (`LessonAudioPdfStage.tsx`), **When** the share or copy action executes, **Then** the system populates the pre-written persuasive referral template (`صديقي، لا تفوت هذه الفرصة!...`) and replaces `[رابط_الإحالة_هنا]` (or `{url}`) with the user's live referral link.
4. **Given** a Platform Admin on `/admin/landing/affiliate-portal`, **When** the Admin updates `share_message_template_ar` or `share_message_template_en` and saves, **Then** all customer share buttons across the platform immediately use the updated template (and automatically append the referral link at the end if the Admin omitted `[رابط_الإحالة_هنا]`).

---

### User Story 4 - Offline Recovery Shell, Network Status Alerts & Live Financial/Media Isolation (Priority: P4)

When a user's mobile connection drops, KNZiN immediately notifies them via a non-blocking top status alert, serves a branded bilingual offline recovery screen for uncached page navigations, and strictly blocks any offline caching of financial checkouts, wallet balances, draw countdowns, authentication, admin endpoints, or protected course media.

**Why this priority**: Prevents blank browser error pages during brief signal drops while guaranteeing that financial balances, orders, promotional tickets, live draw seeds, and protected course files are never cached or downloadable offline.

**Independent Test**: Can be tested independently by disconnecting network access, verifying the top-drop offline notification appears, navigating to an uncached route to verify the bilingual offline recovery page with its **"إعادة المحاولة" (`Try Again`)** button, and verifying that all API and media requests bypass offline storage.

**Acceptance Scenarios**:

1. **Given** an active user session, **When** the device loses internet connectivity and later reconnects, **Then** the application displays a bilingual top notification on disconnect (**"أنت الآن في وضع عدم الاتصال"**) and a confirmation notification on reconnect (**"تم استعادة الاتصال بالإنترنت"**).
2. **Given** a user whose device is offline, **When** they navigate to an uncached page route, **Then** a branded bilingual offline recovery page is displayed with a working **"إعادة المحاولة" (`Try Again`)** button.
3. **Given** any checkout, payment, wallet, affiliate payout, draw seed/countdown, authentication, admin, or course media (`/storage/`, `/media/`) request, **When** the request is issued online or offline, **Then** the offline worker never caches or fabricates a response for that request.

---

### Edge Cases

- **Paid Course Parts (`part_number >= 2`) Audio/PDF Resolution**: Because public catalog endpoints mask `audio_url` and `pdf_url` as `null` for paid parts (`part >= 2`), the lesson player must merge `authData.audio_url` and `authData.pdf_url` returned by `POST /api/v1/lessons/{courseSlug}/parts/{partNumber}/playback-auth` so entitled learners can view and listen to all 6 parts in-app.
- **Admin Omission of `[رابط_الإحالة_هنا]` Placeholder**: If an Admin edits `share_message_template_ar` or `share_message_template_en` in the CMS dashboard and accidentally deletes the `[رابط_الإحالة_هنا]` token, the referral builder must automatically append `\n${referralUrl}` at the end of the message so the user's tracking link is never lost.
- **Referral Attribution Preservation (`knzin_ref`)**: Launching the installed app from the Home Screen (`start_url: "/ar?source=pwa"`) must never overwrite or clear an existing 90-day `knzin_ref` promoter referral attribution cookie or `localStorage` backup.
- **Standalone Authentication Continuity**: Signing in via 6-slot Email OTP or Google Identity Services inside standalone mode must complete within the standalone window without ejecting the user into an external browser tab.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a standards-compliant WebApplication Manifest (`display: "standalone"`, Arabic RTL default direction, `#000000` background, `#1877f2` theme color, `/ar?source=pwa` start URL, root `/` scope) and multi-resolution branded `كَنزين` icons (`192x192`, `512x512`, `maskable`, and `180x180` Apple touch icon).
- **FR-002**: System MUST configure Apple iOS standalone web-app capability (`black-translucent` status bar, `viewport-fit=cover` safe-area framing) so iPhones and iPads launch KNZiN full-screen from the Home Screen.
- **FR-003**: System MUST detect installation capability across platforms—triggering native 1-tap OS installation on Chromium/Android (`beforeinstallprompt`) and opening a swipeable 2-step guided bottom-sheet drawer on iOS Safari—while hiding all install prompts whenever running inside standalone mode.
- **FR-004**: System MUST persist a 7-day cooldown when a user dismisses the mobile install banner while keeping manual installation accessible inside the Profile page and Mobile Navigation Sheet whenever not in standalone mode.
- **FR-005**: System MUST render unlocked course audio summaries and PDF workbooks (`part=1..6`, including paid parts authorized via `playback-auth`) strictly inside an in-platform embedded player (`<audio controlsList="nodownload">` and `<iframe src="...#toolbar=0&navpanes=0" />` with `Content-Disposition: inline`) with **zero Download (`تحميل`) buttons**.
- **FR-006**: System MUST provide a pre-written persuasive `40%` referral share message template (`share_message_template_ar` & `share_message_template_en`) adjustable by the Admin in `/admin/landing/affiliate-portal` and wired across `/affiliate`, `كورساتي` (`EnrolledCourseCard`), Course Detail, and the Lesson Player with automatic `[رابط_الإحالة_هنا]` link substitution.
- **FR-007**: System MUST pre-cache the core application shell and display a self-contained bilingual (AR/EN) offline recovery page with a retry action when uncached page navigation fails offline, accompanied by real-time top notifications on network disconnect and reconnect.
- **FR-008**: System MUST strictly exclude all API, authentication, checkout, wallet, affiliate, draw, administrative, and course media (`/storage/`, `/media/`) requests from offline caching (`NetworkOnly`).

### Key Entities

- **Web App Manifest Descriptor**: Defines application identity (`كَنزين | KNZiN`), display mode (`standalone`), start URL (`/ar?source=pwa`), navigation scope (`/`), theme/background colors, and icon matrix.
- **PWA Installation State**: Tracks whether the session is running in standalone mode (`isStandalone`), whether native 1-tap install is ready (`canInstall`), whether the device is iOS Safari (`isIosSafari`), online status (`isOnline`), and the 7-day banner dismissal timestamp.
- **Embedded Lesson Playback Payload**: Server-authorized lesson media descriptor (`audio_url`, `pdf_url`, `has_audio`, `has_pdf`, `stream_url`, `watermark`) returned by `POST /api/v1/lessons/{courseSlug}/parts/{partNumber}/playback-auth` for in-platform embedded viewing only.
- **Admin Referral Share Template (`affiliate_portal` CMS)**: Bilingual persuasive share template (`share_message_template_ar`, `share_message_template_en`) stored in `platform_settings` (`key = 'landing.affiliate_portal'`) containing the `[رابط_الإحالة_هنا]` placeholder token.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of supported Android/Chromium and iOS Safari devices can install KNZiN to the Home Screen and launch it in a full-screen standalone window with zero browser address bar or navigation chrome.
- **SC-002**: Repeat standalone launches render the cached application shell in under 1.0 second on 4G mobile connections, with zero layout shift (`CLS <= 0.05`) from installation prompts.
- **SC-003**: 100% of unlocked course parts (`part=1..6`) play their MP3 audio and display their PDF workbook inside the in-platform embedded viewer with **0 Download (`تحميل`) buttons** exposed on the page.
- **SC-004**: 100% of referral share actions across `/affiliate`, `كورساتي`, Course Detail, and the Lesson Player populate the Admin-editable pre-written referral message with the user's live referral URL substituted for `[رابط_الإحالة_هنا]`.
- **SC-005**: 0% of financial, checkout, wallet, draw, authentication, admin, or protected course media requests are served from offline cache (`100%` server-authoritative `NetworkOnly` isolation).
- **SC-006**: 100% of touched UI views render with zero English leakage on `/ar`, zero Arabic leakage on `/en`, zero physical directional layout defects, and touch targets of at least `44x44px`.

## Assumptions

- Users installing KNZiN access the platform over HTTPS (or `localhost` during development), as required by W3C Service Worker and Web App Manifest specifications.
- Course audio and PDF files are streamed online inside the KNZiN embedded player to protect intellectual property and encourage daily platform visits.
- Existing in-window authentication flows (6-slot Email OTP and Google Identity Services) remain the canonical authentication mechanisms inside standalone mode.

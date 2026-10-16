# Feature Specification: Installable PWA & Standalone Mobile App Mode

**Feature Branch**: `020-installable-pwa`

**Created**: 2026-10-16

**Status**: Approved for Review (Pre-Implementation Gate — Do Not Build Until Approved)

**Input**: User description: "Installable PWA and standalone mobile app mode for KNZiN with native mobile Shadcn UX, impeccable craft, offline access to purchased audio/PDF courses, and strict server authority for live financial/draw operations."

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

### User Story 3 - On-Demand Offline Vault for Unlocked Course Audio & PDF Workbooks (Priority: P3)

An authenticated learner studying an unlocked course part (`$2.00` part or `$10.00` full 6-part bundle) can tap **"حفظ للوصول بدون إنترنت" (`Save for Offline Access`)** to save that part's MP3 audio summary and PDF practical workbook to their device so they can listen to the audio and read the workbook even when cellular internet drops.

**Why this priority**: Fulfills the core KNZiN roadmap commitment (`PROJECT_CONTEXT.md` Phase 4) to provide offline access to purchased audio/PDF courses for learners experiencing unstable 3G/4G connections, while keeping locked courses protected.

**Independent Test**: Can be tested independently by opening an unlocked course part on `/[locale]/courses/[slug]/learn?part=1`, tapping **"حفظ للوصول بدون إنترنت"**, switching the browser to offline mode, and verifying that the saved MP3 audio plays and the saved PDF opens offline, and that logging out clears the saved offline vault.

**Acceptance Scenarios**:

1. **Given** a learner viewing an unlocked course part (`isUnlocked === true`), **When** they tap **"حفظ للوصول بدون إنترنت" (`Save for Offline Access`)**, **Then** the part's MP3 audio summary and PDF workbook are stored in the device's offline course vault, a confirmation notification appears, and the button updates to **"محفوظ بدون إنترنت ✓" (`Saved Offline ✓`)**.
2. **Given** a learner who has saved an unlocked course part for offline access, **When** their device loses internet connectivity and they open or play that lesson part, **Then** the lesson player remains unlocked for that saved part and serves the MP3 audio and PDF workbook from offline storage.
3. **Given** a visitor viewing a locked course part (`isUnlocked === false`), **When** the locked paywall stage renders, **Then** no offline save button or downloadable media URL is exposed.
4. **Given** a learner who has saved course files on a shared device, **When** the learner signs out of their account, **Then** all saved course media files and offline vault records are purged from device storage.

---

### User Story 4 - Offline Recovery Shell, Network Status Alerts & Live Financial Isolation (Priority: P4)

When a user's mobile connection drops, KNZiN immediately notifies them via a non-blocking top status alert, serves a branded bilingual offline recovery screen for uncached page navigations, and strictly blocks any offline caching of financial checkouts, wallet balances, draw countdowns, authentication, or admin endpoints.

**Why this priority**: Prevents blank browser error pages during brief signal drops while guaranteeing that financial balances, orders, promotional tickets, and live draw seeds are never served from stale cache.

**Independent Test**: Can be tested independently by disconnecting network access, verifying the top-drop offline notification appears, navigating to an uncached route to verify the bilingual offline recovery page with its **"إعادة المحاولة" (`Try Again`)** button, and verifying that all API requests bypass offline storage.

**Acceptance Scenarios**:

1. **Given** an active user session, **When** the device loses internet connectivity and later reconnects, **Then** the application displays a bilingual top notification on disconnect (**"أنت الآن في وضع عدم الاتصال"**) and a confirmation notification on reconnect (**"تم استعادة الاتصال بالإنترنت"**).
2. **Given** a user whose device is offline, **When** they navigate to an uncached page route, **Then** a branded bilingual offline recovery page is displayed with a working **"إعادة المحاولة" (`Try Again`)** button.
3. **Given** any checkout, payment, wallet, affiliate payout, draw seed/countdown, authentication, or admin request, **When** the request is issued online or offline, **Then** the offline worker never caches or fabricates a response for that request.

---

### Edge Cases

- **HTTP `206 Partial Content` Audio Range Requests**: HTML5 `<audio>` players request byte ranges (`Range: bytes=0-...`), which cannot be stored directly via passive cache interception. Offline course saving must explicitly fetch full `200 OK` media files into storage and synthesize byte ranges when played offline.
- **Device Storage Quota Exhaustion (`QuotaExceededError`)**: If a learner's phone runs out of disk space while saving an MP3 or PDF file, the system must catch the quota error gracefully, roll back the partial save state, and display a clear bilingual notification without crashing the lesson player.
- **Referral Attribution Preservation (`knzin_ref`)**: Launching the installed app from the Home Screen (`start_url: "/ar?source=pwa"`) must never overwrite or clear an existing 90-day `knzin_ref` promoter referral attribution cookie or `localStorage` backup.
- **Standalone Authentication Continuity**: Signing in via 6-slot Email OTP or Google Identity Services inside standalone mode must complete within the standalone window without ejecting the user into an external browser tab.
- **Shared-Device Privacy on Logout**: Logging out must purge the offline course media vault so a subsequent user on the same device cannot access previously downloaded paid PDF/MP3 files.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a standards-compliant WebApplication Manifest (`display: "standalone"`, Arabic RTL default direction, `#000000` background, `#1877f2` theme color, `/ar?source=pwa` start URL, root `/` scope) and multi-resolution branded `كَنزين` icons (`192x192`, `512x512`, `maskable`, and `180x180` Apple touch icon).
- **FR-002**: System MUST configure Apple iOS standalone web-app capability (`black-translucent` status bar, `viewport-fit=cover` safe-area framing) so iPhones and iPads launch KNZiN full-screen from the Home Screen.
- **FR-003**: System MUST detect installation capability across platforms—triggering native 1-tap OS installation on Chromium/Android (`beforeinstallprompt`) and opening a swipeable 2-step guided bottom-sheet drawer on iOS Safari—while hiding all install prompts whenever running inside standalone mode.
- **FR-004**: System MUST persist a 7-day cooldown when a user dismisses the mobile install banner while keeping manual installation accessible inside the Profile page and Mobile Navigation Sheet whenever not in standalone mode.
- **FR-005**: System MUST allow learners viewing an unlocked course part (`isUnlocked === true`) to save and remove that part's MP3 audio summary and PDF workbook for offline access, and keep those saved lessons playable/viewable when offline.
- **FR-006**: System MUST purge all offline-saved course media and vault metadata when a user logs out.
- **FR-007**: System MUST pre-cache the core application shell and display a self-contained bilingual (AR/EN) offline recovery page with a retry action when uncached page navigation fails offline, accompanied by real-time top notifications on network disconnect and reconnect.
- **FR-008**: System MUST strictly exclude all API, authentication, checkout, wallet, affiliate, draw, and administrative requests from offline caching (`NetworkOnly`) so financial and entitlement state remains 100% server-authoritative.

### Key Entities

- **Web App Manifest Descriptor**: Defines application identity (`كَنزين | KNZiN`), display mode (`standalone`), start URL (`/ar?source=pwa`), navigation scope (`/`), theme/background colors, and icon matrix.
- **PWA Installation State**: Tracks whether the session is running in standalone mode (`isStandalone`), whether native 1-tap install is ready (`canInstall`), whether the device is iOS Safari (`isIosSafari`), online status (`isOnline`), and the 7-day banner dismissal timestamp.
- **Offline Course Vault Entry**: Represents an unlocked course part (`courseSlug`, `partNumber`, `partTitle`, `courseTitle`, `audioUrl`, `pdfUrl`, `savedAt`) whose MP3 and PDF blobs have been explicitly saved to device storage by an entitled learner.
- **Course Entitlement (Server-Authoritative)**: Authoritative backend record governing whether a learner has unlocked a specific course part or full 6-part bundle prior to permitting offline media saving.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of supported Android/Chromium and iOS Safari devices can install KNZiN to the Home Screen and launch it in a full-screen standalone window with zero browser address bar or navigation chrome.
- **SC-002**: Repeat standalone launches render the cached application shell in under 1.0 second on 4G mobile connections, with zero layout shift (`CLS <= 0.05`) from installation prompts.
- **SC-003**: 100% of unlocked course parts saved via **"حفظ للوصول بدون إنترنت"** play their MP3 audio summary and open their PDF workbook when the device is completely offline, while 0% of locked course parts expose offline saving.
- **SC-004**: 0% of financial, checkout, wallet, draw, authentication, or admin API requests are served from offline cache (`100%` server-authoritative `NetworkOnly` isolation).
- **SC-005**: 100% of PWA UI views (Install Banner, iOS Guided Bottom Sheet, Offline Recovery Screen, Profile Install Card, and Lesson Offline Vault Button) render with zero English leakage on `/ar`, zero Arabic leakage on `/en`, zero physical directional layout defects, and touch targets of at least `44x44px`.
- **SC-006**: 100% of saved offline course media files are purged upon user logout to prevent cross-account access on shared devices.

## Assumptions

- Users installing KNZiN access the platform over HTTPS (or `localhost` during development), as required by W3C Service Worker and Web App Manifest specifications.
- Offline course access applies specifically to KNZiN's native MP3 audio summaries and PDF practical workbooks (`LessonAudioPdfStage`); optional YouTube Unlisted video embeds remain online-only per YouTube platform terms.
- Existing in-window authentication flows (6-slot Email OTP and Google Identity Services) remain the canonical authentication mechanisms inside standalone mode.

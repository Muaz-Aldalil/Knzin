# 03 — App Flow & State Machine: Installable PWA, Embedded Anti-Piracy Player & Pre-Written Referral Share (`020-installable-pwa`)

## 1. Route & Asset Map

| Route / Asset | Type | Access | Purpose in `020-installable-pwa` |
|---|---|---|---|
| `/manifest.webmanifest` | Metadata Route (`src/app/manifest.ts`) | Public | W3C Web App Manifest (`display: "standalone"`, `start_url: "/ar?source=pwa"`, `scope: "/"`, RTL metadata, icons) |
| `/sw.js` | Service Worker (`public/sw.js` $\rightarrow$ `/sw.js`) | Public | Manages `knzin-shell-v1`, enforces `NetworkOnly` on `/api/*`, `/storage/*`, and `/media/*`, serves `/offline.html` on navigation failure |
| `/offline.html` | Static Fallback (`public/offline.html`) | Public | Self-contained bilingual (AR/EN) AMOLED/Light offline recovery page with 1-tap retry |
| `/icons/*.png` | Static Assets (`public/icons/`) | Public | `icon-192x192.png`, `icon-512x512.png`, `icon-maskable-512x512.png`, and `apple-touch-icon.png` (`180x180`) |
| `/[locale]/profile` | App Route (`src/app/[locale]/profile/page.tsx`) | Public / Auth | Displays persistent **"تثبيت تطبيق كَنزين" (`Install KNZiN App`)** card when `!isStandalone` |
| `/[locale]/courses/[slug]/learn` | App Route (`src/app/[locale]/courses/[slug]/learn/page.tsx`) | Public / Auth | Hosts `LessonPlayerClientView.tsx`, `LessonAudioPdfStage.tsx`, and `LessonPdfStage.tsx` (`?part=1..6`) with embedded no-download audio/PDF playback and in-lesson `40%` referral share bar |
| `/[locale]/dashboard` (`كورساتي`) | App Route (`EnrolledCourseCard.tsx`) | Auth | Displays enrolled courses with direct **"متابعة التعلم"** and **"شارك واكسب 40%"** pre-written referral share trigger |
| `/[locale]/affiliate` | App Route (`ReferralLinkCard.tsx`) | Public / Auth | Displays the pre-written persuasive referral share message preview box + 1-tap Copy Ready Message / WhatsApp / Telegram / Native Share |
| `/[locale]/admin/landing/affiliate-portal` | Admin CMS Route (`page.tsx`) | Admin (`manage_platform_settings`) | Allows Admin to edit `share_message_template_ar` and `share_message_template_en` with `[رابط_الإحالة_هنا]` placeholder support |

---

## 2. Mermaid Flowchart — Standalone Install, Embedded No-Download Playback & Pre-Written Referral Share

```mermaid
flowchart TD
    A["User Opens KNZiN (/[locale]/*)"] --> B["PwaProvider Mounts & Registers /sw.js"]
    B --> C{"Is display-mode: standalone or navigator.standalone?"}
    C -- "Yes (Running as Installed Standalone App)" --> D["Suppress All Install Prompts & Apply Safe-Area Standalone Shell"]
    C -- "No (Running in Browser Tab)" --> E{"Detect Install Capability"}
    E -- "Chromium / Android (beforeinstallprompt)" --> F["Capture DeferredPrompt & Enable 1-Tap Install Trigger"]
    E -- "iOS Safari (iPhone / iPad)" --> G["Enable iOS Guided Vaul Drawer Trigger"]
    F --> H["User Taps 'تثبيت تطبيق كَنزين'"]
    H --> I["Invoke deferredPrompt.prompt()"]
    G --> J["Open ResponsiveModal Bottom Sheet with 2-Step iOS Share -> Add to Home Screen Guide"]
    D --> K["Learner Opens Unlocked Course Part in LessonPlayerClientView"]
    K --> L["POST /api/v1/lessons/{slug}/parts/{part}/playback-auth"]
    L --> M["Render Embedded Audio (controlsList=nodownload) & Embedded PDF (#toolbar=0&navpanes=0, Zero Download Buttons)"]
    M --> N["Learner Taps 'شارك واكسب 40%' in Lesson Player, My Courses, or Affiliate Portal"]
    N --> O["buildReferralShareMessage() Substitutes [رابط_الإحالة_هنا] from Admin CMS Template"]
    O --> P["Share via Web Share API / WhatsApp / Telegram or Copy Ready Message with Sonner Toast"]
```

---

## 3. The 5-State UI Matrix

| State | Visual & Behavioral Representation |
|---|---|
| **Idle** | **Install Prompt**: When `!isStandalone`, the install card is visible in `/[locale]/profile` and `MobileNavSheet.tsx` (plus a non-blocking mobile bottom banner if not dismissed within the last 7 days).<br>**Embedded Player & Referral Share**: Unlocked lessons (`isUnlocked === true`) render the in-page MP3 player (`controlsList="nodownload"`), embedded PDF viewer (`#toolbar=0`), and **"شارك واكسب 40%"** button; `/affiliate` renders the pre-written referral message preview card. |
| **Loading / Pending** | **Install Prompt**: Tapping **"تثبيت الآن" (`Install Now`)** disables the button and shows a spinning indicator while awaiting `deferredPrompt.userChoice`.<br>**Playback Auth**: `useLessonPlayback` shows a skeleton loader while verifying entitlement and fetching `audio_url` / `pdf_url` for paid parts (`part >= 2`). |
| **Success** | **Install Prompt**: On `appinstalled` or when launched in `standalone` mode, a top-drop `Sonner` toast confirms **"تم تثبيت تطبيق كَنزين بنجاح!"** and all install UI hides.<br>**Pre-Written Referral Share**: Tapping **"نسخ الرسالة الجاهزة مع الرابط"** copies the complete persuasive message + URL to the clipboard and fires a `Sonner` confirmation toast (**"تم نسخ رسالة المشاركة الجاهزة مع رابط الإحالة الخاص بك!"**). |
| **Error / Offline Fallback** | **Network Drop**: Switching offline triggers a top-drop `Sonner` warning (**"أنت الآن في وضع عدم الاتصال"**), and uncached route navigations render `/offline.html` with a **"إعادة المحاولة" (`Try Again`)** button.<br>**Embedded PDF Fallback**: If an older mobile WebView cannot render an inline PDF iframe, it displays an in-page retry message without exposing a raw file download button. |
| **Empty / Hidden** | When `isStandalone === true` (already running inside the installed app), all install prompts render `null` so zero screen real estate is wasted. On locked course parts (`!isUnlocked`), neither `audio_url` nor `pdf_url` is rendered. |

---

## 4. Session, Referral & Auth Continuity in Standalone Mode
1. **Shared Origin Persistence**:
   - The installed Standalone PWA runs on the same origin as the browser app, sharing `localStorage` (`knzin_auth_token`, theme preferences) and first-party cookies (`knzin_ref`).
   - Launching via `start_url: "/ar?source=pwa"` never overwrites an existing `knzin_ref` referral cookie.
2. **In-Window Standalone Authentication**:
   - On `/[locale]/auth/login`, the **6-slot OTP (`InputOTP`)** with `autoComplete="one-time-code"` and **Google Identity Services (`GoogleIdentityButton`)** execute entirely via XHR/fetch against `/api/v1/auth/*` without triggering external browser window redirects that would break out of `display: "standalone"`.

---

## 5. Edge & Resilience Protocols
- **Admin Placeholder Safety Fallback**: If an Admin edits `share_message_template_ar` or `share_message_template_en` in `/admin/landing/affiliate-portal` and forgets to include `[رابط_الإحالة_هنا]` (or `{url}`), `buildReferralShareMessage()` automatically appends `\n${referralUrl}` at the end so a customer never shares a referral message without their tracking link.
- **Zero Stale API or Media State**: `/api/v1/*` and `/storage/*` requests are never intercepted by `CacheStorage`; when offline, TanStack Query receives an immediate network error and preserves server-authoritative financial and content integrity.

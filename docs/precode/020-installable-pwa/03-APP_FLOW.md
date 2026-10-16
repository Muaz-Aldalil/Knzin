# 03 — App Flow & State Machine: Installable PWA & Standalone Mobile App Mode (`020-installable-pwa`)

## 1. Route & Asset Map

| Route / Asset | Type | Access | Purpose in `020-installable-pwa` |
|---|---|---|---|
| `/manifest.webmanifest` | Metadata Route (`src/app/manifest.ts`) | Public | W3C Web App Manifest (`display: "standalone"`, `start_url: "/ar?source=pwa"`, `scope: "/"`, RTL metadata, icons) |
| `/sw.js` | Service Worker (`public/public/sw.js` $\rightarrow$ `/sw.js`) | Public | Manages `knzin-shell-v1` & `knzin-course-media-v1`, enforces `NetworkOnly` on `/api/*`, serves `/offline.html` on navigation failure |
| `/offline.html` | Static Fallback (`public/offline.html`) | Public | Self-contained bilingual (AR/EN) AMOLED/Light offline recovery page with 1-tap retry |
| `/icons/icon-192x192.png` | Static Asset (`public/icons/`) | Public | Android home screen & task switcher icon (`192x192`) |
| `/icons/icon-512x512.png` | Static Asset (`public/icons/`) | Public | Android splash screen & high-DPI application icon (`512x512`) |
| `/icons/icon-maskable-512x512.png` | Static Asset (`public/icons/`) | Public | Adaptive Android maskable icon (`purpose: "maskable"`, safe zone padded) |
| `/icons/apple-touch-icon.png` | Static Asset (`public/icons/`) | Public | iOS Safari Add-to-Home-Screen icon (`180x180`) |
| `/[locale]/profile` | App Route (`src/app/[locale]/profile/page.tsx`) | Public / Auth | Displays persistent **"تثبيت تطبيق كَنزين" (`Install KNZiN App`)** card when `!isStandalone` and clears `knzin-course-media-v1` on logout |
| `/[locale]/courses/[slug]/learn` | App Route (`src/app/[locale]/courses/[slug]/learn/page.tsx`) | Public / Auth | Hosts `LessonPlayerClientView.tsx` & `LessonAudioPdfStage.tsx` (`?part=1..6`) with **"حفظ للوصول بدون إنترنت" (`Save for Offline Access`)** for unlocked PDF & MP3 files |

---

## 2. Mermaid Flowchart — Installation, Standalone Boot & Offline Course Media Vault

```mermaid
flowchart TD
    A["User Opens KNZiN (/[locale]/*)"] --> B["PwaProvider Mounts & Registers /sw.js"]
    B --> C{"Is display-mode: standalone or navigator.standalone?"}
    C -- "Yes (Running as Installed Standalone App)" --> D["Suppress All Install Prompts & Apply Safe-Area Standalone Shell"]
    C -- "No (Running in Mobile/Desktop Browser Tab)" --> E{"Detect Install Capability"}
    E -- "Chromium / Android (beforeinstallprompt)" --> F["Capture DeferredPrompt & Enable 1-Tap Install Trigger"]
    E -- "iOS Safari (iPhone / iPad)" --> G["Enable iOS Guided Vaul Drawer Trigger"]
    F --> H["User Taps 'تثبيت تطبيق كَنزين'"]
    H --> I["Invoke deferredPrompt.prompt()"]
    I --> J{"User Choice"}
    J -- "accepted" --> D
    J -- "dismissed" --> K["Record 7-Day Banner Cooldown in localStorage (Keep Active in /profile & MobileNavSheet)"]
    G --> L["User Taps 'تثبيت تطبيق كَنزين'"]
    L --> M["Open ResponsiveModal Bottom Sheet with 2-Step iOS Share -> Add to Home Screen Guide"]
    D --> N{"Learner Opens Unlocked Course Part?"}
    N -- "Taps 'حفظ للوصول بدون إنترنت'" --> O["Fetch Full 200 OK MP3 + PDF & Store in CacheStorage (knzin-course-media-v1)"]
    O --> P["Play Audio / Open PDF Offline via /sw.js Cache Match"]
```

---

## 3. The 5-State UI Matrix

| State | Visual & Behavioral Representation |
|---|---|
| **Idle** | **Install Prompt**: When `!isStandalone`, the install card is visible in `/[locale]/profile` and `MobileNavSheet.tsx` (plus a non-blocking mobile bottom banner if not dismissed within the last 7 days).<br>**Lesson Offline Vault**: On an unlocked lesson (`isUnlocked === true`), the button displays **"حفظ للوصول بدون إنترنت" (`Save for Offline Access`)** with a `Download` icon. |
| **Loading / Pending** | **Install Prompt**: Tapping **"تثبيت الآن" (`Install Now`)** disables the button and shows a spinning indicator while awaiting `deferredPrompt.userChoice`.<br>**Lesson Offline Vault**: Tapping **"حفظ للوصول بدون إنترنت"** displays **"جاري الحفظ..." (`Saving...`)** while fetching the MP3 and PDF blobs into `knzin-course-media-v1`. |
| **Success** | **Install Prompt**: On `appinstalled` or when launched in `standalone` mode, a top-drop `Sonner` toast confirms **"تم تثبيت تطبيق كَنزين بنجاح!"** and all install UI hides.<br>**Lesson Offline Vault**: Once cached, the button transitions to **"محفوظ بدون إنترنت ✓" (`Saved Offline ✓`)** and a `Sonner` toast confirms the part's audio & PDF are available offline. |
| **Error / Offline Fallback** | **Network Drop**: Switching offline triggers a top-drop `Sonner` warning (**"أنت الآن في وضع عدم الاتصال"**), and uncached route navigations render `/offline.html` with a **"إعادة المحاولة" (`Try Again`)** button.<br>**Storage Quota Error**: If `Cache.put()` fails due to low device storage (`QuotaExceededError`), a `Sonner` error toast notifies the learner without crashing the player. |
| **Empty / Hidden** | When `isStandalone === true` (already running inside the installed app), all install prompts render `null` so zero screen real estate is wasted. On locked course parts (`!isUnlocked`), the offline save button is completely absent. |

---

## 4. Session, Referral & Auth Continuity in Standalone Mode
1. **Shared Origin Persistence**:
   - The installed Standalone PWA runs on the same origin as the browser app, sharing `localStorage` (`knzin_auth_token`, theme preferences) and first-party cookies (`knzin_ref`).
   - Launching via `start_url: "/ar?source=pwa"` never overwrites an existing `knzin_ref` referral cookie (`ReferralTracker` only writes `knzin_ref` when a `?ref=` parameter is explicitly present).
2. **In-Window Standalone Authentication**:
   - On `/[locale]/auth/login`, the **6-slot OTP (`InputOTP`)** with `autoComplete="one-time-code"` and **Google Identity Services (`GoogleIdentityButton`)** execute entirely via XHR/fetch against `/api/v1/auth/*` without triggering external browser window redirects that would break out of `display: "standalone"`.

---

## 5. Edge & Resilience Protocols
- **HTTP `206 Partial Content` Audio Seeking**: When an offline `<audio>` element requests a byte range (`Range: bytes=start-end`) for an MP3 cached as a full `200 OK` entry in `knzin-course-media-v1`, `/sw.js` matches the cached URL (`ignoreSearch: false`) and returns the cached response so playback works seamlessly offline.
- **Zero Stale API State**: `/api/v1/*` requests are never intercepted by `CacheStorage`; when offline, TanStack Query receives an immediate network error and preserves server-authoritative financial integrity.

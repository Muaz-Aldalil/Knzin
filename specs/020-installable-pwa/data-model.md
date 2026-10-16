# Phase 1 Data Model: Installable PWA & Standalone Mobile App Mode (`020-installable-pwa`)

**Feature Branch**: `020-installable-pwa`
**Date**: 2026-10-16
**Database Impact**: Zero new SQL tables or migrations (`0` schema changes). All entities below represent client-side state models, Web App Manifest contracts, Service Worker Cache Storage buckets, and `localStorage` persistence schemas.

---

## 1. Entity: `WebAppManifest` (`MetadataRoute.Manifest`)

Served at `/manifest.webmanifest` via `frontend/src/app/manifest.ts`.

| Field | Type | Value / Rule | Validation / Invariant |
| :--- | :--- | :--- | :--- |
| `id` | `string` | `"/ar"` | Stable canonical application identity across updates |
| `name` | `string` | `"كنزين — KNZiN"` | Bilingual brand identity |
| `short_name` | `string` | `"كنزين"` | Fits below home-screen icon without truncation |
| `description` | `string` | `"منصة كنزين التعليمية والجوائز التفاعلية"` | Arabic primary description |
| `start_url` | `string` | `"/ar"` | Launches directly into Arabic storefront |
| `scope` | `string` | `"/"` | Covers both `/ar/*` and `/en/*` locales |
| `display` | `'standalone'` | `"standalone"` | Hides browser address bar and navigation chrome |
| `orientation` | `'portrait'` | `"portrait"` | Locks primary mobile orientation |
| `background_color` | `string` | `"#17093E"` | Royal Purple splash background |
| `theme_color` | `string` | `"#17093E"` | Matches OS status bar to KNZiN header |
| `dir` | `'rtl'` | `"rtl"` | Default Arabic reading direction |
| `lang` | `string` | `"ar"` | Default Arabic language tag |
| `icons` | `ManifestIcon[]` | `192x192` (`any`), `512x512` (`any`), `512x512` (`maskable`) | All PNG files must exist in `frontend/public/icons/` with exact pixel dimensions |

---

## 2. Entity: `ServiceWorkerCachePolicy`

Managed by `frontend/public/sw.js` across three versioned Cache Storage buckets (`CACHE_VERSION = 'v1'`).

| Bucket Name | Route Matcher | Strategy | Security & Quota Invariant |
| :--- | :--- | :--- | :--- |
| `knzin-static-shell-v1` | `/_next/static/*`, `/icons/*`, `/images/knzin-logo.png`, `/manifest.webmanifest`, `/ar/~offline`, `/en/~offline` | `StaleWhileRevalidate` (Precached on `install` for offline routes & icons) | Automatically deletes old versioned caches on `activate` |
| `knzin-pages-v1` | Public GET HTML navigations (`request.mode === 'navigate'`) excluding `/admin`, `/login`, `/register`, `/verify-email`, `/reset-password`, `/checkout`, `/orders`, `/profile` | `NetworkFirst` (3000ms timeout $\rightarrow$ cached page $\rightarrow$ locale `/~offline` fallback) | Never caches authenticated or sensitive HTML documents |
| `knzin-course-media-v1` | Opt-in course audio (`.mp3`, `.m4a`, `.wav`) and study documents (`.pdf`) explicitly added via user action | Explicit `cache.put()` on user download; `CacheFirst` on playback/read; `cache.delete()` on user removal or logout | Never caches `/api/*` JSON responses; completely purged on user logout |
| **Bypassed (`NetworkOnly`)** | `/api/*`, `/sanctum/*`, `/storage/payment-proofs/*`, `/ar/admin/*`, `/en/admin/*`, `/ar/checkout/*`, `/en/checkout/*`, `/ar/orders/*`, `/en/orders/*`, `/ar/profile/*`, `/en/profile/*`, non-GET requests | `NetworkOnly` (Direct browser fetch; zero Service Worker interception or caching) | Prevents stale draw counts, spoofed balances, or cross-user PII leakage |

---

## 3. Entity: `OfflineSavedLessonPart`

Persisted as a JSON map in `localStorage` under key `knzin_offline_saved_parts_v1` and paired with binary responses in Cache Storage bucket `knzin-course-media-v1`.

### Schema (`Record<string, OfflineSavedLessonPart>`)
Key format: `"${courseSlug}:part:${partNumber}"` (e.g., `"ecommerce-mastery:part:1"`).

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Yes | Composite key `"${courseSlug}:part:${partNumber}"` |
| `courseSlug` | `string` | Yes | Course slug matching `/[locale]/courses/[slug]/learn` |
| `partNumber` | `number` | Yes | Lesson part index (`1` to `6`) |
| `title` | `string` | Yes | Localized lesson part title cached at save time for offline display |
| `audioUrl` | `string \| null` | Yes | Resolved audio URL stored in `knzin-course-media-v1` (or `null` if no audio) |
| `pdfUrl` | `string \| null` | Yes | Resolved PDF URL stored in `knzin-course-media-v1` (or `null` if no PDF) |
| `savedAt` | `string` | Yes | ISO-8601 timestamp when offline download completed |
| `sizeBytes` | `number` | Yes | Approximate combined byte size of cached audio + PDF blobs |

### State Transitions
1. **`unsaved` $\rightarrow$ `saving`**: User taps **"حفظ للاستماع بدون إنترنت / Save for Offline"** on an unlocked lesson part. Pre-flight check verifies `navigator.storage.estimate()` has $\ge 25\text{ MB}$ headroom.
2. **`saving` $\rightarrow$ `saved`**: Both `audioUrl` and `pdfUrl` (when present) are fetched and written to `knzin-course-media-v1`, and the metadata entry is written to `knzin_offline_saved_parts_v1`.
3. **`saving` $\rightarrow$ `error`**: Network drop or `QuotaExceededError` rolls back partial cache entries and displays a localized toast.
4. **`saved` $\rightarrow$ `unsaved`**: User taps **"إزالة من التنزيلات / Remove Offline Copy"** (or logs out), deleting the URLs from `knzin-course-media-v1` and removing the key from `knzin_offline_saved_parts_v1`.

---

## 4. Entity: `PwaInstallState`

Managed by `PwaProvider.tsx` in React context and synchronized with `localStorage` key `knzin_pwa_install_dismissed_until`.

| Field | Type | Description |
| :--- | :--- | :--- |
| `isStandalone` | `boolean` | `true` when `window.matchMedia('(display-mode: standalone)').matches` or `navigator.standalone === true` |
| `isOnline` | `boolean` | Reactive mirror of `navigator.onLine` + `online`/`offline` window events |
| `canInstallNative` | `boolean` | `true` when a deferred `BeforeInstallPromptEvent` is captured on Chromium/Android |
| `isIosSafari` | `boolean` | `true` on iOS/iPadOS WebKit when `isStandalone === false` |
| `isDismissed` | `boolean` | `true` when `Date.now() < Number(localStorage.getItem('knzin_pwa_install_dismissed_until'))` (14-day cooldown: `1209600000` ms) |
| `promptInstall()` | `() => Promise<'accepted' \| 'dismissed' \| 'ios-guide' \| 'unavailable'>` | Triggers native `BeforeInstallPromptEvent.prompt()` on Chromium or opens the iOS Sheet guide on Safari |
| `dismissInstallPrompt()` | `() => void` | Writes `String(Date.now() + 14 * 24 * 60 * 60 * 1000)` to `knzin_pwa_install_dismissed_until` |
| `clearUserOfflineData()` | `() => Promise<void>` | Purges `knzin-course-media-v1` and `knzin_offline_saved_parts_v1` on user logout |

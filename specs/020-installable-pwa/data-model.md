# Phase 1 Data Model: Installable PWA, Embedded Anti-Piracy Player & Pre-Written Referral Share (`020-installable-pwa`)

**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/020-installable-pwa/spec.md) | **Plan**: [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/020-installable-pwa/plan.md)  
**Date**: 2026-10-17  
**Database Impact**: Zero new SQL migrations (`0` schema changes). Server-authoritative MySQL tables (`courses`, `course_parts`, `course_entitlements`, `platform_settings`, `orders`, `tickets`) remain unchanged and are queried exclusively via `NetworkOnly` `/api/v1/*` endpoints.

---

## 1. Entity: `WebAppManifest` (`MetadataRoute.Manifest`)

Served at `/manifest.webmanifest` via `frontend/src/app/manifest.ts`.

| Field | Type | Value | Invariant / Validation Rule |
| :--- | :--- | :--- | :--- |
| `id` | `string` | `"/ar"` | Stable canonical application identity across updates |
| `name` | `string` | `"كَنزين \| KNZiN"` | Official bilingual brand title |
| `short_name` | `string` | `"كَنزين"` | Fits below Android/iOS Home Screen icons without truncation |
| `description` | `string` | `"منصة كَنزين للتدريب المهني التطبيقي والجوائز الموثقة"` | Arabic primary platform summary |
| `start_url` | `string` | `"/ar?source=pwa"` | Launches into Arabic storefront while preserving `knzin_ref` cookies |
| `scope` | `string` | `"/"` | Covers both `/ar/*` and `/en/*` localized routes |
| `display` | `'standalone'` | `"standalone"` | Full-screen OS window without browser URL bar or bottom toolbar |
| `dir` | `'rtl'` | `"rtl"` | Arabic-first right-to-left reading direction |
| `lang` | `string` | `"ar"` | Arabic primary language tag |
| `orientation` | `'portrait'` | `"portrait"` | Locks primary mobile portrait orientation |
| `background_color` | `string` | `"#000000"` | AMOLED Obsidian Dark splash canvas (`MASTER.md`) |
| `theme_color` | `string` | `"#1877f2"` | KNZiN Primary Blue status bar color (`MASTER.md`) |
| `icons` | `ManifestIcon[]` | `192x192` (`any`), `512x512` (`any`), `512x512` (`maskable`) | All PNG assets reside in `frontend/public/icons/` with exact pixel dimensions |

---

## 2. Entity: `ServiceWorkerCachePolicy` (`frontend/public/sw.js`)

| Cache Bucket / Policy | Route Matcher | Strategy | Security & Eviction Invariant |
| :--- | :--- | :--- | :--- |
| `knzin-shell-v1` | `/offline.html`, `/manifest.webmanifest`, `/icons/*`, `/_next/static/*` | Pre-cache core shell on `install`; `StaleWhileRevalidate` for `/_next/static/*`; `NetworkFirst` with `/offline.html` fallback for HTML navigation (`request.mode === 'navigate'`) | Old shell caches are evicted automatically on `activate` when version increments |
| **`NetworkOnly` (Bypassed)** | Non-`GET` requests and any URL matching `/api/`, `/sanctum/`, `/auth/`, `/admin/`, `/checkout/`, `/storage/`, or `/media/` | Direct browser network pass-through (zero Service Worker caching) | Guarantees 100% server-authoritative financial, entitlement, draw, auth, and anti-piracy media streaming |

---

## 3. Entity: `AffiliatePortalSectionContent` (`platform_settings` JSON `landing.affiliate_portal`)

Managed in `backend/app/Services/LandingCmsService.php` (`getDefaults('affiliate_portal')`) and typed in `frontend/src/types/cms.ts`:

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `onboarding_title_ar` / `_en` | `string` | Yes | Unauthenticated affiliate portal heading |
| `onboarding_desc_ar` / `_en` | `string` | Yes | Unauthenticated affiliate portal description |
| `onboarding_points_ar` / `_en` | `string[]` | Yes | Key value-proposition bullet points |
| `banner_title_ar` / `_en` | `string` | Yes | Authenticated affiliate dashboard banner title |
| `banner_subtitle_ar` / `_en` | `string` | Yes | Authenticated affiliate dashboard banner subtitle |
| `policy_notice_title_ar` / `_en` | `string` | Yes | Manual payout policy title |
| `policy_notice_text_ar` / `_en` | `string` | Yes | Manual payout policy text (`$15.00` minimum) |
| `coprize_rules_title_ar` / `_en` | `string` | Yes | 90-day smart cookie / 40% rules heading |
| `coprize_rules_desc_ar` / `_en` | `string` | Yes | 90-day smart cookie / 40% rules explanation |
| `share_message_template_ar` | `string` | Yes | Admin-adjustable Arabic pre-written referral share message containing `[رابط_الإحالة_هنا]` |
| `share_message_template_en` | `string` | Yes | Admin-adjustable English pre-written referral share message containing `[رابط_الإحالة_هنا]` |
| `is_visible` | `boolean` | Yes | Section visibility toggle |

---

## 4. Entity: `PlaybackAuthResponse` (`frontend/src/hooks/useLessonPlayback.ts`)

Returned by `POST /api/v1/lessons/{courseSlug}/parts/{partNumber}/playback-auth` (`MediaProtectionService::generatePlaybackToken`):

| Field | Type | Description |
| :--- | :--- | :--- |
| `course_slug` | `string` | Course slug |
| `part_number` | `number` | Authorized part number (`1..6`) |
| `part_title_ar` / `part_title_en` | `string` | Localized part title |
| `duration_seconds` | `number` | Lesson duration in seconds |
| `has_video` / `has_audio` / `has_pdf` | `boolean` | Flags indicating which embedded media modalities exist for this part |
| `audio_url` | `string \| null` | Server-authorized MP3 URL for embedded `<audio controlsList="nodownload">` playback |
| `audio_title_ar` / `audio_title_en` | `string \| null` | Localized audio summary title |
| `pdf_url` | `string \| null` | Server-authorized PDF URL for embedded `#toolbar=0&navpanes=0` viewer |
| `pdf_title_ar` / `pdf_title_en` | `string \| null` | Localized PDF workbook title |
| `stream` | `PlaybackStreamData` | Video stream descriptor (`stream_url`, `format`, `expires_at`, `validity_seconds`) |
| `watermark` | `WatermarkData \| null` | Learner watermark metadata for paid parts |

---

## 5. Entity: `PwaContextState` (`frontend/src/components/pwa/PwaProvider.tsx`)

| Field / Method | Type | Description |
| :--- | :--- | :--- |
| `isStandalone` | `boolean` | `true` when `window.matchMedia('(display-mode: standalone)').matches` or `(window.navigator as any).standalone === true` |
| `canInstall` | `boolean` | `true` when `!isStandalone` and either a deferred `BeforeInstallPromptEvent` is captured or `isIosSafari === true` |
| `hasNativePrompt` | `boolean` | `true` when Chromium `BeforeInstallPromptEvent` is available for 1-tap OS installation |
| `isIosSafari` | `boolean` | `true` on iPhone/iPad/iPod WebKit when `!isStandalone` |
| `isOnline` | `boolean` | Reactive mirror of `navigator.onLine` + `window` `online` / `offline` events |
| `isBannerDismissed` | `boolean` | `true` within the 7-day cooldown window (`knzin_pwa_prompt_dismissed_v1` in `localStorage`, `604800000` ms) |
| `isInstallModalOpen` | `boolean` | Controls visibility of `InstallPwaModal` (`ResponsiveModal`) |
| `triggerInstall()` | `() => Promise<'accepted' \| 'dismissed' \| 'ios-guide'>` | Invokes native `deferredPrompt.prompt()` on Android/Chromium or opens `InstallPwaModal` on iOS Safari |
| `dismissBanner()` | `() => void` | Records current epoch timestamp + 7 days in `knzin_pwa_prompt_dismissed_v1` |

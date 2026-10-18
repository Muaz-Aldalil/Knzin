# Phase 0 Research & Architectural Decisions: `020-installable-pwa`

**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/020-installable-pwa/spec.md) | **Plan**: [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/020-installable-pwa/plan.md)  
**Date**: 2026-10-17

---

## 1. Web App Manifest & Service Worker Architecture in Next.js 16

- **Decision**: Use Next.js 16 native `src/app/manifest.ts` (`MetadataRoute.Manifest`) paired with a zero-dependency vanilla W3C Service Worker (`public/sw.js`) registered via `PwaProvider.tsx`.
- **Rationale**:
  - Next.js 16 App Router natively compiles `src/app/manifest.ts` at `/manifest.webmanifest` with full TypeScript type safety.
  - A concise, auditable `public/sw.js` (`< 90` lines) gives KNZiN deterministic control over our static shell cache (`knzin-shell-v1`) and guarantees our constitutional `NetworkOnly` bypass on `/api/*`, `/sanctum/*`, `/auth/*`, `/admin/*`, `/checkout/*`, `/storage/*`, and `/media/*`.
- **Alternatives Considered**:
  - *`next-pwa` / `@ducanh2912/next-pwa`*: Rejected because third-party Webpack Workbox wrappers conflict with Next.js 16 / Turbopack builds, add ~45kB of opaque Workbox runtime scripts, and risk aggressive default route caching.
  - *Separate Native Android `.apk` (Capacitor / React Native)*: Rejected for this milestone because a Standalone PWA (`display: "standalone"`) installs in 1 tap from the existing web URL with zero store friction.

---

## 2. In-Platform Embedded Audio (MP3) & PDF Viewer Only (Zero Download Policy)

- **Decision**:
  1. Remove all `<a download>` and external file download controls from `LessonAudioPdfStage.tsx` and `LessonPdfStage.tsx`, and update `CourseDetailClientView.tsx` copy (`line 183`) to reflect embedded in-platform viewing.
  2. Render PDF workbooks inline inside an embedded `#toolbar=0&navpanes=0&scrollbar=1` iframe (`Content-Disposition: inline` on `/api/v1/media/download/...` in `backend/routes/api.php`) and enforce `<audio controlsList="nodownload noplaybackrate" onContextMenu={(e) => e.preventDefault()}>`.
  3. Extend `useLessonPlayback.ts` (`PlaybackAuthResponse`) and `LessonPlayerClientView.tsx` to read `audio_url`, `pdf_url`, `has_audio`, and `has_pdf` from `POST /api/v1/lessons/{courseSlug}/parts/{partNumber}/playback-auth` so paid parts (`part_number >= 2`) render their audio/PDF in-app.
- **Rationale**:
  - Per explicit client mandate, disallowing direct file downloads prevents course leaks into Telegram/WhatsApp groups, forces daily return visits into the KNZiN app/website where learners see new `$6,000` / `$30,000` / `$100,000` draw announcements and cross-sell offers, and keeps learners right next to the `40%` referral share button inside `كورساتي` and the Lesson Player.
  - `CoursePartResource.php` intentionally masks `audio_url` and `pdf_url` as `null` in the public catalog response for non-free parts (`part >= 2`), whereas `MediaProtectionService::generatePlaybackToken()` returns them after verifying `CourseEntitlement`. Wiring `authData.audio_url` and `authData.pdf_url` fixes paid-part playback without exposing locked URLs in public catalog JSON.
- **Alternatives Considered**:
  - *Offline Course Download Vault (`knzin-course-media-v1`)*: Superseded per client requirement to prohibit downloading files onto the user's device and keep consumption strictly inside the live platform.

---

## 3. Admin-Adjustable Pre-Written `40%` Referral Share Template

- **Decision**:
  1. Add `share_message_template_ar` and `share_message_template_en` to `LandingCmsService::getDefaults('affiliate_portal')` (`backend/app/Services/LandingCmsService.php`), `AffiliatePortalSectionContent` (`frontend/src/types/cms.ts`), and the Admin CMS editor (`frontend/src/app/[locale]/admin/landing/affiliate-portal/page.tsx`).
  2. Centralize template substitution in `frontend/src/lib/referral-share.ts` (`buildReferralShareMessage(url, locale, customTemplate?)`), replacing `[رابط_الإحالة_هنا]` (or `{url}`) with the user's live referral link (and automatically appending `\n${url}` if an Admin edits the template without the placeholder).
  3. Wire `buildReferralShareMessage` across `ReferralLinkCard.tsx` (`/affiliate`), `EnrolledCourseCard.tsx` (`كورساتي`), `CourseDetailClientView.tsx`, and `LessonAudioPdfStage.tsx`.
- **Rationale**:
  - Gives regular customers and promoters a ready-made, persuasive pitch (`"صديقي، لا تفوت هذه الفرصة!... [رابط_الإحالة_هنا]"`) while allowing the Platform Admin to tweak the marketing copy anytime from the Admin Dashboard with zero code changes or new API endpoints.

---

## 4. Cross-Platform Installation UX (`shadcn/ui` + `vaul` `ResponsiveModal`)

- **Decision**: Build `InstallPwaModal.tsx` on top of KNZiN's `ResponsiveModal` (`frontend/src/components/ui/responsive-modal.tsx`), rendering a swipeable Vaul `Drawer` on mobile (`< 768px`) and a Radix `Dialog` on desktop (`>= 768px`), paired with `Sonner` for top-drop network and installation toasts.
- **Rationale**:
  - Chromium browsers fire `beforeinstallprompt` for 1-tap install; iOS Safari requires the 2-step **Share (`مشاركة`) $\rightarrow$ Add to Home Screen (`إضافة إلى الشاشة الرئيسية`)** flow.

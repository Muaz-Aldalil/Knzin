# 06 — Implementation Plan: Installable PWA, Embedded Anti-Piracy Player & Pre-Written Referral Share (`020-installable-pwa`)

## 1. Execution Dependency Graph

```mermaid
flowchart LR
    P1["Phase 1: Branded Icons, Manifest & iOS Standalone Meta"] --> P2["Phase 2: Service Worker, API/Media Guard & Offline Recovery Screen"]
    P2 --> P3["Phase 3: PwaProvider, Install Banner & iOS Vaul Drawer"]
    P3 --> P4["Phase 4: Embedded Zero-Download Audio/PDF Player & Admin-Editable 40% Referral Share"]
    P4 --> P5["Phase 5: Automated Invariant Tests & Build Verification"]
```

---

## 2. Phased Task Battery (`19` Tasks — `12 CREATE + 17 MODIFY + 0 DELETE = 29 TOTAL` Files)

### Phase 1: Setup (Shadcn MCP, `@acme` Registry & Branded PWA Icon Assets)
- [ ] **T001**: Configure the Antigravity Shadcn MCP server in `frontend/.agy/mcp.json` (`pnpm dlx shadcn@latest mcp init --client agy`) and ensure `"registries"` in `frontend/components.json` includes `"@acme": "https://acme.com/r/{name}.json"` alongside `@shadcnstudio` and `@shadcnspace`.
- [ ] **T002**: Generate branded KNZiN (`كَنزين`) PNG icons in `frontend/public/icons/`:
  - `icon-192x192.png` (`192x192`, `purpose: "any"`)
  - `icon-512x512.png` (`512x512`, `purpose: "any"`)
  - `icon-maskable-512x512.png` (`512x512`, `purpose: "maskable"` with safe-zone padding)
  - `apple-touch-icon.png` (`180x180` for iOS Safari Home Screen)

### Phase 2: Foundational (W3C Web App Manifest, Service Worker Core & Bilingual Dictionary Keys)
- [ ] **T003**: Create `frontend/src/app/manifest.ts` using Next.js `MetadataRoute.Manifest` returning `id: "/ar"`, `name: "كَنزين | KNZiN"`, `short_name: "كَنزين"`, `start_url: "/ar?source=pwa"`, `scope: "/"`, `display: "standalone"`, `dir: "rtl"`, `lang: "ar"`, `orientation: "portrait"`, `background_color: "#000000"`, `theme_color: "#1877f2"`, and the icon descriptors.
- [ ] **T004**: Add the `Pwa` translation namespace and embedded player / pre-written referral share keys to `frontend/src/messages/ar.json` and `frontend/src/messages/en.json` with zero cross-locale leakage.
- [ ] **T005**: Create `frontend/public/sw.js` implementing `knzin-shell-v1` pre-caching (`/offline.html`, `/manifest.webmanifest`, `/icons/*`), `StaleWhileRevalidate` for `/_next/static/*`, `NetworkFirst` with `/offline.html` fallback for HTML navigation requests, and a strict **`NetworkOnly`** bypass for all non-`GET` methods and any URL matching `/api/`, `/sanctum/`, `/auth/`, `/admin/`, `/checkout/`, `/storage/`, or `/media/`.
- [ ] **T006**: Create `frontend/src/components/pwa/PwaProvider.tsx` providing `usePwa()` context (`isStandalone`, `canInstall`, `isIosSafari`, `isOnline`, `triggerInstall()`, `openInstallModal()`), registering `/sw.js`, managing the 7-day dismissal cooldown (`knzin_pwa_prompt_dismissed_v1`), and firing top-drop `Sonner` toasts on `offline`/`online` transitions.

### Phase 3: User Story 1 — Android & Chromium 1-Tap Standalone Installation
- [ ] **T007**: Write behavioral unit tests in `frontend/src/tests/InstallablePwaInvariants.test.ts` verifying `manifest.ts` schema, `BeforeInstallPromptEvent` capture, 7-day dismissal cooldown, and standalone UI suppression.
- [ ] **T008**: Add the persistent **"تثبيت تطبيق كَنزين" (`Install KNZiN App`)** action card to `frontend/src/app/[locale]/profile/page.tsx` whenever `!isStandalone`.
- [ ] **T009**: Add the **"تثبيت تطبيق كَنزين" (`Install KNZiN App`)** quick action row to `frontend/src/components/layout/MobileNavSheet.tsx` whenever `!isStandalone`.

### Phase 4: User Story 2 — iOS Safari Guided Home-Screen Installation & Safe-Area Framing
- [ ] **T010**: Add invariant tests in `frontend/src/tests/InstallablePwaInvariants.test.ts` verifying `InstallPwaModal.tsx` uses `ResponsiveModal` (`Drawer` on mobile `< 768px`, `Dialog` on desktop `>= 768px`) and `layout.tsx` exports `viewportFit: "cover"` and `appleWebApp.capable: true`.
- [ ] **T011**: Create `frontend/src/components/pwa/InstallPwaModal.tsx` built on `ResponsiveModal` displaying the 2-step iOS Safari visual guide (`1. مشاركة -> 2. إضافة إلى الشاشة الرئيسية`) or the 1-tap Android install action.
- [ ] **T012**: Update `frontend/src/app/[locale]/layout.tsx` to export `viewport: Viewport` (`themeColor`, `viewportFit: "cover"`), enrich `generateMetadata` (`manifest`, `appleWebApp`, `icons.apple`), and mount `<PwaProvider>` and `<InstallPwaModal>`.

### Phase 5: User Story 3 — In-Platform Embedded Audio/PDF Player (Zero Download) & Admin-Adjustable `40%` Referral Share Template
- [ ] **T013**: Add behavioral invariant tests in `frontend/src/tests/InstallablePwaInvariants.test.ts` verifying:
  1. Zero `<a download>` buttons in `LessonAudioPdfStage.tsx` and `LessonPdfStage.tsx`.
  2. Embedded `#toolbar=0&navpanes=0` PDF viewer and `<audio controlsList="nodownload">` anti-piracy guards.
  3. Paid-part (`part_number >= 2`) `audio_url` and `pdf_url` resolution via `useLessonPlayback.ts` and `LessonPlayerClientView.tsx`.
  4. Admin CMS `share_message_template_ar` / `share_message_template_en` substitution of `[رابط_الإحالة_هنا]` (with automatic append fallback if omitted) via `frontend/src/lib/referral-share.ts`.
- [ ] **T014**: Update `frontend/src/hooks/useLessonPlayback.ts`, `frontend/src/components/lesson/LessonPlayerClientView.tsx`, `frontend/src/components/lesson/LessonAudioPdfStage.tsx`, `frontend/src/components/lesson/LessonPdfStage.tsx`, and `backend/routes/api.php` (`/impeccable`, `/muaz-skill`, `/taste-design`, `/rtl-logical-guard`) to:
  1. Propagate `authData.audio_url`, `authData.pdf_url`, `authData.has_audio`, and `authData.has_pdf` from `POST /api/v1/lessons/{courseSlug}/parts/{partNumber}/playback-auth` so paid parts (`part >= 2`) play in-app.
  2. Remove all `<a download>` (`تحميل كتاب العمل PDF`) and external download buttons, enforce `<audio controlsList="nodownload noplaybackrate" onContextMenu={preventDefault}>` inside a **Compact Sticky Audio Bar (`sticky top-16 z-20`)**, embed PDFs inline inside a **Full-Viewport Embedded PDF Stage (`min-h-[65dvh] sm:min-h-[680px]`, `#toolbar=0&navpanes=0&scrollbar=1`)**, and serve `Content-Disposition: inline` on `/api/v1/media/download/{courseSlug}/{partNumber}/{resourceId}`.
- [ ] **T015**: Implement the Admin-adjustable pre-written `40%` referral share template across `backend/app/Services/LandingCmsService.php`, `frontend/src/types/cms.ts`, `frontend/src/app/[locale]/admin/landing/affiliate-portal/page.tsx` (with `[رابط_الإحالة_هنا]` helper, 1-click **"إعادة ضبط القالب الافتراضي / Reset to Default Template"** secondary button, and single primary Save CTA under `/feature-febe`), `frontend/src/lib/referral-share.ts`, `frontend/src/components/affiliate/ReferralLinkCard.tsx`, `frontend/src/components/dashboard/EnrolledCourseCard.tsx` (`كورساتي`), `frontend/src/components/course/CourseDetailClientView.tsx`, and the **Inline 1-Row `"شارك الكورس واكسب 40%"` Strip** in `frontend/src/components/lesson/LessonAudioPdfStage.tsx`.

### Phase 6: User Story 4 — Offline Recovery Shell, Network Status Alerts & Live Financial/Media Isolation
- [ ] **T016**: Add invariant tests in `frontend/src/tests/InstallablePwaInvariants.test.ts` verifying `public/sw.js` `NetworkOnly` bypass on `/api/`, `/sanctum/`, `/auth/`, `/admin/`, `/checkout/`, `/storage/`, and `/media/`, pre-caching of `/offline.html` in `knzin-shell-v1`, and bilingual RTL/LTR markup in `public/offline.html`.
- [ ] **T017**: Create `frontend/public/offline.html` providing a self-contained, bilingual (AR/EN), RTL-first offline recovery screen styled with KNZiN's 60-30-10 tokens (`#000000`, `#0a0d14`, `#1877f2`) and a 1-tap **"إعادة المحاولة" (`Try Again`)** button (`window.location.reload()`).

### Phase 7: Polish & Cross-Cutting Quality Gates (`/impeccable`, `/muaz-skill`, `/taste-design`, `/feature-febe`, `/rtl-logical-guard`, `/test-guard`)
- [ ] **T018**: Run `/impeccable` mechanical detector (`.agents/skills/impeccable/scripts/impeccable.cmd detect --json`), `/muaz-skill` anti-slop check (`python D:\Skills\.agents\skills\muaz-skill\scripts\anti_slop.py`), and `/rtl-logical-guard` checks across all touched frontend components to verify `0` physical directional CSS classes and `0` badge/tint violations.
- [ ] **T019**: Run `npm --prefix frontend exec tsc -- --noEmit` and `npm --prefix frontend test` (`node --import tsx --test src/tests/*.test.ts`) to confirm `0` TypeScript errors and `100%` passing tests.

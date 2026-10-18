# Tasks: Installable PWA, Embedded Anti-Piracy Player & Pre-Written Referral Share (`020-installable-pwa`)

**Input**: Design documents from `/specs/020-installable-pwa/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/pwa-contracts.md`, `quickstart.md`) and `/docs/precode/020-installable-pwa/` (`01-PRD.md` through `06-IMPLEMENTATION_PLAN.md`)
**Prerequisites**: `plan.md` (required), `spec.md` (required for user stories), `research.md`, `data-model.md`, `contracts/pwa-contracts.md`

**Tests**: Included and mandatory per owner instruction (*"The most important thing is the impeccable + test skill and the shadcn"*).

**Organization**: Tasks are grouped by phase and user story (`US1`–`US4`) in strict compliance with `.specify/templates/tasks-template.md` and `speckit-tasks/SKILL.md`.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`[US1]`, `[US2]`, `[US3]`, `[US4]`) — applied strictly to User Story phases (Phases 3–6)
- Exact repo-relative file paths and bound skills are included in every task

---

## Phase 1: Setup (Shadcn MCP, `@acme` Registry & Branded PWA Icon Assets)

**Purpose**: Lock in the Antigravity Shadcn MCP server, register the `@acme` registry in `components.json`, and generate the multi-resolution KNZiN (`كَنزين`) PNG icon suite.

- [X] T001 [P] Configure the Antigravity Shadcn MCP server in `frontend/.agy/mcp.json` (`pnpm dlx shadcn@latest mcp init --client agy`) and ensure `"registries"` in `frontend/components.json` includes `"@acme": "https://acme.com/r/{name}.json"` alongside `@shadcnstudio` and `@shadcnspace` (`/shadcn-ui`)
- [X] T002 [P] Generate branded KNZiN (`كَنزين`) PNG icons at exact pixel dimensions in `frontend/public/icons/icon-192x192.png` (`192x192`, `purpose: "any"`), `frontend/public/icons/icon-512x512.png` (`512x512`, `purpose: "any"`), `frontend/public/icons/icon-maskable-512x512.png` (`512x512`, `purpose: "maskable"` with safe-zone padding), and `frontend/public/icons/apple-touch-icon.png` (`180x180` for iOS Safari Home Screen) (`/impeccable`, `/taste-design`, `/muaz-skill`)

---

## Phase 2: Foundational (W3C Web App Manifest, Service Worker Core & Bilingual Dictionary Keys)

**Purpose**: Core PWA platform infrastructure that MUST be complete before any user story UI is finalized.

**⚠️ CRITICAL**: No user story work can be completed until this phase is complete.

- [X] T003 [P] Create `frontend/src/app/manifest.ts` using Next.js `MetadataRoute.Manifest` returning `id: "/ar"`, `name: "كَنزين | KNZiN"`, `short_name: "كَنزين"`, `start_url: "/ar?source=pwa"`, `scope: "/"`, `display: "standalone"`, `dir: "rtl"`, `lang: "ar"`, `orientation: "portrait"`, `background_color: "#000000"`, `theme_color: "#1877f2"`, and the icon descriptors (`/nextjs-fullstack`, `/impeccable`)
- [X] T004 [P] Add the `Pwa` translation namespace and embedded viewer / pre-written referral share keys to `frontend/src/messages/ar.json` and `frontend/src/messages/en.json` covering install prompts, 2-step iOS Safari `Share -> Add to Home Screen` instructions, offline/online `Sonner` toast alerts, in-platform embedded PDF/audio notices, and pre-written `40%` referral share labels with zero cross-locale leakage (`/rtl-logical-guard`, `/impeccable`)
- [X] T005 [P] Implement the zero-dependency Service Worker in `frontend/public/sw.js` managing `knzin-shell-v1` (pre-caching `/offline.html`, `/manifest.webmanifest`, `/icons/*` and `StaleWhileRevalidate` for `/_next/static/*`), `NetworkFirst` with `/offline.html` fallback for HTML navigation requests, and a strict **`NetworkOnly`** bypass for all non-`GET` methods and any URL matching `/api/`, `/sanctum/`, `/auth/`, `/admin/`, `/checkout/`, `/storage/`, or `/media/` (`/next-server-action-guard`, `/backend-ops`, `/clean-code-guard`)
- [X] T006 Implement `PwaProvider` and `usePwa()` context in `frontend/src/components/pwa/PwaProvider.tsx` registering `/sw.js`, detecting `isStandalone` (`display-mode: standalone` or `navigator.standalone === true`), capturing `BeforeInstallPromptEvent`, detecting iOS Safari (`iPhone|iPad|iPod`), enforcing the 7-day dismissal cooldown (`knzin_pwa_prompt_dismissed_v1`), and firing top-drop `Sonner` toasts on `offline` / `online` transitions (`/shadcn-ui`, `/impeccable`, `/muaz-skill`)

**Checkpoint**: Foundation ready — user story implementation can now proceed.

---

## Phase 3: User Story 1 - Android & Chromium 1-Tap Standalone Installation (Priority: P1) 🎯 MVP

**Goal**: Enable 1-tap native Home Screen installation on Android/Chromium browsers (`beforeinstallprompt`) with a 7-day banner dismissal cooldown, automatic standalone suppression, and persistent manual install triggers in `/[locale]/profile` and `MobileNavSheet.tsx`.

**Independent Test**: Load `/ar` in Chromium (`display-mode: browser`), trigger **"تثبيت تطبيق كَنزين" (`Install KNZiN App`)** from the banner, Profile card, or Mobile Navigation Sheet, verify `BeforeInstallPromptEvent.prompt()` opens the OS install dialog, verify 7-day dismissal cooldown in `knzin_pwa_prompt_dismissed_v1`, and confirm all install UI hides when `isStandalone === true`.

### Tests for User Story 1

- [X] T007 [P] [US1] Write behavioral unit tests in `frontend/src/tests/InstallablePwaInvariants.test.ts` verifying `manifest.ts` schema (`display: "standalone"`, `start_url: "/ar?source=pwa"`, `scope: "/"`, `dir: "rtl"`, icons), `BeforeInstallPromptEvent` capture, 7-day dismissal cooldown (`knzin_pwa_prompt_dismissed_v1`), and standalone UI suppression (`/test-guard`, `/testing-qa`)

### Implementation for User Story 1

- [X] T008 [US1] Add the persistent **"تثبيت تطبيق كَنزين" (`Install KNZiN App`)** action card to `frontend/src/app/[locale]/profile/page.tsx` (visible when `!isStandalone`) (`/shadcn-ui`, `/impeccable`, `/muaz-skill`, `/rtl-logical-guard`)
- [X] T009 [P] [US1] Add the **"تثبيت تطبيق كَنزين" (`Install KNZiN App`)** quick action row to `frontend/src/components/layout/MobileNavSheet.tsx` whenever `!isStandalone` (`/shadcn-ui`, `/impeccable`, `/muaz-skill`, `/rtl-logical-guard`)

**Checkpoint**: User Story 1 is independently functional and tested.

---

## Phase 4: User Story 2 - iOS Safari Guided Home-Screen Installation & Safe-Area Framing (Priority: P2)

**Goal**: Present a swipeable 2-step bilingual Vaul bottom-sheet drawer (`ResponsiveModal`) when iOS/iPadOS Safari users tap **"تثبيت تطبيق كَنزين"**, and configure Apple WebKit standalone metadata (`black-translucent`, `viewportFit: "cover"`) so iPhones and iPads frame KNZiN full-screen around the notch and home indicator.

**Independent Test**: On iOS Safari (`navigator.standalone === false`), tap **"تثبيت تطبيق كَنزين"** to verify the swipeable `InstallPwaModal` bottom sheet opens with the 2-step guide (`1. مشاركة -> 2. إضافة إلى الشاشة الرئيسية`), and verify `viewportFit: "cover"` + `appleWebApp` metadata in `frontend/src/app/[locale]/layout.tsx`.

### Tests for User Story 2

- [X] T010 [P] [US2] Add invariant tests in `frontend/src/tests/InstallablePwaInvariants.test.ts` verifying `InstallPwaModal.tsx` uses `ResponsiveModal` (`Drawer` on mobile `< 768px`, `Dialog` on desktop `>= 768px`), renders the 2-step iOS guide with `font-mono tabular-nums`, and `layout.tsx` exports `viewportFit: "cover"` and `appleWebApp.capable: true` (`/test-guard`, `/testing-qa`)

### Implementation for User Story 2

- [X] T011 [P] [US2] Create `frontend/src/components/pwa/InstallPwaModal.tsx` built on `frontend/src/components/ui/responsive-modal.tsx` (`ResponsiveModal`) presenting the 2-step iOS Safari visual guide (`1. مشاركة -> 2. إضافة إلى الشاشة الرئيسية`) and 1-tap Android install fallback in strict accordance with `MASTER.md` Laws 1 & 2 (`NO-TEXT-BADGES`, `NO-BADGE-ICONS`, `NO-MONOCHROME-TINT-SOUP`) and CSS Logical Properties (`/shadcn-ui`, `/impeccable`, `/muaz-skill`, `/taste-design`, `/rtl-logical-guard`)
- [X] T012 [US2] Export `viewport: Viewport` (`themeColor`, `viewportFit: "cover"`) and enrich `generateMetadata` (`manifest: "/manifest.webmanifest"`, `appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "كَنزين" }`, `icons.apple: "/icons/apple-touch-icon.png"`) in `frontend/src/app/[locale]/layout.tsx`, mounting `<PwaProvider>` and `<InstallPwaModal>` (`/nextjs-fullstack`, `/impeccable`, `/muaz-skill`)

**Checkpoint**: User Stories 1 and 2 work seamlessly across Android, iOS Safari, and Desktop.

---

## Phase 5: User Story 3 - In-Platform Embedded Audio/PDF Player (Zero Download) & Admin-Adjustable `40%` Referral Share Template (Priority: P3)

**Goal**:
1. Ensure all unlocked course audio summaries and PDF workbooks (`part=1..6`, including paid parts `part >= 2` authorized via `playback-auth`) are playable/viewable **strictly inside KNZiN's embedded player** (`#toolbar=0&navpanes=0` PDF viewer and `controlsList="nodownload"` audio player) with **zero Download (`تحميل`) buttons**, using the locked mobile layout (**Compact Sticky Audio Bar `sticky top-16 z-20` + Full-Viewport Embedded PDF Stage `min-h-[65dvh] sm:min-h-[680px]` + Inline 1-Row `"شارك الكورس واكسب 40%"` Strip**).
2. Provide the client's pre-written persuasive `40%` referral share message (`صديقي، لا تفوت هذه الفرصة!... [رابط_الإحالة_هنا]`) across `/affiliate`, `كورساتي` (`EnrolledCourseCard.tsx`), `CourseDetailClientView.tsx`, and `LessonAudioPdfStage.tsx`, fully adjustable by the Admin in `/admin/landing/affiliate-portal`.

**Independent Test**:
1. Open `/ar/courses/[slug]/learn?part=1` and a purchased `part=2`: verify `useLessonPlayback` supplies `audio_url` and `pdf_url` for `part=2`, verify the PDF renders inside an embedded `#toolbar=0&navpanes=0` viewer (`min-h-[65dvh]`) below the compact sticky audio bar (`controlsList="nodownload"`), and confirm **zero** `<a download>` buttons exist.
2. Open `/ar/admin/landing/affiliate-portal`, verify the Admin can edit `share_message_template_ar` and `share_message_template_en` with `[رابط_الإحالة_هنا]` (plus 1-click Reset Default Template), and click **Share / Copy Ready Message** in `/ar/affiliate`, `/ar/dashboard` (`كورساتي`), `/ar/courses/[slug]`, and the Lesson Player to verify the full persuasive message with the user's referral URL is copied/shared.

### Tests for User Story 3

- [X] T013 [P] [US3] Add behavioral and source-invariant tests in `frontend/src/tests/InstallablePwaInvariants.test.ts` verifying: (a) zero `<a download` attributes in `LessonAudioPdfStage.tsx` and `LessonPdfStage.tsx`, (b) `#toolbar=0&navpanes=0` embedded PDF viewer (`min-h-[65dvh]`) and `controlsList="nodownload"` sticky audio bar protection, (c) `useLessonPlayback.ts` and `LessonPlayerClientView.tsx` propagation of `audio_url` and `pdf_url` from `playback-auth` for paid parts (`part >= 2`), and (d) `buildReferralShareMessage()` (`frontend/src/lib/referral-share.ts`) substitution of `[رابط_الإحالة_هنا]` and `{url}` plus automatic URL append fallback when the placeholder is omitted (`/test-guard`, `/testing-qa`)

### Implementation for User Story 3

- [X] T014 [US3] Upgrade `frontend/src/hooks/useLessonPlayback.ts`, `frontend/src/components/lesson/LessonPlayerClientView.tsx`, `frontend/src/components/lesson/LessonAudioPdfStage.tsx`, `frontend/src/components/lesson/LessonPdfStage.tsx`, and `backend/routes/api.php` to: (a) propagate `has_video`, `has_audio`, `has_pdf`, `audio_url`, `audio_title_ar`, `audio_title_en`, `pdf_url`, `pdf_title_ar`, and `pdf_title_en` from `POST /api/v1/lessons/{courseSlug}/parts/{partNumber}/playback-auth` so paid parts (`part >= 2`) render their audio/PDF in-app; (b) remove all `<a download>` (`تحميل كتاب العمل PDF`) and external download buttons; (c) render the **Compact Sticky Audio Bar (`sticky top-16 z-20`, `controlsList="nodownload noplaybackrate"`, `onContextMenu={(e) => e.preventDefault()}`) + Full-Viewport Embedded PDF Stage (`min-h-[65dvh] sm:min-h-[680px]`, `#toolbar=0&navpanes=0&scrollbar=1`)** with `Content-Disposition: inline` on `/api/v1/media/download/{courseSlug}/{partNumber}/{resourceId}` (`/impeccable`, `/muaz-skill`, `/taste-design`, `/shadcn-ui`, `/backend-api`, `/rtl-logical-guard`)
- [X] T015 [US3] Implement the Admin-adjustable pre-written `40%` referral share template by: (a) adding `share_message_template_ar` and `share_message_template_en` defaults to `getDefaults('affiliate_portal')` in `backend/app/Services/LandingCmsService.php` and `AffiliatePortalSectionContent` in `frontend/src/types/cms.ts`; (b) adding the **"قالب رسالة المشاركة الجاهزة للعملاء (Pre-Written Referral Share Template — AR / EN)"** editor card with `[رابط_الإحالة_هنا]` helper, 1-click **"إعادة ضبط القالب الافتراضي / Reset to Default Template"** secondary button, and single primary Save CTA in `frontend/src/app/[locale]/admin/landing/affiliate-portal/page.tsx`; (c) creating `frontend/src/lib/referral-share.ts` (`buildReferralShareMessage`); and (d) wiring the pre-written share message + 1-tap Copy/Share triggers into `frontend/src/components/affiliate/ReferralLinkCard.tsx`, `frontend/src/components/dashboard/EnrolledCourseCard.tsx` (`كورساتي`), `frontend/src/components/course/CourseDetailClientView.tsx` (updating line 183 copy to embedded viewer), and the **Inline 1-Row `"شارك الكورس واكسب 40%"` Strip** in `frontend/src/components/lesson/LessonAudioPdfStage.tsx` (`/impeccable`, `/muaz-skill`, `/feature-febe`, `/shadcn-ui`, `/backend-api`, `/rtl-logical-guard`)

**Checkpoint**: Course audio & PDFs are strictly embedded in-platform with zero download buttons, and the Admin-editable pre-written `40%` referral share template works across `/affiliate`, `كورساتي`, Course Detail, and Lesson Player.

---

## Phase 6: User Story 4 - Offline Recovery Shell, Network Status Alerts & Live Financial/Media Isolation (Priority: P4)

**Goal**: Provide a self-contained bilingual offline recovery screen (`frontend/public/offline.html`) when uncached navigations fail offline, surface top-drop `Sonner` alerts on `offline`/`online` transitions, and verify 100% `NetworkOnly` isolation for all financial, draw, auth, admin, and media endpoints.

**Independent Test**: Disconnect network, verify top-drop `Sonner` alert (**"أنت الآن في وضع عدم الاتصال"**), navigate to an uncached URL to confirm `/offline.html` renders with KNZiN `#000000` / `#1877f2` styling and a working **"إعادة المحاولة" (`Try Again`)** button, and verify zero `/api/*`, `/auth/*`, `/admin/*`, `/checkout/*`, `/storage/*`, or `/media/*` responses are cached.

### Tests for User Story 4

- [X] T016 [P] [US4] Add invariant tests in `frontend/src/tests/InstallablePwaInvariants.test.ts` verifying `public/sw.js` `NetworkOnly` bypass on `/api/`, `/sanctum/`, `/auth/`, `/admin/`, `/checkout/`, `/storage/`, and `/media/`, pre-caching of `/offline.html` in `knzin-shell-v1`, and bilingual RTL/LTR markup in `public/offline.html` (`/test-guard`, `/next-server-action-guard`)

### Implementation for User Story 4

- [X] T017 [P] [US4] Create `frontend/public/offline.html` providing a self-contained, bilingual (AR/EN), RTL-first offline recovery screen styled with KNZiN's 60-30-10 tokens (`#000000`, `#0a0d14`, `#1877f2`), CSS Logical Properties, and a 1-tap **"إعادة المحاولة" (`Try Again`)** button (`window.location.reload()`) (`/impeccable`, `/muaz-skill`, `/taste-design`, `/rtl-logical-guard`)

**Checkpoint**: All 4 user stories (`US1`–`US4`) are independently functional and verified.

---

## Phase 7: Polish & Cross-Cutting Quality Gates (`/impeccable`, `/muaz-skill`, `/taste-design`, `/feature-febe`, `/rtl-logical-guard`, `/test-guard`)

**Purpose**: Execute final static analysis, design-lock linting, and full Node + PHP test suite verification across all 29 files.

- [X] T018 [P] Run `/impeccable` mechanical detector (`.agents/skills/impeccable/scripts/impeccable.cmd detect --json`), `/muaz-skill` anti-slop check (`python D:\Skills\.agents\skills\muaz-skill\scripts\anti_slop.py`), and `/rtl-logical-guard` checks across `PwaProvider.tsx`, `InstallPwaModal.tsx`, `LessonAudioPdfStage.tsx`, `LessonPdfStage.tsx`, `ReferralLinkCard.tsx`, `EnrolledCourseCard.tsx`, `CourseDetailClientView.tsx`, `admin/landing/affiliate-portal/page.tsx`, and `public/offline.html` to verify `0` physical directional CSS classes and `0` badge/tint violations (`/impeccable`, `/muaz-skill`, `/taste-design`, `/feature-febe`, `/rtl-logical-guard`)
- [X] T019 Run `npm --prefix frontend exec tsc -- --noEmit` and `npm --prefix frontend test` (`node --import tsx --test src/tests/*.test.ts`) to confirm `0` TypeScript errors and `100%` passing test suites (`/test-guard`, `/clean-code-guard`, `/ponytail-review`)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — `T001` and `T002` run in parallel immediately.
- **Foundational (Phase 2)**: Depends on Phase 1 — `T003`, `T004`, `T005` run in parallel, followed by `T006` (`PwaProvider.tsx`).
- **User Story 1 (Phase 3 - P1 MVP)**: Depends on Phase 2 (`T007`, `T008`, `T009`).
- **User Story 2 (Phase 4 - P2)**: Depends on Phase 2 (`T010`, `T011` in parallel $\rightarrow$ `T012`).
- **User Story 3 (Phase 5 - P3)**: Depends on Phase 2 (`T013` $\rightarrow$ `T014` $\rightarrow$ `T015`).
- **User Story 4 (Phase 6 - P4)**: Depends on Phase 2 (`T016`, `T017` in parallel).
- **Polish (Phase 7)**: Depends on Phases 3–6 (`T018` $\rightarrow$ `T019`).

### Parallel Opportunities

- **Phase 1**: `T001` (`frontend/.agy/mcp.json` & `frontend/components.json`) and `T002` (`frontend/public/icons/*.png`) touch completely independent files.
- **Phase 2**: `T003` (`manifest.ts`), `T004` (`messages/ar.json` & `en.json`), and `T005` (`public/sw.js`) can be authored in parallel before `T006` (`PwaProvider.tsx`).
- **Phases 3–6**: Once `T006` is complete, `US1` (`T008`, `T009`), `US2` (`T011`, `T012`), `US3` (`T014`, `T015`), and `US4` (`T017`) can proceed in priority order or in parallel.

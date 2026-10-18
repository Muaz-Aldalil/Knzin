# Implementation Plan: Installable PWA, Embedded Anti-Piracy Player & Pre-Written Referral Share

**Branch**: `020-installable-pwa` | **Date**: 2026-10-17 | **Spec**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/020-installable-pwa/spec.md)
**Input**: Feature specification from `/specs/020-installable-pwa/spec.md` and 6 Pre-Coding Pillar documents in `/docs/precode/020-installable-pwa/`

## Summary

Deliver an installable Progressive Web Application (PWA) and Standalone Mobile App mode (`display: "standalone"`) for KNZiN (`كَنزين`) on Next.js 16 (App Router) + React 19 + Tailwind CSS v4 + `shadcn/ui` (`new-york`, `rtl: true`, `vaul` `Drawer` / `ResponsiveModal`, `Sonner`), combined with:
1. **In-Platform Embedded Audio & PDF Viewer Only (Zero Download)**: Removes all `<a download>` buttons from `LessonAudioPdfStage.tsx` and `LessonPdfStage.tsx`, renders PDFs inline inside an embedded `#toolbar=0&navpanes=0` iframe (`Content-Disposition: inline`), enforces `<audio controlsList="nodownload noplaybackrate" onContextMenu={preventDefault}>`, and fixes paid-part (`part_number >= 2`) `audio_url` / `pdf_url` resolution via `useLessonPlayback.ts` and `LessonPlayerClientView.tsx`.
2. **Admin-Adjustable Pre-Written `40%` Referral Share Template**: Adds `share_message_template_ar` and `share_message_template_en` to `LandingCmsService.php`, `types/cms.ts`, and `/admin/landing/affiliate-portal/page.tsx`, and wires `buildReferralShareMessage()` (`frontend/src/lib/referral-share.ts`) across `ReferralLinkCard.tsx`, `EnrolledCourseCard.tsx` (`كورساتي`), `CourseDetailClientView.tsx`, and `LessonAudioPdfStage.tsx` so learners and promoters always share a ready-made persuasive pitch with `[رابط_الإحالة_هنا]` replaced by their live referral link.

## Technical Context

**Language/Version**: TypeScript 5.x, Node.js >= 20.9.0, React 19.2.8, Next.js 16.3.6 (App Router), PHP 8.3 / Laravel 11
**Primary Dependencies**: `shadcn/ui` (`new-york`, `rtl: true`), `vaul` (`^1.1.2` via `ResponsiveModal`), `@radix-ui/react-dialog`, `sonner` (`^2.0.8`), `input-otp` (`^1.5.0`), `lucide-react` (`^1.48.0`), `next-intl` (`^4.14.7`), `tailwindcss` (`^4`)
**Storage**: Browser `CacheStorage` (`knzin-shell-v1` for static shell only) + `localStorage` (`knzin_pwa_prompt_dismissed_v1`, `knzin_pwa_installed_v1`). Server-authoritative MySQL 8 tables (`courses`, `course_parts`, `course_entitlements`, `platform_settings`, `orders`, `tickets`) require zero SQL migrations.
**Testing**: Node native TypeScript test runner (`node --import tsx --test src/tests/*.test.ts`) governed by `/test-guard` (`frontend/src/tests/InstallablePwaInvariants.test.ts`)
**Target Platform**: Android Chrome/Edge (`beforeinstallprompt`), iOS/iPadOS 16.4+ Safari (`Add to Home Screen` standalone web app), and Desktop Chromium
**Project Type**: Full-stack web application (`frontend/` Next.js 16 App Router + `backend/` Laravel 11 API)
**Performance Goals**: Repeat standalone shell boot `< 0.8s`; `INP <= 150ms`; `CLS <= 0.05` (`0.00` layout shift from install prompts); client bundle overhead `< 4.5 kB` gzipped
**Constraints**: Zero caching of `/api/*`, `/sanctum/*`, `/auth/*`, `/admin/*`, `/checkout/*`, `/storage/*`, or `/media/*`; zero `<a download>` buttons on course PDFs or audio; strict `MASTER.md` Visual Laws (`NO-TEXT-BADGES`, `NO-BADGE-ICONS`, `NO-MONOCHROME-TINT-SOUP`); 60-30-10 AMOLED (`#000000`) & Facebook-Blue (`#1877f2`) / Gold (`#f5b301`) token hierarchy; 100% CSS Logical Properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`)
**Scale/Scope**: `12 CREATE + 17 MODIFY + 0 DELETE = 29 TOTAL` files (`27` in `frontend/`, `2` in `backend/`)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Constitutional Rule (`AGENTS.md`, `GEMINI.md`, `MASTER.md`) | Status | Evidence / Enforcement |
| :--- | :--- | :--- |
| **Rule 3: Repository Reality Comes First** | PASS | Verified `frontend/package.json`, `frontend/src/components/ui/responsive-modal.tsx`, `useLessonPlayback.ts`, `LessonPlayerClientView.tsx`, `LessonAudioPdfStage.tsx`, `LessonPdfStage.tsx`, `LandingCmsService.php`, and `/admin/landing/affiliate-portal/page.tsx`. |
| **Rule 11 & 12: Source-of-Truth & Financial Integrity** | PASS | Laravel 11 + MySQL 8 remains 100% authoritative for orders, entitlements (`CourseEntitlement::scopeEffective`), affiliate balances, CMS settings (`platform_settings`), and live draws. `public/sw.js` enforces `NetworkOnly` on `/api/`, `/sanctum/`, `/auth/`, `/admin/`, `/checkout/`, `/storage/`, and `/media/`. |
| **Rule 13: Content Protection (Zero Download) & Anti-Piracy** | PASS | Removes all `<a download>` buttons from `LessonAudioPdfStage.tsx` and `LessonPdfStage.tsx`, enforces `#toolbar=0&navpanes=0` + `Content-Disposition: inline` on PDFs and `controlsList="nodownload"` on `<audio>`, and gates paid parts (`part >= 2`) via `playback-auth`. |
| **Constitutional Visual Laws (`MASTER.md` §2.5)** | PASS | Enforces `NO-TEXT-BADGES` (borderless inline status labels), `NO-BADGE-ICONS`, and `NO-MONOCHROME-TINT-SOUP` across all PWA, Lesson Player, Referral Share, and Admin CMS surfaces. |
| **Bilingual AR/EN & RTL Logical Isolation (`GEMINI.md` Rule 4)** | PASS | Zero English leakage on `/ar`, zero Arabic leakage on `/en`, and zero physical directional classes (`ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right`). |

## Master Skills, Shadcn Ecosystem & Guard Orchestration Matrix

| Skill / Guard Category | Bound Skills | Authoritative Paths & References | Role in `020-installable-pwa` |
| :--- | :--- | :--- | :--- |
| **Core Priority #1: UI Craft, Responsiveness & Anti-Slop** | `/impeccable` (UI), `/muaz-skill` (Responsiveness), `/taste-design`, `/feature-febe` | [`.agents/skills/impeccable/SKILL.md`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md)<br>[`.agents/skills/muaz-skill/SKILL.md`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/muaz-skill/SKILL.md)<br>[`C:\Users\HP\.gemini\config\skills\taste-design\SKILL.md`](file:///C:/Users/HP/.gemini/config/skills/taste-design/SKILL.md)<br>[`C:\Users\HP\.gemini\config\skills\feature-febe\SKILL.md`](file:///C:/Users/HP/.gemini/config/skills/feature-febe/SKILL.md) | Enforces 60-30-10 tokens (`#000000`, `#0a0d14`, `#1877f2`, `#f5b301`), `MASTER.md` Laws 1, 2 & 6, `viewport-fit=cover` safe-area insets, `min-h-11` (`>= 44px`) touch targets, the **Compact Sticky Audio Bar (`sticky top-16 z-20`) + Full-Viewport Embedded PDF Stage (`min-h-[65dvh] sm:min-h-[680px]`) + Inline 1-Row `"شارك الكورس واكسب 40%"` Strip** on `/[locale]/courses/[slug]/learn`, and the `/feature-febe` Admin CMS form in `/[locale]/admin/landing/affiliate-portal`. |
| **Core Priority #2: `/shadcn-ui` & MCP Registry Toolkit** | `/shadcn-ui`, `/nextjs-fullstack` | [`C:\Users\HP\.gemini\config\skills\shadcn-ui\SKILL.md`](file:///C:/Users/HP/.gemini/config/skills/shadcn-ui/SKILL.md) | Configures `frontend/.agy/mcp.json` and `@acme` registry in `frontend/components.json`. Reuses `ResponsiveModal` (`vaul` `Drawer` on mobile `< 768px`, `Dialog` on desktop `>= 768px`), `Sonner`, and `InputOTP`. |
| **Core Priority #3: `/test-guard` & `/testing-qa`** | `/test-guard`, `/testing-qa` | [`.agents/skills/test-guard/SKILL.md`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/test-guard/SKILL.md)<br>[`.agents/skills/testing-qa/SKILL.md`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/testing-qa/SKILL.md) | Authors `frontend/src/tests/InstallablePwaInvariants.test.ts` verifying manifest contract, `sw.js` `NetworkOnly` API/media guard, zero `<a download>` buttons in lesson stages, paid-part `playback-auth` media propagation, and `[رابط_الإحالة_هنا]` referral template substitution. |
| **Backend, CMS & Media Protection** | `/backend-api`, `/backend-http`, `/backend-identity`, `/laravel-mastery` | [`.agents/skills/backend-api/SKILL.md`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-api/SKILL.md)<br>[`.agents/skills/laravel-mastery/SKILL.md`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/laravel-mastery/SKILL.md) | Adds `share_message_template_ar` / `share_message_template_en` to `LandingCmsService.php`, switches `/api/v1/media/download/...` to `Content-Disposition: inline`, and preserves `MediaProtectionService::generatePlaybackToken()` authority. |
| **Security & Review Guards** | `/next-server-action-guard`, `/pest-security-guard`, `/rtl-logical-guard`, `/clean-code-guard`, `/ponytail-review` | [`.agents/skills/rtl-logical-guard/SKILL.md`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)<br>[`.agents/skills/ponytail-review/SKILL.md`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/ponytail-review/SKILL.md) | Enforces `NetworkOnly` API/media isolation, `isUnlocked === true` media gating, 100% CSS Logical Properties, and zero Workbox bloat. |

## Project Structure

### Documentation (this feature)

```text
docs/precode/020-installable-pwa/
├── 01-PRD.md
├── 02-TRD.md
├── 03-APP_FLOW.md
├── 04-DESIGN_BRIEF.md
├── 05-BACKEND_SCHEMA.md
└── 06-IMPLEMENTATION_PLAN.md

specs/020-installable-pwa/
├── SPECKIT_MASTER_PROMPT.md
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklist.md
├── tasks.md
├── analysis.md
├── checklists/
│   └── requirements.md
└── contracts/
    └── pwa-contracts.md
```

### Source Code (`12 CREATE + 17 MODIFY + 0 DELETE = 29 TOTAL`)

```text
backend/
├── app/
│   └── Services/
│       └── LandingCmsService.php                                  [MODIFY]
└── routes/
    └── api.php                                                    [MODIFY]

frontend/
├── .agy/
│   └── mcp.json                                                   [CREATE]
├── components.json                                                [MODIFY]
├── public/
│   ├── offline.html                                               [CREATE]
│   ├── sw.js                                                      [CREATE]
│   └── icons/
│       ├── icon-192x192.png                                       [CREATE]
│       ├── icon-512x512.png                                       [CREATE]
│       ├── icon-maskable-512x512.png                              [CREATE]
│       └── apple-touch-icon.png                                   [CREATE]
└── src/
    ├── app/
    │   ├── manifest.ts                                            [CREATE]
    │   └── [locale]/
    │       ├── layout.tsx                                         [MODIFY]
    │       ├── profile/
    │       │   └── page.tsx                                       [MODIFY]
    │       └── admin/
    │           └── landing/
    │               └── affiliate-portal/
    │                   └── page.tsx                               [MODIFY]
    ├── components/
    │   ├── affiliate/
    │   │   └── ReferralLinkCard.tsx                               [MODIFY]
    │   ├── course/
    │   │   └── CourseDetailClientView.tsx                         [MODIFY]
    │   ├── dashboard/
    │   │   └── EnrolledCourseCard.tsx                             [MODIFY]
    │   ├── layout/
    │   │   └── MobileNavSheet.tsx                                 [MODIFY]
    │   ├── lesson/
    │   │   ├── LessonPlayerClientView.tsx                         [MODIFY]
    │   │   ├── LessonAudioPdfStage.tsx                            [MODIFY]
    │   │   └── LessonPdfStage.tsx                                 [MODIFY]
    │   └── pwa/
    │       ├── PwaProvider.tsx                                    [CREATE]
    │       └── InstallPwaModal.tsx                                [CREATE]
    ├── hooks/
    │   └── useLessonPlayback.ts                                   [MODIFY]
    ├── lib/
    │   └── referral-share.ts                                      [CREATE]
    ├── messages/
    │   ├── ar.json                                                [MODIFY]
    │   └── en.json                                                [MODIFY]
    ├── types/
    │   └── cms.ts                                                 [MODIFY]
    └── tests/
        └── InstallablePwaInvariants.test.ts                       [CREATE]
```

**Structure Decision**: `27` files reside in the existing `frontend/` Next.js 16 workspace and `2` files in `backend/` (`LandingCmsService.php` for the Admin-adjustable `affiliate_portal` referral share template defaults and `routes/api.php` for `Content-Disposition: inline` PDF streaming).

## Complexity Tracking

No constitutional violations exist. Zero extra repositories, third-party Service Worker compilers, or database schema migrations are introduced.

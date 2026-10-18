# Specification & Engineering Quality Checklist: Installable PWA (`020-installable-pwa`)

**Purpose**: Validate specification completeness, Shadcn MCP/registry integration, `/impeccable` UI/RTL standards, Service Worker security boundaries, embedded zero-download player, Admin-editable pre-written referral share template, and `/test-guard` verification requirements before implementation.
**Created**: 2026-10-16 | **Updated**: 2026-10-17
**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/020-installable-pwa/spec.md) | [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/020-installable-pwa/plan.md)

## Shadcn UI, MCP & Design System Requirements (`/shadcn-ui` & `/impeccable`)

- [x] CHK001 Are the owner's locked Shadcn MCP command (`pnpm dlx shadcn@latest mcp init --client agy` $\rightarrow$ `frontend/.agy/mcp.json`) and `@acme` registry (`"registries": { "@acme": "https://acme.com/r/{name}.json" }` in `frontend/components.json`) explicitly specified? [Master Prompt §1.2, Contracts §4]
- [x] CHK002 Are all 5 locked Shadcn reference sources (`https://ui.shadcn.com/`, `https://shadcnspace.com/components`, `https://github.com/shadcn-ui/ui.git`, `https://github.com/shadcnstudio`, `https://www.shadcn.io/awesome/components`) documented and bound to `ResponsiveModal` (`vaul` `Drawer` / `Dialog`), `Sonner`, and `InputOTP`? [Master Prompt §1.2, Research §4]
- [x] CHK003 Does the visual specification enforce KNZiN's 60-30-10 AMOLED (`#000000` / `#f8fafc`), Surface (`#0a0d14` / `#ffffff`), and Primary Blue (`#1877f2`) + Gold (`#f5b301`) token hierarchy along with `MASTER.md` Laws 1 & 2 (`NO-TEXT-BADGES`, `NO-BADGE-ICONS`, `NO-MONOCHROME-TINT-SOUP`)? [Design Brief §1–2, Plan Matrix]
- [x] CHK004 Are CSS Logical Properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`) and safe-area viewport rules (`viewportFit: "cover"`, `env(safe-area-inset-*)`, `min-h-11` touch targets) mandated across all PWA, Lesson Player, and Referral Share surfaces? [Spec FR-002, SC-006, Design Brief §4–5]

## Manifest, Install Lifecycle & Standalone Mode (`US1` & `US2`)

- [x] CHK005 Does `/manifest.webmanifest` (`frontend/src/app/manifest.ts`) define `id: "/ar"`, `name: "كَنزين | KNZiN"`, `short_name: "كَنزين"`, `start_url: "/ar?source=pwa"`, `scope: "/"`, `display: "standalone"`, `dir: "rtl"`, `lang: "ar"`, `orientation: "portrait"`, `background_color: "#000000"`, `theme_color: "#1877f2"`, and all required icons (`192x192`, `512x512`, `maskable 512x512`, plus `180x180` Apple touch icon)? [Spec FR-001, Contracts §1]
- [x] CHK006 Are both installation paths specified—native 1-tap `BeforeInstallPromptEvent` on Chromium/Android (`US1`) and the swipeable 2-step guided Vaul bottom-sheet drawer (`1. مشاركة -> 2. إضافة إلى الشاشة الرئيسية`) via `InstallPwaModal.tsx` (`ResponsiveModal`) on iOS Safari (`US2`)? [Spec FR-003, US1, US2]
- [x] CHK007 Is the 7-day dismissal cooldown (`knzin_pwa_prompt_dismissed_v1`) paired with persistent manual install triggers in `/[locale]/profile` and `MobileNavSheet.tsx` whenever `isStandalone === false`? [Spec FR-004, Data Model §5]

## Embedded Zero-Download Player, Pre-Written Referral Share & Security Boundaries (`US3` & `US4`)

- [x] CHK008 Does `public/sw.js` strictly enforce `NetworkOnly` (zero Service Worker caching) for all non-`GET` requests and any URL matching `/api/`, `/sanctum/`, `/auth/`, `/admin/`, `/checkout/`, `/storage/`, or `/media/`? [Spec FR-008, Contracts §2.2]
- [x] CHK009 Do `LessonAudioPdfStage.tsx`, `LessonPdfStage.tsx`, `useLessonPlayback.ts`, and `LessonPlayerClientView.tsx` remove all `<a download>` buttons, embed PDFs inline with `#toolbar=0&navpanes=0` (`Content-Disposition: inline`), enforce `<audio controlsList="nodownload">`, and resolve `authData.audio_url` / `authData.pdf_url` for paid parts (`part >= 2`)? [Spec FR-005, Research §2, Tasks T014]
- [x] CHK010 Is the pre-written persuasive `40%` referral share template (`share_message_template_ar` / `share_message_template_en` with `[رابط_الإحالة_هنا]` placeholder and automatic append fallback) editable in `/admin/landing/affiliate-portal` and wired across `ReferralLinkCard.tsx`, `EnrolledCourseCard.tsx` (`كورساتي`), `CourseDetailClientView.tsx`, and `LessonAudioPdfStage.tsx`? [Spec FR-006, Research §3, Tasks T015]
- [x] CHK011 Is the self-contained bilingual offline recovery screen (`frontend/public/offline.html`) pre-cached in `knzin-shell-v1` and paired with real-time `Sonner` network status notifications (`offline` / `online`)? [Spec FR-007, US4]

## Verification & Testing Gate (`/test-guard` & `/testing-qa`)

- [x] CHK012 Are automated invariant tests (`frontend/src/tests/InstallablePwaInvariants.test.ts` via `node --import tsx --test src/tests/*.test.ts`), `tsc --noEmit`, and `taste-skill/scripts/lint.mjs` explicitly mapped in `tasks.md`? [Plan Matrix, Tasks Phase 3–7]

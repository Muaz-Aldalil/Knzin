# Implementation Plan: UI Cleanup, Navigation Fixes, Homepage Reorganization & Footer Redesign

**Branch**: `021-ui-navigation-and-landing-cleanup` | **Date**: 2026-10-18 | **Spec**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/021-ui-navigation-and-landing-cleanup/spec.md)
**Input**: Feature specification from `/specs/021-ui-navigation-and-landing-cleanup/spec.md` and 6 Pre-Coding Pillar documents in `/docs/precode/021-ui-navigation-and-landing-cleanup/`

## Summary

Implement Requirements 1, 2, 3, 4, 5, 6, 7, and 9 from the locked Ambiguity & Edge-Case Audit:
1. Fix the global `[data-state="closed"] { pointer-events: none; }` CSS rule in `frontend/src/app/globals.css` so closed Radix triggers (`DropdownMenuTrigger`, `AccordionItem`, `AccordionTrigger`, `DialogTrigger`, `SheetTrigger`, `DrawerTrigger`) are interactive across guests, learners, and admins.
2. Replace the unauthenticated visitor `زائر` (`Guest`) dropdown in `HeaderHUD.tsx` with the Sign-In CTA (`/auth/login`) and a compact Preferences trigger (`Theme`, `Language`, `How It Works`), while preserving the authenticated role-aware account dropdown.
3. Remove the Hero bottom promotional bar, `<TheHookSection />`, the lower 3-card draw row (`HeroGrandPrizeCountdown.tsx`), and the lower Ticket Ladder + 2 promo cards (`CatalogClientView.tsx`), ordering the homepage strictly as `1. Hero` $\rightarrow$ `2. Main prize/draw card` $\rightarrow$ `3. Courses/catalog` (with `<ResumeHeroCard />` at the start of Courses for signed-in learners) $\rightarrow$ `<FaqAccordion />`.
4. Redesign `Footer.tsx` by removing the `ابدأ الآن` (`Start Now`) column and brief KNZiN description paragraph and ordering retained content as `1. KNZiN section` $\rightarrow$ `2. Social media links` $\rightarrow$ `3. Copyright notice` $\rightarrow$ `4. Company name`.
5. Fix mobile bottom-nav notification button touch handling (`z-[45]`, `touch-manipulation`, `pointer-events-none` on inner icon/badge spans) and position `CourseProgressBar.tsx` at `bottom-[calc(4rem+env(safe-area-inset-bottom))] lg:bottom-0 z-30` on `/[locale]/courses/[slug]`.

## Technical Context

**Language/Version**: TypeScript 5.x, Node.js >= 20.9.0, React 19.2.8, Next.js 16.3.6 (App Router)
**Primary Dependencies**: `shadcn/ui` (`new-york`, `rtl: true`), `@radix-ui/react-dropdown-menu`, `@radix-ui/react-dialog`, `@radix-ui/react-accordion`, `lucide-react`, `next-intl`, `tailwindcss` (`^4`)
**Storage**: Zero database schema changes (`0` migrations). Consumes existing `/api/v1/landing`, `/api/v1/courses`, `/api/v1/draws`, `/api/v1/notifications`.
**Testing**: Node native TypeScript test runner (`node --import tsx --test src/tests/*.test.ts`) governed by `/test-guard`
**Target Platform**: Mobile (`< 768px`), Tablet (`768px–1023px`), and Desktop (`>= 1024px`) browsers + Standalone PWA
**Project Type**: Full-stack web application (`frontend/` Next.js 16 App Router)
**Performance Goals**: `INP <= 100ms` on dropdown and notification triggers; `CLS <= 0.02`
**Constraints**: Preserve `TheHookSection.tsx` file on disk for existing isolated tests; preserve immersive `/learn` chrome hiding in `SiteFrame.tsx`; enforce 100% CSS Logical Properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`)
**Scale/Scope**: `1 CREATE + 11 MODIFY + 0 DELETE = 12 TOTAL` files in `frontend/`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Constitutional Rule (`AGENTS.md`, `GEMINI.md`, `MASTER.md`) | Status | Evidence / Enforcement |
| :--- | :--- | :--- |
| **Rule 3: Repository Reality Comes First** | PASS | Root causes traced directly to `globals.css:476-478`, `HeaderHUD.tsx:314-750`, `CatalogClientView.tsx:159-360`, `HeroGrandPrizeCountdown.tsx:200-240`, `Footer.tsx:269-473`, and `CourseProgressBar.tsx:58`. |
| **Rule 9: Never Hide Product Decisions Inside Technical Implementation** | PASS | All 8 requirements in this feature follow the Owner's explicit locked choices (`Option A` across Reqs 1, 3, 4, 5, 6, 9). |
| **Constitutional Visual Laws (`MASTER.md` §2.5)** | PASS | Enforces 60-30-10 AMOLED (`#000000`) & Facebook-Blue (`#1877f2`) tokens, `NO-TEXT-BADGES`, and `DigAge Solutions` attribution styling (`#00bcd4` + `#e91e63`). |
| **Bilingual AR/EN & RTL Logical Isolation (`GEMINI.md` Rule 4)** | PASS | Zero cross-locale text leakage and 100% CSS Logical Properties across all modified components. |

## Project Structure

### Documentation (this feature)

```text
docs/precode/021-ui-navigation-and-landing-cleanup/
├── 01-PRD.md
├── 02-TRD.md
├── 03-APP_FLOW.md
├── 04-DESIGN_BRIEF.md
├── 05-BACKEND_SCHEMA.md
└── 06-IMPLEMENTATION_PLAN.md

specs/021-ui-navigation-and-landing-cleanup/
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
    └── ui-navigation-contracts.md
```

### Source Code (`1 CREATE + 11 MODIFY + 0 DELETE = 12 TOTAL`)

```text
frontend/
└── src/
    ├── app/
    │   └── globals.css                                                        [MODIFY]
    ├── components/
    │   ├── catalog/
    │   │   └── CatalogClientView.tsx                                          [MODIFY]
    │   ├── course/
    │   │   ├── CourseDetailClientView.tsx                                     [MODIFY]
    │   │   └── CourseProgressBar.tsx                                          [MODIFY]
    │   ├── draws/
    │   │   └── HeroGrandPrizeCountdown.tsx                                    [MODIFY]
    │   ├── layout/
    │   │   ├── HeaderHUD.tsx                                                  [MODIFY]
    │   │   └── Footer.tsx                                                     [MODIFY]
    │   └── notifications/
    │       └── NotificationDrawer.tsx                                         [MODIFY]
    └── tests/
        ├── MotionAndScrollSmoothnessInvariants.test.ts                        [MODIFY]
        ├── RoleAwareNavigation.test.ts                                        [MODIFY]
        ├── DrawTracksAndMarketingUiInvariants.test.ts                         [MODIFY]
        └── UiNavigationAndLandingCleanupInvariants.test.ts                    [CREATE]
```

**Structure Decision**: All 12 touched files reside in `frontend/src/` within existing layout, catalog, course, draw, notification, and test directories.

## Complexity Tracking

Zero constitutional violations, zero new dependencies, and zero database migrations.

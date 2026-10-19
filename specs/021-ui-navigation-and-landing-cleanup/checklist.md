# Specification & Engineering Quality Checklist: `021-ui-navigation-and-landing-cleanup`

**Purpose**: Validate specification completeness, Radix pointer-event invariants, homepage sequence cleanup, 4-part footer ordering, mobile notification reliability, and course detail sticky bar clearance.
**Created**: 2026-10-18 | **Updated**: 2026-10-18
**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/021-ui-navigation-and-landing-cleanup/spec.md) | [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/021-ui-navigation-and-landing-cleanup/plan.md)

## Navigation, Radix Triggers & Mobile Drawer (`Req 1`, `Req 2`, `Req 7`, `Req 9`)

- [x] CHK001 Does `globals.css` keep closed Radix triggers (`button[data-state="closed"]`, `[data-slot$="-trigger"][data-state="closed"]`, `[data-slot="accordion-item"][data-state="closed"]`) interactive while preserving `pointer-events: none` on closing modal/drawer overlays? [Spec FR-002, Contracts §1]
- [x] CHK002 Does `HeaderHUD.tsx` remove the unauthenticated `زائر` (`Guest`) badge and guest dropdown login block, replacing them with the Sign-In CTA and compact `preferences-menu-trigger` (`Theme`, `Language`, `How It Works`) while preserving `#user-menu-trigger` for learners and admins? [Spec FR-001, Data Model §1]
- [x] CHK003 Does `data-testid="mobile-bottom-nav-notifications"` in `HeaderHUD.tsx` enforce `z-[45]`, `touch-manipulation`, and `pointer-events-none` on inner icon/badge children so `NotificationDrawer` opens reliably on mobile? [Spec FR-007, Contracts §2]
- [x] CHK004 Does `CourseProgressBar.tsx` dock at `bottom-[calc(4rem+env(safe-area-inset-bottom))] lg:bottom-0 z-30` with `pb-40 lg:pb-28` in `CourseDetailClientView.tsx` while leaving `/courses/[slug]/learn` immersive mode untouched? [Spec FR-008, Data Model §4]

## Homepage Cleanup & Footer 4-Part Redesign (`Req 3`, `Req 4`, `Req 5`, `Req 6`)

- [x] CHK005 Is the entire Hero bottom promotional bar (3 bullets, `Visa / Mastercard` / `Apple Pay / Google Pay` / `USDT` payment methods list, and secondary scroll link) removed from `CatalogClientView.tsx` while keeping the primary Hero CTA? [Spec FR-003, Contracts §3]
- [x] CHK006 Are the lower 3-card draw row (`HeroGrandPrizeCountdown.tsx` lines 200–240) and the lower Ticket Ladder + 2 promo cards (`CatalogClientView.tsx` lines 214–360) removed while retaining the single main grand-prize/draw card below the Hero? [Spec FR-004, Data Model §2]
- [x] CHK007 Is `<TheHookSection />` removed from `CatalogClientView.tsx` (while keeping `TheHookSection.tsx` on disk), `<ResumeHeroCard />` placed at the start of Courses for signed-in learners, and the homepage ordered strictly as `1. Hero` $\rightarrow$ `2. Main prize/draw card` $\rightarrow$ `3. Courses/catalog` $\rightarrow$ `<FaqAccordion />`? [Spec FR-005, Contracts §3]
- [x] CHK008 Does `Footer.tsx` remove the `ابدأ الآن` (`Start Now`) column and brief KNZiN description paragraph and order retained sections strictly as `1. KNZiN section` $\rightarrow$ `2. Social media links` $\rightarrow$ `3. Copyright notice` $\rightarrow$ `4. Company name`? [Spec FR-006, Data Model §3]

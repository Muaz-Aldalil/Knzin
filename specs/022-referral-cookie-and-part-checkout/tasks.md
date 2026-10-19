# Tasks: 400-Day Referral Cookie Persistence, Individual Course-Part Purchases & Checkout Dialog Redesign (`022-referral-cookie-and-part-checkout`)

**Input**: Design documents from `/specs/022-referral-cookie-and-part-checkout/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/referral-checkout-contracts.md`, `quickstart.md`) and `/docs/precode/022-referral-cookie-and-part-checkout/` (`01-PRD.md` through `06-IMPLEMENTATION_PLAN.md`)
**Prerequisites**: `plan.md` (required), `spec.md` (required for user stories), `research.md`, `data-model.md`, `contracts/referral-checkout-contracts.md`

**Tests**: Included and mandatory per `/test-guard` and `/engineering-workflow`.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`[US1]`, `[US2]`, `[US3]`)
- Exact repo-relative file paths and bound skills are included in every task

---

## Phase 1: User Story 1 - 400-Day Referral Cookie Persistence, Middleware Alignment & Rolling Renewal (Priority: P1) 🎯 MVP

**Goal**: Align `referral-cookie.ts` and `middleware.ts` to the 400-day (`34,560,000`s) persistent cookie maximum, add rolling renewal + `localStorage` recovery in `SiteFrame.tsx`, and preserve last-click override (Req 8 Option A).

**Independent Test**: Verify `REFERRAL_COOKIE_MAX_AGE_SECONDS = 34560000` in `referral-cookie.ts` and `middleware.ts`, test `setReferralCookies`, `getReferralData`, `captureReferralFromUrl`, and `refreshReferralCookiePersistence`, and verify last-click override.

- [X] T001 [P] [US1] Update `frontend/src/lib/referral-cookie.ts` to set `REFERRAL_COOKIE_MAX_AGE_DAYS = 400` and `REFERRAL_COOKIE_MAX_AGE_SECONDS = 400 * 24 * 60 * 60` (`34,560,000` seconds), implement `refreshReferralCookiePersistence()`, update `captureReferralFromUrl()` and `getReferralData()`, and preserve `knzin_ref_backup` `localStorage` sync and last-click override in `setReferralCookies()` (**Skills**: `/nextjs-fullstack`, `/backend-identity`, `/clean-code-guard`)
- [X] T002 [P] [US1] Update `frontend/src/middleware.ts` (line 63) so the server-side `knzin_ref` cookie uses `maxAge: 400 * 24 * 60 * 60` (`34,560,000` seconds) (**Skills**: `/nextjs-fullstack`, `/backend-http`, `/clean-code-guard`)
- [X] T003 [US1] Update `frontend/src/components/layout/SiteFrame.tsx` so `captureReferralFromUrl()` / `refreshReferralCookiePersistence()` executes on route changes (`pathname`), overwriting `knzin_ref` when `?ref=` is in `window.location.search` and renewing the 400-day cookie on returning visits without `?ref=` (**Skills**: `/impeccable`, `/nextjs-fullstack`, `/clean-code-guard`)

---

## Phase 2: User Story 2 - Individual Course-Part Purchases from Syllabus Accordion & Locked-Lesson Paywall (Priority: P1)

**Goal**: Enable individual `$2.00` course-part purchases from both the course detail syllabus accordion (`CoursePartList.tsx`) and the locked-lesson paywall (`LessonPlayerClientView.tsx` $\rightarrow$ `/courses/${course.slug}?buyPart=${activePartNumber}` auto-opening `CheckoutBottomSheet` in `CourseDetailClientView.tsx`) (Req 10 Option A).

**Independent Test**: Verify `buy-part-btn-${part.part_number}` in `CoursePartList.tsx` calls `e.stopPropagation()` + `onBuyPart(part)` and verify `?buyPart=` in `CourseDetailClientView.tsx` opens `CheckoutBottomSheet` with `target="part"`.

- [X] T004 [P] [US2] Update `frontend/src/components/catalog/CoursePartList.tsx` so the individual part purchase button calls `e.stopPropagation()` before `onBuyPart(part)` and exposes `data-testid={`buy-part-btn-${part.part_number}`}` (**Skills**: `/impeccable`, `/muaz-skill`, `/shadcn-ui`, `/nextjs-fullstack`, `/rtl-logical-guard`)
- [X] T005 [US2] Update `frontend/src/components/lesson/LessonPlayerClientView.tsx` (lines 207–216) to link the locked-part purchase CTA (`شراء هذا الجزء فقط ($2)`) to `/courses/${course.slug}?buyPart=${activePartNumber}`, and update `frontend/src/components/course/CourseDetailClientView.tsx` to read `searchParams.get('buyPart')` and auto-open `CheckoutBottomSheet` for that locked part (**Skills**: `/impeccable`, `/muaz-skill`, `/shadcn-ui`, `/nextjs-fullstack`, `/rtl-logical-guard`)

---

## Phase 3: User Story 3 - Simplified 4-Element Checkout Dialog & Authenticated Email Auto-Fill (Priority: P1)

**Goal**: Redesign `CheckoutBottomSheet.tsx` to show only the strict 4-element sequence (`1. Summary & price` $\rightarrow$ `2. Payment method selection` $\rightarrow$ `3. Required acknowledgment checkbox` $\rightarrow$ `4. المتابعة للدفع`), remove displayed username/email fields and the demo-unlock button (`11.2A`), redirect unauthenticated visitors to `/auth/login?redirect=...` (`11.1A`), and auto-populate `email` from `$this->user('sanctum')?->email` in `CreateOrderRequest.php`.

**Independent Test**: Verify `CheckoutBottomSheet.tsx` renders only the 4 elements and run `OrderDualCurrencyTest.php` to verify authenticated order creation without client-supplied `email`.

- [X] T006 [P] [US3] Update `backend/app/Http/Requests/CreateOrderRequest.php` to add `prepareForValidation()` auto-populating `email` from `$this->user('sanctum')?->email` when `email` is omitted or empty (**Skills**: `/backend-api`, `/backend-http`, `/backend-identity`, `/backend-data`, `/database`, `/laravel-mastery`, `/pest-security-guard`)
- [X] T007 [US3] Update `frontend/src/components/checkout/CheckoutBottomSheet.tsx` to remove the displayed username/email fields and their container box, remove the secondary demo-unlock button (`11.2A`), enforce the strict 4-element sequence (`checkout-step-summary`, `checkout-step-payment-methods`, `checkout-step-acknowledgment`, `checkout-submit-button`), and redirect unauthenticated visitors to `/auth/login?redirect=...` (`11.1A`) (**Skills**: `/impeccable`, `/muaz-skill`, `/shadcn-ui`, `/nextjs-fullstack`, `/rtl-logical-guard`)
- [X] T008 [P] [US3] Add PHPUnit feature test coverage in `backend/tests/Feature/OrderDualCurrencyTest.php` verifying authenticated `bundle` and `part` order creation when `email` is omitted from the request payload and verifying `referral_attributions` DB persistence (**Skills**: `/test-guard`, `/testing-qa`, `/backend-data`, `/database`, `/pest-security-guard`)

---

## Phase 4: Polish & Automated Invariant Verification (`/test-guard`)

- [X] T009 [P] Create `frontend/src/tests/ReferralCookieAndPartCheckoutInvariants.test.ts` verifying Requirements 8, 10, and 11 (**Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`)
- [X] T010 Run `npm --prefix frontend exec tsc -- --noEmit`, `npm --prefix frontend test`, and `php backend/artisan test --filter=OrderDualCurrencyTest` to confirm `0` errors and `100%` passing tests (**Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`)


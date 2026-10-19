# 06 — Implementation Plan: 400-Day Referral Cookie Persistence, Individual Course-Part Purchases & Checkout Dialog Redesign (`022-referral-cookie-and-part-checkout`)

## 1. Execution Dependency Graph

```mermaid
flowchart LR
    P1["Phase 1: 400-Day Referral Cookie & Edge Middleware Alignment (Req 8)"] --> P2["Phase 2: Backend CreateOrderRequest Authenticated Email Auto-Fill (Req 11.1A)"]
    P2 --> P3["Phase 3: Syllabus Accordion & Locked-Lesson Paywall Part Purchase Triggers (Req 10)"]
    P3 --> P4["Phase 4: Simplified 4-Element CheckoutBottomSheet Redesign (Req 11)"]
    P4 --> P5["Phase 5: Frontend & Backend Automated Verification"]
```

---

## 2. Phased Task Battery (`10` Tasks — `1 CREATE + 9 MODIFY + 0 DELETE = 10 TOTAL` Files)

> **Skill Governance for `022-referral-cookie-and-part-checkout`**:
> - **Primary UI Skill**: `/impeccable`
> - **Supporting Frontend / UI / RTL Skills**: `/muaz-skill`, `/shadcn-ui`, `/nextjs-fullstack`, `/rtl-logical-guard`
> - **Backend / API / Auth Skills**: `/backend-api`, `/backend-http`, `/backend-identity`, `/laravel-mastery`, `/pest-security-guard`
> - **Database / Data Integrity Skills**: `/database`, `/backend-data`
> - **Quality & Test Guard Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`

### Phase 1: User Story 1 — 400-Day Referral Cookie Persistence & Rolling Renewal (Req 8, Option A)
- [X] **T001** (**Skills**: `/nextjs-fullstack`, `/backend-identity`, `/clean-code-guard`): Update `frontend/src/lib/referral-cookie.ts` to export `REFERRAL_COOKIE_MAX_AGE_DAYS = 400` and `REFERRAL_COOKIE_MAX_AGE_SECONDS = 400 * 24 * 60 * 60` (`34,560,000` seconds), implement `refreshReferralCookiePersistence()`, update `captureReferralFromUrl()` and `getReferralData()` for rolling 400-day renewal from cookie or `knzin_ref_backup` `localStorage`, and preserve last-click override in `setReferralCookies()`.
- [X] **T002** (**Skills**: `/nextjs-fullstack`, `/backend-http`, `/clean-code-guard`): Update `frontend/src/middleware.ts` (line 63) so the server-side `knzin_ref` cookie uses `maxAge: 400 * 24 * 60 * 60` (`34,560,000` seconds) instead of 30 days, matching `referral-cookie.ts`.
- [X] **T003** (**Skills**: `/impeccable`, `/nextjs-fullstack`, `/clean-code-guard`): Update `frontend/src/components/layout/SiteFrame.tsx` so `captureReferralFromUrl()` / `refreshReferralCookiePersistence()` runs on route transitions (`pathname`) without requiring `useSearchParams()`, overwriting `knzin_ref` when `?ref=` is present in `window.location.search` and renewing the 400-day cookie + `knzin_ref_backup` fallback on returning visits.

### Phase 2: User Story 2 — Individual Course-Part Purchase Entry Points (Req 10, Option A)
- [X] **T004** (**Skills**: `/impeccable` *(primary UI)*, `/muaz-skill`, `/shadcn-ui`, `/nextjs-fullstack`, `/rtl-logical-guard`): Update `frontend/src/components/catalog/CoursePartList.tsx` to ensure the individual part purchase button (`شراء الجزء`) calls `e.stopPropagation()` before invoking `onBuyPart(part)` and carries `data-testid={`buy-part-btn-${part.part_number}`}`.
- [X] **T005** (**Skills**: `/impeccable` *(primary UI)*, `/muaz-skill`, `/shadcn-ui`, `/nextjs-fullstack`, `/rtl-logical-guard`): Update `frontend/src/components/lesson/LessonPlayerClientView.tsx` (lines 207–216) and `frontend/src/components/course/CourseDetailClientView.tsx`:
  - In `LessonPlayerClientView.tsx`: change the locked-part purchase CTA (`شراء هذا الجزء فقط ($2)`) href to `/courses/${course.slug}?buyPart=${activePartNumber}`.
  - In `CourseDetailClientView.tsx`: inspect `searchParams.get('buyPart')` on mount; when it matches a locked part (`part_number >= 2`), open `CheckoutBottomSheet` directly for that part (`checkoutTarget = 'part'`, `selectedPart = matchedPart`).

### Phase 3: User Story 3 — Simplified 4-Element Checkout Dialog & Authenticated Email Auto-Fill (Req 11, Options 11.1A & 11.2A)
- [X] **T006** (**Skills**: `/backend-api`, `/backend-http`, `/backend-identity`, `/backend-data`, `/database`, `/laravel-mastery`, `/pest-security-guard`): Update `backend/app/Http/Requests/CreateOrderRequest.php` to add `protected function prepareForValidation(): void` that auto-populates `email` from `$this->user('sanctum')?->email` whenever `email` is omitted or empty in the incoming request payload.
- [X] **T007** (**Skills**: `/impeccable` *(primary UI)*, `/muaz-skill`, `/shadcn-ui`, `/nextjs-fullstack`, `/rtl-logical-guard`): Update `frontend/src/components/checkout/CheckoutBottomSheet.tsx` to:
  - Remove the displayed username and email fields and their container box (`lines 252–297`).
  - Remove the secondary demo-unlock button (`lines 393–411` — Option `11.2A`).
  - Render only the strict 4-element sequence inside `ResponsiveModal` on mobile and desktop:
    1. Course or part summary and price (`data-testid="checkout-step-summary"`)
    2. Payment method selection (`data-testid="checkout-step-payment-methods"`)
    3. Required acknowledgment checkbox (`data-testid="checkout-step-acknowledgment"`)
    4. One primary action: **`المتابعة للدفع`** (`data-testid="checkout-submit-button"`)
  - Redirect unauthenticated visitors to `/auth/login?redirect=...` preserving the target course or `?buyPart=` URL (Option `11.1A`).
- [X] **T008** (**Skills**: `/test-guard`, `/testing-qa`, `/backend-data`, `/database`, `/pest-security-guard`): Add PHPUnit feature test coverage in `backend/tests/Feature/OrderDualCurrencyTest.php` verifying that an authenticated `POST /api/v1/checkout/orders` request for both `bundle` and `part` succeeds when `email` is omitted from the request body (auto-filled from the authenticated user) and preserves `referral_attributions`.

### Phase 4: Automated Invariant Tests & Verification (`/test-guard`)
- [X] **T009** (**Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`): Create `frontend/src/tests/ReferralCookieAndPartCheckoutInvariants.test.ts` verifying Requirements 8, 10, and 11 (400-day TTL in `referral-cookie.ts` and `middleware.ts`, rolling renewal, syllabus & paywall `?buyPart=` wiring, and the 4-element `CheckoutBottomSheet.tsx` structure with zero username/email fields and zero demo-unlock button).
- [X] **T010** (**Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`): Run `npm --prefix frontend exec tsc -- --noEmit`, `npm --prefix frontend test`, and `php backend/artisan test --filter=OrderDualCurrencyTest` to confirm `0` errors and `100%` passing tests.

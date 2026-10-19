# Feature Specification: 400-Day Referral Cookie Persistence, Individual Course-Part Purchases & Checkout Dialog Redesign

**Feature Branch**: `022-referral-cookie-and-part-checkout`

**Created**: 2026-10-18 | **Updated**: 2026-10-18

**Status**: Approved for Implementation (Locked Requirements 8, 10, and 11)

**Input**: Locked Ambiguity & Edge-Case Audit decisions for Requirement 8 (Option A), Requirement 10 (Option A), and Requirement 11 (Options 11.1A & 11.2A).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 400-Day Referral Cookie Persistence, Middleware Alignment & Rolling Renewal (Priority: P1)

A visitor arriving on any KNZiN page via a valid `?ref=CODE` link has their referral attribution stored in both the HTTP cookie (`knzin_ref`) and `localStorage` (`knzin_ref_backup`) with the browser-maximum **400-day** (`34,560,000` seconds) lifetime across both Next.js middleware and client helpers, automatically renewed on return visits, updated on new valid `?ref=` visits (last-click override), and permanently recorded in the backend database upon registration or checkout.

**Why this priority**: Previously `middleware.ts` set a 30-day cookie while `referral-cookie.ts` set a 90-day cookie without rolling renewal on return visits.

**Independent Test**: Visit any page with `?ref=PROMO40`, verify both `middleware.ts` and `referral-cookie.ts` apply `Max-Age=34560000` (400 days), verify `refreshReferralCookiePersistence()` restores/renews the cookie on return visits, and verify a new `?ref=NEWCODE` updates both stores.

**Acceptance Scenarios**:

1. **Given** a visitor arriving with `?ref=PROMO40`, **When** middleware and `SiteFrame.tsx` process the visit, **Then** `knzin_ref` is set with `Max-Age=34560000` (400 days) and mirrored in `knzin_ref_backup`.
2. **Given** a returning visitor whose `knzin_ref` cookie was cleared while `knzin_ref_backup` remains in `localStorage`, **When** `SiteFrame.tsx` mounts without `?ref=` in the URL, **Then** `refreshReferralCookiePersistence()` restores the `knzin_ref` cookie with a fresh 400-day expiry.

---

### User Story 2 - Individual Course-Part Purchases from Syllabus Accordion & Locked-Lesson Paywall (Priority: P1)

A learner can purchase any individual `$2.00` locked course part (`Part 2`–`Part 6`) either by expanding its syllabus accordion row on `/[locale]/courses/[slug]` and clicking `شراء الجزء`, or by clicking `شراء هذا الجزء فقط ($2)` on the locked-lesson paywall inside `/[locale]/courses/[slug]/learn?part=N` (which deep-links via `?buyPart=N` and opens `CheckoutBottomSheet` directly for that part).

**Why this priority**: Restores KNZiN's core `$2.00` modular micro-learning purchase path from both the course detail page and the lesson player paywall.

**Independent Test**: Click the individual part buy button inside `CoursePartList.tsx` (`data-testid="buy-part-btn-2"`) and navigate to `/courses/[slug]?buyPart=2` from `LessonPlayerClientView.tsx`, verifying `CheckoutBottomSheet` opens with `target="part"` for Part 2 (`$2.00`).

**Acceptance Scenarios**:

1. **Given** a learner on `/[locale]/courses/[slug]`, **When** they expand a locked part row in `CoursePartList.tsx` and click `data-testid="buy-part-btn-2"`, **Then** `CheckoutBottomSheet` opens pre-populated for Part 2 (`$2.00`).
2. **Given** a learner viewing a locked part (`part=2`) inside `/[locale]/courses/[slug]/learn`, **When** they click `شراء هذا الجزء فقط ($2)`, **Then** the app navigates to `/courses/${course.slug}?buyPart=2` and automatically opens `CheckoutBottomSheet` for Part 2.

---

### User Story 3 - Simplified 4-Element Checkout Dialog & Authenticated Email Auto-Fill (Priority: P1)

When `CheckoutBottomSheet.tsx` opens on mobile or desktop, it displays **only** the strict 4-element sequence (`1. Course or part summary and price` $\rightarrow$ `2. Payment method selection` $\rightarrow$ `3. Required acknowledgment checkbox` $\rightarrow$ `4. One primary action: المتابعة للدفع`), with the username/email fields and secondary demo-unlock button removed, unauthenticated visitors redirected to `/auth/login?redirect=...`, and `CreateOrderRequest.php` automatically filling `email` from the authenticated user on the backend.

**Why this priority**: Eliminates form friction, removes test/demo unlock buttons from production checkout UI, and guarantees backend order validation succeeds without redundant email inputs.

**Independent Test**: Open `CheckoutBottomSheet` on mobile and desktop, verify only the 4 approved elements exist (zero username/email fields, zero demo-unlock button), and run `OrderDualCurrencyTest.php` to verify authenticated `POST /api/v1/checkout/orders` succeeds when `email` is omitted from the request payload.

**Acceptance Scenarios**:

1. **Given** an authenticated learner opening `CheckoutBottomSheet` for a course or part, **When** the dialog renders, **Then** it displays only `1. Summary & price` $\rightarrow$ `2. Payment method selection` $\rightarrow$ `3. Required acknowledgment checkbox` $\rightarrow$ `4. المتابعة للدفع` with zero username/email fields and zero demo-unlock button.
2. **Given** an unauthenticated visitor attempting to purchase or clicking `المتابعة للدفع`, **When** the action triggers, **Then** the user is redirected to `/auth/login?redirect=...` preserving the target course or `?buyPart=` URL.
3. **Given** an authenticated learner submitting `POST /api/v1/checkout/orders` without an `email` field in the JSON body, **When** `CreateOrderRequest::prepareForValidation()` executes, **Then** `email` is populated from `$this->user('sanctum')->email` and the order is created with `201 Created`.

---

### Edge Cases

- **Browser 400-Day Cookie Cap (RFC 6265bis)**: Chromium and WebKit cap persistent `Max-Age` at 400 days (`34,560,000` seconds). Combining 400-day rolling renewal with `knzin_ref_backup` in `localStorage` achieves maximum browser-supported persistence while MySQL (`users.referred_by_user_id` & `referral_attributions`) enforces permanent server-side attribution.
- **Legacy Backend Order Tests Sending Explicit `email`**: `CreateOrderRequest::prepareForValidation()` only populates `email` when `email` is missing or blank, so existing backend tests that pass an explicit `email` continue to work unchanged.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST set `knzin_ref` with `Max-Age=34560000` (400 days) in both `frontend/src/lib/referral-cookie.ts` and `frontend/src/middleware.ts`, mirror it in `localStorage` (`knzin_ref_backup`), renew it on return visits via `refreshReferralCookiePersistence()`, and overwrite it when a new valid `?ref=` link is visited (Req 8, Option A).
- **FR-002**: System MUST preserve authoritative backend referral attribution (`users.referred_by_user_id`, `referral_attributions`, `affiliate_ledger_entries`) during registration and order creation (Req 8, Option A).
- **FR-003**: System MUST enable individual course-part purchases from both the syllabus accordion (`CoursePartList.tsx` with `e.stopPropagation()`) and the locked-lesson paywall (`LessonPlayerClientView.tsx` $\rightarrow$ `/courses/${course.slug}?buyPart=${activePartNumber}` auto-opening `CheckoutBottomSheet` in `CourseDetailClientView.tsx`) (Req 10, Option A).
- **FR-004**: System MUST redesign `CheckoutBottomSheet.tsx` on mobile and desktop to display only the 4-element sequence (`1. Course or part summary and price` $\rightarrow$ `2. Payment method selection` $\rightarrow$ `3. Required acknowledgment checkbox` $\rightarrow$ `4. المتابعة للدفع`), removing the displayed username/email fields and their container box and removing the secondary demo-unlock button (Req 11, Options 11.1A & 11.2A).
- **FR-005**: System MUST redirect unauthenticated visitors initiating checkout to `/auth/login?redirect=...` preserving the course or `?buyPart=` return URL, and MUST auto-populate `email` from `$this->user('sanctum')?->email` in `CreateOrderRequest::prepareForValidation()` (Req 11, Option 11.1A).

### Key Entities

- **Referral Cookie Descriptor (`knzin_ref` / `knzin_ref_backup`)**: 400-day persistent cookie (`34,560,000`s) + `localStorage` mirror synchronized between Next.js middleware and `SiteFrame.tsx`.
- **Course-Part Checkout Trigger (`?buyPart=N` & `onBuyPart`)**: Connects `CoursePartList.tsx` and `LessonPlayerClientView.tsx` directly to `CheckoutBottomSheet` with `target="part"`.
- **Simplified Checkout Dialog (`CheckoutBottomSheet.tsx`)**: 4-element purchase modal backed by `CreateOrderRequest.php` authenticated email resolution.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of `?ref=` visits set `Max-Age=34560000` (400 days) in both `middleware.ts` and `referral-cookie.ts` and renew on return visits.
- **SC-002**: 100% of individual locked course parts (`Part 2`–`Part 6`) can be opened in `CheckoutBottomSheet` from both the Course Detail syllabus and the Lesson Player locked-part paywall.
- **SC-003**: 100% of `CheckoutBottomSheet` renders contain only the 4 approved elements, with 0 username/email fields and 0 demo-unlock buttons.
- **SC-004**: 100% of authenticated `POST /api/v1/checkout/orders` requests succeed without client-supplied `email` payloads.

## Assumptions

- `Part 1` remains a free preview (`is_free_preview = true`) while `Part 2`–`Part 6` are purchasable individually (`$2.00`) or via the full bundle (`$10.00`).

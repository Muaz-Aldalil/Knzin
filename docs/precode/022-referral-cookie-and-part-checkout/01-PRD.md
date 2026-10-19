# 01 — Product Requirements Document (PRD): 400-Day Referral Cookie Persistence, Individual Course-Part Purchases & Checkout Dialog Redesign (`022-referral-cookie-and-part-checkout`)

## 1. Executive Summary & Core Value Proposition
KNZiN (`كَنزين`) requires three tightly coupled revenue, conversion, and affiliate attribution improvements (covering **Requirements 8, 10, and 11** of the approved Ambiguity & Edge-Case Audit):

1. **Requirement 8 — 400-Day Referral Cookie Persistence & Middleware Alignment (Option A)**:
   - Aligns the client-side referral helper (`frontend/src/lib/referral-cookie.ts`, previously 90 days) and the Next.js edge middleware (`frontend/src/middleware.ts`, previously 30 days) to the maximum browser-supported persistent cookie lifetime (**400 days** = `34,560,000` seconds, RFC 6265bis / Chromium / WebKit cap) with rolling renewal and `knzin_ref_backup` `localStorage` fallback.
   - Preserves last-click override when a visitor clicks a new valid `?ref=` link while keeping backend database attribution (`users.referred_by_user_id`, immutable per-order `referral_attributions`, and `affiliate_ledger_entries`) as the permanent source of truth once registered or ordered.
2. **Requirement 10 — Individual Course-Part Purchases (`$2.00` Part Unlock — Option A)**:
   - Restores both broken single-part purchase entry points:
     1. **Course Detail Syllabus Accordion (`CoursePartList.tsx`)**: Unblocks closed Radix accordion items (paired with `[data-state="closed"]` fix) and adds `e.stopPropagation()` on the individual part purchase button (`شراء الجزء`) so clicking it opens `CheckoutBottomSheet` for that exact part (`target="part"`).
     2. **Locked-Lesson Paywall (`LessonPlayerClientView.tsx` & `CourseDetailClientView.tsx`)**: Updates the locked-part CTA (`شراء هذا الجزء فقط ($2)`) to route to `/courses/${course.slug}?buyPart=${activePartNumber}`, where `CourseDetailClientView.tsx` automatically opens `CheckoutBottomSheet` pre-configured for that specific part.
3. **Requirement 11 — Simplified 4-Element Checkout Dialog (`CheckoutBottomSheet.tsx` & `CreateOrderRequest.php` — Options 11.1A & 11.2A)**:
   - Redesigns `CheckoutBottomSheet.tsx` on both mobile and desktop to display **only** the strict 4-element sequence:
     1. **Course or part summary and price** (`$10.00` bundle or `$2.00` single part)
     2. **Payment method selection** (`Stripe`, `PayPal`, `USDT`)
     3. **Required acknowledgment checkbox** (`digital_ack`)
     4. **One primary action**: **`المتابعة للدفع`** (`Continue to Payment`)
   - Removes the displayed username and email fields and their container box, and removes the secondary demo-unlock button (`11.2A`).
   - Enforces authenticated checkout (`11.1A`): if an unauthenticated visitor attempts to buy or clicks `المتابعة للدفع`, redirects cleanly to `/auth/login?redirect=...` preserving the intended course or `?buyPart=` return destination.
   - Updates `backend/app/Http/Requests/CreateOrderRequest.php` (`prepareForValidation()`) to automatically populate `email` from `$this->user('sanctum')?->email` when omitted by the simplified dialog while keeping backend API backward compatibility.

---

## 2. Target Personas & User Journeys

### 2.1 Primary Personas
1. **Referred Visitor & `40%` Affiliate Partner (`شريك الإحالة والمتدرب`)**:
   - **Goals**: Ensure that visiting KNZiN via `?ref=CODE` persists the referral attribution cookie across sessions for the full 400-day browser maximum, automatically recovers from `localStorage` if cookies are cleared, and attributes future sign-ups and orders accurately.
2. **Modular Course Buyer (`المتدرب المشتري لجزء واحد أو الباقة الكاملة`)**:
   - **Goals**: Purchase either a single `$2.00` course part (from the Course Detail syllabus or from the locked-lesson paywall) or the `$10.00` full 6-part bundle through a frictionless, 4-element checkout modal without redundant identity inputs or test/demo clutter.

---

## 3. Functional Requirements (`FR-001` – `FR-007`)

### P0 (Must Have)
- **FR-001 (400-Day Referral Cookie & Middleware Alignment — Req 8, Option A)**:
  - Both `frontend/src/lib/referral-cookie.ts` and `frontend/src/middleware.ts` MUST set `knzin_ref` with `Max-Age=34560000` (`400 * 24 * 60 * 60` seconds / 400 days), `Path=/`, `SameSite=Lax`, and `Secure` on HTTPS.
  - `referral-cookie.ts` MUST mirror the referral code in `localStorage` (`knzin_ref_backup`), automatically re-hydrate the cookie on return visits (rolling 400-day renewal), and overwrite the stored code when a visitor arrives with a new valid `?ref=` parameter (last-click override).
- **FR-002 (Authoritative Backend Attribution Preservation — Req 8, Option A)**:
  - Backend attribution records (`users.referred_by_user_id`, `referral_attributions`, and `affiliate_ledger_entries`) MUST remain the authoritative permanent source of truth in MySQL, never overwritten by client-side storage manipulation after order creation.
- **FR-003 (Syllabus Accordion Part Purchase Entry Point — Req 10, Option A)**:
  - `CoursePartList.tsx` MUST allow expanding closed part rows (`Part 2`–`Part 6`) and clicking the individual part purchase button (`onClick={(e) => { e.stopPropagation(); onBuyPart(part); }}`) to open `CheckoutBottomSheet` for that specific part (`target="part"`).
- **FR-004 (Locked-Lesson Paywall Direct Part Purchase — Req 10, Option A)**:
  - Clicking the locked-part purchase CTA in `LessonPlayerClientView.tsx` MUST navigate to `/courses/${course.slug}?buyPart=${activePartNumber}`, and `CourseDetailClientView.tsx` MUST read `?buyPart=` on mount, match the locked part (`part_number >= 2`), and open `CheckoutBottomSheet` directly for that part.
- **FR-005 (Checkout Dialog 4-Element Sequence & Field Removal — Req 11)**:
  - `CheckoutBottomSheet.tsx` MUST render only:
    1. Course or part summary and price
    2. Payment method selection
    3. Required acknowledgment checkbox (`digital_ack`)
    4. One primary action button: **`المتابعة للدفع`** (`Continue to Payment`)
  - The displayed username/email fields and their container box, as well as the secondary demo-unlock button (`فتح فوري للجزء للتجربة` / `فتح فوري للكورس للتجربة` — Option `11.2A`), MUST be completely removed.
- **FR-006 (Authenticated Checkout Gate & Login Return — Req 11, Option 11.1A)**:
  - If an unauthenticated visitor initiates checkout or clicks `المتابعة للدفع`, the frontend MUST redirect to `/auth/login?redirect=...` preserving the exact course detail or `?buyPart=` URL so the learner returns immediately after signing in.
- **FR-007 (Backend `CreateOrderRequest` Authenticated Email Auto-Population — Req 11, Option 11.1A)**:
  - `backend/app/Http/Requests/CreateOrderRequest.php` MUST implement `prepareForValidation()` so that when `email` is omitted or empty in the request payload and `$this->user('sanctum')` is present, `email` is automatically populated from `$this->user('sanctum')->email`.

---

## 4. Formal User Stories with Acceptance Criteria

### User Story 1 — 400-Day Persistent Referral Attribution & Rolling Renewal (Priority: P0)
- **Given** a visitor arriving on any KNZiN URL with a valid `?ref=PROMO40` query parameter,
- **When** Next.js middleware and `SiteFrame.tsx` process the request,
- **Then** the `knzin_ref` cookie is written with a 400-day (`34,560,000`s) `Max-Age` and backed up in `localStorage` (`knzin_ref_backup`), persists across page reloads and browser restarts, renews its 400-day expiry on subsequent visits, updates if the visitor later visits a new valid `?ref=NEWCODE` link, and attaches `ref_code` to registration and checkout requests.

### User Story 2 — Individual Course-Part Purchase from Syllabus & Locked Paywall (Priority: P0)
- **Given** a learner viewing a course with locked parts (`Part 2`–`Part 6`) on `/[locale]/courses/[slug]` or inside `/[locale]/courses/[slug]/learn?part=2`,
- **When** the learner clicks a closed part accordion item and clicks the part purchase button (`$2.00`), or clicks the locked-part purchase CTA inside the lesson player paywall (`?buyPart=2`),
- **Then** `CheckoutBottomSheet` opens pre-populated for that specific course part (`target="part"`, `$2.00`) without triggering unintended accordion toggles or requiring a full-bundle purchase.

### User Story 3 — Simplified 4-Element Checkout Dialog & Authenticated Email Auto-Fill (Priority: P0)
- **Given** a user opening `CheckoutBottomSheet` for either a `$2.00` course part or a `$10.00` full course bundle on mobile or desktop,
- **When** the dialog renders and the user selects a payment method, checks the required acknowledgment checkbox, and clicks **`المتابعة للدفع`**,
- **Then** the dialog displays only the 4 approved elements (`1. Summary & price` $\rightarrow$ `2. Payment method selection` $\rightarrow$ `3. Required acknowledgment checkbox` $\rightarrow$ `4. المتابعة للدفع`), shows zero username/email fields and zero demo-unlock button, redirects unauthenticated visitors to `/auth/login?redirect=...`, and submits the authenticated order to `POST /api/v1/checkout/orders` where `CreateOrderRequest.php` automatically populates `email` from the authenticated user.

---

## 5. Explicitly Out of Scope
- Modifying the `40%` affiliate commission math (`$0.80` per `$2.00` part / `$4.00` per `$10.00` bundle) or the 14-day affiliate hold window.
- Altering backend webhook signature verification (`Stripe`, `PayPal`, `USDT`) or `OrderService` database transaction boundaries.
- Removing the backend `/unlock-demo` controller route in non-production automated PHPUnit tests (only the UI demo button inside `CheckoutBottomSheet.tsx` is removed per Option `11.2A`).

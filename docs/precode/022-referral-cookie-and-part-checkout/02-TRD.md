# 02 — Technical Requirements Document (TRD): 400-Day Referral Cookie Persistence, Individual Course-Part Purchases & Checkout Dialog Redesign (`022-referral-cookie-and-part-checkout`)

## 1. System Topology & Root-Cause Engineering
Feature `022-referral-cookie-and-part-checkout` spans the **Next.js 16 Edge Middleware + Client Storefront (`frontend/`)** and the **Laravel 11 Order Validation Layer (`backend/`)**:

1. **400-Day Referral Cookie & Edge Middleware Synchronization (`referral-cookie.ts`, `middleware.ts`, `SiteFrame.tsx`)**:
   - **Root Cause**: `frontend/src/middleware.ts` line 63 hardcoded `maxAge: 30 * 24 * 60 * 60` (30 days), while `frontend/src/lib/referral-cookie.ts` line 15 used `90 * 24 * 60 * 60` (90 days). Furthermore, `SiteFrame.tsx` only persisted `?ref=` when present in the URL query string and did not refresh the cookie TTL on returning visits when `?ref=` was absent.
   - **Engineering Fix**:
     - Standardize `REFERRAL_MAX_AGE_SECONDS = 400 * 24 * 60 * 60` (`34,560,000` seconds — the RFC 6265bis / Chromium / Safari persistent cookie ceiling) in both `referral-cookie.ts` and `middleware.ts`.
     - Add `refreshReferralCookiePersistence()` in `referral-cookie.ts` and invoke it in `SiteFrame.tsx` on mount so returning visitors without `?ref=` in the URL automatically restore any missing cookie from `localStorage` (`knzin_ref_backup`) and renew the 400-day cookie expiry (rolling renewal).
2. **Individual Course-Part Purchase Flow (`CoursePartList.tsx`, `LessonPlayerClientView.tsx`, `CourseDetailClientView.tsx`)**:
   - **Root Cause 1 (Syllabus Accordion)**: Closed Radix `<AccordionItem>` elements had `data-state="closed"`, which was blocked by `globals.css`, and the part buy button inside `CoursePartList.tsx` needed explicit event isolation (`e.stopPropagation()`).
   - **Root Cause 2 (Locked-Lesson Paywall)**: In `LessonPlayerClientView.tsx` (lines 207–216), the locked-part CTA (`شراء هذا الجزء فقط ($2)`) was a plain `<Link href={`/courses/${course.slug}`}>` that sent the user back to the course overview without opening the part checkout modal.
   - **Engineering Fix**:
     - Update the locked-part CTA in `LessonPlayerClientView.tsx` to link to `/courses/${course.slug}?buyPart=${activePartNumber}`.
     - In `CourseDetailClientView.tsx`, inspect `useSearchParams().get('buyPart')`; when it matches a locked course part (`part_number >= 2`), automatically set `selectedPart` and `checkoutTarget = 'part'` so `CheckoutBottomSheet` opens immediately for that part.
3. **Checkout Dialog 4-Element Redesign & Backend Authenticated Email Auto-Fill (`CheckoutBottomSheet.tsx` & `CreateOrderRequest.php`)**:
   - **Frontend (`CheckoutBottomSheet.tsx`)**:
     - Remove the displayed username/email container (`lines 252–297`) and the secondary demo-unlock button (`lines 393–411`).
     - Render the strict 4-element layout inside `ResponsiveModal` (`Drawer` on mobile `< 768px`, `Dialog` on desktop `>= 768px`):
       1. Course or part summary and price
       2. Payment method selection (`stripe`, `paypal`, `usdt`)
       3. Required acknowledgment checkbox (`digital_ack`)
       4. Single primary action button: **`المتابعة للدفع`** (`disabled={!digitalAck || isSubmitting}`)
     - If `!isAuthenticated` when the user clicks **`المتابعة للدفع`** (or triggers checkout), redirect to `/auth/login?redirect=${encodeURIComponent(currentUrlWithBuyPart)}`.
   - **Backend (`backend/app/Http/Requests/CreateOrderRequest.php`)**:
     - Add `protected function prepareForValidation(): void` that checks if `$this->missing('email') || blank($this->input('email'))` and populates `'email' => $this->user('sanctum')?->email` when an authenticated user is present. This allows the frontend to omit redundant email inputs while preserving `email => ['required', 'email']` validation for any legacy/guest API tests.

---

## 2. Tech Stack Matrix

| Layer | Technology | Role in `022-referral-cookie-and-part-checkout` |
|---|---|---|
| **Edge Middleware & Storage** | Next.js 16 Middleware (`middleware.ts`) + Browser Cookies / `localStorage` | 400-day (`34,560,000`s) `knzin_ref` cookie + `knzin_ref_backup` rolling persistence |
| **Frontend Checkout UI** | React 19 + `ResponsiveModal` (`vaul` `Drawer` / Radix `Dialog`) | Simplified 4-element `CheckoutBottomSheet.tsx` on mobile and desktop |
| **Course & Lesson Views** | `CoursePartList.tsx`, `CourseDetailClientView.tsx`, `LessonPlayerClientView.tsx` | Syllabus accordion part buy button & `?buyPart=` deep-link auto-open |
| **Backend Order API** | Laravel 11 (`CreateOrderRequest.php`, `OrderController.php`, `OrderService.php`) | Auto-populates authenticated user email and enforces idempotent order & referral attribution |
| **Automated Verification** | Node native TypeScript test runner + PHPUnit 11 (`php artisan test`) | Frontend and backend checkout + referral persistence test suites |

---

## 3. Security, Financial & Attribution Boundary Invariants
1. **Server-Authoritative Pricing & Entitlements**:
   - `CheckoutBottomSheet.tsx` displays the course or part price for user clarity, but `OrderService::createOrder()` in Laravel computes `amount_cents` strictly from `courses.price_cents` (`1000` cents) or `course_parts.price_cents` (`200` cents) in MySQL.
2. **Anti-Self-Referral & Immutable Order Attribution**:
   - `AffiliateAttributionService` rejects self-referrals (`referrer.id === buyer.id`) and records immutable `referral_attributions` rows inside the database transaction.
3. **Sanctum Session Authority for Email Auto-Fill**:
   - `CreateOrderRequest::prepareForValidation()` derives the fallback `email` strictly from `$this->user('sanctum')?->email` on the server—never trusting unverified client metadata.

---

## 4. Performance Budgets
- **INP (Interaction to Next Paint)**: $\le 100\text{ms}$ when opening `CheckoutBottomSheet` from either `CoursePartList.tsx` or `?buyPart=`.
- **Middleware Overhead**: $< 1\text{ms}$ for `knzin_ref` cookie inspection and `Set-Cookie` header attachment.

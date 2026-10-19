# Phase 1 Technical Contracts: `022-referral-cookie-and-part-checkout`

**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/022-referral-cookie-and-part-checkout/spec.md) | **Plan**: [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/022-referral-cookie-and-part-checkout/plan.md)  
**Date**: 2026-10-18

---

## 1. Referral Cookie Helper Contract (`frontend/src/lib/referral-cookie.ts` & `frontend/src/middleware.ts`)

```ts
export const REFERRAL_COOKIE_NAME = 'knzin_ref';
export const REFERRAL_BACKUP_STORAGE_KEY = 'knzin_ref_backup';
export const REFERRAL_COOKIE_MAX_AGE_DAYS = 400;
export const REFERRAL_MAX_AGE_SECONDS = 400 * 24 * 60 * 60; // 34,560,000 seconds

export function setReferralCookie(code: string): boolean;
export function getReferralCookie(): string | null;
export function refreshReferralCookiePersistence(): string | null;
export function clearReferralCookie(): void;
```

- `frontend/src/middleware.ts`:
  ```ts
  response.cookies.set('knzin_ref', cleanRef, {
    maxAge: 400 * 24 * 60 * 60,
    path: '/',
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
  ```

---

## 2. Course-Part Purchase Entry Contracts (`CoursePartList.tsx`, `LessonPlayerClientView.tsx`, `CourseDetailClientView.tsx`)

- **Syllabus Accordion Part Purchase Button (`CoursePartList.tsx`)**:
  - `<Button data-testid={`buy-part-btn-${part.part_number}`} onClick={(e) => { e.stopPropagation(); onBuyPart(part); }}>`
- **Locked-Lesson Paywall Deep-Link (`LessonPlayerClientView.tsx`)**:
  - `<Link href={`/courses/${course.slug}?buyPart=${activePartNumber}`} data-testid="locked-lesson-buy-part-cta">`
- **Course Detail Auto-Open (`CourseDetailClientView.tsx`)**:
  - Reads `searchParams.get('buyPart')`; if it matches a locked part (`part_number >= 2 && !isPartUnlocked(part)`), sets `selectedPart = matchedPart`, `checkoutTarget = 'part'`, and `isCheckoutOpen = true`.

---

## 3. Simplified 4-Element Checkout Dialog & Backend `CreateOrderRequest` Contract

- **Frontend (`CheckoutBottomSheet.tsx`)**:
  - Strictly renders:
    1. `data-testid="checkout-step-summary"`
    2. `data-testid="checkout-step-payment-methods"`
    3. `data-testid="checkout-step-acknowledgment"`
    4. `data-testid="checkout-submit-button"` (**`المتابعة للدفع`**)
  - Zero username/email fields and zero demo-unlock buttons.
- **Backend (`backend/app/Http/Requests/CreateOrderRequest.php`)**:
  ```php
  protected function prepareForValidation(): void
  {
      $authenticatedEmail = $this->user('sanctum')?->email ?? $this->user()?->email;
      if (($this->missing('email') || blank($this->input('email'))) && filled($authenticatedEmail)) {
          $this->merge([
              'email' => $authenticatedEmail,
          ]);
      }
  }
  ```

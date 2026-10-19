# Phase 1 Data Model: 400-Day Referral Cookie Persistence, Individual Course-Part Purchases & Checkout Dialog Redesign (`022-referral-cookie-and-part-checkout`)

**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/022-referral-cookie-and-part-checkout/spec.md) | **Plan**: [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/022-referral-cookie-and-part-checkout/plan.md)  
**Date**: 2026-10-18  
**Database Impact**: Zero new SQL migrations (`0` schema changes).

---

## 1. Entity: `ReferralCookiePersistence` (`referral-cookie.ts` & `middleware.ts`)

| Constant / Storage Key | Value / Format | Lifetime | Responsibility |
| :--- | :--- | :--- | :--- |
| `REFERRAL_COOKIE_NAME` | `'knzin_ref'` | `34,560,000`s (**400 days**) | HTTP cookie set by both `middleware.ts` and `referral-cookie.ts` (`Path=/; SameSite=Lax; Secure` on HTTPS) |
| `REFERRAL_BACKUP_STORAGE_KEY` | `'knzin_ref_backup'` | Indefinite (`localStorage`) | Client backup used by `getReferralCookie()` and `refreshReferralCookiePersistence()` to restore cleared cookies |
| `SANITIZE_REGEX` | `/^[A-Za-z0-9_-]{3,64}$/` | Validation rule | Rejects malformed or injection strings before writing to cookie or `localStorage` |

---

## 2. Entity: `CheckoutDialogState` (`CheckoutBottomSheet.tsx`)

| Element Order | Test ID | Content | Validation / Behavior |
| :--- | :--- | :--- | :--- |
| **1. Summary & Price** | `data-testid="checkout-step-summary"` | Localized course or part title + USD price (`$10` bundle / `$2` part) | Read-only display; backend `OrderService` enforces authoritative DB price |
| **2. Payment Method Selection** | `data-testid="checkout-step-payment-methods"` | Radio selection: `stripe` (`Visa / Mastercard`), `paypal` (`PayPal`), `usdt` (`USDT TRC20`) | Defaults to `'stripe'`; required in `POST /api/v1/checkout/orders` |
| **3. Required Acknowledgment Checkbox** | `data-testid="checkout-step-acknowledgment"` | Checkbox (`id="checkout-digital-ack"`, `digitalAck: boolean`) | Must be `true` before `المتابعة للدفع` is enabled |
| **4. Primary Action Button** | `data-testid="checkout-submit-button"` | **`المتابعة للدفع`** (`Continue to Payment`) | Redirects to `/auth/login?redirect=...` if `!isAuthenticated`; otherwise submits `POST /api/v1/checkout/orders` |

---

## 3. Entity: `CreateOrderRequestPayload` (`CreateOrderRequest.php`)

| Field | Type | Validation Rule | `prepareForValidation()` Behavior |
| :--- | :--- | :--- | :--- |
| `item_type` | `'bundle' \| 'course_part'` | `['required', Rule::in(['bundle', 'course_part'])]` | Unchanged |
| `course_id` | `int` | `['required', 'integer', 'exists:courses,id']` | Unchanged |
| `course_part_id` | `int \| null` | `['nullable', 'required_if:item_type,course_part', 'integer', 'exists:course_parts,id']` | Unchanged |
| `email` | `string` | `['required', 'email', 'max:255']` | If missing or blank in request payload, auto-populated from `$this->user('sanctum')?->email` |
| `payment_method` | `'stripe' \| 'paypal' \| 'usdt'` | `['required', Rule::in(['stripe', 'paypal', 'usdt'])]` | Unchanged |
| `digital_ack` | `boolean` | `['required', 'accepted']` | Unchanged |
| `ref_code` | `string \| null` | `['nullable', 'string', 'max:32']` | Populated from `getReferralCookie()` on client |

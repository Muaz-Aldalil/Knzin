# Phase 0 Research & Root-Cause Decisions: `022-referral-cookie-and-part-checkout`

**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/022-referral-cookie-and-part-checkout/spec.md) | **Plan**: [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/022-referral-cookie-and-part-checkout/plan.md)  
**Date**: 2026-10-18

---

## 1. 400-Day Referral Cookie Ceiling & Middleware Alignment (Req 8 — Option A)

- **Root Cause**: `frontend/src/middleware.ts` line 63 set `maxAge: 30 * 24 * 60 * 60` (30 days), overriding or conflicting with `frontend/src/lib/referral-cookie.ts` line 15 (`90 * 24 * 60 * 60`). Additionally, `SiteFrame.tsx` only called `setReferralCookie(ref)` when `?ref=` was present in the URL and never renewed the cookie on subsequent visits.
- **Decision**:
  1. Set `REFERRAL_MAX_AGE_SECONDS = 400 * 24 * 60 * 60` (`34,560,000` seconds — the RFC 6265bis / Chromium / WebKit persistent cookie maximum) in both `referral-cookie.ts` and `middleware.ts`.
  2. Add `refreshReferralCookiePersistence()` in `referral-cookie.ts` and invoke it in `SiteFrame.tsx` whenever a visitor loads the app without a new `?ref=` parameter, restoring any missing cookie from `localStorage` (`knzin_ref_backup`) and extending the 400-day expiry.
  3. Preserve last-click override when a new valid `?ref=` link is visited and preserve authoritative MySQL attribution (`users.referred_by_user_id` & `referral_attributions`).

---

## 2. Individual Course-Part Purchases from Syllabus & Locked Paywall (Req 10 — Option A)

- **Root Cause**:
  1. In `CoursePartList.tsx`, closed Radix `<AccordionItem>` elements had `data-state="closed"` (blocked by `globals.css`), and clicking the part buy button needed explicit `e.stopPropagation()`.
  2. In `LessonPlayerClientView.tsx` (lines 207–216), the locked-part CTA (`شراء هذا الجزء فقط ($2)`) linked to `/courses/${course.slug}` without any query parameter to open the part checkout dialog.
- **Decision**:
  1. Add `e.stopPropagation()` and `data-testid={`buy-part-btn-${part.part_number}`}` on the part purchase button in `CoursePartList.tsx`.
  2. Update the locked-part CTA in `LessonPlayerClientView.tsx` to navigate to `/courses/${course.slug}?buyPart=${activePartNumber}`, and update `CourseDetailClientView.tsx` to read `searchParams.get('buyPart')` and automatically open `CheckoutBottomSheet` for that locked part.

---

## 3. Simplified 4-Element Checkout Dialog & Authenticated Email Auto-Fill (Req 11 — Options 11.1A & 11.2A)

- **Decision**:
  1. Remove the displayed username/email container (`lines 252–297`) and the secondary demo-unlock button (`lines 393–411`) from `CheckoutBottomSheet.tsx`.
  2. Render strictly the 4 approved elements (`1. Course or part summary and price` $\rightarrow$ `2. Payment method selection` $\rightarrow$ `3. Required acknowledgment checkbox` $\rightarrow$ `4. المتابعة للدفع`).
  3. Redirect unauthenticated visitors to `/auth/login?redirect=...` preserving the target course or `?buyPart=` URL (`11.1A`).
  4. Implement `prepareForValidation()` in `backend/app/Http/Requests/CreateOrderRequest.php` to auto-populate `email` from `$this->user('sanctum')?->email` when omitted by the simplified frontend payload.

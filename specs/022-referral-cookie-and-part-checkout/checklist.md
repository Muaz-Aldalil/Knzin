# Specification & Engineering Quality Checklist: `022-referral-cookie-and-part-checkout`

**Purpose**: Validate 400-day referral cookie alignment, syllabus & paywall individual part purchase entry points, 4-element checkout dialog structure, and backend `CreateOrderRequest` authenticated email auto-fill.
**Created**: 2026-10-18 | **Updated**: 2026-10-18
**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/022-referral-cookie-and-part-checkout/spec.md) | [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/022-referral-cookie-and-part-checkout/plan.md)

## 400-Day Referral Cookie & Attribution (`Req 8`)

- [x] CHK001 Do both `frontend/src/lib/referral-cookie.ts` and `frontend/src/middleware.ts` enforce `Max-Age=34560000` (`400 * 24 * 60 * 60` seconds / 400 days) for `knzin_ref`? [Spec FR-001, Contracts §1]
- [x] CHK002 Does `SiteFrame.tsx` call `refreshReferralCookiePersistence()` on returning visits without `?ref=` while overwriting `knzin_ref` and `knzin_ref_backup` when a new valid `?ref=` is visited? [Spec FR-001, Data Model §1]
- [x] CHK003 Are backend attribution records (`users.referred_by_user_id`, `referral_attributions`, `affiliate_ledger_entries`) preserved as the permanent source of truth? [Spec FR-002]

## Individual Course-Part Purchases & 4-Element Checkout (`Req 10` & `Req 11`)

- [x] CHK004 Does `CoursePartList.tsx` isolate part purchase clicks with `e.stopPropagation()` and does `LessonPlayerClientView.tsx` deep-link to `/courses/${course.slug}?buyPart=${activePartNumber}` to auto-open `CheckoutBottomSheet` for that part? [Spec FR-003, Contracts §2]
- [x] CHK005 Does `CheckoutBottomSheet.tsx` render only the 4-element sequence (`1. Summary & price` $\rightarrow$ `2. Payment method selection` $\rightarrow$ `3. Required acknowledgment checkbox` $\rightarrow$ `4. المتابعة للدفع`) with zero username/email fields and zero demo-unlock button? [Spec FR-004, Data Model §2]
- [x] CHK006 Does `CheckoutBottomSheet.tsx` redirect unauthenticated visitors to `/auth/login?redirect=...` (`11.1A`) and does `CreateOrderRequest.php` auto-populate `email` from `$this->user('sanctum')?->email` in `prepareForValidation()`? [Spec FR-005, Contracts §3]

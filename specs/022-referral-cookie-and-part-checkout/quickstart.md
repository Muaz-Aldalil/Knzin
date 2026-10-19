# Phase 1 Quickstart & Verification Guide: `022-referral-cookie-and-part-checkout`

**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/022-referral-cookie-and-part-checkout/spec.md) | **Plan**: [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/022-referral-cookie-and-part-checkout/plan.md)  
**Date**: 2026-10-18

---

## 1. Automated Verification Commands

```powershell
# 1. Pre-Code 6-Pillar Audit (100% Pass Gate)
python D:\Skills\.agents\scripts\agent_os.py precode audit "docs/precode/022-referral-cookie-and-part-checkout"

# 2. SpecKit Prerequisite & Artifact Gate
$env:SPECIFY_FEATURE_DIRECTORY = "specs/022-referral-cookie-and-part-checkout"
powershell -ExecutionPolicy Bypass -File .specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks

# 3. TypeScript Strict Typecheck & Node Tests
npm --prefix frontend exec tsc -- --noEmit
npm --prefix frontend test

# 4. Backend Order Checkout & Referral Attribution Tests
php backend/artisan test --filter=OrderDualCurrencyTest
```

---

## 2. Manual Browser Acceptance Checklist (For Owner Verification)

1. **400-Day Referral Cookie Persistence (Req 8)**:
   - Visit `/ar?ref=PARTNER40` and inspect `DevTools -> Application -> Cookies` and `Local Storage`: verify `knzin_ref=PARTNER40` has a 400-day expiry (`Max-Age=34560000`) and `knzin_ref_backup=PARTNER40` is stored in `localStorage`.
   - Visit `/ar?ref=NEWPARTNER` and verify both `knzin_ref` and `knzin_ref_backup` update to `NEWPARTNER`.
2. **Individual Course-Part Purchases (Req 10)**:
   - On `/ar/courses/[slug]`, click a closed locked part (`Part 2`–`Part 6`) in the syllabus accordion to expand it, then click `شراء الجزء ($2)`: verify `CheckoutBottomSheet` opens for that specific `$2.00` part.
   - Open `/ar/courses/[slug]/learn?part=2` while Part 2 is locked and click `شراء هذا الجزء فقط ($2)`: verify it navigates to `/ar/courses/[slug]?buyPart=2` and automatically opens `CheckoutBottomSheet` for Part 2.
3. **Simplified 4-Element Checkout Dialog (Req 11)**:
   - Inspect `CheckoutBottomSheet` on mobile and desktop: verify it displays only `1. Course or part summary and price` $\rightarrow$ `2. Payment method selection` $\rightarrow$ `3. Required acknowledgment checkbox` $\rightarrow$ `4. المتابعة للدفع`, with zero username/email fields and zero demo-unlock button.

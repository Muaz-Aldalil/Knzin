# Implementation Plan: 400-Day Referral Cookie Persistence, Individual Course-Part Purchases & Checkout Dialog Redesign

**Branch**: `022-referral-cookie-and-part-checkout` | **Date**: 2026-10-18 | **Spec**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/022-referral-cookie-and-part-checkout/spec.md)
**Input**: Feature specification from `/specs/022-referral-cookie-and-part-checkout/spec.md` and 6 Pre-Coding Pillar documents in `/docs/precode/022-referral-cookie-and-part-checkout/`

## Summary

Implement Requirements 8, 10, and 11 from the locked Ambiguity & Edge-Case Audit:
1. Align `frontend/src/lib/referral-cookie.ts` and `frontend/src/middleware.ts` to the 400-day (`34,560,000` seconds) browser persistent cookie ceiling with rolling renewal in `captureReferralFromUrl()` / `getReferralData()` (invoked via `SiteFrame.tsx`) and `knzin_ref_backup` `localStorage` fallback (Req 8 Option A).
2. Enable individual `$2.00` course-part purchases from both the syllabus accordion (`frontend/src/components/catalog/CoursePartList.tsx`) and the locked-lesson paywall (`frontend/src/components/lesson/LessonPlayerClientView.tsx` $\rightarrow$ `/courses/${course.slug}?buyPart=${activePartNumber}` auto-opening `CheckoutBottomSheet` in `frontend/src/components/course/CourseDetailClientView.tsx`) (Req 10 Option A).
3. Redesign `frontend/src/components/checkout/CheckoutBottomSheet.tsx` to display only the strict 4-element sequence (`1. Course or part summary and price` $\rightarrow$ `2. Payment method selection` $\rightarrow$ `3. Required acknowledgment checkbox` $\rightarrow$ `4. المتابعة للدفع`), removing displayed username/email fields and the demo-unlock button (`11.2A`), redirecting unauthenticated visitors to `/auth/login?redirect=...` (`11.1A`), and auto-populating `email` from `$this->user('sanctum')?->email` in `backend/app/Http/Requests/CreateOrderRequest.php`.

## Technical Context

**Language/Version**: TypeScript 5.x, Next.js 16.3.6, React 19.2.8, PHP 8.3 / Laravel 11
**Primary Dependencies**: `shadcn/ui` (`ResponsiveModal`), `next-intl`, Laravel Sanctum, Eloquent ORM
**Storage**: Browser Cookie (`knzin_ref`, `Max-Age=34560000`) + `localStorage` (`knzin_ref_backup`) + MySQL 8 (`users`, `orders`, `course_entitlements`, `referral_attributions`) — zero new SQL migrations
**Testing**: Node native TypeScript test runner (`node --import tsx --test`) + PHPUnit 11 (`php artisan test --filter=OrderDualCurrencyTest`)
**Target Platform**: Mobile (`< 768px`) and Desktop (`>= 768px`) browsers + Standalone PWA
**Project Type**: Full-stack web application (`frontend/` + `backend/`)
**Performance Goals**: `INP <= 100ms` on part purchase modal open; `< 1ms` middleware cookie overhead
**Constraints**: Preserve server-authoritative pricing (`OrderService.php`), preserve immutable per-order `referral_attributions`, enforce 100% CSS Logical Properties
**Scale/Scope**: `1 CREATE + 9 MODIFY + 0 DELETE = 10 TOTAL` files (`8` in `frontend/`, `2` in `backend/`)

## Constitution Check

| Constitutional Rule (`AGENTS.md`, `GEMINI.md`, `MASTER.md`) | Status | Evidence / Enforcement |
| :--- | :--- | :--- |
| **Rule 11 & 12: Source-of-Truth & Financial Integrity** | PASS | `OrderService.php` computes prices strictly from DB (`courses.bundle_price_cents` / `course_parts.price_cents`); `CreateOrderRequest.php` derives fallback email from `$this->user('sanctum')?->email`; demo-unlock button is removed from `CheckoutBottomSheet.tsx`. |
| **Rule 13: Security & Attribution Integrity** | PASS | Referral codes are sanitized via `^[A-Za-z0-9_-]{3,64}$`; self-referrals remain blocked in `OrderService` / `ReferralAttribution`. |
| **Bilingual AR/EN & RTL Logical Isolation (`GEMINI.md` Rule 4)** | PASS | 100% CSS Logical Properties across `CheckoutBottomSheet.tsx`, `CoursePartList.tsx`, `CourseDetailClientView.tsx`, and `LessonPlayerClientView.tsx`. |

## Project Structure

### Documentation (this feature)

```text
docs/precode/022-referral-cookie-and-part-checkout/
├── 01-PRD.md
├── 02-TRD.md
├── 03-APP_FLOW.md
├── 04-DESIGN_BRIEF.md
├── 05-BACKEND_SCHEMA.md
└── 06-IMPLEMENTATION_PLAN.md

specs/022-referral-cookie-and-part-checkout/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklist.md
├── tasks.md
├── analysis.md
├── checklists/
│   └── requirements.md
└── contracts/
    └── referral-checkout-contracts.md
```

### Source Code (`1 CREATE + 9 MODIFY + 0 DELETE = 10 TOTAL`)

```text
backend/
├── app/
│   └── Http/
│       └── Requests/
│           └── CreateOrderRequest.php                                 [MODIFY]
└── tests/
    └── Feature/
        └── OrderDualCurrencyTest.php                                  [MODIFY]

frontend/
└── src/
    ├── middleware.ts                                                  [MODIFY]
    ├── lib/
    │   └── referral-cookie.ts                                         [MODIFY]
    ├── components/
    │   ├── catalog/
    │   │   └── CoursePartList.tsx                                     [MODIFY]
    │   ├── checkout/
    │   │   └── CheckoutBottomSheet.tsx                                [MODIFY]
    │   ├── course/
    │   │   └── CourseDetailClientView.tsx                             [MODIFY]
    │   ├── layout/
    │   │   └── SiteFrame.tsx                                          [MODIFY]
    │   └── lesson/
    │       └── LessonPlayerClientView.tsx                             [MODIFY]
    └── tests/
        └── ReferralCookieAndPartCheckoutInvariants.test.ts            [CREATE]
```

## Complexity Tracking

Zero constitutional violations, zero new packages, and zero database migrations.

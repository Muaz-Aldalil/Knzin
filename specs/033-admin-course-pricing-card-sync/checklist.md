# Quality Checklist: Dynamic Course Bundle & Part Pricing Synchronization (`033-admin-course-pricing-card-sync`)

**Feature ID**: `033-admin-course-pricing-card-sync`  
**Checklist Version**: 1.0.0  
**Status**: Ready for Review

---

## 1. Course Card & Admin Live Preview Synchronization
- [x] Entering `Full Bundle Price = $13.00`, `Original Price = $17.00`, and `Promotional Raffle Tickets = 12` on a 6-part course displays `$13.00`, `$17.00` struck-through, `$13.00 instead of $17.00 • 12 draw tickets`, `Part ($2.17)`, and `Buy Bundle ($13.00)` on `CourseCard.tsx`.
- [x] Leaving `Original Price` empty (or `0`) hides the struck-through price and displays `12 included draw tickets` (`12 تذاكر سحب مرفقة`) in the green badge.
- [x] Both `/[locale]/admin/courses/[id]` and `/[locale]/admin/courses/new` synchronize their live `<CourseCard>` preview with the form inputs immediately as the Admin types.

## 2. Backend Redistribution, `CourseResource` & Seeder Consistency
- [x] Saving `bundle_price_cents = 1300` (`$13.00`) on a 6-part course sets Parts 1–4 to `217¢` (`$2.17`) and Parts 5–6 to `216¢` (`$2.16`) so $\sum \text{part\_price\_cents} = 1300\text{¢}$.
- [x] `CourseResource.php` returns `part_price_cents: 217` on both `GET /api/v1/admin/courses/{id}` and `GET /api/v1/courses`.
- [x] `CourseCatalogSeeder.php` derives `part_price_cents` from `bundle_price_cents` and defaults `compare_at_price_cents` to `0`.

## 3. Do-Not-Remove & RTL/LTR Hygiene
- [x] All existing buttons, bookmark/share icons, purchase counters, and Admin tabs remain 100% intact.
- [x] All prices use `<bdi dir="ltr">` / `formatUsd()` and 100% CSS Logical Properties (`ps-*`, `pe-*`, `start-*`, `end-*`).

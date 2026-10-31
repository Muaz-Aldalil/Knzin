# 01 — Product Requirements Document (PRD): Dynamic Course Bundle & Part Pricing Synchronization (`033-admin-course-pricing-card-sync`)

## 1. Executive Summary & Value Proposition

KNZiN (`كنزين`) is a bilingual (Arabic/English) EdTech, Promotional Prize Draw, and 40% Instant Affiliate Commission platform where learners purchase educational courses (either individual modular parts or the complete course bundle), receive included cash draw tickets, and earn cash commissions and draw prizes.

When an Administrator edits a course's **Full Bundle Price (USD $)** (e.g., `$13.00`), **Original Price (USD $) - Optional** (e.g., `$17.00`), and **Promotional Raffle Tickets** (e.g., `12`) in `/[locale]/admin/courses/[id]` (**General > Pricing & Subscription**) or `/[locale]/admin/courses/new`, every surface—including the **Targeted Single-Card Live Preview**, the public catalog cards (`CourseCard.tsx`), the course detail page (`CourseDetailClientView.tsx`), the part curriculum list (`CoursePartList.tsx`), the lesson player paywalls (`LessonPlayerClientView.tsx`, `LessonAudioPdfStage.tsx`), the checkout bottom sheet (`CheckoutBottomSheet.tsx`), and the database seeder (`CourseCatalogSeeder.php`)—must reflect the exact derived pricing without any stale `$10`, `$12`, or `$2.00` hardcoded values.

Specifically:
1. **Dynamic Per-Part Price Calculation**:
   - The Full Bundle Price (`bundle_price_cents`) is the single authoritative price input.
   - Whenever `bundle_price_cents` is set or updated (or parts are added/deleted), `bundle_price_cents` is divided across the total number of parts (`baseCents = intdiv(bundle_price_cents, parts_count)`), with any remainder cents (`+1¢`) assigned to the lowest `part_number`s so that $\sum \text{part\_price\_cents} = \text{bundle\_price\_cents}$ (e.g., `$13.00` across `6` parts $\rightarrow$ `$2.17` on Parts 1–4 and `$2.16` on Parts 5–6).
2. **Dynamic Green Promotional Badge on `CourseCard.tsx`**:
   - When an **Original Price** (`original_bundle_price_cents` / `compare_at_price_cents`) is set and greater than the Full Bundle Price (e.g., `$13.00` bundle with `$17.00` original price and `12` tickets), the green badge on the right side of the card displays the dynamic comparison:
     - English: `$13.00 instead of $17.00 • 12 draw tickets`
     - Arabic: `$13.00 بدلاً من $17.00 • 12 تذاكر سحب`
   - When **Original Price** is empty or `0`, the green badge displays only the included tickets:
     - English: `12 included draw tickets`
     - Arabic: `12 تذاكر سحب مرفقة`
3. **Dynamic Action Buttons on `CourseCard.tsx` & Live Preview**:
   - The left button (`Part ($2.17)` / `الجزء ($2.17)`) and right button (`Buy Bundle ($13.00)` / `شراء الباقة ($13.00)`) dynamically reflect the derived per-part price and full bundle price both in the Admin Live Card Preview (as the admin types `$13.00` and `$17.00` even before saving) and on the public storefront.
4. **Universal `CourseResource` & Seeder Consistency**:
   - `CourseResource.php` automatically computes `part_price_cents` from loaded `parts` (`$this->parts->min('part_price_cents')`) whenever `$this->part_price_cents` wasn't pre-attached by a controller, ensuring `AdminCourseController` and `CatalogController` return identical pricing fields.
   - `CourseCatalogSeeder.php` invokes `redistributeCoursePricing` (or derives part prices directly from `bundle_price_cents`) and sets `compare_at_price_cents = 0` by default so re-seeding never re-introduces fake `$12.00` strikethroughs or mismatched `$2.00` part prices.

---

## 2. Target Personas & User Journeys

- **Persona 1 — Platform Administrator (`Admin`)**:
  - Opens `/[locale]/admin/courses/[id]` or `/[locale]/admin/courses/new`, toggles **Card Preview**, enters `Full Bundle Price = $13.00`, `Original Price = $17.00`, and `Promotional Raffle Tickets = 12` in **General > Pricing & Subscription**, and immediately sees the preview card update to `$13.00`, `$17.00` struck through, `$13.00 instead of $17.00 • 12 draw tickets`, `Part ($2.17)`, and `Buy Bundle ($13.00)`. Upon clicking **Save Changes**, the backend redistributes all 6 part prices (`4 × $2.17 + 2 × $2.16 = $13.00`) and invalidates the catalog cache.
- **Persona 2 — Learner (`Public Visitor / Student`)**:
  - Views the course card on `/[locale]`, opens `/[locale]/courses/[slug]`, or opens the checkout sheet (`CheckoutBottomSheet.tsx`), seeing the exact same `$13.00` bundle price, `$17.00` struck-through original price (when set), and `$2.17` / `$2.16` per-part prices everywhere.

---

## 3. Functional Requirements (`FR-331` – `FR-336`)

- **FR-331 (P0 — Dynamic Green Promotional Badge on `CourseCard.tsx`)**:
  - Update `CourseCard.tsx` and `frontend/messages/{en,ar}.json` (`catalog.bundleValueWithOriginal` & `catalog.bundleValueNote`) so that when `originalBundleCents != null && originalBundleCents > course.bundle_price_cents`, the green promotional badge renders `{price} instead of {originalPrice} • {tickets} draw tickets` (`{price} بدلاً من {originalPrice} • {tickets} تذاكر سحب`), and when `originalBundleCents` is unset or `<= course.bundle_price_cents`, it renders `{tickets} included draw tickets` (`{tickets} تذاكر سحب مرفقة`).
- **FR-332 (P0 — Real-Time Per-Part & Bundle Price Calculation in Admin Course Previews)**:
  - In `frontend/src/app/[locale]/admin/courses/[id]/page.tsx` and `frontend/src/app/[locale]/admin/courses/new/page.tsx`, compute the preview card's `part_price_cents` from the live `priceDollars` input divided by total parts (`Math.ceil(bundleCents / partsCount)` for the first part / `Math.round`) so typing `$13.00` on a 6-part course immediately displays `Part ($2.17)` and `Buy Bundle ($13.00)`.
- **FR-333 (P0 — Self-Contained `part_price_cents` Resolution in `CourseResource.php`)**:
  - Update `backend/app/Http/Resources/CourseResource.php` so `part_price_cents` falls back to `$this->whenLoaded('parts', fn () => $this->parts->min('part_price_cents'))` when `$this->part_price_cents` is not pre-populated on the model instance, ensuring `/api/v1/admin/courses/{id}` and `/api/v1/courses` always return accurate `part_price_cents`.
- **FR-334 (P0 — Dynamic Part Count in `CheckoutBottomSheet.tsx` & `en.json` / `ar.json`)**:
  - Parameterize `checkout.bundleLabel` in `frontend/messages/{en,ar}.json` (`Complete Course Bundle ({parts} Parts)` / `حقيبة الدورة الشاملة ({parts} أجزاء)`) or remove hardcoded `(6 Parts)` so courses with any number of parts display accurately during checkout.
- **FR-335 (P0 — Seeder & `createPart` Pricing Hygiene)**:
  - Update `backend/database/seeders/CourseCatalogSeeder.php` and `backend/app/Services/Admin/AdminCourseService.php` so seeded courses and newly created parts derive `part_price_cents` from `bundle_price_cents` (`intdiv` + `+1¢` remainder to lowest `part_number`) and default `compare_at_price_cents` to `0` instead of `1200`.
- **FR-336 (P0 — Orthographic & CMS Hygiene for `"الرئيسية"` / `"Home"` Nav Item)**:
  - Standardize `nav.courses` in `frontend/messages/ar.json` to `"الرئيسية"` (matching `HeaderHUD.tsx:249`).

---

## 4. Formal User Stories with Acceptance Criteria (`Given / When / Then`)

### User Story 1: Admin Live Card Preview & Saved Pricing Synchronization (US-1)
- **Given** an Admin opens `/en/admin/courses/[id]` for a 6-part course and clicks **Card Preview**,
- **When** the Admin enters `Full Bundle Price = 13.00`, `Original Price = 17.00`, and `Promotional Raffle Tickets = 12`,
- **Then** the Course Card immediately displays `$13.00`, `$17.00` struck-through, `$13.00 instead of $17.00 • 12 draw tickets`, `Part ($2.17)`, and `Buy Bundle ($13.00)`—with zero `$10`, `$12`, or `$2.00` strings.

### User Story 2: Optional Original Price Hidden When Empty (US-2)
- **Given** an Admin clears the **Original Price (USD $) - Optional** field (leaves it empty or `0`) on a `$13.00` course with `12` tickets,
- **When** the Course Card renders in Admin Preview or on the public catalog,
- **Then** no struck-through price is shown, and the green badge displays `12 included draw tickets` (`12 تذاكر سحب مرفقة`).

### User Story 3: Backend Redistribution & Seeder Consistency (US-3)
- **Given** a 6-part course is saved with `bundle_price_cents = 1300` (`$13.00`),
- **When** the backend persists the update in `AdminCourseService::updateCourse()`,
- **Then** Parts 1–4 have `part_price_cents = 217` (`$2.17`) and Parts 5–6 have `part_price_cents = 216` (`$2.16`) such that $4 \times 217 + 2 \times 216 = 1300\text{¢}$ (`$13.00`), and `CourseResource` returns `bundle_price_cents: 1300` and `part_price_cents: 216` (or Part 1's `217`).

---

## 5. Explicitly Out of Scope

- Removing or redesigning any existing buttons, bookmark/share icons, or form inputs on `CourseCard.tsx` or `/admin/courses/[id]`.
- Allowing manual per-part price overrides that break the invariant $\sum \text{part\_price\_cents} = \text{bundle\_price\_cents}$.

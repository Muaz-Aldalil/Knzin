# 02 — Technical Requirements Document (TRD): Dynamic Course Bundle & Part Pricing Synchronization (`033-admin-course-pricing-card-sync`)

## 1. System Topology & Rendering Strategy

- **Frontend Architecture (Next.js 16 App Router + React 19 + TypeScript + `next-intl`)**:
  - **`CourseCard.tsx`**:
    - Renders the course card both on the public catalog (`/[locale]`) and inside the Admin Live Card Preview (`/[locale]/admin/courses/[id]` and `/[locale]/admin/courses/new`).
    - Formats the bundle price (`course.bundle_price_cents`), optional struck-through original price (`course.original_bundle_price_cents`), green value/comparison badge (`bundleValueWithOriginal` when `originalBundleCents > course.bundle_price_cents`, else `bundleValueNote`), left part button (`Part ($X.XX)`), and right bundle CTA (`Buy Bundle ($X.XX)`).
  - **Admin Course Editor (`/[locale]/admin/courses/[id]/page.tsx` & `/[locale]/admin/courses/new/page.tsx`)**:
    - Computes the live preview card props directly from controlled form state (`priceDollars`, `originalPriceDollars`, `promotionalTickets`, `course.parts.length`).
    - Derives the preview per-part price using the exact same integer division rule as the backend: for a course with $N$ parts and `bundleCents`, Part 1's price is `Math.floor(bundleCents / N) + (bundleCents % N > 0 ? 1 : 0)` (`Math.ceil(bundleCents / N)`), so `$13.00` (`1300¢`) across `6` parts displays `Part ($2.17)`.
- **Backend Architecture (Laravel 12 + Eloquent ORM)**:
  - **`AdminCourseService.php`**:
    - `redistributeCoursePricing(Course $course)` divides `bundle_price_cents` across ordered parts (`intdiv($bundleCents, $count)` + `+1¢` for `$index < $surplusCents`) and updates both `part_price_cents` and `display_price_label`.
    - `createCourse()` and `updateCourse()` format `display_price_label` as USD (`formatUsdPrice($bundleCents)` $\rightarrow$ `'$13.00'`).
  - **`CourseResource.php`**:
    - Resolves `part_price_cents` from `$this->part_price_cents` if pre-attached, or falls back to `$this->parts->first()?->part_price_cents` when the `parts` relation is loaded.

---

## 2. Tech Stack Matrix

| Layer | Technology | Role in Feature `033` |
| :--- | :--- | :--- |
| **Frontend Framework** | Next.js 16 (App Router) + React 19 + TypeScript | `CourseCard.tsx`, Admin Course Edit & New pages, Checkout bottom sheet |
| **Internationalization** | `next-intl` (`frontend/messages/en.json`, `ar.json`) | Parameterized ICU message templates for `bundleOffer`, `bundleValueWithOriginal`, `bundleValueNote`, `buyBundle` |
| **Styling & Tokens** | Tailwind CSS v4 + `MASTER.md` Tokens | Logical properties (`ps-*`, `pe-*`, `start-*`, `end-*`, `<bdi dir="ltr">`) |
| **State Management** | TanStack React Query v5 (`useAdminCourses.ts`, `useCatalog.ts`) | Cache invalidation on course/part mutation + 60s catalog staleness |
| **Backend Framework** | Laravel 12 (PHP 8.3/8.4) | `AdminCourseService`, `CourseResource`, `CatalogController`, `AdminCourseController` |
| **Database** | MySQL 8 / MariaDB 10.11 / SQLite (Test) via Eloquent | `courses` (`bundle_price_cents`, `compare_at_price_cents`) & `course_parts` (`part_price_cents`) |

---

## 3. Third-Party APIs & External Dependencies

- **Stripe Checkout (`StripeService`)**: Receives `total_amount_cents` from `OrderService` using the authoritative `courses.bundle_price_cents` (for bundle orders) or `course_parts.part_price_cents` (for single-part orders).
- **Email Notifications (`Resend` / `SMTP`)**: `NewCourseNotification` formats `bundle_price_cents` in USD (`$13.00 USD`).

---

## 4. Security Boundary Invariants

1. **Server-Side Price Authority (Zero Client Price Trust)**:
   - `OrderService::createOrder()` never accepts a price from the client request payload; it reads `$course->bundle_price_cents` or `$coursePart->part_price_cents` directly from the database inside a transaction.
   - `StoreCoursePartRequest` and `UpdateCoursePartRequest` reject client-supplied `part_price_cents` overrides; part prices are exclusively derived from `courses.bundle_price_cents` on the server.
2. **Admin RBAC & Audit Trail**:
   - All course pricing updates require `auth:sanctum`, `admin` middleware, and `manage_platform_settings` capability, recording before/after part prices in `admin_audit_logs` (`course_pricing_redistributed`).
3. ** Zod / Form Input Validation**:
   - `resolveOriginalPriceCents()` enforces that `compare_at_price_cents` is either `0` (hidden) or strictly greater than `bundle_price_cents`.

---

## 5. Performance Budgets

- **LCP (Largest Contentful Paint)**: $\le 2.5\text{s}$ on `/[locale]` and `/[locale]/admin/courses/[id]`.
- **INP (Interaction to Next Paint)**: $\le 50\text{ms}$ for live typing in `Full Bundle Price (USD $)` and `Original Price (USD $)` to update the `CourseCard` preview synchronously without network round-trips.
- **CLS (Cumulative Layout Shift)**: $\le 0.1$ on `CourseCard.tsx` when toggling `Original Price` on or off.

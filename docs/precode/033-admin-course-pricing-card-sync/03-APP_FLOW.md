# 03 — App Flow & UX State Machine (`03-APP_FLOW.md`): Dynamic Course Bundle & Part Pricing Synchronization (`033-admin-course-pricing-card-sync`)

## 1. Route & Endpoint Map

| Surface / Layer | Route / Endpoint | Access Guard | Purpose |
| :--- | :--- | :--- | :--- |
| **Admin Course Edit & Live Preview** | `/[locale]/admin/courses/[id]` | `AdminGuard` (`manage_platform_settings`) | Edit `Full Bundle Price`, `Original Price`, and `Promotional Raffle Tickets` with instant live `CourseCard` preview and read-only derived part prices. |
| **Admin Create New Course** | `/[locale]/admin/courses/new` | `AdminGuard` (`manage_platform_settings`) | Create a new course with live `CourseCard` preview dynamically reflecting the typed bundle price and original price. |
| **Public Course Catalog** | `/[locale]` (`#catalog`) | Public | Renders `CourseCard.tsx` with dynamic bundle price, optional struck-through original price, dynamic green comparison/tickets badge, and derived part price. |
| **Public Course Detail** | `/[locale]/courses/[slug]` | Public | Renders the Golden Full-Package Offer banner and expandable part list with derived part prices. |
| **Public Catalog API** | `GET /api/v1/courses` & `GET /api/v1/courses/{slug}` | Public | Returns `CourseResource` with `bundle_price_cents`, `original_bundle_price_cents`, and `part_price_cents` (60s cache TTL, cleared immediately on Admin save). |
| **Admin Course Update API** | `PATCH /api/v1/admin/courses/{id}` | `auth:sanctum`, `admin` | Updates `bundle_price_cents` & `compare_at_price_cents`, redistributes `part_price_cents` across all parts, clears catalog cache, and returns `CourseResource`. |

---

## 2. Mermaid UX & System State Machine

```mermaid
flowchart TD
    A["Admin Opens /admin/courses/[id] -> General & Pricing"] --> B["Admin Types Full Bundle Price ($13.00) & Original Price ($17.00)"]
    B --> C{"Is Original Price > Bundle Price?"}
    C -->|"Yes ($17.00 > $13.00)"| D["Live Preview Card Shows: $13.00 + Struck $17.00 + '$13.00 instead of $17.00 • 12 draw tickets' + 'Part ($2.17)' + 'Buy Bundle ($13.00)'"]
    C -->|"No / Empty"| E["Live Preview Card Shows: $13.00 + No Strikethrough + '12 included draw tickets' + 'Part ($2.17)' + 'Buy Bundle ($13.00)'"]
    D --> F["Admin Clicks Save Changes (PATCH /api/v1/admin/courses/{id})"]
    E --> F
    F --> G["AdminCourseService::redistributeCoursePricing() Divides 1300c Across 6 Parts (4 x 217c + 2 x 216c = 1300c)"]
    G --> H["Clears Catalog Cache & Invalidates React Query ('admin','course',id & 'courses')"]
    H --> I["Public Storefront & Lesson Paywalls Render Updated $13.00 Bundle and $2.17/$2.16 Part Prices"]
```

---

## 3. The 5-State UI Matrix

Every modified view (`CourseCard`, `/admin/courses/[id]`, `/admin/courses/new`) explicitly covers all 5 UI states (`Idle`, `Loading`, `Success`, `Error`, `Empty`):

| UI State | Visual & Behavioral Specification |
| :--- | :--- |
| **1. Idle** | **Admin Pricing Form**: Shows current saved `Full Bundle Price` (e.g., `13.00`), `Original Price` (e.g., `17.00` or empty), and `Promotional Raffle Tickets` (`12`). **CourseCard**: Shows `$13.00`, optional `$17.00` strikethrough, dynamic green badge, `Part ($2.17)`, and `Buy Bundle ($13.00)`. |
| **2. Loading / Pending** | **Admin Save Button**: Disables submit button and renders `<Loader2 className="w-4 h-4 animate-spin" />` while `PATCH /api/v1/admin/courses/{id}` is in flight. **Catalog View**: Renders 3 pulsing card skeletons while fetching courses. |
| **3. Success** | **Admin Save**: Updates React Query cache (`['admin', 'course', id]` and `['courses']`), updates all part rows in the `Parts & Lessons` tab to `$2.17` / `$2.16`, and displays a green success toast (`General info & pricing saved successfully.`). |
| **4. Error / Rejection** | **Invalid Original Price (`<= Bundle Price`)**: Displays inline rose validation alert (`Original price must be higher than the current bundle price, or leave it empty.`) and blocks form submission. **API Error**: Displays error banner/toast with retry capability. |
| **5. Empty** | **Course With 0 Parts**: `part_price_cents` resolves to `null`, so the left button on `CourseCard` cleanly renders `Part` (`الجزء`) without `($0.00)` or `NaN`. **Catalog Empty State**: Shows `No Vocational Courses Available Currently` with a `Refresh List` CTA. |

---

## 4. Session & Auth Sequence

- Admin pricing mutations require an authenticated Sanctum session (`knzin_auth_token`) with `admin` role and `manage_platform_settings` capability.
- If the admin session expires (`401 Unauthorized`), `AdminShell.tsx` redirects cleanly to `/[locale]/admin/login`.

---

## 5. Edge & Resilience Protocols

- **Non-Divisible Bundle Price Remainder Handling**:
  - When `bundle_price_cents` is not evenly divisible by `parts_count` (e.g., `$13.00 = 1300¢` across `6` parts: `1300 = 6 × 216 + 4`), Parts 1–4 receive `217¢` (`$2.17`) and Parts 5–6 receive `216¢` (`$2.16`).
  - On `CourseCard.tsx`, the representative single-part price displays Part 1's/derived part price (`$2.17`), matching what the admin sees in the Parts tab (`~ $2.17 / part`).
- **Free Course (`$0.00`) Handling**:
  - When `bundle_price_cents === 0`, all parts receive `0¢`, `is_free_course` is `true`, and `CourseCard.tsx` renders `Free` (`مجاني`) instead of `$0.00` checkout buttons.

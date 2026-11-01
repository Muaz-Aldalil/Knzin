# 02 — Technical Requirements Document (TRD): Unified Course Catalog Filtration & Sorting (`039-unified-catalog-filtration`)

## 1. System Topology & Rendering Strategy

- **Server-Side Rendering & Initial Hydration (`frontend/src/app/[locale]/page.tsx` & `server-catalog.ts`)**:
  - `CatalogPage` remains an async Next.js Server Component fetching `getCatalogCoursesServer()` (`GET /api/v1/catalog/courses`, revalidated every `60s`), injecting Schema.org JSON-LD (`buildPlatformJsonLd`), and passing `initialCourses` into `<CatalogClientView initialCourses={courses} />`.
  - Default client state (`selectedCategory = 'all'`, `sortBy = 'featured'`, `savedOnly = false`, `catalogSearchQuery = ''`) matches the server's default `featured` payload ordering (`free courses first -> sort_order ASC -> purchase_count DESC`), guaranteeing zero SSR/CSR hydration mismatch and zero extra network round-trips when switching sorts or toggling `Saved / Bookmarked` on the loaded catalog dataset.
- **Client Filtration & Responsive Control (`CatalogClientView.tsx` & `CatalogFilterControl.tsx`)**:
  - **`CatalogFilterControl.tsx`**: Reusable client component (`Purpose | Reused In | Key Props` header comment) rendering the Funnel trigger button (`data-testid="catalog-funnel-trigger"`), responsive Desktop Radix `DropdownMenu` (`useMediaQuery('(min-width: 768px)')`), and Mobile Vaul `Drawer` bottom sheet (`< 768px`).
  - **Pure Deterministic Sorting Utility (`sortCatalogCourses`)**: Exported pure function in `CatalogFilterControl.tsx` (or `CatalogClientView.tsx`) enabling direct unit/invariant testing across all 6 sort modes (`featured`, `most_purchased`, `newest`, `most_tickets`, `price_asc`, `price_desc`) without DOM mocking overhead.
- **Backend API & Cache Layer (`CatalogController.php`, `CourseResource.php`, `OrderService.php`, `AdminCourseService.php`)**:
  - Single-query `withCount(['orderItems as completed_purchases_count' => fn ($q) => $q->whereHas('order', fn ($oq) => $oq->where('status', 'completed'))])` computes verified completed purchases on `courses` using existing foreign-key indexes (`idx_order_items_course`, `orders.id` PK).
  - `CatalogController::flushCatalogCache()` invalidates cached catalog permutations immediately when `OrderService::fulfillOrder()` completes an order or `AdminCourseService` mutates a course.

---

## 2. Tech Stack Matrix

| Layer | Technology | Role in Feature `039` |
| :--- | :--- | :--- |
| **Frontend Framework** | Next.js 16 (App Router) + React 19 + TypeScript | SSR `CatalogPage` + interactive `CatalogClientView.tsx` & `CatalogFilterControl.tsx` |
| **UI Primitives** | `@/components/ui/dropdown-menu` (Radix) + `@/components/ui/drawer` (Vaul) + `lucide-react` | Anchored desktop Funnel popover (`>= 768px`) and swipeable mobile Funnel bottom sheet (`< 768px`) |
| **Internationalization** | `next-intl` (`frontend/messages/ar.json`, `en.json`) | Bilingual labels for Funnel trigger, 6 sort modes, `Saved / Bookmarked` toggle, active summary, and empty states |
| **Styling & Tokens** | Tailwind CSS v4 + `MASTER.md` Obsidian/Light Tokens | Solid high-contrast surfaces, zero monochrome tint soup, zero `backdrop-blur`, 100% CSS Logical Properties |
| **Client State & Persistence** | React `useState` / `useMemo` + TanStack React Query v5 + `useSavedCourses` (`localStorage`) | Instant client-side sort/filter composition synchronized with `knzin_saved_courses_v1` |
| **Backend Framework** | Laravel 11/12 (PHP 8.3+) + Sanctum | `CatalogController`, `AdminCourseController`, `CourseResource`, `OrderService`, `AdminCourseService` |
| **Database & Cache** | MySQL 8+ / MariaDB / SQLite (Tests) + Laravel Cache (Redis/Database) | Correlated `completed_purchases_count` subquery on `order_items` $\bowtie$ `orders` + 60s cache with event flush |

---

## 3. Third-Party APIs & External Dependencies

- **Zero New External Packages or Third-Party APIs**:
  - Uses existing `@radix-ui/react-dropdown-menu`, `vaul` (`@/components/ui/drawer`), `lucide-react`, and `next-intl` already installed in `frontend/package.json`.
  - No external animation libraries (`framer-motion`, `gsap`, `react-spring`) are imported, preserving `CourseCategoryFiltrationInvariants.test.ts` invariants.

---

## 4. Security Boundary Invariants

1. **Authoritative Purchase Count Integrity (Anti-Spoofing & Financial Truth)**:
   - `completed_purchases_count` counts **strictly** `order_items` whose parent `orders.status = 'completed'` (set exclusively inside server-side webhook/fulfillment transactions in `OrderService::fulfillOrder()`). Pending, expired, failed, or abandoned checkout orders are excluded (`order exists != payment succeeded`).
   - `sales_base_count` remains mutatable exclusively by authenticated Administrators holding `manage_platform_settings` via `AdminCourseController`; public `GET /api/v1/catalog/courses` is strictly read-only.
2. **Query Parameter Whitelisting & SQL Injection Prevention**:
   - `CatalogController::index()` validates `$sort` against an explicit closed allowlist (`['featured', 'most_purchased', 'bestselling', 'newest', 'most_tickets', 'price_asc', 'price_desc']`), falling back safely to `'featured'` for any unrecognized query string—never interpolating raw `$request->query('sort')` into SQL `ORDER BY` expressions.
   - `$limit` remains clamped to `[1, 500]` via integer casting, and `$category` filtering uses parameterized/collection-safe normalized comparison.
3. **Client `localStorage` Resilience (`useSavedCourses`)**:
   - Bookmarked course slugs read via `useSavedCourses()` are sanitized through `readSavedCoursesFromStorage()` (`try/catch` JSON parsing + non-empty string validation) and never alter server-side entitlements or authentication state.
4. **Public Rate Limiting & Cache Shield**:
   - `GET /api/v1/catalog/courses` retains `throttle:120,1` middleware and normalized cache keys (`catalog_courses_index_{allowlistedSort}_{limit}_{categoryHash}`), preventing cache-key explosion from arbitrary query parameters.

---

## 5. Performance Budgets

- **LCP (Largest Contentful Paint)**: $\le 2.5\text{s}$ on `/[locale]` (SSR initial courses payload unchanged; zero blocking client fetch on load).
- **INP (Interaction to Next Paint)**: $\le 50\text{ms}$ when switching any of the 6 Sort options, toggling `Saved / Bookmarked`, or clicking a Category Tab (in-memory `useMemo` over active catalog array + GPU-accelerated `translate3d` category pill).
- **CLS (Cumulative Layout Shift)**: $\le 0.05$ (Funnel button has fixed `h-11` matching Search input `h-11` on the same row).
- **Initial JS Bundle Impact**: $< 3\text{kB}$ gzipped (reuses already-bundled Radix DropdownMenu, Vaul Drawer, and Lucide icons).
- **Database Query Budget**: `0` N+1 queries on `GET /api/v1/catalog/courses` (single `courses` query preserving Feature `038`'s `withMax('parts as part_price_cents', 'part_price_cents')` alongside `withCount(['parts', 'orderItems as completed_purchases_count'])`, cached for 60s).

# 02 — Technical Requirements Document (TRD): Database-Driven News Belt, Restored 4-Tier Rich Draw Cards, Dual-Theme Moving Belt Studio, Streamlined Dark Winner Popup & Admin Draw Controls (`029-draws-cards-belt-theme-and-db-ticker`)

## 1. System Topology & Rendering Strategy

- **Frontend Architecture**: Next.js 16 App Router (`frontend/src/app/[locale]/`) using React 19 Client Components for real-time interactive surfaces ([`ActivityTicker.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/layout/ActivityTicker.tsx), [`DrawsArena.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/draws/DrawsArena.tsx), [`DrawCard.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/draws/DrawCard.tsx), [`AdminMovingBeltStudio.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/draws/AdminMovingBeltStudio.tsx), [`DrawForm.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/admin/DrawForm.tsx), [`WinnerMetadataForm.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/admin/WinnerMetadataForm.tsx)) backed by TanStack Query (`@tanstack/react-query`) and [`api-client.ts`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/lib/api-client.ts).
- **Backend Architecture**: Laravel 11 REST API ([`ActivityController.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Controllers/ActivityController.php), [`DrawController.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Controllers/DrawController.php), [`AdminDrawController.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Controllers/Admin/AdminDrawController.php), [`AdminDrawWinnerController.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Controllers/Admin/AdminDrawWinnerController.php), [`DrawLifecycleService.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/Admin/DrawLifecycleService.php), [`OrderService.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/OrderService.php)) with Eloquent ORM and MySQL 8 persistence.
- **Locale Negotiation Protocol**: [`frontend/src/lib/api-client.ts`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/lib/api-client.ts) injects both `X-Locale: ar|en` and `Accept-Language: ar|en` derived from the active URL pathname (`/ar/*` vs `/en/*`). [`DrawResource.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Resources/DrawResource.php) evaluates `$request->header('X-Locale')` first and normalizes `display_iqd_label` to USD-only (`$100,000 USD`, `$30,000 USD`, `$6,000 USD`, `$100 USD`).

---

## 2. Tech Stack Matrix & API Contracts

| Layer | Technology / Component | Role in Feature `029` |
| :--- | :--- | :--- |
| **Database** | MySQL 8.0 (`draws`, `prizes`, `draw_winners`, `tickets`, `orders`, `order_items`, `courses`) | Stores `draw_winners.belt_spin_seconds` (`SMALLINT UNSIGNED DEFAULT 12`), 4 active draw tiers (`monthly`, `weekly`, `daily`, `hourly`), completed orders, and active courses (`courses.is_active = true`). |
| **Backend API** | Laravel 11 (`ActivityController`, `DrawController`, `AdminDrawController`, `AdminDrawWinnerController`) | Serves `/api/v1/activity/recent`, `/api/v1/draws/active`, `/api/v1/admin/draws/{id}/belt-pool`, `PATCH /api/v1/admin/draws/{id}`, `PATCH /api/v1/admin/draws/{id}/winner`, and `POST /api/v1/admin/draws/{id}/execute-live`. |
| **Frontend State** | TanStack React Query v5 (`useActivityFeed.ts`, `useDraws.ts`, `useAdminDraws.ts`) | Immediate mount fetch (`initialDataUpdatedAt: 0`, `staleTime: 15_000`) for activity feed; cache invalidation across `['draws']` and `['admin', 'draws']` on admin mutations. |
| **Styling & Motion** | Tailwind CSS + CSS Custom Properties (`DESIGN.md`) + `requestAnimationFrame` + Web Audio API | Light/Dark theme surfaces on `AdminMovingBeltStudio`, restored `16:10` hero `DrawCard`, GPU `translate3d` belt physics, and `rotateY` 3D Winner Popup. |

### Key Endpoint Contracts
1. **`GET /api/v1/activity/recent` ([`ActivityController::recent()`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Controllers/ActivityController.php))**:
   - Returns JSend `{ status: "success", data: { events: ActivityEvent[], meta: { total, has_live_orders, polled_at } } }`.
   - Event IDs are generated using `hash('sha256', ...)` (never `md5()`) and strictly match `/^evt_(ord|drw|blt)_[a-f0-9]{12}$/`.
   - Queries:
     1. Published upcoming/active draws (`Draw::published()->whereIn('status', ['upcoming', 'active', 'locked'])->where('ends_at', '>', $now)` -> `transformDraw`).
     2. Concluded published draw winners (`DrawWinner::with(['draw.prize', 'prize'])->whereHas('draw', fn ($q) => $q->where('is_published', true))->orderByDesc('drawn_at')->limit(5)` -> `transformWinner` with `evt_drw_` ID).
     3. Completed orders (`Order::with(['items.course'])->where('status', 'completed')->orderByDesc('created_at')->limit(10)` -> `transformOrder` with anonymous non-PII copy and `evt_ord_` ID).
     4. Active courses (`Course::where('is_active', true)->orderByDesc('created_at')->limit(6)` -> `transformCourse` using `bundle_promotional_tickets` and `evt_blt_` ID when `has_live_orders` is `false`, falling back to `getCuratedBulletins()` if no active courses exist).
2. **`GET /api/v1/admin/draws/{drawId}/belt-pool` ([`AdminDrawWinnerController::beltPool()`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Controllers/Admin/AdminDrawWinnerController.php#L43-L55))**:
   - Read-only (`GET` side-effect-free). Supports UUID or tier alias via [`Draw::findOrFailByIdOrAlias()`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Models/Draw.php#L207-L253) (`draw-daily-active`, `draw-weekly-active`, `draw-monthly-grand`, `draw-hourly-active`).
   - Returns `84` strictly unique `#KNZ-...` serials with the winning serial at `landing_index = 64` and `winner.belt_spin_seconds` (`3..120`, default `12`).
3. **`PATCH /api/v1/admin/draws/{id}/winner` ([`AdminDrawWinnerController::update()`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Controllers/Admin/AdminDrawWinnerController.php#L24-L37))**:
   - Accepts `selection_mode` (`targeted` | `random_real`), `target_ticket_serial`, `winner_masked_name`, `winner_governorate`, `prize_delivered`, `stream_recording_url`, and `belt_spin_seconds` (`integer|min:3|max:120`).
4. **`PATCH /api/v1/admin/draws/{id}` ([`AdminDrawController::update()`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Controllers/Admin/AdminDrawController.php))**:
   - Accepts `title_ar`, `title_en`, `tier` (`hourly` | `daily` | `weekly` | `monthly`), `starts_at`, `ends_at`, `broadcast_url`, `is_published`, and `prize` fields.

---

## 3. Security Boundary Invariants (`/backend-identity`, `/pest-security-guard`)

1. **Strict Admin Capability Enforcement (`manage_platform_settings`)**:
   - Backend routes `/api/v1/admin/draws/*` are protected by `auth:sanctum` and `admin.capability:manage_platform_settings` (`401` unauthenticated, `403` non-admin).
   - Frontend [`AdminMovingBeltStudio.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/draws/AdminMovingBeltStudio.tsx) verifies `useAdminSession()` and returns `null` for non-admins.
   - Public `GET /api/v1/draws/active` strips `pointer_target_serial` (`null`) while a draw is active so the pre-configured winning ticket is never exposed to non-admin clients before draw completion.
2. **Zero PII & Cryptographic Hash Discipline (`ActivityApiTest` + `/pest-security-guard`)**:
   - [`ActivityEventResource.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Resources/ActivityEventResource.php) never serializes `user->display_name`, `user->email`, `order->id`, `order->order_number`, `user_id`, or `terms_agreed_ip`, and uses `hash('sha256', ...)` exclusively (never `md5()`).
3. **Side-Effect-Free `GET` & Schedule Lock Boundary (`Invariant D4`)**:
   - [`DrawLifecycleService::buildBeltPool()`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/Admin/DrawLifecycleService.php#L527-L629) constructs an in-memory `DrawWinner` fallback when `$draw->winner` is null, never inserting or mutating `DrawWinner` rows during a `GET` request.
   - [`DrawLifecycleService::update()`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/Admin/DrawLifecycleService.php#L72-L135) enforces `Invariant D4` (`409 Conflict`) when a canonical winner exists on a non-active draw (`status === 'completed'` or `'upcoming'`), while permitting schedule adjustments (`starts_at` / `ends_at`) on `active` and `locked` draws.

---

## 4. Performance Budgets

- **Largest Contentful Paint (LCP)**: `<= 2.5s` on `/[locale]/draws` using responsive `sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"` on `DrawCard` `<Image />`.
- **Cumulative Layout Shift (CLS)**: `<= 0.1` via fixed `aspect-[16/10]` hero containers on `DrawCard` and fixed `h-[156px]` conveyor housing on `AdminMovingBeltStudio`.
- **Interaction to Next Paint (INP)**: `<= 200ms` with `60fps` GPU-composited `translate3d` belt motion (`will-change-transform`).
- **Database Query Budget**: Zero N+1 queries on `/api/v1/activity/recent` (`Order::with(['items.course'])`, `DrawWinner::with(['draw.prize', 'prize'])`, `Draw::with('prize')`) cached with event-driven `Cache::forget('knzin_activity_feed')`.

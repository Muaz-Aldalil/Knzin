# 02 — Technical Requirements Document (TRD): Admin-Only Moving-Belt Live Broadcast Studio & Clean Raffle Arena (`028-admin-moving-belt-and-clean-raffle`)

## 1. System Topology & Rendering Strategy

- **Frontend Architecture (`frontend/`)**:
  - **Next.js 16 App Router (`/[locale]/raffle/page.tsx`)**: Server Component entry point setting request locale (`setRequestLocale(locale)`) and rendering `<DrawsArena />`.
  - **Client Interactive Arena (`DrawsArena.tsx`)**:
    - Evaluates admin session state via `useAdminSession()`.
    - Conditionally mounts `<AdminMovingBeltStudio />` **strictly** when `!isUnauthenticated && !isForbidden && can('manage_platform_settings')`.
    - Renders the 3 sleek Cash Prize Cards (`DrawCard.tsx`) and the Last 10 Cash Draw Winners table (`#hall-of-fame`).
  - **GPU-Accelerated Moving Belt & 3D Flip Engine (`AdminMovingBeltStudio.tsx`)**:
    - Uses `requestAnimationFrame` with deterministic time-normalized kinematics (`t ∈ [0, 1]`) and `transform: translate3d(+Xpx, 0, 0)` (`will-change: transform`) for `60fps` jitter-free **Left-to-Right (`→`)** horizontal rolling.
    - **Left-to-Right (`→`) Coordinate & Off-Screen Index Math**:
      - Belt strip arranges `84` cards (`index 0..83`, card width `136px` + `10px` gap = `146px` stride) using `flex-row-reverse` (so increasing index `i` extends off-screen to the **left** at `-i * 146px`, while initial visible slots `0..9` sit inside the viewport at `translate3d(0px, 0, 0)`).
      - `LANDING_INDEX = 64` starts deep off-screen to the **left** (`~9,344px` outside the left edge of the viewport—never visible in initial slots `0..15`, center slots `3..7`, or tail slots `75..83`).
      - During Step 2 (`rolling`), `translate3d(+Xpx, 0, 0)` increases positively so cards physically travel **Left-to-Right (`→`)** across the viewport until `LANDING_INDEX = 64` enters from the left and decelerates dead-center under the fixed pointer (`▼` / `▲`).
    - Uses Web Audio API (`AudioContext` oscillator + gain envelope) for zero-latency mechanical tick clicks when each `146px` card boundary crosses the center needle, typewriter key clicks during Step 1, and a celebratory major triad fanfare on Step 3 winner lock.
    - Uses CSS 3D perspective (`perspective: 1200px`, `transform-style: preserve-3d`, `@keyframes winnerCardFlip3D`) and a lightweight canvas/CSS confetti particle burst for the center Winner Card overlay.
- **Backend Architecture (`backend/`)**:
  - **Laravel 11 API (`AdminDrawWinnerController.php`, `DrawLifecycleService.php`, `DrawController.php`, `DrawWinnerResource.php`)**:
    - `GET /api/v1/admin/draws/{drawId}/belt-pool`: Returns `84` strictly unique ticket serials from MySQL `tickets` (`status = 'active'`) plus the authoritative `winner` payload configured in `/admin/draws/[id]`.
    - `POST /api/v1/admin/draws/{drawId}/execute-live`: Atomically publishes the winner with `drawn_at = now()` so `/api/v1/draws/concluded` immediately surfaces this winner at **`#1` in the `Last 10 Cash Draw Winners` table** while preserving the active rolling draw (`status = 'active'`) so the Daily (`$6,000`), Weekly (`$30,000`), and Monthly (`$100,000`) Cash Prize Cards never disappear from `/api/v1/draws/active`, `/ar/raffle`, or `HeroGrandPrizeCountdown`. Re-spinning the same draw during recording (`Spin Again`) idempotently updates the same concluded snapshot without creating duplicate rows.
    - `DrawWinnerResource.php`: Exposes both `governorate` and `country_code` (2-letter ISO code) so `countryCodeToFlagEmoji` renders the winner's country flag in both the 3D Winner Card overlay and the Last 10 Winners table.

---

## 2. Tech Stack Matrix

| Layer | Technology / Library | Role in `028-admin-moving-belt-and-clean-raffle` |
| :--- | :--- | :--- |
| **Frontend Framework** | Next.js 16 (App Router) + React 19 + TypeScript | Server/Client component boundary, hooks, and strict typing |
| **Styling & Motion** | Tailwind CSS v4 + CSS 3D Transforms + `requestAnimationFrame` | `moving belt.mp4` radial card glows, horizontal conveyor kinematics, 3D card flip, and confetti sprinkles |
| **Audio Synthesis** | Browser Native `Web Audio API` (`AudioContext`) | Zero-network-cost typewriter clicks, conveyor needle ticks, and winner fanfare chord |
| **Internationalization** | `next-intl` (`ar` RTL / `en` LTR) | Bilingual UI strings with `<bdi dir="ltr">` isolation on serials, timers, and USD amounts |
| **Backend API** | Laravel 11 (PHP 8.3/8.4) + Sanctum | Admin-gated `belt-pool` & `execute-live` endpoints + public `active` / `concluded` draw feeds |
| **Database** | MySQL (`knzin_db` — `draws`, `draw_winners`, `tickets`, `prizes`) | Real unique ticket serial retrieval and atomic winner publication |

---

## 3. Third-Party APIs & External Dependencies

- **Zero New External NPM Packages Required**:
  - All moving-belt physics (`requestAnimationFrame`), 3D card flip animations, celebratory confetti sprinkles, and audio synthesis (`AudioContext`) use native browser primitives (adhering to `engineering-workflow` Law 4: *Surgical Parsimony*).

---

## 4. Security Boundary Invariants

1. **Anti-Leakage Admin Role Gate**:
   - Regular users (`!isAdmin`) on `/[locale]/raffle` never mount `AdminMovingBeltStudio` and cannot call `/api/v1/admin/draws/{drawId}/belt-pool` or `/api/v1/admin/draws/{drawId}/execute-live` (protected by `auth:sanctum`, `admin.principal`, and `admin.capability:manage_platform_settings`).
2. **Public `DrawResource` Sanitization**:
   - Public `/api/v1/draws/active` must NOT leak pre-configured `pointer_target_serial` to unauthenticated visitors before a draw is concluded; `belt-pool` is served exclusively through the authenticated `/api/v1/admin/draws/{drawId}/belt-pool` route.
3. **100% Unique Serial Guarantee (`Zero Duplicate Serials`)**:
   - Both the backend `belt-pool` builder and the frontend belt array constructor enforce a strict `Set<string>` uniqueness invariant across all `84` belt cards, and strip `winning_ticket_serial` from all non-landing indices so the winning serial appears **only once** at `LANDING_INDEX = 64`.
4. **Hidden Off-Screen Winner Invariant**:
   - The winning ticket is never placed in visible initial slots (`0..15`), center slots (`4..8`), or tail slots (`75..83`). It is pinned to `LANDING_INDEX = 64`, which remains completely outside the `overflow-hidden` viewport until the final deceleration phase.

---

## 5. Performance Budgets

- **LCP (Largest Contentful Paint)**: `<= 2.0s` on `/ar/raffle` (improved further by removing heavy stock images and 3 redundant CMS/Legal/KYC sections).
- **Animation Frame Rate**: Locked `60fps` (`16.6ms` frame budget) during both the Typewriter reveal and the Moving Belt roll by driving horizontal movement via a single GPU-composited container transform (`translate3d`).
- **CLS (Cumulative Layout Shift)**: `0.00` (fixed belt container height `h-[156px]`, fixed card dimensions `w-[136px] h-[128px]`, and `tabular-nums` on all serials and countdowns).

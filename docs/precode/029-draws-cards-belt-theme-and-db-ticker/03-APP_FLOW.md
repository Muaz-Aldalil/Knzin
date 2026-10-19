# 03 — Application Flow & 5-State UI Matrix (`029-draws-cards-belt-theme-and-db-ticker`)

## 1. Route Map

| Route Pattern | Access Level | Primary Components / Controllers Touched |
| :--- | :--- | :--- |
| `/[locale]` (`/ar`, `/en`) | Public & Authenticated | `ActivityTicker.tsx`, `useActivityFeed.ts`, `HeroGrandPrizeCountdown.tsx` |
| `/[locale]/draws` & `/[locale]/raffle` | Public & Admin | `DrawsArena.tsx`, `DrawCard.tsx`, `DrawTermsAccordion.tsx`, `AdminMovingBeltStudio.tsx` |
| `/[locale]/admin/draws/[id]` | Admin (`manage_platform_settings`) | `frontend/src/app/[locale]/admin/draws/[id]/page.tsx`, `DrawForm.tsx`, `WinnerMetadataForm.tsx` |
| `GET /api/v1/activity/recent` | Public GET API | `ActivityController::recent()`, `ActivityEventResource.php` |
| `GET /api/v1/draws/active` | Public GET API | `DrawController::active()`, `DrawResource.php` |
| `GET /api/v1/admin/draws/{drawId}/belt-pool` | Admin GET API | `AdminDrawWinnerController::beltPool()`, `DrawLifecycleService::buildBeltPool()` |
| `PATCH /api/v1/admin/draws/{id}` | Admin PATCH API | `AdminDrawController::update()`, `DrawLifecycleService::update()` |
| `PATCH /api/v1/admin/draws/{id}/winner` | Admin PATCH API | `AdminDrawWinnerController::update()`, `DrawLifecycleService::updateWinnerMetadata()` |
| `POST /api/v1/admin/draws/{drawId}/execute-live` | Admin POST API | `AdminDrawWinnerController::executeLive()`, `DrawLifecycleService::executeLiveDraw()` |

---

## 2. Mermaid Flowchart — End-to-End News Belt, 4-Tier Draws Arena, Studio & Admin Config

```mermaid
flowchart TD
    subgraph PublicApp["Public App Shell & /[locale]/draws"]
        MountTicker["App Mounts ActivityTicker"] --> FetchActivity["useActivityFeed Fetches GET /api/v1/activity/recent<br/>(initialDataUpdatedAt: 0)"]
        FetchActivity --> QueryMySQL["ActivityController Queries MySQL:<br/>1. Completed Orders (Anonymous)<br/>2. Concluded Draw Winners (#KNZ-...)<br/>3. Active Draw Alerts<br/>4. Published Courses"]
        QueryMySQL --> RenderMarquee["ActivityTicker Scrolls Live Bilingual Events"]

        VisitDraws["Visitor Opens /[locale]/draws"] --> FetchActiveDraws["useActiveDraws Sends X-Locale Header<br/>to GET /api/v1/draws/active"]
        FetchActiveDraws --> Grid4Cards["DrawsArena Renders 4 Restored DrawCards in lg:grid-cols-3:<br/>1. Monthly ($100,000 USD)<br/>2. Weekly ($30,000 USD)<br/>3. Daily ($6,000 USD)<br/>4. Hourly ($100 USD)"]
        Grid4Cards --> HallOfFame["Renders Last 10 Cash Draw Winners Table (#1–#10)"]
    end

    subgraph AdminConfig["Admin Dashboard /[locale]/admin/draws/[id]"]
        EditDraw["Admin Edits starts_at / ends_at in DrawForm"] --> SaveDraw["PATCH /api/v1/admin/draws/{id}<br/>Updates Schedule & Busts knzin_activity_feed Cache"]
        SaveDraw --> Grid4Cards

        EditWinner["Admin Sets Winner & Belt Spin Timeout (8s/12s/15s/20s/Custom)<br/>in WinnerMetadataForm"] --> SaveWinner["PATCH /api/v1/admin/draws/{id}/winner<br/>Persists draw_winners.belt_spin_seconds"]
    end

    subgraph AdminStudio["Admin-Only Moving-Belt Studio on /[locale]/draws"]
        SaveWinner --> LoadPool["GET /api/v1/admin/draws/{id}/belt-pool<br/>(Side-Effect-Free Read of 84 Unique Tickets + belt_spin_seconds)"]
        LoadPool --> StudioReady["Light/Dark Theme Studio Ready:<br/>4 Tier Tabs (Daily $6K | Weekly $30K | Monthly $100K | Hourly $100)<br/>Flat Glow-Free Ticket Cards (#KNZ-••••)"]
        StudioReady --> ClickSpin["Admin Clicks Start Live Draw"]
        ClickSpin --> Step1["Step 1: Typewriter Reveal of 84 Unique #KNZ Serials"]
        Step1 --> Step2["Step 2: Conveyor Roll Over Configured belt_spin_seconds<br/>Locks Winning Ticket at LANDING_INDEX = 64"]
        Step2 --> Step3["Step 3: Streamlined Dark (#131726) Winner Popup Flips Open<br/>Shows ONLY: Cup + #KNZ Serial + $ Prize + Close & View Table"]
        Step3 --> PublishWinner["POST /api/v1/admin/draws/{id}/execute-live<br/>Publishes Winner to #1 in Table & Busts Activity Cache"]
        PublishWinner --> HallOfFame
        PublishWinner --> FetchActivity
    end
```

---

## 3. The 5-State UI Matrix (`Idle`, `Loading`, `Success`, `Error`, `Empty`)

| Component / View | `Idle` State | `Loading` State | `Success` State | `Error` State | `Empty` State |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Global News Belt (`ActivityTicker.tsx`)** | Displays the sticky `h-10` top bar with the live emerald indicator dot and smooth horizontal marquee track. | Immediately fetches `GET /api/v1/activity/recent` on mount (`initialDataUpdatedAt: 0`) while showing initial fallback events with zero layout shift. | Continuously scrolls real MySQL events (anonymous enrollments, `#KNZ-...` winners, active draw alerts, published courses); pauses on hover/focus. | Retains the last valid event list or canonical fallback bulletins if `/api/v1/activity/recent` fails, retrying automatically every 30s. | If `orders` is empty, automatically populates from concluded `draw_winners`, active `draws`, and published `courses` so the belt is never blank. |
| **2. Restored 4-Tier Draw Cards (`DrawCard.tsx` in `DrawsArena.tsx`)** | Renders 4 rich cards (`Monthly $100K`, `Weekly $30K`, `Daily $6K`, `Hourly $100`) in `lg:grid-cols-3` with `16:10` hero image, USD badge, title, 2-line description, `CountdownClock`, `SeedCommitmentBadge`, CTA button, and collapsed `DrawTermsAccordion`. | Renders 3 matching `h-[520px]` skeleton cards (`animate-pulse bg-surface-secondary/50 border border-border-subtle rounded-2xl`) while `/api/v1/draws/active` loads. | Live countdown ticks every second (`tabular-nums`); expanding `DrawTermsAccordion` reveals localized legal terms; clicking the CTA routes to `/${locale}/courses`. | Falls back seamlessly to localized `MOCK_ACTIVE_DRAWS` (all 4 tiers in USD) if the backend API is unreachable. | When a draw is within 5 minutes of execution or `status === 'locked'`, replaces the countdown digits with `PulsatingLockBadge`. |
| **3. Admin Moving-Belt Studio (`AdminMovingBeltStudio.tsx`)** | Renders in Light Mode (`bg-surface`) or Dark Mode (`dark:bg-[#0b0e18]`) with 4 tier tabs (`Daily $6K`, `Weekly $30K`, `Monthly $100K`, `Hourly $100`), `Tick Audio On`, `Start Live Draw`, and flat glow-free `#KNZ-••••` cards on the belt. | Clicking `Start Live Draw` locks the button (`Spinning...`), runs Step 1 Typewriter serial reveal (`~1.5s`), and runs Step 2 Left-to-Right conveyor roll for `belt_spin_seconds` (`3–120s`). | Stops dead-center on `LANDING_INDEX = 64`, bursts confetti sprinkles, flips open the dark (`#131726`) Winner Popup, and publishes the winner to `#1` in the Last 10 Winners table. | If `/belt-pool` or `/execute-live` fails, uses deterministic unique fallback serials and still publishes the optimistic `#1` winner row to the table on `/draws`. | Returns `null` (zero DOM output) when `!isAdmin` (`isUnauthenticated || isForbidden || !can('manage_platform_settings')`). |
| **4. Streamlined Dark Winner Popup (`winner-3d-flip-card`)** | Hidden (`showWinnerPopup = false`) while belt is stationary, typing, or rolling. | Animates into the center viewport via `knzinWinnerFlip3D` (`rotateY(-540deg -> 0deg)`) over `850ms`. | Displays a flat matte dark card (`bg-[#131726] border-2 border-amber-400`) containing **only**: Trophy Cup, `#KNZ-...` serial, `$X,XXX USD` prize amount, and `Close & View Table` button. | If prize label is missing from API payload, falls back to the selected tier's canonical USD amount (`$100,000 USD`, `$30,000 USD`, `$6,000 USD`, `$100 USD`). | Clicking `Close & View Table` closes the popup and smoothly scrolls to `#hall-of-fame`. |
| **5. Admin Draw & Winner Config (`DrawForm.tsx` & `WinnerMetadataForm.tsx`)** | Displays unlocked `starts_at` and `ends_at` date-time inputs on active/locked draws in `DrawForm` and `Belt Spin Timeout (sec)` presets (`8s`, `12s`, `15s`, `20s` + custom `3–120s` input) in `WinnerMetadataForm`. | Disables submit button and shows spinner icon (`<Loader2 className="animate-spin" />`) while `PATCH /api/v1/admin/draws/{id}` or `PATCH /api/v1/admin/draws/{id}/winner` is in flight. | Invalidates `['admin', 'draws']` and `['draws']` caches and shows a confirmation toast (`Toast` — never `window.alert()`). | Displays inline field validation errors (`422`) or conflict message (`409` if attempting to edit dates on a completed draw) inside an inline alert banner. | When a draw has no existing `DrawWinner` row yet, initializes `WinnerMetadataForm` with default `selection_mode = 'targeted'` and `belt_spin_seconds = 12`. |

---

## 4. Session & Auth Sequence

1. **Public Visitor / Regular Learner**:
   - Visits `/ar/draws` or `/en/draws`.
   - `useAdminSession()` resolves `isAdmin = false`; `AdminMovingBeltStudio` returns `null`.
   - Visitor sees the database-driven `ActivityTicker`, the 4 restored `DrawCard` items in a `lg:grid-cols-3` grid, and the Last 10 Winners table.
2. **Authenticated Administrator (`manage_platform_settings`)**:
   - Opens `/[locale]/admin/draws/[id]` to adjust `starts_at` / `ends_at`, configure the winning ticket (`targeted` or `random_real`), and set `Belt Spin Timeout (sec)` (`8s`–`120s`).
   - Opens `/[locale]/draws` in either Light Mode or Dark Mode, selects any of the 4 tier tabs (`Daily $6,000`, `Weekly $30,000`, `Monthly $100,000`, `Hourly $100`), clicks `Start Live Draw`, and clicks `Close & View Table` on the streamlined dark Winner Popup to inspect the new `#1` winner row.

---

## 5. Edge & Resilience Protocols

- **Side-Effect-Free `GET /belt-pool`**: Viewing `/[locale]/draws` as an Admin never mutates `draw_winners`, preventing accidental schedule locks before a draw is completed.
- **Immediate Cross-Tab Cache Busting**: Saving draw dates or winner metadata in `/admin/draws/[id]` invalidates both admin and public React Query keys (`['draws']`, `['admin', 'draws']`) and busts Laravel's `knzin_activity_feed` cache.

# App Flow & State Machine: 038-fullstack-performance-optimization

## 1. Route Map & Navigation Hierarchy

| Route Path | Access Level | Rendering & Caching Strategy | Next Potential Routes |
| :--- | :--- | :--- | :--- |
| `/[locale]` | Public | SSR `Promise.all` (`catalog`, `site-wide CMS`, `active draws`) hydrated into React Query (`staleTime: 60s`) | `/[locale]/courses/[slug]`, `/[locale]/draws`, `/[locale]/auth/login` |
| `/[locale]/courses/[slug]` | Public | SSR course detail (`revalidate: 60`) + lazy-loaded `CheckoutBottomSheet` | `/[locale]/courses/[slug]/learn`, `/[locale]/orders/[orderNumber]` |
| `/[locale]/draws` & `/[locale]/raffle` | Public | Fast `4s` live-belt sync active while mounted; cached `/draws/active` (`5s`) & `/draws/concluded` (`30s`) | `/[locale]`, `/[locale]/courses/[slug]` |
| `/[locale]/courses/[slug]/learn` | Protected / Free Part 1 | Signed `/api/v1/media/*` inline streams (`private, no-store`), client timestamp resume | `/[locale]/courses/[slug]`, `/[locale]/profile` |
| `/[locale]/profile` & `/[locale]/tickets` | Authenticated | Full wallet & ticket ledger query (`summary=0`) runs on demand when opened | `/[locale]/affiliate`, `/[locale]/account/kyc` |
| `/[locale]/admin/*` | Admin RBAC | Dynamic PHP-FPM pool + consolidated single-pass SQL analytics + batched media chunk uploads | `/[locale]/admin/analytics`, `/[locale]/admin/courses/[id]`, `/[locale]/admin/draws` |
| `/storage/{folder}/{file}` | Split Public / Protected | Nginx direct static delivery (`public, max-age=86400`) for public image folders; Laravel `no-store` inline guard for course media | Embedded `<img>`, `<audio>`, `<video>`, `PDF.js` |

---

## 2. Full-Stack Request & Caching State Machine

```mermaid
flowchart TD
    Visitor["Browser Request: /[locale]"] --> Nginx["Nginx Unified Proxy (:PORT)"]
    Nginx -->|"Static /_next/* or /storage/(courses|draws|prizes|general|avatars)/*"| DiskCheck{"File on Disk?"}
    DiskCheck -->|"Yes (< 1ms)"| StaticHit["Serve Direct with Cache-Control: public, max-age=86400"]
    DiskCheck -->|"No (Post-Redeploy Cold Miss)"| StorageFallback["PublicStorageFallbackController -> Rehydrate from DB Chunks Once"]
    StorageFallback --> StaticHit

    Nginx -->|"Page Route /[locale]"| NextSSR["Next.js 16 Server Component"]
    NextSSR -->|"Parallel Loopback Fetch (revalidate: 30s-60s)"| LaravelCache["Laravel Compiled Routes + Short-TTL Cache"]
    LaravelCache -->|"Cache Miss"| PersistentPDO["Persistent SSL PDO -> Aiven MySQL (Composite Indexes)"]
    PersistentPDO --> LaravelCache
    LaravelCache --> HydrateUI["Hydrate CatalogClientView + SiteFrame with initialDataUpdatedAt"]

    HydrateUI --> AdaptivePoll{"On /draws or /raffle OR Draw <= 300s?"}
    AdaptivePoll -->|"Yes"| FastSync["Poll /api/v1/draws/live-belt every 4s"]
    AdaptivePoll -->|"No (Quiet Browse)"| QuietSync["Poll /api/v1/draws/live-belt every 30s (Paused when Tab Hidden)"]

    HydrateUI --> UserAction{"User Opens Drawer / Modal?"}
    UserAction -->|"Bell Clicked"| LazyNotif["Lazy-Load NotificationDrawer + Fetch Paginated /notifications"]
    UserAction -->|"Ticket Pill Clicked"| LazyTickets["Lazy-Load TicketLedgerDrawer + Fetch Full /user/tickets"]
    UserAction -->|"Buy Clicked"| LazyCheckout["Lazy-Load CheckoutBottomSheet"]
```

---

## 3. The 5-State (+ RTL/Edge) UI Completeness Matrix

Every optimized surface preserves deterministic state transitions across all 5 canonical UI states plus bidirectional RTL/LTR boundaries:

| View / Workflow | Idle | Loading / Pending | Success | Error / Rejection | Empty | RTL / Edge Boundary |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Homepage Storefront & CMS (`/[locale]`)** | Pre-hydrated SSR courses, CMS headline, and grand-prize countdown rendered at `t=0ms` with zero layout shift. | Shimmer skeleton cards (`bg-surface-secondary animate-pulse`) shown only if SSR backend timed out and client retry is in flight. | Instant category tab filtering and search ranking in memory; CMS update banner offered non-disruptively if background revision changes. | Inline localized retry card with `RotateCw` button (`إعادة المحاولة` / `Retry`) if catalog API is unreachable. | Clean localized empty-catalog state (`BookOpen` notice) when zero courses match active filter/search. | Logical padding (`ps-10 pe-4`), `<bdi dir="ltr" class="font-mono tabular-nums">` on all `$` prices and timers. |
| **Smart Live-Draw Belt Sync (`LiveDrawImminentNotifier` & `DrawsArena`)** | Quiet `30s` heartbeat on non-draw pages; `0` network calls when browser tab is hidden or offline. | Smooth GPU `translate3d` belt acceleration (`will-change-transform`) when live spin or `<= 60s` countdown begins. | Deduplicated top slide-down toast (`sessionStorage` + in-memory Set) deep-linking to `#admin-moving-belt-studio` and locking pointer on winning `#KNZ` serial. | Silent catch on transient background poll timeout without interrupting learner study or checkout. | Displays canonical empty track / upcoming schedule state when zero active published draws exist. | RTL-aware belt coordinate math and `<bdi dir="ltr">` isolation on `#KNZ-26-XXXX-YYYY` serials. |
| **Header Notification Bell & Ticket Badge (`HeaderHUD`)** | Displays `unreadCount` (`9+` cap) and `totalTickets` badge using lightweight summary queries; drawers unmounted. | Dynamic chunk import + subtle spinner inside drawer body while first page of notifications or full ticket ledger loads on open. | Optimistic `markAsRead` / `markAllAsRead` badge decrement and full wallet/ticket list display. | Automatic rollback of optimistic unread count on network failure + localized Sonner error toast; `401` clears stale token cleanly. | Localized empty inbox / zero-tickets state with primary CTA to explore courses. | Logical drawer anchoring (`side={isRtl ? 'left' : 'right'}`), `z-[45]` mobile bottom bar tap clearance. |
| **Admin Financial Analytics (`/[locale]/admin` & `/admin/analytics`)** | Active period pill (`7d`, `15d`, `30d`, `this_month`, `all`) selected with GPU sliding tab indicator. | Previous period data stays visible (`placeholderData: keepPreviousData`) with subtle loading indicator during period switch—zero full-page blank flash. | Instant render of 4 KPI cards, Daily Breakdown Table, and Last 10 Winners Audit Table from single-pass SQL / 15s cache. | Localized error banner with 1-click refetch and preserved period query parameter; `403` redirects non-privileged users. | Zero-value `$0.00` KPI cards and empty-period table message when selected date range has zero orders. | Responsive truncated table cells, `<bdi dir="ltr">` on USD figures, UTF-8 BOM Excel-safe Arabic CSV export. |
| **Admin Media Upload & In-App Lesson Stage (`AdminMediaController` & `LessonPlayer`)** | Modality switches (`video`, `audio`, `pdf`) ready; sticky audio bar and embedded PDF/video stage initialized at saved resume timestamp. | Upload progress indicator during batched chunk persistence; shimmer stage placeholder (never solid black flash) while signed media stream buffers. | Instant preview URL binding (`/storage/...` for cover images; signed inline `/api/v1/media/*` for lesson media) and debounced playback progress save. | 3-layer binary magic-byte rejection returns `422` localized error toast without corrupting existing course part URLs; `403` paywall redirects locked parts to `?buyPart=N`. | Graceful notice when a course part has only subset modalities enabled (e.g. Audio + PDF without Video). | RTL-safe switch hit targets (`shrink-0`, `min-h-11`), zero `<a download>` controls anywhere (`Law 6`). |

---

## 4. Session & Auth Sequence Optimization
1. **Token Presence Guard**: Client hooks (`useNotifications`, `useLearnerTickets`, `useLearnerDashboard`, `useAdminAccess`) check `knzin_auth_token` before enabling queries—anonymous visitors issue `0` authenticated API calls.
2. **Role-Gated Admin Capability Probe**: `HeaderHUD` checks whether the cached/reconciled `authUser` carries admin eligibility (`is_admin`, `is_protected_owner`, or registered admin session flag) before firing `GET /api/v1/admin/me`. Standard learner sessions no longer trigger `403 Forbidden` responses or write false-positive rows into `admin_activity_logs`.
3. **Single-Flight `/auth/me` Reconciliation**: `inFlightMePromise` deduplicates concurrent `useAuth()` mounts across `HeaderHUD`, `CatalogClientView`, and page views into a single HTTP request per token lifecycle.

---

## 5. Edge & Resilience Protocols
- **Visibility & Offline Hibernation**: All background pollers (`unread-count` 20s, `live-belt` adaptive 4s/30s, `activity/recent` 60s) pause immediately when `document.visibilityState === 'hidden'` or `navigator.onLine === false`, and resync cleanly on `online` / `visibilitychange`.
- **Ephemeral Container Self-Healing**: If Render restarts the container and wipes local `storage/app/public/*`, the first request for any uploaded asset transparently invokes `UploadedMediaAsset::ensureRestoredOnPublicDisk()`, streams the restored file atomically via temp-file rename (`.tmp.*` -> target), and allows Nginx to serve all subsequent public image requests directly from disk at native C speed.

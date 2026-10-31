# 04 — Design Brief & Visual Tokens (`034`)

## 1. Visual Hierarchy & 60-30-10 Color Token Allocation
We preserve 100% of KNZiN's existing Notification Center and Email Layout visual system:
- **60% Dominant Surface (`bg-background` / `bg-card/50`)**: Clean neutral drawer and page canvas with `border-border` dividers and unread row highlight (`bg-primary/[0.04] dark:bg-primary/[0.08]`).
- **30% Secondary Structural Containers (`bg-muted/30` / `bg-muted/70`)**: Dual-persona segmented tab bar (`My Activity` / `نشاطي كمتعلم` and `Admin & Sales` / `الإدارة والمبيعات`) and metadata chip containers.
- **10% Semantic Accent Tokens**:
  - **`course_updates` (`My Activity`)**: Sky accent (`bg-sky-500/10`, `text-sky-600 dark:text-sky-400`, `RefreshCw` icon).
  - **`admin_ops` (`Admin & Sales`)**: Indigo operational badge (`bg-indigo-500/15 ring-1 ring-indigo-500/30`, `text-indigo-600 dark:text-indigo-400`, `ShieldAlert` icon).
  - **USD Price & Ticket Metadata Chips**: Emerald price chip (`bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono`) for updated bundle price (`$13.00 USD`) and Amber ticket chip (`bg-amber-500/10 text-amber-600 dark:text-amber-400`) when promotional tickets are updated.

## 2. Bilingual (AR/EN) & RTL/LTR Logical Layout Rules
- **Zero Physical Direction Classes**: All notification cards, chips, and drawer headers strictly use CSS logical properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`).
- **Bidirectional Isolation (`<bdi>`)**: All dynamic course titles, part titles, prices (`$13.00 USD`), and unread counters (`{learnerUnreadCount}`, `{adminUnreadCount}`) are wrapped in `<bdi>` so mixed Arabic/English strings and USD numbers never corrupt RTL sentence flow.
- **Email Layout (`resources/views/emails/layout.blade.php`)**: Uses the existing KNZiN branded HTML email layout with structured `badgeLabel`, `calloutLabel`, `calloutValue`, and `calloutMeta` props.

## 3. Component Do-Not-Remove Lock List
In [`NotificationDrawer.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/notifications/NotificationDrawer.tsx) and [`NotificationItem.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/notifications/NotificationItem.tsx), the following existing elements are locked and MUST NOT be removed:
- Dual-persona segmented tabs (`My Activity` / `Admin & Sales`) and their `<bdi>` unread badges.
- Notification Preferences gear button (`NotificationPreferencesModal`).
- Filter buttons (`All` / `Unread`) and `Mark All as Read` button.
- Existing `resolveNotificationDestination` handlers for `admin_sales`, `draw`, `winner`, `winner_claim`, `payout`, `promotional_award`, and `admin_broadcasts`.

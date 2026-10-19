# 03 — Application Flow & 5-State UI Matrix: UI Cleanup, Navigation Fixes, Homepage Reorganization & Footer Redesign (`021-ui-navigation-and-landing-cleanup`)

## 1. User Journey & Interaction Architecture

```mermaid
flowchart TD
    V["Visitor or User Lands on KNZiN (/[locale])"] --> AuthCheck{"Is User Authenticated?"}
    AuthCheck -- "No (Visitor — Req 1 Option A)" --> GuestHeader["HeaderHUD Shows Sign-In CTA (/auth/login) + Compact Preferences Trigger"]
    AuthCheck -- "Yes (Learner / Admin — Req 1 & 2)" --> AuthHeader["HeaderHUD Shows #user-menu-trigger (Profile + Role Links + Preferences + Logout)"]
    GuestHeader --> PrefOpen["Click Preferences Trigger -> Opens Theme, Language & How It Works Menu"]
    AuthHeader --> UserMenuOpen["Click #user-menu-trigger -> Opens Role-Aware Account Dropdown"]
    V --> HomeFlow["Homepage Sequence (Reqs 3, 4, 5): 1. Hero (Primary CTA Only) -> 2. Main Prize/Draw Card -> 3. Courses Catalog (+ ResumeHeroCard if Signed In) -> FAQ -> 4. Streamlined Footer (Req 6)"]
    HomeFlow --> MobileNav["Mobile/Tablet (< 1024px) Bottom Nav (z-[45])"]
    MobileNav --> NotifTap["Tap Mobile Notification Icon (Req 7) -> Opens NotificationDrawer"]
    HomeFlow --> CourseDetail["Navigate to /[locale]/courses/[slug] (Req 9)"]
    CourseDetail --> StickyClearance["CourseProgressBar Docked at bottom-[calc(4rem+env(safe-area-inset-bottom))] lg:bottom-0 Above Mobile Bottom Nav"]
```

---

## 2. Sequence Diagram: Navbar Dropdown & Mobile Notification Drawer Activation

```mermaid
sequenceDiagram
    actor U as Visitor / Learner / Admin
    participant H as HeaderHUD.tsx
    participant CSS as globals.css ([data-state="closed"])
    participant R as Radix DropdownMenu
    participant ND as NotificationDrawer.tsx

    U->>H: Clicks #user-menu-trigger or preferences-menu-trigger
    CSS-->>H: Trigger button has pointer-events: auto even when data-state="closed"
    H->>R: Toggles open state -> data-state="open"
    R-->>U: Renders Role-Aware Account Menu (Auth) or Compact Preferences Menu (Visitor)

    U->>H: Taps data-testid="mobile-bottom-nav-notifications" on Mobile (< 1024px)
    H->>ND: Calls openNotificationDrawer() (z-[45] button, pointer-events-none children)
    ND-->>U: Opens NotificationDrawer (Guest Sign-In Prompt or Authenticated Notification Feed)
```

---

## 3. Comprehensive 5-State UI Matrix (`Idle`, `Loading`, `Success`, `Error`, `Empty`)

| Surface / Component | `Idle` State | `Loading` State | `Success` State | `Error` State | `Empty` State |
|---|---|---|---|---|---|
| **1. Header Account / Preferences Control (`HeaderHUD.tsx` — Reqs 1 & 2)** | **Visitor**: Displays Sign-In CTA button + compact Preferences icon trigger (`Theme`, `Language`, `How It Works`).<br>**Authenticated**: Displays `#user-menu-trigger` with user avatar/initials and name. | During initial auth hydration (`isLoading`), renders a stable `h-10 w-24 rounded-xl bg-surface-secondary animate-pulse` placeholder with zero layout shift. | Clicking trigger transitions `data-state="closed"` $\rightarrow$ `data-state="open"`; selecting Theme, Language, How It Works, or navigation routes executes immediately. | If logout API fails, `AuthProvider` clears local session state safely and redirects to `/[locale]/auth/login` with a non-blocking `Sonner` toast. | When unauthenticated (`user === null`), zero `زائر` (`Guest`) profile badge or duplicate dropdown login block is rendered. |
| **2. Homepage Sequence (`CatalogClientView.tsx` & `HeroGrandPrizeCountdown.tsx` — Reqs 3, 4 & 5)** | Displays `1. Hero` (headline, subtitle, primary CTA only) $\rightarrow$ `2. Main Prize/Draw Card` $\rightarrow$ `3. Courses/Catalog` (+ `<ResumeHeroCard />` if signed-in learner) $\rightarrow$ `<FaqAccordion />`. | Initial SSR/hydration streams catalog cards and draw countdown metrics using tabular numerals (`tabular-nums`) and skeleton placeholders if CMS query is pending. | Clicking primary Hero CTA (`استكشف الدورات المتاحة`) smoothly scrolls to `#catalog-grid`; clicking a course card navigates to `/[locale]/courses/[slug]`. | If `/api/v1/landing` CMS fetch fails, `CatalogClientView` falls back gracefully to deterministic localized defaults without crashing or rendering duplicate sections. | If a search or category filter in `#catalog-grid` matches `0` courses, displays the localized empty catalog state with a 1-tap **"إعادة ضبط البحث" (`Reset Filter`)** button. |
| **3. Global Footer (`Footer.tsx` — Req 6)** | Renders strict 4-part sequence: `1. KNZiN section (brand + links)` $\rightarrow$ `2. Social media links` $\rightarrow$ `3. Copyright notice` $\rightarrow$ `4. Company name (DigAge Solutions / ديجتال أيج)`. | Legal policy modal content loads on demand when a legal link (`الشروط والأحكام`, `سياسة الخصوصية`, `قواعد السحب`) is clicked. | Clicking navigation links routes to the target page; clicking legal links opens `ResponsiveModal`; clicking `DigAge Solutions` opens `https://digagesolutions.com/`. | If CMS footer settings are unavailable, renders localized static fallback links and legal text with zero broken links. | If all optional social media URLs are empty in CMS, the social links container renders fallback official icons cleanly without empty broken `<a href="">` tags. |
| **4. Mobile Notification Trigger & Drawer (`HeaderHUD.tsx` & `NotificationDrawer.tsx` — Req 7)** | Mobile bottom bar (`z-[45]`) displays 5 tabs including `الإشعارات` (`Notifications`) with unread count badge (`tabular-nums`) when `unreadCount > 0`. | When authenticated user opens `NotificationDrawer`, displays skeleton notification rows while `/api/v1/notifications` resolves. | Tapping `mobile-bottom-nav-notifications` opens `NotificationDrawer` (`z-50`); tapping a notification marks it read and navigates to `action_url`. | If `/api/v1/notifications` fails, displays localized retry state inside `NotificationDrawer` with a **"إعادة المحاولة" (`Retry`)** button. | **Visitor**: Displays guest sign-in prompt (`/auth/login`).<br>**Authenticated with 0 notifications**: Displays localized empty state (`لا توجد إشعارات حالياً`). |
| **5. Course Detail Navigation & Sticky Progress Bar (`CourseProgressBar.tsx` & `CourseDetailClientView.tsx` — Req 9)** | Top `HeaderHUD` and mobile bottom nav (`h-16`) remain visible; `CourseProgressBar` docks at `bottom-[calc(4rem+env(safe-area-inset-bottom))] lg:bottom-0 z-30`. | While course entitlement or checkout state updates, CTA inside `CourseProgressBar` shows a spinner (`disabled:opacity-60`). | Learner can tap both the `CourseProgressBar` CTA (e.g., Buy Bundle / Continue Learning) and all 5 mobile bottom-nav buttons without any overlap. | If course slug does not exist, `/[locale]/courses/[slug]` renders the localized 404 recovery screen with a link back to `/#catalog-grid`. | For a visitor with `0/6` parts unlocked (`Part 1` free preview), `CourseProgressBar` displays `1/6` free preview availability and the bundle unlock CTA. |

# Quickstart & Verification Runbook: 016-mobile-social-bottom-navigation

**Feature Branch**: `016-mobile-social-bottom-navigation`  
**Date**: 2026-10-15  

---

## 1. Automated CLI Verification Commands (Run in `frontend/`)

```powershell
# 1. TypeScript Static Typecheck (Expected: 0 errors)
npx tsc --noEmit

# 2. Full Frontend Unit & Invariant Test Suite (Expected: 100% pass across all 44 test files / 71 describe suites)
npm test

# 3. RTL Logical Guard Check on Modified Files (Expected: 0 physical directional class matches in modified components)
git diff -- frontend/src/components/layout/HeaderHUD.tsx frontend/src/components/layout/MobileNavSheet.tsx frontend/src/components/layout/SiteFrame.tsx frontend/src/components/layout/FloatingWhatsAppButton.tsx frontend/src/components/notifications/NotificationDrawer.tsx frontend/src/components/dashboard/LearnerDashboardView.tsx frontend/src/components/tour/TourProvider.tsx frontend/src/components/tour/TourSpotlightOverlay.tsx
```

---

## 2. Manual Browser Acceptance Checklist (Executed by Owner)

1. **Desktop Preservation (`>= 1024px`)**:
   - Open `http://localhost:3000/ar` and `http://localhost:3000/en` at `1280x800` and `1024x768`.
   - Confirm the bottom navigation bar and mobile top Wallet pill are hidden, and the desktop top navbar (links, search bar, ticket counter, notification bell, wallet HUD, admin button, user dropdown) looks and behaves identically to before.
2. **Mobile Top Header (`< 1024px`)**:
   - Resize viewport to `375x812` (iPhone) and `768x1024` (iPad Mini).
   - Confirm the top header shows only `Brand Logo` (Start) + `Search Icon` + `Wallet Balance Pill` (End), with no top hamburger icon, no top notification bell, and no top ticket counter.
   - Tap the `Wallet Balance Pill` and confirm it navigates to `/affiliate`.
3. **5-Tab Bottom Social-Media Bar (`< 1024px`)**:
   - Confirm the 5 tabs appear in order from logical Start to End:
     - Arabic (`/ar`, Right-to-Left): `الرئيسية` → `السحوبات` → `دوراتي` → `الإشعارات` → `حسابي` / `الحساب`
     - English (`/en`, Left-to-Right): `Home` → `Draws` → `My Learning` → `Alerts` → `Profile` / `Account`
   - Tap `Home`, `Draws`, and `My Learning` and verify the top primary indicator bar moves cleanly to the active tab (`aria-current="page"`).
   - Scroll down on `/`, `/raffle`, or `/dashboard`, re-tap the already-active bottom tab, and confirm the viewport smoothly scrolls back to the top.
   - Open `/courses/[slug]` (catalog detail) and confirm `Home` is active; open `/courses/[slug]/learn` (lesson player) and confirm `My Learning` is active.
4. **Notifications Tab (Guest vs. Authenticated)**:
   - While signed out (Guest), verify no badge is shown on `Notifications`, tap `Notifications`, and confirm `NotificationDrawer` opens displaying `"سجّل الدخول لتلقي الإشعارات"` / `"Sign in to get notified"` with a working `Sign In / Register` button.
   - Tap the `Sign In / Register` CTA inside `NotificationDrawer` and confirm the drawer closes automatically when navigating to `/auth/login`.
   - While signed in, verify the unread badge appears only when `unreadCount > 0` and tapping `Notifications` opens the notification list.
5. **Learner Dashboard Interactive Tickets Ledger (`/dashboard`)**:
   - Sign in, tap the center `My Learning` (`/dashboard`) tab, tap the `Active Raffle Tickets` metric card, and confirm `TicketLedgerDrawer` opens showing earned ticket serial numbers.
6. **Profile Tab (`MobileNavSheet`), Tour Tooltip Auto-Flip & Safe-Area / WhatsApp Clearance**:
   - Tap `Profile` (5th tab) and verify `MobileNavSheet` opens with access to secondary links, real ticket count, `How It Works`, `Interactive Tour` replay, `Theme` toggle, and `Language` toggle.
   - Tap `Interactive Tour` inside `MobileNavSheet` on `< 1024px` and confirm steps 2 (`data-tour="header-tickets"`) and 3 (`data-tour="header-menu"`) spotlight the bottom bar tabs and flip the tooltip card **above** the bottom bar without covering the spotlighted tab.
   - Scroll to the bottom of any page on `375x812` and verify the footer is not covered by the bottom bar and the Floating WhatsApp button sits above the 5th tab without overlapping it.

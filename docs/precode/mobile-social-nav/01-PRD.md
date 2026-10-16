# 01 - Product Requirements Document (PRD): Mobile Social-Media Bottom Navigation
**Feature / Scope:** Replace Mobile Hamburger Menu with 5-Tab Social-Media Bottom Navigation (`< 1024px` Only)  
**Design System:** Mesopotamian Prestige (Modern Fintech Rigor + Social-Media Ergonomics)  
**Author:** Antigravity Senior Engineering Agent & Muaz-v3  
**Status:** APPROVED  
**Date:** 2026-10-14  

---

## 1. Executive Summary & Value Proposition

- **Project Name**: KNZiN — Mobile Social-Media Navigation Redesign (`mobile-social-nav`)
- **Status**: APPROVED
- **Target Audience**: Iraqi vocational learners, sweepstakes participants, and affiliate partners browsing KNZiN on smartphones and tablets (`< 1024px`).
- **Core Value Proposition**: Traditional hidden hamburger menus bury key product destinations (Courses, Live Draws, Learning Hub, Notifications, Profile) behind an extra tap and drawer transition. By replacing the mobile hamburger menu with a fixed 5-tab bottom navigation bar modeled after mainstream social media apps (Instagram, TikTok, YouTube, Facebook), KNZiN becomes immediately intuitive—simple enough that a 10-year-old can navigate between courses, draws, learning progress, notifications, and account settings with zero friction, while preserving the desktop layout (`>= 1024px`) 100% untouched.

---

## 2. Target Personas & User Journeys

### Primary Persona: Zainab & Ahmed (Mobile-First Iraqi Learners)
- **Goal**: Browse vocational courses, check their enrolled lessons, inspect their earned raffle tickets, view real-time notifications, and manage their profile/wallet with one thumb on mobile screens.
- **Pain Points**: Opening a side drawer via a top-corner hamburger icon requires awkward two-handed thumb reach on tall phones and hides primary destinations (`My Learning`, `Draws`, `Notifications`) out of sight.
- **Key Journey**:
  1. **Arrival on Mobile (`< 1024px`)**: Sees a clean top header (Brand Logo on start, Search icon + Wallet pill on end) and a familiar 5-icon bottom tab bar (`Home`, `Draws`, `My Learning`, `Notifications`, `Profile`).
  2. **1-Tap Core Switching**: Taps `Home` (`/`) for courses, `Draws` (`/raffle`) for live sweepstakes, or the center `My Learning` (`/dashboard`) tab to resume lessons and inspect earned raffle tickets via `TicketLedgerDrawer`.
  3. **Instant Alerts**: Taps `Notifications` (`Bell`) in the bottom bar; if signed in, views real unread notifications; if browsing as a guest, sees a friendly prompt inside the drawer inviting them to sign in to receive instant course and draw notifications.
  4. **Account & Secondary Tools**: Taps `Profile` (5th tab) to open `MobileNavSheet` for Partners/Referral (`/affiliate`), Admin Dashboard (`/admin` if authorized), How It Works, Interactive Tour replay, Theme toggle, and Language toggle.

---

## 3. Functional Requirements (P0 / P1 / P2)

### P0 (Must Have for v1)
- [x] **FR-001 (Mobile-Only Breakpoint Isolation)**: Render the 5-tab bottom navigation bar strictly below `lg` (`< 1024px`, `lg:hidden`) and preserve the existing desktop navigation (`>= 1024px`, `lg:flex`) 100% unchanged.
- [x] **FR-002 (5 Primary Social Tabs)**: Distribute 5 recognizable icons with active top indicators and compact micro-labels evenly across the bottom bar (`grid-cols-5`) from logical Start to End:
  1. `Home` (`/`) — Courses Catalog & Hero
  2. `Draws` (`/raffle`) — Promotional Sweepstakes & Transparency
  3. `My Learning` (`/dashboard`) — Enrolled Courses & Active Raffle Tickets
  4. `Notifications` (`NotificationDrawer`) — Real-time Notification Center with genuine unread badge (`unreadCount > 0`)
  5. `Profile` (`MobileNavSheet`) — Account Avatar/Initials, Affiliate Portal, Admin Link, How It Works, Theme, and Language controls
- [x] **FR-003 (Clean Mobile Top Header & Wallet Pill)**: Remove the mobile hamburger `<Menu />` button, hide the duplicate top notification bell and ticket counter on mobile (`hidden lg:flex`), and display the Brand Logo + Mobile Search trigger + Mobile Wallet Balance pill (linking to `/affiliate`).
- [x] **FR-004 (Learner Dashboard Interactive Tickets Ledger)**: Make the Active Raffle Tickets metric card inside `/dashboard` (`LearnerDashboardView.tsx`) interactive so tapping it opens `TicketLedgerDrawer` to inspect earned ticket serial numbers.
- [x] **FR-005 (Guest Notification Drawer Sign-In Prompt)**: Allow guests (`!token`) to tap the bottom Notifications tab to open `NotificationDrawer`, displaying a localized sign-in prompt ("Sign in to get notified" / "سجّل الدخول لتلقي الإشعارات") with a direct CTA to `/auth/login`.
- [x] **FR-006 (Safe-Area & Overlap Prevention)**: Add bottom clearance (`pb-16 lg:pb-0`) in `SiteFrame.tsx` and elevate `FloatingWhatsAppButton.tsx` (`bottom-20 lg:bottom-6`) so the fixed bottom bar never obscures page content, footer links, or the floating WhatsApp support trigger.

### P1 (Should Have)
- [x] **FR-101 (Bilingual & RTL Symmetry)**: Enforce 100% CSS Logical Properties (`start-*`, `end-*`, `ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`) and `<bdi dir="ltr">` numeric isolation across all mobile bar and header elements.
- [x] **FR-102 (Pinned Test Suite Continuity)**: Preserve all `data-testid` attributes, locale-aware logo strings, and server-derived `useAdminAccess` invariants required by `NavbarDropdownInvariants.test.ts` and `RoleAwareNavigation.test.ts`.

### P2 (Post-v1 / Nice to Have)
- [ ] **FR-201 (Scroll-Aware Auto-Minimize)**: Optional subtle opacity transition on the bottom bar during rapid downward scrolling in full-screen video lesson playback.

---

## 4. Formal User Stories & Acceptance Criteria

### User Story US-01: Familiar 5-Tab Bottom Navigation on Mobile
**As a** mobile learner browsing KNZiN on a smartphone (`< 1024px`)  
**I want to** switch between Home, Draws, My Learning, Notifications, and Profile using a bottom icon bar  
**So that** I can navigate the platform effortlessly with one thumb just like any social media app  

**Acceptance Criteria (Given / When / Then)**:
- **Given** a user viewing any public or learner page on a viewport narrower than `1024px`,
- **When** the layout renders,
- **Then** the top hamburger button is absent, a 5-tab bottom navigation bar (`Home`, `Draws`, `My Learning`, `Notifications`, `Profile`) is pinned to the bottom of the screen with an active indicator on the current destination, and viewports `>= 1024px` display only the unchanged desktop navigation.

### User Story US-02: Guest & Authenticated Notification Drawer Access
**As a** guest or authenticated user on mobile  
**I want to** tap the Notifications icon in the bottom navigation bar  
**So that** I can either view my real unread alerts or clearly see how to sign in to receive notifications  

**Acceptance Criteria (Given / When / Then)**:
- **Given** a mobile user tapping the 4th tab (`Notifications` / `Bell`),
- **When** the user is authenticated,
- **Then** the `NotificationDrawer` opens displaying their notifications and the bottom tab shows a badge only when `unreadCount > 0`;
- **When** the user is unauthenticated (`!token`),
- **Then** no unread badge is shown on the tab, and tapping it opens `NotificationDrawer` showing a localized "Sign in to get notified" prompt with a direct link to `/auth/login`.

### User Story US-03: Mobile Top Header Wallet Pill & Dashboard Ticket Ledger
**As a** learner managing my balance and promotional tickets on mobile  
**I want to** see my Wallet in the top header and open my Ticket Ledger from the My Learning dashboard  
**So that** the top mobile header remains uncluttered while my tickets and courses are grouped together in My Learning  

**Acceptance Criteria (Given / When / Then)**:
- **Given** a user on a mobile viewport (`< 1024px`),
- **When** they tap the Wallet pill in the top header,
- **Then** they navigate to `/affiliate` (Wallet & Earnings); and when they navigate to `My Learning` (`/dashboard`) and tap the `Active Raffle Tickets` card, the `TicketLedgerDrawer` opens showing their ticket serial numbers.

---

## 5. Explicitly Out of Scope

The following capabilities are deliberately excluded from this release to prevent scope creep:
- **Desktop Navigation (`>= 1024px`)**: Zero changes to desktop navbar links, dropdown menu, search bar, desktop ticket counter, or desktop notification bell.
- **Admin Application Shell (`/admin/*`)**: Excluded; `SiteFrame.tsx` bypasses `HeaderHUD` on `/admin` routes, which use their own dedicated `AdminShell`.
- **New Backend API Endpoints or Database Migrations**: Excluded; all navigation state, unread notification counts (`useNotifications`), ticket counts (`useLearnerTickets`), and auth/admin probes (`useAuth`, `useAdminAccess`) consume existing APIs.
- **External Icon Libraries**: Excluded; uses the existing `lucide-react` package without adding dependencies.

---

## 6. Non-Functional Requirements & Compliance
- **Performance**: Zero additional network requests; CLS = `0.00` via fixed `h-16` geometry.
- **Accessibility**: WCAG 2.2 Level AA compliance, `min-h-[44px]` touch targets, `aria-current="page"`, `aria-expanded`, and visible `focus-visible:ring-2` states.
- **Localization**: Full Arabic (`dir="rtl"`) and English (`dir="ltr"`) symmetry using CSS Logical Properties and `<bdi dir="ltr">` numeric wrappers.
- **Security**: Strict server-derived admin probe (`useAdminAccess` via `/admin/me`), zero client-side email branching, and zero fabricated notification badges.

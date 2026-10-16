# 04 - Design Brief & Visual Tokens: Mobile Social-Media Bottom Navigation
**Feature / Scope:** Mobile 5-Tab Bottom Social-Media Bar (`< 1024px`), Top Header Wallet Pill & Dashboard Ticket Trigger  
**Design System Name:** Mesopotamian Prestige (Modern Institutional Fintech + Social-Media Mobile Ergonomics)  
**Author:** Antigravity Senior Engineering Agent & Muaz-v3  
**Status:** APPROVED  
**Date:** 2026-10-14  

---

## 1. Visitor Mode & Art Direction
- **Primary Visitor Mode**: `Operate` (effortless, one-thumb mobile navigation across courses, draws, learning hub, notifications, and profile) blended with `Persuade` (high-trust Iraqi fintech & educational prestige).
- **Subject Inventory & Competitor Test**:
  - *Core Principle*: A 10-year-old who has used Instagram, TikTok, or YouTube can immediately use KNZiN on a phone without instructions.
  - *Signature Device*: *"On mobile viewports (`< 1024px`), the hidden top hamburger drawer becomes a persistent 5-tab social-media dock (`Home`, `Draws`, `My Learning`, `Notifications`, `Profile`) with a top glowing active hairline indicator, while the top header streamlines into Brand + Search + Wallet."*
- **Headline & Micro-Label Arithmetic**: Bottom bar micro-labels hold to **1–2 words** (`<= 10 characters` median: `الرئيسية`, `السحوبات`, `دوراتي`, `الإشعارات`, `حسابي` / `Home`, `Draws`, `My Learning`, `Alerts`, `Profile`) to guarantee zero wrapping in a 5-column mobile grid.

---

## 2. The 60-30-10 Color Rule & Surface Contrast

| Allocation | Surface / Element | Token / Tailwind Class | Contrast & Optical Behavior |
| :--- | :--- | :--- | :--- |
| **60% Dominant Canvas** | Page Background & Viewport | `bg-background` / `#070e1b` (Dark) / `#f8fafc` (Light) | Deep Mesopotamian canvas behind the frosted glass bars. |
| **30% Structural Surface** | Sticky Top Header & Fixed Bottom Social Bar | `bg-surface/95 backdrop-blur-md border-border-subtle` | Frosted translucent dock (`z-40`) with `1px` top hairline border (`border-t border-border-subtle`) separating it cleanly from scrolling content. |
| **10% Focal Accent CTA** | Active Tab Indicator, Active Icon/Label & Notification Badge | `bg-primary` (`#1877f2`), `text-primary`, `text-brand-gold` (`#f5b301`), `text-emerald-500` (`#10b981`) | Active tab displays a top `h-0.5` pill in `bg-primary` + `text-primary font-bold`; Wallet icon uses `text-emerald-500`; Admin avatar dot uses `bg-brand-gold`. |

---

## 3. Typography & Font Scale Hierarchy

- **Font Families**:
  - **Primary Sans (Arabic & English)**: `Tajawal`, `'IBM Plex Sans Arabic'`, `system-ui`, `sans-serif`
  - **Monospace / Tabular Numerals**: `JetBrains Mono`, `Consolas`, `monospace` (`tabular-nums` for notification counts, ticket counts, and IQD wallet balances).
- **Bottom Bar & Header Typography Scale**:
  - **Top Brand Title**: `text-lg font-bold tracking-tight` (`18px`)
  - **Top Wallet Pill**: `text-xs font-medium` (`12px`) with `<bdi dir="ltr">` numeric isolation
  - **Bottom Tab Micro-Label**: `text-[10px] sm:text-[11px] leading-tight font-medium` (`font-bold` when active, `max-[340px]:sr-only` on ultra-narrow `< 340px` screens)
  - **Notification Unread Badge**: `text-[10px] font-bold leading-none` inside a `min-w-[16px] h-[16px] px-1 rounded-full bg-primary text-white ring-2 ring-surface` pill.

---

## 4. Component Tokens, Touch Ergonomics & Viewport Clearance

- **Touch Target Floor**: Every bottom bar tab and top header button enforces `min-h-[44px]` (`h-16` bar height = `64px` per tab cell) meeting WCAG 2.2 AA `2.5.8 Target Size`.
- **Safe-Area & Overlap Geometry**:
  - Bottom Bar: `fixed bottom-0 inset-x-0 z-40 lg:hidden h-16 pb-[env(safe-area-inset-bottom)]`
  - Content/Footer Reserve (`SiteFrame.tsx`): `pb-16 lg:pb-0` so the fixed `64px` bottom bar never overlaps page content or footer links.
  - Floating WhatsApp Support Button (`FloatingWhatsAppButton.tsx`): `bottom-20 lg:bottom-6 end-6 z-40` (`80px` bottom offset on `< 1024px`, clearing the `64px` bottom bar by `16px`).

---

## 5. RTL/LTR CSS Logical Properties (`rtl-logical-guard`)

Physical directional classes (`left-*`, `right-*`, `ml-*`, `mr-*`, `pl-*`, `pr-*`, `text-left`, `text-right`) are strictly prohibited:
- **Grid Flow**: `grid grid-cols-5` automatically flows **Right-to-Left** in Arabic (`dir="rtl"`: `الرئيسية` on far right → `حسابي` on far left) and **Left-to-Right** in English (`dir="ltr"`: `Home` on far left → `Profile` on far right).
- **Badge Positioning**: Notification unread badge uses `-top-1 -end-1.5` (logical inline-end) and wraps counts in `<bdi>{badgeText}</bdi>`.
- **Admin Shield Dot on Profile Avatar**: Uses `-top-0.5 -end-0.5` (logical inline-end).
- **Padding & Alignment**: Uses `ps-*`, `pe-*`, `ms-*`, `me-*`, and `text-start`.

---

## 6. Decision Briefs (Muaz-v3 Standard)

### Decision Brief DB-01: Fixed 5-Tab Bottom Bar on Mobile (`< 1024px`) vs. Top Hamburger Drawer
- **Advantages**: Zero-discovery friction; places all 5 core learner workflows (`Home`, `Draws`, `My Learning`, `Notifications`, `Profile`) within natural one-thumb reach at the bottom of the screen, matching universal social media muscle memory.
- **Disadvantages**: Occupies `64px` (`h-16`) at the bottom of the mobile viewport, requiring `pb-16 lg:pb-0` on the page wrapper and `bottom-20 lg:bottom-6` on the floating WhatsApp button.
- **Alternatives**:
  1. *Doing Nothing (Top Hamburger Icon)*: Keeps destinations hidden behind 2 taps and forces top-corner thumb reach.
  2. *Second Top Sub-Row*: Avoids bottom-bar padding but makes the sticky top header `112px` tall, compressing the `100dvh` Hero fold.
- **Appropriate When**: Consumer-facing mobile educational and social platforms where instant tab switching drives engagement.
- **Inappropriate When**: Dense desktop-only spreadsheet or multi-level enterprise ERP trees.

### Decision Brief DB-02: Moving Mobile Top Ticket Counter into Learner Dashboard (`/dashboard`) and Displaying Top Wallet Pill
- **Advantages**: Declutters the mobile top bar to just `Logo + Search + Wallet`, prevents horizontal overflow on `320px–375px` screens, and groups earned Raffle Tickets logically inside `My Learning (/dashboard)` where enrolled courses live.
- **Disadvantages**: Requires making the `Active Raffle Tickets` metric card in `LearnerDashboardView.tsx` interactive so learners can still open `TicketLedgerDrawer`.
- **Alternatives**:
  1. *Keeping Both Wallet and Tickets in Mobile Top Header*: Crowds the mobile header alongside the brand logo and search icon.
- **Appropriate When**: Simplifying mobile top chrome while preserving 1-tap access to `My Learning (/dashboard)` in the center of the bottom bar.
- **Inappropriate When**: `/dashboard` is inaccessible from primary navigation.

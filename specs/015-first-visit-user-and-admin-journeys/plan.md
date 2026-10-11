# Architecture Plan: 015-first-visit-user-and-admin-journeys

**Feature Branch**: `015-first-visit-user-and-admin-journeys`  
**Created**: 2026-10-11  
**Status**: Plan Approved  
**Governing Documents**:
- Specification: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/015-first-visit-user-and-admin-journeys/spec.md)
- Pre-Code 6-Pillar Architecture: [01-PRD.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/main-landing/01-PRD.md) through [06-IMPLEMENTATION_PLAN.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/main-landing/06-IMPLEMENTATION_PLAN.md)
- Design Tokens: [04-DESIGN_BRIEF.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/main-landing/04-DESIGN_BRIEF.md) (Mesopotamian Prestige, CSS Logical Properties)

---

## 1. Component Topology & Data Flow

```
[Browser Client Window]
       │
       ▼
[Next.js App Root Layout: app/[locale]/layout.tsx]
       │
       ▼
[TourProvider] ('use client' Context & State Manager)
       ├── State: activeTour ('public' | 'admin' | null)
       ├── State: currentStepIndex (number)
       ├── State: targetRect ({ x, y, width, height } | null)
       ├── State: isVisible (boolean)
       ├── Listeners: resize, scroll, keydown (Escape, Enter, Arrows)
       │
       ├──► [TourSpotlightOverlay] (Portal / Top-level z-50 overlay)
       │         ├── SVG Cutout Mask (Calculated from targetRect + padding)
       │         ├── Target Focus Ring (Mesopotamian Prestige gold/primary hairline)
       │         └── Floating Popover Card (Clamped inside viewport bounds)
       │                 ├── Step Counter: "خطوة X من Y" / "Step X of Y"
       │                 ├── Localized Title & Description
       │                 ├── Navigation: Prev, Next, Skip, Finish
       │                 └── Close Button (X)
       │
       ├──► Consumer Surfaces (Annotated with stable `data-tour` targets):
       │         ├── HeaderHUD.tsx (`data-tour="header-logo"`, `data-tour="header-tickets"`, `data-tour="header-menu"`)
       │         ├── CatalogClientView.tsx (`data-tour="public-hero"`, `data-tour="public-catalog"`)
       │         ├── AdminShell.tsx (`data-tour="admin-sidebar"`, `data-tour="admin-guide"`)
       │         ├── AdminNav.tsx (`data-tour="admin-nav-courses"`, `data-tour="admin-nav-cms"`, `data-tour="admin-nav-users"`)
       │         └── AdminDashboardPage.tsx (`data-tour="admin-dashboard-header"`, `data-tour="admin-kpis"`)
       │
       └──► Replay Entry Points:
                 ├── HeaderHUD.tsx (Dropdown Menu -> "دليل الجولة التفاعلية" / "Interactive Tour")
                 ├── HowItWorksModal.tsx ("بدء الجولة التفاعلية" / "Start Interactive Tour")
                 └── AdminShell.tsx (Sidebar Controls -> "دليل المشرف التفاعلي" / "Admin Tour")
```

---

## 2. Technical Contracts & Step Definitions

### 2.1 Public Tour Steps (`src/lib/tours/public-tour.ts`)
```typescript
export interface TourStep {
  id: string;
  targetSelector: string; // e.g. '[data-tour="public-hero"]'
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  placement?: 'bottom' | 'top' | 'start' | 'end' | 'center';
  requiredCapability?: AdminCapability; // For admin tours
}
```

1. **Step 1 (`public-hero`)**:
   - Target: `[data-tour="public-hero"]`
   - Purpose: Explains KNZiN's dual educational and promotional sweepstakes model. Buying vocational training comes with complimentary promotional draw tickets.
2. **Step 2 (`public-catalog`)**:
   - Target: `[data-tour="public-catalog"]`
   - Purpose: Explores modular courses. Demonstrates $2 single parts vs $10 complete bundle with bonus draw tickets.
3. **Step 3 (`public-tickets`)**:
   - Target: `[data-tour="header-tickets"]`
   - Purpose: Directs attention to the Tickets Ledger HUD where complimentary draw tickets are stored and tracked.
4. **Step 4 (`public-help`)**:
   - Target: `[data-tour="header-menu"]`
   - Purpose: Shows how to access account settings, theme/language toggles, and replay the tour anytime.

### 2.2 Administrator Tour Steps (`src/lib/tours/admin-tour.ts`)
1. **Step 1 (`admin-dashboard`)**:
   - Target: `[data-tour="admin-dashboard-header"]`
   - Purpose: Back-office overview, cryptographic session auditing, and operational KPIs.
2. **Step 2 (`admin-courses`)**:
   - Target: `[data-tour="admin-nav-courses"]`
   - Capability: `manage_platform_settings`
   - Purpose: Explains curriculum management, part reordering, independent video enable/disable, and secure PDF uploads.
3. **Step 3 (`admin-cms`)**:
   - Target: `[data-tour="admin-nav-landing_cms"]`
   - Capability: `manage_platform_settings`
   - Purpose: Dynamic site-wide CMS management with live target preview links across all 20 sections.
4. **Step 4 (`admin-capabilities`)**:
   - Target: `[data-tour="admin-nav-users"]`
   - Capability: `manage_admin_capabilities`
   - Purpose: Delegated administrative capability assignment, governance, and audit trails.
5. **Step 5 (`admin-guide`)**:
   - Target: `[data-tour="admin-sidebar-guide"]`
   - Purpose: Explains where to replay the operational guide and access assistance.

---

## 3. Storage & Non-Blocking Resilience Policy

- **Public Key**: `knzin_public_tour_v1` (`completed` | `dismissed`)
- **Admin Key**: `knzin_admin_tour_v1` (`completed` | `dismissed`)
- **First-Visit Auto-Start**:
  - Only triggers once on initial page mount when no key exists.
  - If a visitor or admin dismisses or completes the tour, it will never auto-trigger again.
  - Clicking "Replay Tour" triggers `startTour(id)` manually regardless of stored completion flag.
  - Public tour and Admin tour keys are isolated.
- **Fail-Safe Target Resolution**:
  - If a target element is not present in the DOM (e.g. collapsed accordion or mobile menu), the subsystem skips the missing target and proceeds to the next valid step. If no targets match, it centers a welcome card without breaking.

---

## 4. Internationalization & CSS Logical Properties

- Respects `rtl-logical-guard`: zero physical directional classes (`pl-`, `pr-`, `ml-`, `mr-`, `left-`, `right-`).
- Popover positions: `placement: 'start'` aligns to physical right in Arabic (`rtl`) and physical left in English (`ltr`).
- Navigation arrows: Directional navigation chevrons rotate in RTL (`rtl:rotate-180`).

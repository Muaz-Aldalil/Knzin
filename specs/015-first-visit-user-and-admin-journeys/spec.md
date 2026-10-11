# Feature Specification: 015-first-visit-user-and-admin-journeys

**Feature Branch**: `015-first-visit-user-and-admin-journeys`  
**Created**: 2026-10-11  
**Status**: Specification Approved / Ready for Architecture & Implementation  
**Governing Documents**:
- Pre-Code 6-Pillar Architecture: [01-PRD.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/main-landing/01-PRD.md) through [06-IMPLEMENTATION_PLAN.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/main-landing/06-IMPLEMENTATION_PLAN.md)
- Engineering Operating Rules: [AGENTS.md](file:///d:/Work%20Projects/Knzin%20Project/AGENTS.md)
- Foundational Context: [PROJECT_CONTEXT.md](file:///d:/Work%20Projects/Knzin%20Project/PROJECT_CONTEXT.md)
- Decisions Memory: [DECISIONS.md](file:///d:/Work%20Projects/Knzin%20Project/DECISIONS.md)

---

## 1. Executive Summary & Value Proposition

KNZiN is an Iraqi vocational EdTech and promotional sweepstakes platform. Prospective students purchase digital vocational courses ($2 per modular unit or $10 for the complete course bundle) and receive complimentary promotional draw tickets that grant entries into provably fair electronic sweepstakes.

Currently, the platform relies on a static 3-step modal (`HowItWorksModal.tsx`) on the public site, while administrators are erroneously presented with the consumer-facing modal in their back-office sidebar. Neither persona receives true **interactive, in-situ guidance** that points directly to live interface controls in the manner of modern mobile and web onboarding (such as TikTok, Linear, or Stripe).

Feature 015 establishes a unified, accessible, lightweight, and bidirectional **Interactive Tour & Onboarding Subsystem**:
1. **Public Visitor & Learner Journey**: Teaches what KNZiN is, how the vocational education and complimentary promotional ticket model works, how to explore modular course units vs. bundles, and where to monitor tickets in the HUD without ever blocking guest browsing or checkout.
2. **Administrator Journey**: Genuinely independent operations walkthrough teaching back-office navigation, course & curriculum management (including video toggles and PDF uploads), dynamic CMS control, and capability-authorized modules.
3. **Context-Aware Guidance & Non-Blocking Resilience**: Interactive coachmarks attach to actual DOM elements with smooth scrolling, auto-positioning, keyboard navigation, and independent local persistence (`localStorage`), allowing one-click replay at any time.

---

## 2. Clarifications & Ground Truth Alignment

1. **Q: Does onboarding block browsing or force mandatory completion before purchase?**  
   → **A:** Never. Public onboarding is 100% non-blocking. Visitors can skip, close, click outside, or start exploring courses immediately. Guest checkout remains completely unhindered.
2. **Q: How are public and admin onboarding states separated?**  
   → **A:** They use strictly isolated storage keys: `knzin_public_tour_v1` and `knzin_admin_tour_v1`. Completing or skipping the public tour never suppresses the admin tour, and vice versa.
3. **Q: How does the admin tour handle different administrative capabilities?**  
   → **A:** The admin tour dynamically filters its target steps based on the authenticated administrator's active capabilities (`capabilities` from `useAdminSession`). For example, CMS steps only render for admins with `manage_platform_settings`, and user capability steps only render for admins with `manage_admin_capabilities`.
4. **Q: Does onboarding state require a database migration or backend API?**  
   → **A:** No. Persistence is client-side (`localStorage`) with zero network latency, zero database overhead, and instant responsiveness across page refreshes.
5. **Q: How does the experience handle switching between Arabic (RTL) and English (LTR)?**  
   → **A:** Tooltips and spotlight cards use CSS Logical Properties (`start`, `end`, `ps-*`, `pe-*`), flip directional chevron icons, and consume localized strings from `messages/ar.json` and `messages/en.json`. Switching language preserves completion state and renders in the active locale upon replay.

---

## 3. The 5-State UI Matrix (Tour Subsystem)

| State | Concrete UI Presentation | Interaction & Behavior |
| :--- | :--- | :--- |
| **1. Idle (Resting)** | No active spotlight; page renders normally; Replay triggers are visible in HeaderHUD and AdminShell. | Clean DOM state. Tour activates only on initial first-visit or when user clicks "Replay Tour". |
| **2. Active Step (Spotlighted)** | Semi-transparent backdrop (`rgba(0,0,0,0.65)`) with an SVG cutout spotlight highlighting the real interface control, and an anchored popover card with title, description, step count, and actions. | Target element remains visually focused. Popover supports "Next", "Previous", "Skip", and "Close". Keyboard `Escape` dismisses. |
| **3. Target Missing / Fallback** | If a target element is not found on the current screen (e.g. responsive mobile menu collapsed or subroute not visited), the tour gracefully skips to the next valid step or centers a fallback modal. | Prevents orphaned overlays, visual glitches, or frozen viewports. |
| **4. Completed / Dismissed** | Spotlight smoothly fades out; `localStorage` records completion; focus returns gracefully to the trigger element. | The tour will not automatically re-appear on subsequent visits, page refreshes, or route changes. |
| **5. Manual Replay** | User clicks "دليل كَنزين التفاعلي" / "Interactive Tour" in the Header HUD or Admin sidebar. | The tour restarts from Step 1, ignoring previous completion state without clearing other preferences. |

---

## 4. Formal User Stories with Acceptance Criteria

### US-01: Public First-Time Visitor Discovery (Priority: P1)
* **Given** a first-time visitor landing on `http://localhost:3000/ar` (or `/en`),
* **When** the page hydrates and no previous tour record exists in `localStorage`,
* **Then** an interactive coachmark spotlight initiates, guiding the visitor through:
  1. **Platform Purpose**: Explains that KNZiN teaches practical vocational skills and provides complimentary promotional draw tickets with purchases (never selling lotteries).
  2. **Vocational Catalog (`#catalog`)**: Highlights course offerings, explaining the difference between $2 single parts and the $10 comprehensive bundle with bonus draw tickets.
  3. **Ticket Ledger HUD**: Points to the Header HUD ticket badge where tickets are tracked and stored.
  4. **Help & Replay**: Shows where to access help anytime from the header.
* **And** the visitor can skip or close the tour at any step.

### US-02: Administrator Back-Office Operations Guidance (Priority: P1)
* **Given** an authenticated administrator opening `http://localhost:3000/ar/admin` for the first time,
* **When** the admin shell renders and `knzin_admin_tour_v1` is not set,
* **Then** an operations walkthrough initiates, guiding them through:
  1. **Operational Dashboard**: Overview of platform governance and real-time status.
  2. **Course Management (`/admin/courses`)**: Where vocational curricula, modular parts, video toggles, and PDF uploads are administered.
  3. **Landing CMS Hub (`/admin/landing`)**: Where all 20 sections of the public site are managed with live preview links (if authorized).
  4. **Capability-Gated Tools**: Points to authorized governance tools (Draws, Payouts, Users, Audit Logs).
  5. **Admin Guide Replay**: Reassures the administrator that they can replay the guide anytime from the sidebar footer.

### US-03: Contextual Feature Tips (Priority: P2)
* **Given** a user or administrator encountering a high-impact interface area for the first time (such as the Course Part Modal with PDF upload and video controls),
* **When** they open that area,
* **Then** a non-intrusive contextual tip badge appears explaining the invariant (e.g. "Disabling video preserves the URL and retains attached PDFs"), dismissible with a single click.

### US-04: Non-Blocking Ergonomics & Accessibility (Priority: P1)
* **Given** any active walkthrough on mobile, tablet, or desktop,
* **When** the user presses `Escape` or taps outside,
* **Then** the walkthrough dismisses cleanly without locking body scrolling or obscuring interactive controls.

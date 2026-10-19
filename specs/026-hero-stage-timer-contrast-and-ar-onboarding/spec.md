# Feature Specification: Volumetric 3D Hero Stage, Arabic "How KNZiN Works" Visuals, Centered Undismissable Bottom Bar, High-Contrast In-Image Timer & Full-Stack Sync

**Feature Branch**: `026-hero-stage-timer-contrast-and-ar-onboarding`

**Created**: 2026-10-19 | **Updated**: 2026-10-19

**Status**: Ready for Implementation

**Input**: User requirements for Volumetric 3D Architectural Hero Stage (`hero-direction-1-architectural-stage.jpg`) without repeating lower-section elements, Arabic `"How KNZiN Works"` step illustrations (`step-1..4-*-ar.jpg`), permanently centered and undismissable `"How KNZiN Works?"` bottom bar, high-contrast in-image draw countdown timer (`Day / Hour / Minute / Second`), and Backend CMS / Weekly Draw Tier alignment.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Volumetric Hero Stage & Non-Repetitive Vision Messaging (Priority: P1)

A visitor landing on `/ar` or `/en` sees a full-viewport (`100dvh`) volumetric 3D architectural stage framing KNZiN's core Vision headline, subheading, and single primary call-to-action button with high contrast in both Dark and Light themes, and with zero repeated pricing (`$2`, `$10`, `$100,000`), ticket counts (`+12 Tickets`), or widgets that already appear in the sections below or on other pages.

**Why this priority**: Establishes an immediate high-craft visual anchor above the fold while eliminating redundant copy that competed with the Draw and Course sections directly below.

**Independent Test**: Render `/ar` and `/en` in Dark and Light themes across Mobile (`375px`), Tablet (`768px`), and Desktop (`1440px`) and verify the Hero displays the volumetric architectural backdrop over a dark stage surface, keeps all typography `AAA`-legible, and omits duplicate course-pricing copy.

**Acceptance Scenarios**:

1. **Given** a visitor loading `/ar` or `/en` on any viewport, **When** the Hero section renders, **Then** the volumetric architectural stage image frames the centered eyebrow kicker, headline, Vision subheading, and single primary CTA button across the full viewport height (`100dvh`).
2. **Given** a visitor reading the Hero section, **When** comparing the Hero content to the sections below, **Then** the Hero contains zero repeated prices (`$2.00`, `$10.00`, `$100,000`), ticket badges (`12 tickets`), countdown timers, or winner lists.
3. **Given** a visitor switching the site theme between Dark Mode and Light Mode, **When** viewing the Hero section, **Then** the Hero stage maintains a dark architectural backdrop and scrim so the white and gold typography remains high-contrast at all times.

---

### User Story 2 - Arabic Visual Illustrations in the 4-Step "How KNZiN Works" Modal (Priority: P1)

An Arabic-speaking visitor opening `"كيف يعمل كَنزين؟"` on `/ar` sees 4 step illustrations featuring native Arabic typography and UI labels that match the exact visual pattern, perspective, and card layout of the English illustrations shown on `/en`.

**Why this priority**: Ensures Arabic users experience a 100% localized visual onboarding journey rather than English-text illustrations on an Arabic page.

**Independent Test**: Open `"كيف يعمل كَنزين؟"` on `/ar` and step through Steps 1–4 to verify each card loads its corresponding `-ar.jpg` illustration, then switch to `/en` and verify each card loads the English `.jpg` illustration.

**Acceptance Scenarios**:

1. **Given** a visitor on `/ar` opening the `"كيف يعمل كَنزين؟"` modal, **When** stepping from Step 1 through Step 4, **Then** each step displays the localized Arabic artwork (`step-1-course-ar.jpg`, `step-2-tickets-ar.jpg`, `step-3-draws-ar.jpg`, `step-4-partner-ar.jpg`).
2. **Given** a visitor on `/en` opening the `"How KNZiN Works?"` modal, **When** stepping from Step 1 through Step 4, **Then** each step displays the English artwork (`step-1-course.jpg`, `step-2-tickets.jpg`, `step-3-draws.jpg`, `step-4-partner.jpg`).

---

### User Story 3 - Permanently Centered & Undismissable "How KNZiN Works?" Bottom Trigger Bar (Priority: P1)

A visitor browsing any public page sees the `"كيف يعمل كَنزين؟ / How KNZiN Works?"` trigger centered horizontally in the persistent bottom bar, and the bar remains permanently present without any close or dismiss button.

**Why this priority**: Guarantees that first-time and returning learners can always access the 4-step platform guide from the center of the page without losing the bar to accidental dismissal.

**Independent Test**: Inspect the bottom bar on `/ar` and `/en` across mobile and desktop viewports and verify the trigger button is centered (`justify-center`), no dismiss `X` button exists, and reloading or opening/closing the modal never hides the bar.

**Acceptance Scenarios**:

1. **Given** a visitor on `/ar` or `/en`, **When** the bottom bar renders, **Then** the `"كيف يعمل كَنزين؟ / How KNZiN Works?"` button is horizontally centered in the bar and no dismiss/close button is rendered.
2. **Given** a visitor who opens and closes the `"How KNZiN Works"` modal or refreshes the page, **When** viewing the bottom of the viewport, **Then** the centered bottom trigger bar remains permanently visible.

---

### User Story 4 - High-Contrast Countdown Timer (`Day / Hour / Minute / Second`) Inside the Draw Prize Card (Priority: P1)

A visitor viewing the Promotional Draw section sees the live countdown timer (`DD:HH:MM:SS`), separator colons (`:`), and unit labels (`يوم / ساعة / دقيقة / ثانية` | `Days / Hours / Minutes / Seconds`) rendered with high contrast inside the prize image card so the background banknote photo never overpowers the timer text in Dark or Light mode.

**Why this priority**: Resolves low-contrast legibility where muted unit labels and colons blended into the busy banknote photography behind the timer overlay.

**Independent Test**: View the active draw card on `/ar` and `/en` in both Dark Mode and Light Mode and verify the timer digits, colons, and `Day / Hour / Minute / Second` labels are clearly separated from the background image inside a dark high-contrast overlay plate.

**Acceptance Scenarios**:

1. **Given** a visitor viewing the active draw card in Dark Mode or Light Mode, **When** looking at the prize image overlay, **Then** the countdown digits (`DD`, `HH`, `MM`, `SS`), colons (`:`), and unit labels (`يوم / ساعة / دقيقة / ثانية` | `Days / Hours / Minutes / Seconds`) are rendered inside a dark high-contrast glassmorphic plate with crisp white and gold typography.

---

### User Story 5 - Administrative CMS Hero/Onboarding Defaults & Weekly Draw Tier Support (Priority: P1)

A platform administrator querying or updating the CMS and managing promotional draws has out-of-the-box backend defaults for the Hero stage image and all 4 `"How KNZiN Works"` steps, and can create or update `weekly` tier draws without validation errors.

**Why this priority**: Keeps the Backend API and MySQL database 100% aligned with the 4-step onboarding flow, the Hero stage image, and the 3-tier (`monthly`, `weekly`, `daily`) draw architecture.

**Independent Test**: Query `/api/v1/content/landing` and `/api/v1/content/site-wide` to verify `hero_image_url` and 4 `how_it_works_steps`, and submit an Admin Draw request with `tier = "weekly"`.

**Acceptance Scenarios**:

1. **Given** the public or admin CMS endpoints, **When** reading `hero` and `site_shell` sections, **Then** `hero.hero_image_url` defaults to `'/images/hero/hero-direction-1-architectural-stage.jpg'` and `site_shell.how_it_works_steps` contains all 4 canonical onboarding steps.
2. **Given** an authenticated admin creating or updating a draw, **When** selecting `tier = "weekly"`, **Then** the Admin form offers the `weekly` option and the Backend API accepts `weekly` as a valid draw tier.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Hero section MUST render the volumetric 3D architectural stage backdrop (`/images/hero/hero-direction-1-architectural-stage.jpg` or the CMS-configured `hero_image_url`) over a dark base surface and vignette scrim, and MUST NOT repeat lower-section pricing (`$2.00`, `$10.00`, `$100,000`), ticket counts (`12 tickets`), or widgets.
- **FR-002**: The `"How KNZiN Works"` modal MUST display the 4 Arabic illustrations (`step-1-course-ar.jpg` .. `step-4-partner-ar.jpg`) when the active locale is `ar` and the 4 English illustrations (`step-1-course.jpg` .. `step-4-partner.jpg`) when the active locale is `en`.
- **FR-003**: The `"How KNZiN Works?"` bottom bar MUST center its trigger button horizontally across the page, remain permanently visible at all times, and omit any close/dismiss button or session-based dismissal state.
- **FR-004**: The countdown timer inside the Draw prize image card MUST render its digits, colons, and unit labels (`Day / Hour / Minute / Second` | `يوم / ساعة / دقيقة / ثانية`) in a high-contrast overlay treatment that remains legible against the prize photo in both Dark Mode and Light Mode.
- **FR-005**: The backend CMS service MUST define `/images/hero/hero-direction-1-architectural-stage.jpg` as the canonical `hero.hero_image_url` default and include all 4 canonical steps in `site_shell.how_it_works_steps`.
- **FR-006**: The backend Admin Draw request validators and frontend Admin Draw form MUST support `weekly` alongside `hourly`, `daily`, and `monthly` draw tiers.

### Success Criteria *(mandatory)*

- **SC-001**: `100%` of Hero typography maintains WCAG `AAA` (`>= 7:1`) contrast in both Dark and Light themes across `375px`, `768px`, and `1440px` viewports, with `0` repeated price/ticket strings in the default Hero subheading.
- **SC-002**: `4/4` Arabic onboarding illustrations (`step-1-course-ar.jpg` .. `step-4-partner-ar.jpg`) and `4/4` English illustrations (`step-1-course.jpg` .. `step-4-partner.jpg`) exist in `public/images/how-it-works/` and render deterministically by active locale.
- **SC-003**: `0` dismiss buttons or `sessionStorage` dismissal keys exist in `HowItWorksBottomBar`, and the trigger button is horizontally centered (`justify-center`).
- **SC-004**: `100%` of in-image countdown timer unit labels (`Days / Hours / Minutes / Seconds` | `يوم / ساعة / دقيقة / ثانية`), colons, and digits render with high-contrast white/gold overlay tokens over a dark glassmorphic backing plate.
- **SC-005**: `100%` of frontend TypeScript invariant tests (`npx tsx --test`) and backend PHPUnit tests (`AdminLandingCmsTest`, `SiteWideCmsTest`) pass with `0` errors.

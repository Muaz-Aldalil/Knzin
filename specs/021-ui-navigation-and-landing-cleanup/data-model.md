# Phase 1 Data Model: UI Cleanup, Navigation Fixes, Homepage Reorganization & Footer Redesign (`021-ui-navigation-and-landing-cleanup`)

**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/021-ui-navigation-and-landing-cleanup/spec.md) | **Plan**: [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/021-ui-navigation-and-landing-cleanup/plan.md)  
**Date**: 2026-10-18  
**Database Impact**: Zero new SQL migrations (`0` schema changes).

---

## 1. Entity: `HeaderNavigationMode` (`frontend/src/components/layout/HeaderHUD.tsx`)

| State | Condition | Rendered Controls | Dropdown Menu Contents |
| :--- | :--- | :--- | :--- |
| **Visitor Mode (Req 1 Option A)** | `!isAuthenticated` (`user === null`) | Primary Sign-In CTA (`/auth/login`, `data-testid="header-signin-cta"`) + Compact Preferences Trigger (`data-testid="preferences-menu-trigger"`, `aria-label`) | 1. Theme toggle (`Light / Dark`)<br>2. Language switcher (`العربية / English`)<br>3. How It Works trigger (`كيف يعمل؟`)<br>*(Zero `زائر` badge, zero guest login block)* |
| **Learner Mode (Req 1 & 2)** | `isAuthenticated && user.role !== 'admin'` | `#user-menu-trigger` (`data-testid="user-menu-trigger"`) showing learner avatar/initial and name | 1. Profile header (name + email)<br>2. Learner links (`/dashboard`, `/draws`, `/affiliate`, `/profile`)<br>3. Preferences (`Theme`, `Language`, `Notification Settings`, `How It Works`)<br>4. Logout action |
| **Admin Mode (Req 1 & 2)** | `isAuthenticated && user.role === 'admin'` | `#user-menu-trigger` (`data-testid="user-menu-trigger"`) showing admin avatar/initial and name | 1. Profile header (name + email + admin role indicator)<br>2. Admin Dashboard link (`/admin` — `لوحة التحكم`) + Learner links<br>3. Preferences (`Theme`, `Language`, `Notification Settings`, `How It Works`)<br>4. Logout action |

---

## 2. Entity: `HomepageSectionOrder` (`frontend/src/components/catalog/CatalogClientView.tsx`)

| Order | Section Identifier | Component / Element | Retained vs. Removed Sub-Elements |
| :--- | :--- | :--- | :--- |
| **1** | `hero-section` | Inline Hero section in `CatalogClientView.tsx` | **Retained**: Headline, subtitle, primary CTA (`استكشف الدورات المتاحة`).<br>**Removed (Req 3)**: Bottom promotional bar (3 bullets, `Visa / Mastercard` / `Apple Pay / Google Pay` / `USDT` payment methods list, and duplicate `تصفح الدورات المتاحة ↓` scroll link). |
| **2** | `main-draw-section` | `<HeroGrandPrizeCountdown />` | **Retained (Req 4)**: Main grand-prize/draw card (`lines 79–198`).<br>**Removed (Req 4)**: Lower 3-card Monthly/Weekly/Daily draw row (`lines 200–240`) and lower Ticket Ladder (`ladderCms`) + 2 promo cards (`referralCms`, `freeCardCms`). |
| **3** | `courses-catalog-section` (`#catalog-grid`) | Courses Catalog Grid + `<ResumeHeroCard />` | **Retained (Req 5)**: Course search/filter & catalog cards, with `<ResumeHeroCard />` placed at the beginning of the Courses section for signed-in learners.<br>**Removed (Req 5)**: `<TheHookSection />` removed from homepage render tree (`TheHookSection.tsx` kept on disk). |
| **4** | `faq-section` | `<FaqAccordion />` | **Retained (Req 5)**: Auxiliary FAQ accordion below Courses. |

---

## 3. Entity: `FooterFourPartLayout` (`frontend/src/components/layout/Footer.tsx`)

| Sequence | Test ID | Content | Removed Elements (Req 6 Option A) |
| :--- | :--- | :--- | :--- |
| **1** | `data-testid="footer-section-knzin"` | KNZiN brand logo/name + primary navigation links + legal policy modal triggers | Brief KNZiN description paragraph (`brand_desc_ar` / `brand_desc_en`) & "Start Now" (`ابدأ الآن`) column |
| **2** | `data-testid="footer-section-social"` | Official social media icon links (`target="_blank" rel="noopener noreferrer"`) | — |
| **3** | `data-testid="footer-section-copyright"` | Copyright notice (`© {year} KNZiN`) | — |
| **4** | `data-testid="footer-section-company"` | Developer/company attribution: **DigAge Solutions / ديجتال أيج** (`https://digagesolutions.com/`) | — |

---

## 4. Entity: `CourseDetailStickyStack` (`CourseProgressBar.tsx` & `HeaderHUD.tsx`)

| Layer | Viewport `< 1024px` (Mobile / Tablet) | Viewport `>= 1024px` (Desktop) | Z-Index |
| :--- | :--- | :--- | :--- |
| **Mobile Bottom Navigation (`HeaderHUD.tsx`)** | `fixed bottom-0 inset-x-0 h-16 pb-[env(safe-area-inset-bottom)]` | `hidden` (`lg:hidden`) | `z-[45]` |
| **Course Sticky Progress Bar (`CourseProgressBar.tsx`)** | `fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))]` | `fixed inset-x-0 bottom-0` | `z-30` |
| **Notification Drawer (`NotificationDrawer.tsx`)** | Full-height slide-over sheet (`SheetContent`) | Slide-over sheet (`SheetContent`) | `z-50` |

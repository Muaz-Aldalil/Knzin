# 02 — Technical Requirements Document (TRD): Polymarket-Inspired Interactive Draw Carousel, Last 3 Winners Row, Search Dropdown & Onboarding Refinement (`025-polymarket-interactive-draws-and-ux`)

## 1. System Topology & Rendering Strategy
KNZiN operates on **Next.js 16.3.6 (App Router)** with React 19, `next-intl` bilingual routing (`/ar` and `/en`), Tailwind CSS v4, and **Laravel 11 (PHP 8.3/8.4)** API endpoints.

### Component Architecture across the 4 Requirements:
1. **Polymarket-Style Split Showcase (`CatalogClientView.tsx`, `LatestThreeWinnersRow.tsx`, `HeroGrandPrizeCountdown.tsx`)**:
   - `CatalogClientView.tsx` renders `data-testid="draws-and-winners-showcase"` (`dir="ltr" className="my-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"`):
     - **Winners Column (`order-1 lg:order-2 lg:col-span-4`)**: On Desktop (`lg+`), renders on the **RIGHT side** (4 of 12 columns) with the 3 winner cards stacked vertically (`lg:grid-cols-1`) and an `"Explore all"` / `"استكشف الكل"` bottom pill link. When resized (`< lg`), renders **FIRST (`order-1`)** above the draw card in a responsive `grid-cols-1 sm:grid-cols-3` row.
     - **Draw Card Column (`order-2 lg:order-1 lg:col-span-8`)**: On Desktop (`lg+`), renders on the **LEFT side** (8 of 12 columns). When resized (`< lg`), renders **SECOND (`order-2`)** below the winners.
   - `LatestThreeWinnersRow.tsx` consumes `useConcludedDraws()` (`draws.slice(0, 3)`) and displays each winner's profile image (`resolveAvatarUrl(winner.avatar_url)` with initial fallback) on the start side, their chosen profile first name beside it, and the prize won (`$100,000` / `$30,000` / `$6,000` + prize title) below their name.
   - Backend `DrawWinnerResource.php` and `DrawController::concluded` eager-load `winner.ticket.user` so real user profiles provide `first_name` and `avatar_url`.
2. **Interactive 3-Card Hero Draw Carousel (`frontend/src/components/draws/HeroGrandPrizeCountdown.tsx`)**:
   - Consumes `useActiveDraws()` and orders the 3 primary draws (`monthly`, `weekly`, `daily`).
   - Maintains `activeIndex` (`0..2`) and `isPaused` (hover/focus state) with a `6000ms` auto-advance timer.
   - Renders:
     - **Big Hero Card (`data-testid="hero-grand-prize-card"`)**: Displays the active draw's tier badge, title, description, `$USD` valuation (`$100,000`, `$30,000`, or `$6,000`), live `CountdownClock` (`key={activeDraw.id}`), prize image, and `SeedCommitmentBadge`.
     - **Polymarket-Style Bottom Control Bar (`data-testid="hero-draw-controls"`)**:
       - **Start side**: 3 indicator pills (`data-testid="hero-draw-dot-0..2"`), where the active pill widens (`w-10`) and animates a progress fill bar.
       - **End side (`ms-auto`)**: Two tactile pill buttons (`data-testid="hero-draw-prev-btn"` and `data-testid="hero-draw-next-btn"`) displaying the Previous draw's short name and Next draw's short name with RTL-aware chevrons (`ChevronLeft` / `ChevronRight` with `rtl:rotate-180`).
     - **Dynamic Draw Name Heading (`data-testid="hero-active-draw-heading"`)**: Placed in the `"All markets"` slot directly below the control bar, displaying the active draw's localized name (`السحب الشهري` / `السحب الأسبوعي` / `السحب اليومي` in AR; `Monthly Draw` / `Weekly Draw` / `Daily Draw` in EN).
3. **Search Results Dropdown +15% on Desktop & Tablet (`frontend/src/components/search/SearchCommandDialog.tsx`)**:
   - Desktop variant (`variant="desktop"`): Increases anchored dropdown width by +15% from `w-[340px] sm:w-[380px] xl:w-[420px]` to `w-[340px] sm:w-[437px] xl:w-[483px]` and results container max-height by +15% from `max-h-[380px]` to `max-h-[437px]`.
   - Mobile/Tablet variant (`variant="mobile"`): Keeps mobile (`< 640px`) unchanged (`w-full`, `max-h-[320px]`), while increasing tablet (`sm:` `640px–1023px`) max-height by +15% (`sm:max-h-[368px]`) and container width/padding proportionally.
4. **`"How KNZiN Works"` Cleanup & `13% / 87%` Stepper Buttons (`HowItWorksBottomBar.tsx`, `HowItWorksModal.tsx`, `dialog.tsx`, `responsive-modal.tsx`)**:
   - `HowItWorksBottomBar.tsx`: Removes the old 4-step inline text strip (`1. اختر مهارتك... • 2. استلم تذاكر السحب... • 3. ادخل السحب... • 4. شارك واكسب 40%...`) so the old text section is completely gone and replaced by the new modal experience.
   - `dialog.tsx` & `responsive-modal.tsx`: Supports `hideCloseButton?: boolean` on `DialogContent` and `ResponsiveModalContent` so `HowItWorksModal` renders only a single clean top-corner `X` button on the artwork header without a second underlying `X` icon behind it.
   - `HowItWorksModal.tsx`: Replaces the single `w-full` Next button with a flex container (`flex items-center gap-2 w-full`) containing:
     - **Previous Button (`data-testid="how-it-works-prev-cta"`)**: `w-[13%] shrink-0` (disabled on Step 1 `activeStep === 0`, steps back on Steps 2–4) displaying a directional back chevron/label.
     - **Next / Get Started Button (`data-testid="how-it-works-primary-cta"`)**: `w-[87%]` (`calc(87% - 0.5rem)` via `flex-1` paired with `w-[13%]`).

---

## 2. Tech Stack Matrix

| Layer | Technology | Role in `025-polymarket-interactive-draws-and-ux` |
|---|---|---|
| **Frontend** | Next.js 16.3.6 (App Router) + React 19 + TypeScript | Interactive Draw Carousel, Latest 3 Winners Row, Search Dropdown, How It Works Stepper |
| **Backend API** | Laravel 11 + PHP 8.3/8.4 (`DrawController`, `DrawWinnerResource`) | Eager-loads `winner.ticket.user` to supply winner `first_name` and `avatar_url` |
| **Database** | MySQL 8 / SQLite (Eloquent ORM) | Existing `draws`, `prizes`, `draw_winners`, `tickets`, `users` tables (`0` new migrations needed) |
| **Styling** | Tailwind CSS v4 + CSS Logical Properties | 60-30-10 dark/light tokens, RTL/LTR logical alignment (`ms-*`, `me-*`, `start-*`, `end-*`) |
| **Testing** | Node `tsx --test` + PHPUnit/Pest | Frontend invariant tests (`HowItWorksInvariants.test.ts`, `PolymarketInteractiveDrawsInvariants.test.ts`) |

---

## 3. Third-Party APIs & Asset Delivery
- Local static artwork in `frontend/public/images/how-it-works/step-{1..4}-{course,tickets,draws,partner}.jpg`.
- Profile avatars resolved via `resolveAvatarUrl()` (`frontend/src/lib/api/profile.ts`).

---

## 4. Security Boundary Invariants
1. **Public Winner Privacy Guard (`DrawWinnerResource.php`)**:
   - Only the winner's **first name** (`first_name`) and public profile `avatar_url` are exposed in `/api/v1/draws/concluded` — never email addresses, phone numbers, or full legal KYC documents.
2. **Server-Side Auth Derivation**:
   - The conditional Login/Sign-Up stage in `HowItWorksModal.tsx` relies on `useAuth()` state and server-verified OTP/Google OAuth endpoints.
3. **XSS & URL Sanitization**:
   - All image URLs and CTA links pass through safe URL helpers (`resolveAvatarUrl`, `sanitizeCtaUrl`).

---

## 5. Performance Budgets
- **LCP (Largest Contentful Paint)**: $\le 2.0\text{s}$ (hero draw image uses `priority` on the initial slide).
- **INP (Interaction to Next Paint)**: $\le 80\text{ms}$ when clicking `< Prev Draw` / `Next Draw >` or `Previous (13%)` / `Next (87%)`.
- **CLS (Cumulative Layout Shift)**: $\le 0.02$ (fixed aspect ratios on winner avatars `w-11 h-11` and hero draw card `aspect-16/10`).

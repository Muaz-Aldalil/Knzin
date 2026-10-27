# Session Cognitive Snapshot & Context Handover (`031-cash-prize-wallet-and-032-hero-course-ui-refinements`)

- **Captured At**: 2026-10-27T12:32:00+02:00
- **Conversation ID**: `d268bf85-ae44-4300-abff-efa511e7cd3a`
- **Current Milestones Completed**:
  1. **Feature `031-cash-prize-wallet-and-withdrawal`: Cash Prize Wallet, Promotional Award Ledger & Admin-Coordinated Withdrawal**:
     - Created `prize_wallets`, `prize_wallet_transactions`, and `prize_withdrawal_requests` tables and added `wallet_credited_at` to `promotional_awards` (`2026_10_27_000001_create_prize_wallet_and_withdrawals_tables.php`).
     - Built `PrizeWalletService.php` with idempotent `creditPromotionalAward`, `creditDrawWinner`, automatic historical backfill (`backfillUncatalogedAwardsForUser`), pessimistic-locked `requestWithdrawal` (`$1.00` minimum, `ZainCash`, `AsiaHawala`, `FIB`, `USDT TRC20`, `Bank Transfer`, `Other`), `approveWithdrawal`, and `rejectWithdrawal` (with automatic balance refund + mandatory `rejection_reason`).
     - Wired `PromotionalAwardController.php` and `DrawExecutionService.php` to credit the winner's `PrizeWallet` atomically and set notification `action_url` to `/tickets?tab=wallet`.
     - Built learner `CashPrizeWalletSection.tsx` inside `/[locale]/tickets` (`/[locale]/wallet` redirects to `/[locale]/tickets?tab=wallet`), routed `NotificationDrawer.tsx` (`promotional_award_won` & `draw_winner`) to `/tickets?tab=wallet`, and added the Admin **Cash Prize Withdrawal Requests** management table and Approve/Reject modal in `frontend/src/app/[locale]/admin/awards/page.tsx`.
  2. **Feature `032` & Main Page / Course Detail / Mobile Capsule Navigation UI Refinements**:
     - **2-Column Desktop Hero Grid (`CatalogClientView.tsx`)**: Left/Start column displays **Last 3 Winners** (`LatestThreeWinnersRow.tsx`); Right/End column displays the **4 Active Draws Accordion** (`HeroGrandPrizeCountdown.tsx`) with `monthly` (`$100,000`), `weekly` (`$30,000`), `daily` (`$6,000`), and `hourly` (`$100`) seeded via `DrawShowcaseSeeder.php`. Below the Hero grid: courses (`5` at a time with `More (N)` / `Collapse`), `PartnerPromoDarkCard`, and `FaqAccordion`.
     - **Header Icons & Smooth Draw Accordion (`LatestThreeWinnersRow.tsx` & `HeroGrandPrizeCountdown.tsx`)**: Removed header `<Trophy />` and `<Sparkles />` icons, renamed the draws header to `السحوبات` / `Draws` (removed `"Live Cash"` / `"الكاش الحية"`), and added smooth CSS Grid accordion transitions (`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]` switching between `grid-rows-[0fr] opacity-0` and `grid-rows-[1fr] opacity-100`).
     - **Partner Promotional Card (`PartnerPromoDarkCard.tsx`)**: Removed all emojis (`🤝`, `🎟️`, `💳`), replaced with Lucide icons (`Wallet`, `Copy`, `Check`, `Share2`), and converted to KNZiN semantic Light/Dark tokens (`bg-surface`, `bg-surface-secondary`, `border-border-subtle`, `text-content-primary`, `text-content-secondary`, `bg-primary`).
     - **Course Detail Page (`CourseDetailClientView.tsx`)**: Removed duplicated top `course-top-full-package-banner`, converted the Full Bundle Card to semantic Light/Dark tokens (`bg-surface`, `border-border-subtle`), and arranged action buttons into a 2-line hierarchy: Line 1 (`grid grid-cols-2 gap-2.5`) with **Save** + **Share (40%)**, and Line 2 (`w-full`) with **Buy Package**.
     - **Mobile Bottom Capsule Navigation (`HeaderHUD.tsx`)**: Updated all 5 tabs in `data-testid="mobile-bottom-capsule-nav"` to strictly 1-word labels in both English and Arabic (`Courses`/`الدورات`, `Draws`/`السحوبات`, `Learning`/`دوراتي`, `Profile`/`Account` / `حسابي`/`الحساب`, `More`/`المزيد`).
  3. **Preserved Prior Session Milestones**:
     - Raffle countdown server-time anchoring, automated vs. live trigger at `00:00:00`, dual notifications (`WinnerKycNotification` + `DrawConcludedNotification`), and 5-minute post-execution draw card disappearance.
- **Automated Verification Status**:
  - `anti_slop.py --fail-on MEDIUM`: `CLEAN` across all modified UI components.
  - `impeccable.cmd detect --json`: `[]` (`0` issues) across all modified UI components.
  - Backend Feature Suites (`PrizeWalletAndWithdrawalTest`, `AdminPromotionalAwardTest`, `AdminMovingBeltTest`): **17 / 17 passing (`0` failures)**.
  - Frontend Invariant Suites (`CashPrizeWalletAndWithdrawalInvariants`, `LandingCourseInfluencerAffiliateLiveDrawInvariants`, `HeroWinnerConversionInvariants`, `UiNavigationAndLandingCleanupInvariants`): **33 / 33 passing (`0` failures)**.
- **Immediate Next Step**: Context compacted and state frozen. Ready for the Owner's next instruction.

---

## 1. Locked Product & Architectural Decisions

1. **Cash Prize Wallet & Admin-Coordinated Withdrawal (`031`)**:
   - **Locked Decision**: Promotional cash awards and draw cash prizes credit `PrizeWallet` (`available_cents`), deep-link notifications to `/[locale]/tickets?tab=wallet`, allow withdrawal requests from `$1.00` (`100` cents) up to 100% of `available_cents` via `ZainCash`, `AsiaHawala`, `FIB`, `USDT TRC20`, `Bank Transfer`, or `Other`, and support Admin `approve` (`approved_paid`) or `reject` (refunds `pending_cents` back to `available_cents` with mandatory `rejection_reason`).
2. **Semantic Light/Dark Theme Tokens & Mandatory UI Skill Pipeline**:
   - **Locked Decision**: Never introduce hardcoded dark hex gradients or emojis. Always use KNZiN's semantic tokens (`bg-surface`, `bg-surface-secondary`, `border-border-subtle`, `text-content-primary`, `text-content-secondary`, `bg-primary`). Always run `impeccable.cmd context` before UI edits and verify with `anti_slop.py --fail-on MEDIUM` + `impeccable.cmd detect --json` after UI edits.
3. **2-Column Hero Grid & 4 Active Draws Accordion**:
   - **Locked Decision**: Desktop Hero uses a 2-column grid (`LatestThreeWinnersRow` + `HeroGrandPrizeCountdown` with 4 tiers: `monthly`, `weekly`, `daily`, `hourly`), clean text-only headers (`آخر 3 فائزين` / `Last 3 Winners` and `السحوبات` / `Draws`), and smooth CSS Grid expand/collapse transitions.
4. **Course Detail Full Bundle Card & Action Hierarchy**:
   - **Locked Decision**: Single Full Bundle Card at the bottom of the course hero header (top duplicate banner removed), styled in semantic Light/Dark tokens, with **Save** + **Share (40%)** on Line 1 (`grid grid-cols-2 gap-2.5`) and **Buy Package** on Line 2 (`w-full`).
5. **1-Word Mobile Bottom Capsule Navigation**:
   - **Locked Decision**: Mobile bottom capsule nav renders strictly 1 word per tab (`Courses`/`الدورات`, `Draws`/`السحوبات`, `Learning`/`دوراتي`, `Profile`/`Account`, `More`/`المزيد`).

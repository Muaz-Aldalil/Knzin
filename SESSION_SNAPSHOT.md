# Session Cognitive Snapshot & Context Handover (`catalog-more-collapse-and-raffle-timer-notifications-5m-disappearance`)

- **Captured At**: 2026-10-26T07:43:00+02:00
- **Conversation ID**: `c68467d1-69fa-4624-b19c-b52a115fe25b`
- **Current Milestones Completed**:
  1. **Homepage `< 3-Hour` Imminent Draw Isolation & Pinning (`HeroGrandPrizeCountdown.tsx`)**:
     - When any active draw enters the 3-hour countdown window (`remainingMs <= DRAW_IMMINENT_WINDOW_MS` or `locked`), `HeroGrandPrizeCountdown.tsx` isolates and renders **only** that imminent draw card (`return [imminentDraws[0]]`), disables auto-rotation to other tiers, and hides the bottom carousel switcher (`threeDrawCards.length > 1 &&`), keeping the imminent draw permanently active on the homepage (`/ar` and `/en`) so users see it at all times.
  2. **Progressive `>20` Courses Pagination (`CatalogClientView.tsx`)**:
     - Shows 20 courses initially (`INITIAL_VISIBLE_COURSES = 20`) and reveals 5 additional courses per click (`COURSES_MORE_STEP = 5`) via a localized `"More"` (`"عرض المزيد"`) button. When all courses are visible, the button switches to `"Collapse"` (`"عرض أقل"`), collapsing back to the first 20 courses and resetting whenever category filters change.
     - Increased backend catalog/admin limits from `20` to `200` across `CatalogController.php`, `AdminCourseService.php`, and `LandingCmsService.php`.
  2. **Raffle Countdown Persistence, Automated/Live Notifications & 5-Minute Card Disappearance (`/ar/raffle` & `/en/raffle`)**:
     - Fixed the UTC-vs-local `<input type="datetime-local">` offset in `DrawForm.tsx` (`toLocalDateTimeInputValue`, `defaultEndsAtForTier`) and guarded `DrawLifecycleService::createDraft` so newly created hourly/daily/weekly/monthly draws always receive an accurate future `ends_at` countdown.
     - Anchored client-server clock offset (`recordAuthoritativeServerTime`) at fetch time in `useDraws.ts` and `useCountdown.ts` so page refreshes, tab switches, or component remounts never shift or reset the countdown timer.
     - Configured Automated draws (`automated_electronic`) to execute automatically at `00:00:00` (`draws:execute-automated` & `POST /api/v1/draws/sync-lifecycle`) without auto-rolling over into a new countdown cycle, while Live Broadcast draws (`live_broadcast`) wait at `00:00:00` (`locked`) until the Admin spins the Moving Belt (`POST /api/v1/admin/draws/{id}/execute-live`).
     - Added `DrawConcludedNotification` (to active eligible ticket holders) alongside `WinnerKycNotification` (to the winning learner) for both Automated and Live Broadcast draws, delivering in-app (`database`) + email (`mail`) by default and suppressing email whenever `prize_draw_promotions_email` is toggled off.
     - Implemented the **5-Minute Post-Execution Disappearance Window**: executed draws set `seed_revealed_at = now()`, remain in `Draw::scopeRollingWindow` (`GET /api/v1/draws/active`) for 5 minutes with `status = 'completed'` and `disappears_at = seed_revealed_at + 5 minutes`, display the concluded/winner state on `DrawCard.tsx`, and automatically disappear after 5 minutes on both backend and frontend (`DrawsArena.tsx`).
  3. **Prior Session Preserved Milestones**:
     - Rebuilt `#hall-of-fame` mobile rows (`md:hidden divide-y`) + desktop table (`hidden md:block`), unified 84 moving-belt ticket icons to gold (`text-amber-500 dark:text-amber-400`), de-nested `/admin/analytics`, and wired `AdminAnimatedTabs.tsx` across admin pages.
- **Automated Verification Status**:
  - `agent_os.py scan`: `[PASS]`.
  - Backend Feature Suites (`CatalogApiTest`, `WinnerClaimsAndAutomatedDrawTest`, `AdminMovingBeltDrawTest`, `DrawApiTest`, `DrawEffectiveStatusTest`, `DrawNotificationTest`, `PublicDrawVisibilityTest`, `TransactionalEmailSuiteTest`): **32 / 32 passing (`0` failures, 716 assertions)**.
  - Frontend Invariant Suites (`AdminMovingBeltAndCleanRaffle.test.ts`, `CourseCategoryFiltrationInvariants.test.ts`, `DrawTracksAndMarketingUiInvariants.test.ts`, `CatalogDisplay.test.ts`, `UiNavigationAndLandingCleanupInvariants.test.ts`): **30 / 30 passing (`0` failures)**.
- **Immediate Next Step**: Ready for Owner manual acceptance testing or next instruction.

---

## 1. Locked Product & Architectural Decisions

1. **Authoritative Countdown Timer Persistence**:
   - **Locked Decision**: Countdown timers across all 4 tiers (`hourly`, `daily`, `weekly`, `monthly`) are anchored to server UTC `ends_at` with fetch-time offset capture (`recordAuthoritativeServerTime`), never resetting on refresh or browser close.
2. **Automated vs. Live Trigger at `00:00:00`**:
   - **Locked Decision**: Automated draws execute automatically at `00:00:00`; Live Broadcast draws lock at `00:00:00` until the Admin starts the live Moving Belt draw.
3. **Dual Notifications with Email Preference Toggle**:
   - **Locked Decision**: Both Automated and Live Broadcast draws dispatch `WinnerKycNotification` to the winner and `DrawConcludedNotification` to active eligible ticket holders (in-app + email by default; email suppressed when `prize_draw_promotions_email = false`).
4. **5-Minute Targeted Draw Card Disappearance (No Auto-Rollover)**:
   - **Locked Decision**: Executed draws remain visible in their concluded state (`status = 'completed'`) for 5 minutes (`disappears_at = concluded_at + 5 minutes`) and then disappear completely until the Admin creates or activates a new draw.
5. **Progressive `>20` Courses Pagination**:
   - **Locked Decision**: Show 20 courses initially, reveal +5 per `"More"` (`"عرض المزيد"`) click, and switch to `"Collapse"` (`"عرض أقل"`) when all courses are shown.

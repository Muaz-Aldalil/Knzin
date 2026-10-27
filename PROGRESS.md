# Engineering Progress & Working State (KNZiN)

## 1. Executive Status
- **Current Milestone**: `036-imminent-draw-moving-belt-notifications` (Imminent `<= 60s` / `13s` & Live Moving-Belt In-App Notifications with Direct Belt Auto-Scroll & Motion Sync)
- **Status**: `READY_FOR_ACCEPTANCE`
- **Last Updated**: 2026-10-27T13:18:00+02:00

## 2. Working Tree & Scope State
- **Target Branch**: `main`
- **Active Files in Current Milestone (`1` Created, `10` Modified, `0` Deleted = `11` Total)**:
  - `frontend/src/components/draws/LiveDrawImminentNotifier.tsx` (`CREATED`: Global active-user in-app slide-down notification listener for `<= 60s` imminent draw countdowns and live Moving Belt spins)
  - `frontend/src/components/layout/SiteFrame.tsx` (`MODIFIED`: Mounted `<LiveDrawImminentNotifier />` across all public/learner pages)
  - `frontend/src/hooks/useCountdown.ts` (`MODIFIED`: Exported `getAuthoritativeNowMs()` for drift-free countdown evaluation)
  - `frontend/src/components/draws/AdminMovingBeltStudio.tsx` (`MODIFIED`: Added `id="admin-moving-belt-studio"`, public `/draws/live-belt` pool resolution for non-admin viewers, and automatic scroll + belt spin activation on notification arrival)
  - `frontend/src/components/draws/DrawsArena.tsx` (`MODIFIED`: Prioritized `#admin-moving-belt-studio` / `autospin=1` scroll targeting when arriving from a draw notification)
  - `frontend/src/components/notifications/NotificationItem.tsx` (`MODIFIED`: Updated `resolveNotificationDestination()` to route draw notifications to `/draws?...&autospin=1#admin-moving-belt-studio`)
  - `backend/app/Notifications/LiveDrawAlertNotification.php` (`MODIFIED`: Added `imminent_60s` and `live_spin` alert window support and `autospin` metadata)
  - `backend/app/Console/Commands/EvaluateDrawAlertsCommand.php` (`MODIFIED`: Dispatched `imminent_60s` database alerts to all active users when a draw is within `<= 60s` of concluding)
  - `backend/app/Http/Controllers/DrawController.php` (`MODIFIED`: Enhanced `liveBeltState()` to expose `imminent_draw` and prime an 84-ticket `live_spin` when a draw enters its final 60 seconds)
  - `backend/app/Http/Controllers/Admin/AdminDrawWinnerController.php` (`MODIFIED`: Dispatched `live_spin` database notifications to active users when Admin triggers `broadcastLiveBelt` or `executeLive`)
  - `backend/tests/Feature/DrawNotificationTest.php` & `frontend/src/tests/AdminMovingBeltAndCleanRaffle.test.ts` (`MODIFIED`: Added integration & invariant coverage for `<= 60s` / `13s` imminent draw alerts, `live_spin` priming, and Moving Belt auto-scroll/spin)
- **Uncommitted User Changes Preserved**: `Yes`

## 3. Completed Subtasks & Empirical Verification
- [x] **Subtask 1**: Backend imminent (`<= 60s`) & live belt notification dispatch + `liveBeltState` spin priming — Verified via `php artisan test tests/Feature/DrawNotificationTest.php` (`7/7 passed`, `23 assertions`).
- [x] **Subtask 2**: Frontend `LiveDrawImminentNotifier`, `SiteFrame` mount, and `AdminMovingBeltStudio` / `DrawsArena` auto-scroll & belt spin synchronization — Verified via `AdminMovingBeltAndCleanRaffle.test.ts` & `MobileSocialNavigationInvariants.test.ts` (`18/18 passed`).

## 4. Current In-Progress Work
- None — all tasks complete and verified.

## 5. Known Blockers, Failing Tests & Edge Cases
- None (`0` failing tests, `0` TypeScript errors).

## 6. Immediate Next Executable Actions
1. Ready for Owner acceptance review.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ensureUniqueBeltSerials,
  beltConveyorEase,
  TOTAL_BELT_SLOTS,
  LANDING_INDEX,
} from '../components/draws/AdminMovingBeltStudio';

const srcRoot = path.resolve(__dirname, '..');

describe('Feature 028: Admin-Only Moving-Belt Live Broadcast Studio, Typewriter DB Serial Reveal, 3D Flipping Winner Popup & Clean Raffle Arena', () => {
  it('1. Enforces Admin-only studio controls while allowing public viewers to watch the live Moving Belt viewport (Feature 032 Decision A5)', () => {
    const studioSrc = fs.readFileSync(
      path.join(srcRoot, 'components/draws/AdminMovingBeltStudio.tsx'),
      'utf8'
    );

    assert.ok(
      studioSrc.includes('useAdminSession()') &&
        studioSrc.includes("can('manage_platform_settings')") &&
        studioSrc.includes('{isAdmin && (') &&
        studioSrc.includes('/draws/live-belt'),
      'AdminMovingBeltStudio must gate studio controls via isAdmin while syncing the Moving Belt viewport for public viewers via /draws/live-belt'
    );
  });

  it('2. Guarantees 84 strictly unique #KNZ-... serials with the winning ticket placed exclusively off-screen at LANDING_INDEX = 64 (FR-005)', () => {
    const sampleDbTickets = [
      '#KNZ-REAL-0001',
      '#KNZ-REAL-0001', // duplicate input must be deduplicated
      '#KNZ-REAL-0002',
      '#KNZ-WINNER-9999', // winning serial in pool must not appear at non-landing slots
      '#KNZ-REAL-0003',
    ];

    const belt = ensureUniqueBeltSerials(
      sampleDbTickets,
      '#KNZ-WINNER-9999',
      TOTAL_BELT_SLOTS,
      LANDING_INDEX
    );

    assert.equal(belt.length, 84, 'Belt must contain 84 cards');
    assert.equal(
      new Set(belt).size,
      84,
      'Every single card on the 84-card belt must have a 100% unique #KNZ serial (zero duplicates)'
    );
    assert.equal(
      belt[64],
      '#KNZ-WINNER-9999',
      'Winning ticket must be placed at off-screen LANDING_INDEX = 64'
    );

    // Ensure winning ticket never appears at start (0..15), initial center (3..8), or tail (75..83)
    const winnerOccurrences = belt
      .map((s, idx) => (s === '#KNZ-WINNER-9999' ? idx : -1))
      .filter((idx) => idx !== -1);
    assert.deepEqual(
      winnerOccurrences,
      [64],
      'Winning ticket must appear once and only once at index 64'
    );
  });

  it('3. Implements smooth monotonic 3-stage conveyor belt easing (slow start -> fast roll -> long deceleration — FR-006)', () => {
    assert.equal(beltConveyorEase(0), 0);
    assert.equal(beltConveyorEase(1), 1);

    let prev = 0;
    for (let step = 1; step <= 100; step++) {
      const t = step / 100;
      const val = beltConveyorEase(t);
      assert.ok(val > prev, `Easing curve must be strictly increasing at t=${t}`);
      prev = val;
    }

    // Deceleration check: last 50% of time covers less distance than middle cruise
    const posAt40 = beltConveyorEase(0.4);
    assert.ok(posAt40 > 0.65, 'High-speed cruise should cover >65% of track distance by t=0.40 so the remaining 60% of time is a suspenseful slowdown');
  });

  it('4. Implements the 3-Step Spin Sequence (Idle #KNZ-•••• -> Step 1 Typewriter -> Step 2 Left-to-Right Roll -> Step 3 3D Flipping Winner Card Overlay & Confetti Sprinkles — FR-002, FR-003, FR-004, FR-006, FR-007)', () => {
    const studioSrc = fs.readFileSync(
      path.join(srcRoot, 'components/draws/AdminMovingBeltStudio.tsx'),
      'utf8'
    );

    assert.ok(
      studioSrc.includes("'#KNZ-••••'"),
      'Idle state before clicking Start must mask all card slots as #KNZ-••••'
    );
    assert.ok(
      studioSrc.includes("setPhase('typing')") &&
        studioSrc.includes('serial.slice(0, typingCharsCount)'),
      'Step 1 must reveal real DB ticket serials character-by-character via Typewriter effect'
    );
    assert.ok(
      studioSrc.includes("setPhase('rolling')") &&
        studioSrc.includes('flex-row-reverse') &&
        studioSrc.includes('translate3d(${currentTranslatePx.toFixed(2)}px, 0, 0)') &&
        !studioSrc.includes('setActiveCenterSlotIndex(clampedCenterIdx)') &&
        !studioSrc.includes('maskImage') &&
        studioSrc.includes('[contain:layout_paint]'),
      'Step 2 must roll cards Left-to-Right (→) via GPU-accelerated translate3d with zero mid-roll React re-renders or maskImage overhead'
    );
    assert.ok(
      studioSrc.includes('data-testid="winner-3d-flip-overlay"') &&
        studioSrc.includes('data-testid="winner-confetti-sprinkles"') &&
        !studioSrc.includes('winner-left-cannon') &&
        !studioSrc.includes('winner-right-cannon') &&
        studioSrc.includes('knzinConfettiCannonBurst') &&
        studioSrc.includes('knzinWinnerFlip3D') &&
        studioSrc.includes('rotateY(-540deg)'),
      'Step 3 must burst celebratory sprinkles from both left and right sides without cannon icons and 3D-flip (rotateY) the Celebratory Winner Card into the center of the screen'
    );
    assert.ok(
      studioSrc.includes('/execute-live') &&
        studioSrc.includes('onWinnerPublished?.(optimisticConcluded)'),
      'Step 3 must automatically publish the winner to #1 in the Last 10 Cash Draw Winners table'
    );
  });

  it('5. Restores 4 rich DrawCard.tsx cards in a 3-column grid while keeping DrawsArena clean and dual-theme belt / streamlined popup (Feature 029 FR-002..FR-007)', () => {
    const rafflePageSrc = fs.readFileSync(
      path.join(srcRoot, 'app/[locale]/raffle/page.tsx'),
      'utf8'
    );
    const arenaSrc = fs.readFileSync(
      path.join(srcRoot, 'components/draws/DrawsArena.tsx'),
      'utf8'
    );
    const drawCardSrc = fs.readFileSync(
      path.join(srcRoot, 'components/draws/DrawCard.tsx'),
      'utf8'
    );
    const studioSrc = fs.readFileSync(
      path.join(srcRoot, 'components/draws/AdminMovingBeltStudio.tsx'),
      'utf8'
    );
    const winnerFormSrc = fs.readFileSync(
      path.join(srcRoot, 'components/admin/WinnerMetadataForm.tsx'),
      'utf8'
    );
    const drawFormSrc = fs.readFileSync(
      path.join(srcRoot, 'components/admin/DrawForm.tsx'),
      'utf8'
    );

    // raffle/page.tsx must not include the 3 removed bloat sections
    assert.ok(
      !rafflePageSrc.includes('RaffleArenaCmsContent') &&
        !rafflePageSrc.includes('LegalShieldCmsSection') &&
        !rafflePageSrc.includes('WinnerKycCard'),
      'raffle/page.tsx must remove RaffleArenaCmsContent, LegalShieldCmsSection, and WinnerKycCard'
    );

    // DrawsArena.tsx must order all 4 tiers in a 3-cards-per-row desktop grid and keep only the Hall of Fame table
    assert.ok(
      !arenaSrc.includes('<ConcludedDrawsList') &&
        arenaSrc.includes('data-ui="hall-of-fame-table"') &&
        arenaSrc.includes("['monthly', 'weekly', 'daily', 'hourly']") &&
        arenaSrc.includes('lg:grid-cols-3'),
      'DrawsArena.tsx must order all 4 tiers in lg:grid-cols-3 and keep the Last 10 Cash Draw Winners table'
    );

    // DrawCard.tsx must render the 16:10 hero image, CountdownClock, and DrawTermsAccordion WITHOUT SeedCommitmentBadge (Pre-Committed Seed removed)
    assert.ok(
      drawCardSrc.includes('next/image') &&
        drawCardSrc.includes('aspect-[16/10]') &&
        drawCardSrc.includes('CountdownClock') &&
        !drawCardSrc.includes('<SeedCommitmentBadge') &&
        drawCardSrc.includes('DrawTermsAccordion'),
      'DrawCard.tsx must render the 16:10 hero image, CountdownClock, and DrawTermsAccordion without SeedCommitmentBadge'
    );

    // AdminMovingBeltStudio.tsx must render directly on the page (no outer card wrapper), support dual-theme Light/Dark mode, flat glow-free cards, responsive 4-tier grid tabs, shortened title, and dual-theme streamlined popup
    assert.ok(
      studioSrc.includes('className="relative w-full space-y-4"') &&
        studioSrc.includes('grid grid-cols-2 sm:grid-cols-4') &&
        studioSrc.includes('bg-slate-100 dark:bg-[#0e101c]') &&
        studioSrc.includes('bg-white dark:bg-[#151828]') &&
        studioSrc.includes('bg-white dark:bg-[#131726]') &&
        !studioSrc.includes('radialBg') &&
        !studioSrc.includes('bottomBorder') &&
        !studioSrc.includes('CARD_ICON_PALETTE') &&
        studioSrc.includes('<Ticket className="w-6 h-6 text-amber-500 dark:text-amber-400" />') &&
        !studioSrc.includes('ADMIN-ONLY LIVE BROADCAST STUDIO') &&
        studioSrc.includes('Live Programmatic Cash Draw') &&
        studioSrc.includes("tier: 'hourly' as const") &&
        !studioSrc.includes('Configure Winner') &&
        !studioSrc.includes('winner-popup-masked-name') &&
        !studioSrc.includes('winner-popup-spin-again-btn') &&
        studioSrc.includes('winner-popup-ticket-serial') &&
        studioSrc.includes('winner-popup-prize-usd') &&
        studioSrc.includes('winner-popup-close-btn'),
      'AdminMovingBeltStudio.tsx must render directly on the page without an outer card, enforce dual-theme surfaces, flat cards, 4-tier responsive grid tabs, shortened header, and dual-theme streamlined Winner Ticket Popup'
    );

    // WinnerMetadataForm.tsx must expose Belt Spin Timeout (sec) presets and custom input in /admin/draws/[id]
    assert.ok(
      winnerFormSrc.includes('belt-timeout-preset-') &&
        winnerFormSrc.includes('belt-timeout-custom-input') &&
        winnerFormSrc.includes('belt_spin_seconds'),
      'WinnerMetadataForm.tsx must expose Belt Spin Timeout presets and custom input in /admin/draws/[id]'
    );

    // DrawForm.tsx must unlock starts_at and ends_at on active/locked draws (locked only when completed)
    assert.ok(
      drawFormSrc.includes('const isScheduleLocked = Boolean(isCompleted);') &&
        drawFormSrc.includes('disabled={isScheduleLocked}'),
      'DrawForm.tsx must only lock schedule date inputs when the draw is completed'
    );
  });

  it('6. Renders flat divided mobile winner rows (md:hidden) and non-wrapping desktop table (hidden md:block) in #hall-of-fame and removes nested card-in-card wrappers across /admin/analytics', () => {
    const arenaSrc = fs.readFileSync(
      path.join(srcRoot, 'components/draws/DrawsArena.tsx'),
      'utf8'
    );
    const analyticsPageSrc = fs.readFileSync(
      path.join(srcRoot, 'app/[locale]/admin/analytics/page.tsx'),
      'utf8'
    );
    const trendChartSrc = fs.readFileSync(
      path.join(srcRoot, 'components/admin/AnalyticsTrendLineChart.tsx'),
      'utf8'
    );

    assert.ok(
      arenaSrc.includes('data-testid="hall-of-fame-mobile-list"') &&
        arenaSrc.includes('divide-y divide-border-subtle') &&
        arenaSrc.includes('hall-of-fame-winner-mobile-card-') &&
        arenaSrc.includes('className="hidden md:block overflow-x-auto rounded-2xl border border-border-subtle"'),
      'DrawsArena.tsx must render flat divided mobile winner rows (< 768px) and desktop table (>= 768px) without outer section card nesting'
    );

    assert.ok(
      arenaSrc.includes('formatHallOfFameWinnerName') &&
        arenaSrc.includes('formatHallOfFameTierLabel') &&
        arenaSrc.includes('whitespace-nowrap'),
      'DrawsArena.tsx must format fallback winner names safely for RTL/LTR, strip redundant tier parentheticals, and prevent multi-line hyphen wrapping on #KNZ ticket serials'
    );

    assert.ok(
      analyticsPageSrc.includes('className="space-y-6"\n          data-testid="admin-financial-command-center"') &&
        trendChartSrc.includes('border-s-[3px]'),
      '/admin/analytics and AnalyticsTrendLineChart must eliminate outer card-in-card wrapper boxes so mobile and desktop layouts breathe'
    );
  });

  it('7. Replicates CatalogClientView transforming tab pill physics (translate3d + 380ms cubic-bezier(0.22, 1, 0.36, 1)) and directional content transitions across the Admin Dashboard tabs, filters, and search tables', () => {
    const animatedTabsSrc = fs.readFileSync(
      path.join(srcRoot, 'components/admin/AdminAnimatedTabs.tsx'),
      'utf8'
    );
    const uiTabsSrc = fs.readFileSync(
      path.join(srcRoot, 'components/ui/tabs.tsx'),
      'utf8'
    );
    const dataTableSrc = fs.readFileSync(
      path.join(srcRoot, 'components/admin/DataTable.tsx'),
      'utf8'
    );
    const coursesAdminSrc = fs.readFileSync(
      path.join(srcRoot, 'app/[locale]/admin/courses/page.tsx'),
      'utf8'
    );
    const drawsAdminSrc = fs.readFileSync(
      path.join(srcRoot, 'app/[locale]/admin/draws/page.tsx'),
      'utf8'
    );
    const broadcastsAdminSrc = fs.readFileSync(
      path.join(srcRoot, 'app/[locale]/admin/broadcasts/page.tsx'),
      'utf8'
    );
    const landingAdminSrc = fs.readFileSync(
      path.join(srcRoot, 'app/[locale]/admin/landing/page.tsx'),
      'utf8'
    );
    const winnerClaimsAdminSrc = fs.readFileSync(
      path.join(srcRoot, 'app/[locale]/admin/winner-claims/page.tsx'),
      'utf8'
    );

    assert.ok(
      animatedTabsSrc.includes('useSlidingTabIndicator') &&
        animatedTabsSrc.includes('AdminSlidingPill') &&
        animatedTabsSrc.includes('AdminAnimatedContent') &&
        animatedTabsSrc.includes('translate3d(') &&
        animatedTabsSrc.includes('cubic-bezier(0.22, 1, 0.36, 1)') &&
        animatedTabsSrc.includes('animate-in fade-in motion-reduce:animate-none'),
      'AdminAnimatedTabs.tsx must expose useSlidingTabIndicator, AdminSlidingPill, and AdminAnimatedContent with exact CatalogClientView spring physics'
    );

    assert.ok(
      uiTabsSrc.includes('data-testid="tabs-list-sliding-indicator"') &&
        uiTabsSrc.includes('cubic-bezier(0.22, 1, 0.36, 1)') &&
        uiTabsSrc.includes('data-[state=active]:animate-in data-[state=active]:fade-in'),
      'ui/tabs.tsx must provide a transforming sliding indicator pill and animated TabsContent'
    );

    assert.ok(
      dataTableSrc.includes('transitionKey') &&
        dataTableSrc.includes('animate-in fade-in motion-reduce:animate-none'),
      'DataTable.tsx must animate mobile cards and desktop tbody rows when filters, tabs, search, or pagination change'
    );

    assert.ok(
      coursesAdminSrc.includes('courses-status-sliding-pill') &&
        coursesAdminSrc.includes('courses-category-sliding-pill') &&
        drawsAdminSrc.includes('draws-status-sliding-pill') &&
        broadcastsAdminSrc.includes('compose-segment-sliding-pill') &&
        broadcastsAdminSrc.includes('subscriber-segment-sliding-pill') &&
        landingAdminSrc.includes('cms-hub-category-sliding-pill') &&
        winnerClaimsAdminSrc.includes('winner-claims-section-sliding-pill') &&
        winnerClaimsAdminSrc.includes('winner-requests-status-sliding-pill'),
      'Admin dashboard pages must wire transforming sliding pills and animated content panels across tabs and filters'
    );
  });

  it('8. Enforces unified #KNZ-26-XXXX-YYYY ticket serials (zero ADM serials), local device image upload security, Seed Commit removal, and ConfirmDialog Draw Deletion across Admin & Public Draw views', () => {
    // 8a. Moving belt normalizes #KNZ-ADM-... into #KNZ-26-XXXX-YYYY and never outputs ADM
    const admBelt = ensureUniqueBeltSerials(
      ['#KNZ-ADM-3166', '#KNZ-ADM-0042'],
      '#KNZ-ADM-3166',
      TOTAL_BELT_SLOTS,
      LANDING_INDEX
    );
    assert.equal(admBelt.length, 84);
    assert.ok(
      admBelt.every((s) => !s.includes('ADM') && s.startsWith('#KNZ-26-')),
      'All belt serials (including converted #KNZ-ADM inputs and generated fallbacks) must use #KNZ-26-XXXX-YYYY with zero ADM prefixes'
    );

    const drawFormSrc = fs.readFileSync(
      path.join(srcRoot, 'components/admin/DrawForm.tsx'),
      'utf8'
    );
    const prizeEditorSrc = fs.readFileSync(
      path.join(srcRoot, 'components/admin/PrizeEditor.tsx'),
      'utf8'
    );
    const winnerFormSrc = fs.readFileSync(
      path.join(srcRoot, 'components/admin/WinnerMetadataForm.tsx'),
      'utf8'
    );
    const lifecycleSrc = fs.readFileSync(
      path.join(srcRoot, 'components/admin/DrawLifecyclePanel.tsx'),
      'utf8'
    );
    const drawsAdminSrc = fs.readFileSync(
      path.join(srcRoot, 'app/[locale]/admin/draws/page.tsx'),
      'utf8'
    );
    const drawDetailSrc = fs.readFileSync(
      path.join(srcRoot, 'app/[locale]/admin/draws/[id]/page.tsx'),
      'utf8'
    );

    assert.ok(
      drawFormSrc.includes('uploadAdminImage') &&
        drawFormSrc.includes('validateLocalImageFile') &&
        prizeEditorSrc.includes('uploadAdminImage') &&
        drawsAdminSrc.includes('uploadAdminImage'),
      'DrawForm, PrizeEditor, and Quick-Add must support local device image upload with client + server binary validation'
    );

    assert.ok(
      !winnerFormSrc.includes('KNZ-ADM') &&
        winnerFormSrc.includes('generateStandardTicketSerial'),
      'WinnerMetadataForm must generate standard #KNZ-26-XXXX-YYYY serials and never reference KNZ-ADM'
    );

    assert.ok(
      !lifecycleSrc.includes('Cryptographic Commitment') &&
        !drawsAdminSrc.includes('الالتزام التشفيري') &&
        !drawsAdminSrc.includes('Cryptographic Proof'),
      'DrawLifecyclePanel and AdminDrawsPage must remove Seed Commit / Cryptographic Proof UI clutter'
    );

    assert.ok(
      drawsAdminSrc.includes('ConfirmDialog') &&
        drawsAdminSrc.includes('deleteDraw') &&
        drawDetailSrc.includes('ConfirmDialog') &&
        drawDetailSrc.includes('deleteDraw'),
      'Both /admin/draws and /admin/draws/[id] must allow deleting draws with ConfirmDialog confirmation'
    );
  });

  it('9. Preserves authoritative countdown across refresh/remount, formats local datetime inputs by tier, and hides concluded draw cards after 5 minutes', () => {
    const drawFormSrc = fs.readFileSync(
      path.join(srcRoot, 'components/admin/DrawForm.tsx'),
      'utf8'
    );
    const countdownSrc = fs.readFileSync(
      path.join(srcRoot, 'hooks/useCountdown.ts'),
      'utf8'
    );
    const useDrawsSrc = fs.readFileSync(
      path.join(srcRoot, 'hooks/useDraws.ts'),
      'utf8'
    );
    const drawCardSrc = fs.readFileSync(
      path.join(srcRoot, 'components/draws/DrawCard.tsx'),
      'utf8'
    );
    const arenaSrc = fs.readFileSync(
      path.join(srcRoot, 'components/draws/DrawsArena.tsx'),
      'utf8'
    );
    const heroDrawSrc = fs.readFileSync(
      path.join(srcRoot, 'components/draws/HeroGrandPrizeCountdown.tsx'),
      'utf8'
    );

    assert.ok(
      drawFormSrc.includes('toLocalDateTimeInputValue') &&
        drawFormSrc.includes('defaultEndsAtForTier'),
      'DrawForm.tsx must format datetime-local inputs in local timezone and auto-compute default endsAt per tier'
    );

    assert.ok(
      countdownSrc.includes('recordAuthoritativeServerTime') &&
        useDrawsSrc.includes('recordAuthoritativeServerTime'),
      'useCountdown.ts and useDraws.ts must record server clock offset at fetch time so cached re-renders never shift the timer'
    );

    assert.ok(
      drawCardSrc.includes('draw-card-concluded-state-') &&
        arenaSrc.includes('disappears_at') &&
        arenaSrc.includes('disappearanceClockMs'),
      'DrawCard.tsx and DrawsArena.tsx must show the concluded state for 5 minutes and automatically remove the card at disappears_at'
    );

    assert.ok(
      heroDrawSrc.includes('disappears_at') &&
        heroDrawSrc.includes('draw-accordion-trigger-') &&
        heroDrawSrc.includes('draw-accordion-panel-'),
      'HeroGrandPrizeCountdown.tsx must filter out expired disappears_at draws and render the 3-draw FAQ-style accordion'
    );
  });

  it('10. Sends in-app imminent (<= 60s / 13s) and live-belt spin notifications to active users and directs them on click to /draws with Moving Belt auto-scroll and active belt motion', () => {
    const notifierSrc = fs.readFileSync(
      path.join(srcRoot, 'components/draws/LiveDrawImminentNotifier.tsx'),
      'utf8'
    );
    const siteFrameSrc = fs.readFileSync(
      path.join(srcRoot, 'components/layout/SiteFrame.tsx'),
      'utf8'
    );
    const studioSrc = fs.readFileSync(
      path.join(srcRoot, 'components/draws/AdminMovingBeltStudio.tsx'),
      'utf8'
    );
    const arenaSrc = fs.readFileSync(
      path.join(srcRoot, 'components/draws/DrawsArena.tsx'),
      'utf8'
    );
    const notifItemSrc = fs.readFileSync(
      path.join(srcRoot, 'components/notifications/NotificationItem.tsx'),
      'utf8'
    );

    assert.ok(
      siteFrameSrc.includes('LiveDrawImminentNotifier') &&
        notifierSrc.includes('IMMINENT_DRAW_WINDOW_SECONDS = 60') &&
        notifierSrc.includes('data-testid="live-draw-imminent-toast"') &&
        notifierSrc.includes('/draws/live-belt') &&
        notifierSrc.includes('#admin-moving-belt-studio') &&
        notifierSrc.includes('knzin:focus-moving-belt'),
      'LiveDrawImminentNotifier must be mounted in SiteFrame, monitor <= 60s draw countdowns and /draws/live-belt spins, and route clicks to /draws?...&autospin=1#admin-moving-belt-studio'
    );

    assert.ok(
      studioSrc.includes('id="admin-moving-belt-studio"') &&
        studioSrc.includes("params.get('autospin') === '1'") &&
        studioSrc.includes('knzin:focus-moving-belt') &&
        arenaSrc.includes('#admin-moving-belt-studio') &&
        notifItemSrc.includes('#admin-moving-belt-studio'),
      'AdminMovingBeltStudio, DrawsArena, and NotificationItem must scroll directly to the Moving Belt and ensure the belt spins immediately when the user clicks the notification'
    );
  });

  it('11. Prevents infinite draw restart loops, post-win self-resets, cross-tier draw stealing, and re-running concluded draws on /raffle', () => {
    const studioSrc = fs.readFileSync(
      path.join(srcRoot, 'components/draws/AdminMovingBeltStudio.tsx'),
      'utf8'
    );
    const notifierSrc = fs.readFileSync(
      path.join(srcRoot, 'components/draws/LiveDrawImminentNotifier.tsx'),
      'utf8'
    );

    // 1. One-shot auto-spin consumption (never re-triggered by phase === 'revealed' or activeDraws refetches)
    assert.ok(
      studioSrc.includes('consumedAutoSpinKeysRef') &&
        studioSrc.includes("params.delete('autospin')") &&
        studioSrc.includes('window.history.replaceState') &&
        !studioSrc.includes("if (autoSpinTriggeredRef.current === spinKey && (phase === 'typing' || phase === 'rolling'))") &&
        !studioSrc.includes('}, [activeDraws, handleStartLiveDraw, phase, selectedTier]);'),
      'Auto-spin notification effect must consume each key unconditionally once, strip autospin=1 from URL, and never depend on phase/activeDraws'
    );

    // 2. Admin pre-fetch effect must NOT reset the belt to idle when activeDraws refetches the same draw ID after winning
    assert.ok(
      studioSrc.includes('lastAdminTargetKeyRef') &&
        studioSrc.includes('}, [isAdmin, selectedTier, selectedDrawId, resetBeltToIdle]);'),
      'Admin tier/draw effect must key strictly on selectedTier + selectedDrawId so post-win activeDraws refetch never kills the Winner Popup or resets phase to idle'
    );

    // 3. Public viewer sync must only animate active spinning broadcasts (never settled/idle) and read both nested winner & top-level serial
    assert.ok(
      studioSrc.includes("spin.status !== 'spinning'") &&
        studioSrc.includes('spin.winner?.winning_ticket_serial || spin.winning_ticket_serial'),
      'Public belt poller must ignore settled/idle cache entries and extract winning_ticket_serial cleanly without substituting a fake ticket'
    );

    // 4. Strict per-tier matching (no cross-tier fallback) and concluded-draw Start button lock
    assert.ok(
      studioSrc.includes("activeDraws.find((d) => d.tier === 'hourly') ?? null") &&
        studioSrc.includes("activeDraws.find((d) => d.tier === 'daily') ?? null") &&
        studioSrc.includes("activeDraws.find((d) => d.tier === 'weekly') ?? null") &&
        studioSrc.includes("activeDraws.find((d) => d.tier === 'monthly') ?? null") &&
        studioSrc.includes('isSelectedDrawConcluded') &&
        studioSrc.includes('concludedDrawIds') &&
        studioSrc.includes('Draw Concluded — Winner Announced'),
      'Moving Belt Studio must strictly match each tier to its own draw and lock the Start button once a draw has concluded'
    );

    // 5. Notifier must suppress redundant jump-to-draw toast when already viewing /raffle or /draws
    assert.ok(
      notifierSrc.includes("currentPath === '/raffle'"),
      'LiveDrawImminentNotifier must not fire redundant jump-to-draw toasts while the user is already on /raffle or /draws'
    );
  });
});

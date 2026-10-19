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
  it('1. Enforces strict Admin-only role gate (returns null for regular users and guests — FR-001)', () => {
    const studioSrc = fs.readFileSync(
      path.join(srcRoot, 'components/draws/AdminMovingBeltStudio.tsx'),
      'utf8'
    );

    assert.ok(
      studioSrc.includes('useAdminSession()') &&
        studioSrc.includes("can('manage_platform_settings')") &&
        studioSrc.includes('if (!isAdmin) {\n    return null;\n  }'),
      'AdminMovingBeltStudio must gate rendering via useAdminSession + manage_platform_settings and return null for non-admins'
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

    // DrawCard.tsx must restore the rich commit 2544da8 layout (16:10 image, CountdownClock, SeedCommitmentBadge, DrawTermsAccordion)
    assert.ok(
      drawCardSrc.includes('next/image') &&
        drawCardSrc.includes('aspect-[16/10]') &&
        drawCardSrc.includes('CountdownClock') &&
        drawCardSrc.includes('SeedCommitmentBadge') &&
        drawCardSrc.includes('DrawTermsAccordion'),
      'DrawCard.tsx must render the rich 16:10 hero image, CountdownClock, SeedCommitmentBadge, and DrawTermsAccordion'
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
});

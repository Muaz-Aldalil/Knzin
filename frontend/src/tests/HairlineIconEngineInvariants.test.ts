import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  EASE_LIFT,
  hingeMatrix2D,
  spring,
  stepSpring,
  tween,
  tweenDone,
  tweenSet,
  tweenVal,
} from '../lib/hairline-engine';

const SRC_DIR = path.resolve(import.meta.dirname, '..');
const read = (relPath: string) => fs.readFileSync(path.join(SRC_DIR, relPath), 'utf8');

function applyMatrix(matrixStr: string, [x, y]: readonly [number, number]): [number, number] {
  const m = matrixStr.match(/matrix\(([^)]+)\)/);
  assert.ok(m, `Expected matrix(...), got ${matrixStr}`);
  const [a, b, c, d, e, f] = m[1].trim().split(/\s+/).map(Number);
  return [a * x + c * y + e, b * x + d * y + f];
}

describe('Hairline Icon Animation Engine & Isometric Multi-Part Icons Invariants', () => {
  it('stepSpring integrates at 240Hz and settles cleanly to target', () => {
    const sp = spring(0, { k: 120, c: 15, eps: 0.01 });
    sp.t = 10;
    let steps = 0;
    while (stepSpring(sp, 1 / 60) && steps < 300) {
      steps++;
    }
    assert.ok(steps > 5 && steps < 300, `Spring should settle in finite frames, took ${steps}`);
    assert.equal(sp.x, 10);
    assert.equal(sp.v, 0);
  });

  it('tween and EASE_LIFT interpolate smoothly with stagger delay', () => {
    assert.equal(EASE_LIFT(0), 0);
    assert.equal(EASE_LIFT(1), 1);
    assert.ok(EASE_LIFT(0.5) > 0.7, 'EASE_LIFT should have fast initial articulation');

    const tw = tween(0, 400);
    tweenSet(tw, 1, 1000, 50);
    assert.equal(tweenVal(tw, 1020), 0, 'Before delay expires, tween remains at start value');
    const mid = tweenVal(tw, 1250);
    assert.ok(mid > 0.5 && mid < 1, `Mid-tween value should be between 0.5 and 1, got ${mid}`);
    assert.equal(tweenVal(tw, 1500), 1);
    assert.equal(tweenDone(tw, 1500), true);
  });

  it('hingeMatrix2D keeps both isometric hinge endpoints [61,168] and [246,125] pinned while lifting the lid dome', () => {
    const h1 = [61, 168] as const;
    const h2 = [246, 125] as const;
    const matrix = hingeMatrix2D(h1, h2, 0.24, -0.07);

    const [h1x, h1y] = applyMatrix(matrix, h1);
    const [h2x, h2y] = applyMatrix(matrix, h2);
    assert.ok(Math.abs(h1x - h1[0]) < 0.25 && Math.abs(h1y - h1[1]) < 0.25, 'Left hinge must stay pinned');
    assert.ok(Math.abs(h2x - h2[0]) < 0.25 && Math.abs(h2y - h2[1]) < 0.25, 'Right hinge must stay pinned');

    // Dome front lip (135, 95) lies above the hinge (y < 168) and must lift upward (smaller y) when opened
    const [, lipY] = applyMatrix(matrix, [135, 95]);
    assert.ok(lipY < 95 - 8, `Expected lid front lip to lift upward (< 87), got ${lipY}`);
  });

  it('KnzinTreasureIcon wires whole-chest spring, hinged lid, staggered coins, and parent container hover trigger', () => {
    const iconCode = read('components/ui/knzin-treasure-icon.tsx');
    const globalsCss = read('app/globals.css');
    const tabIconSvg = fs.readFileSync(path.resolve(SRC_DIR, '../public/icons/icon.svg'), 'utf8');

    assert.ok(iconCode.includes('bindIconTrigger'), 'Must bind pointer/focus to icon or parent container');
    assert.ok(iconCode.includes('registerIconStage'), 'Must register with shared single-rAF scheduler');
    assert.ok(iconCode.includes('data-icon-part="chest-lid"'), 'Must articulate the hinged chest lid');
    assert.ok(iconCode.includes('data-icon-part="coin-0"'), 'Must articulate staggered coins inside chest');
    assert.ok(iconCode.includes('data-icon-part="chest-lock"'), 'Must articulate front lock escutcheon');

    // In-app color & transparency invariants: Blue (#1877F2) in light mode, pure White (#FFFFFF) in dark mode / dark-surface, gold coins
    assert.ok(
      iconCode.includes("variant === 'on-primary' || variant === 'dark-surface'") &&
        iconCode.includes("? '#FFFFFF'") &&
        iconCode.includes("'var(--knzin-chest-stroke, #1877F2)'"),
      'KnzinTreasureIcon must use #1877F2 in light mode and pure #FFFFFF in dark mode / dark-surface'
    );
    assert.ok(
      globalsCss.includes('--knzin-chest-stroke: #1877f2;') &&
        globalsCss.includes('--knzin-chest-stroke: #ffffff;'),
      'globals.css must set --knzin-chest-stroke to #1877f2 in :root and #ffffff in .dark'
    );
    assert.ok(
      !iconCode.includes('data-icon-part="tab-badge-bg"'),
      'In-app KnzinTreasureIcon must remain transparent without a background badge'
    );

    // Browser tab title icon invariant: Blue badge background + White chest + Gold coins
    assert.ok(
      tabIconSvg.includes('data-icon-part="tab-badge-bg"') &&
        tabIconSvg.includes('fill="#1877F2"') &&
        tabIconSvg.includes('--chest-stroke: #FFFFFF;') &&
        tabIconSvg.includes('--coin-rim: #FBBF24;'),
      'Browser tab icon.svg must render a #1877F2 blue badge background with #FFFFFF white chest and gold coins'
    );
  });

  it('hairline-icons.tsx defines all 16 multi-part isometric navigation & HUD icons driven by hairline-engine', () => {
    const iconsCode = read('components/ui/hairline-icons.tsx');
    const expectedIcons = [
      'HairlineWalletIcon',
      'HairlineTicketIcon',
      'HairlineBellIcon',
      'HairlineHomeIcon',
      'HairlineTrophyIcon',
      'HairlineBookOpenIcon',
      'HairlineUserIcon',
      'HairlineMoreIcon',
      'HairlineShieldIcon',
      'HairlineGlobeIcon',
      'HairlineSunIcon',
      'HairlineMoonIcon',
      'HairlineSettingsIcon',
      'HairlineGiftIcon',
      'HairlineUsersIcon',
      'HairlineLogInIcon',
      'HairlineLogOutIcon',
    ];

    for (const iconName of expectedIcons) {
      assert.ok(
        iconsCode.includes(`export function ${iconName}`),
        `hairline-icons.tsx must export ${iconName}`
      );
    }

    assert.ok(
      iconsCode.includes('data-icon-part="whole"') &&
        iconsCode.includes('data-icon-part="primary"') &&
        iconsCode.includes('data-icon-part="secondary"'),
      'All Hairline icons must separate whole, primary, and secondary articulated SVG groups'
    );
  });

  it('HeaderHUD, NotificationBell, MobileMoreDrawer, MobileSettingsDrawer, MobileNavSheet, and Footer mount Hairline icons', () => {
    const headerHud = read('components/layout/HeaderHUD.tsx');
    const notificationBell = read('components/notifications/NotificationBell.tsx');
    const mobileMoreDrawer = read('components/layout/MobileMoreDrawer.tsx');
    const mobileSettingsDrawer = read('components/layout/MobileSettingsDrawer.tsx');
    const mobileNavSheet = read('components/layout/MobileNavSheet.tsx');
    const footer = read('components/layout/Footer.tsx');

    assert.ok(headerHud.includes("from '@/components/ui/hairline-icons'"));
    assert.ok(notificationBell.includes('HairlineBellIcon'));
    assert.ok(mobileMoreDrawer.includes("from '@/components/ui/hairline-icons'"));
    assert.ok(mobileSettingsDrawer.includes("from '@/components/ui/hairline-icons'"));
    assert.ok(mobileNavSheet.includes("from '@/components/ui/hairline-icons'"));
    assert.ok(footer.includes("from '@/components/ui/hairline-icons'"));
  });
});

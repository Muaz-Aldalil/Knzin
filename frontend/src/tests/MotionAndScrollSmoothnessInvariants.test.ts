import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const SRC_ROOT = path.resolve(__dirname, '..');

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(SRC_ROOT, relPath), 'utf8');
}

describe('Motion, Popup Transitions & Scroll Smoothness Invariants (T001-T010)', () => {
  it('T001: globals.css defines Tailwind v4 enter/exit utilities, logical RTL offsets, closed pointer-events guard, and reduced-motion override', () => {
    const css = readSrc('app/globals.css');

    assert.ok(css.includes('--ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1)'), 'Missing --ease-out-expo token');
    assert.ok(css.includes('--ease-in-quad: cubic-bezier(0.4, 0, 1, 1)'), 'Missing --ease-in-quad token');
    assert.ok(css.includes('@keyframes knzin-enter'), 'Missing @keyframes knzin-enter');
    assert.ok(css.includes('@keyframes knzin-exit'), 'Missing @keyframes knzin-exit');
    assert.ok(css.includes('@utility animate-in'), 'Missing @utility animate-in');
    assert.ok(css.includes('@utility animate-out'), 'Missing @utility animate-out');
    assert.ok(css.includes('@utility slide-in-from-end'), 'Missing logical @utility slide-in-from-end');
    assert.ok(css.includes('@utility slide-out-to-end'), 'Missing logical @utility slide-out-to-end');
    assert.ok(css.includes('@utility slide-in-from-start'), 'Missing logical @utility slide-in-from-start');
    assert.ok(css.includes('@utility slide-out-to-start'), 'Missing logical @utility slide-out-to-start');
    assert.ok(
      css.includes('[data-slot$="-overlay"][data-state="closed"]') &&
        css.includes('[role="dialog"][data-state="closed"]') &&
        css.includes('pointer-events: none'),
      'Missing overlay-scoped pointer-events: none on [data-state="closed"]'
    );
    assert.ok(
      css.includes('button[data-state="closed"]') &&
        css.includes('[data-slot$="-trigger"][data-state="closed"]') &&
        css.includes('[data-slot="accordion-item"][data-state="closed"]') &&
        css.includes('pointer-events: auto'),
      'Closed Radix triggers and accordion items must preserve pointer-events: auto'
    );
    assert.ok(
      !/^\s*\[data-state="closed"\]\s*\{\s*pointer-events:\s*none;\s*\}/m.test(css),
      'Unscoped [data-state="closed"] { pointer-events: none; } is forbidden because it blocks closed Radix triggers'
    );
    assert.ok(css.includes('prefers-reduced-motion: reduce'), 'Missing prefers-reduced-motion override');
  });

  it('T002: Radix Sheet, Dialog, Vaul Drawer, and useMediaQuery avoid conflicting transitions and hydration flicker', () => {
    const sheet = readSrc('components/ui/sheet.tsx');
    const dialog = readSrc('components/ui/dialog.tsx');
    const drawer = readSrc('components/ui/drawer.tsx');
    const mediaQuery = readSrc('hooks/use-media-query.ts');

    const sheetOverlayBlock = sheet.slice(0, sheet.indexOf('const sheetVariants'));
    assert.ok(!sheet.includes('transition-all'), 'SheetContent must not combine transition-all with keyframe animations');
    assert.ok(!sheetOverlayBlock.includes('transition-opacity'), 'SheetOverlay must not combine transition-opacity with keyframe animations');
    assert.ok(!dialog.includes('slide-in-from-left-1/2'), 'DialogContent must not double-offset centering with slide-in-from-left-1/2');
    assert.ok(drawer.includes('shouldScaleBackground = false'), 'Drawer should default shouldScaleBackground to false');
    assert.ok(
      mediaQuery.includes('window.matchMedia(query).matches'),
      'useMediaQuery should synchronously read matchMedia when window is available'
    );
  });

  it('T004: useLearnerTickets gates the 1Hz countdown interval behind enableCountdown=false by default', () => {
    const hook = readSrc('hooks/useLearnerTickets.ts');
    const drawer = readSrc('components/layout/TicketLedgerDrawer.tsx');
    const pageView = readSrc('components/tickets/TicketsPageView.tsx');

    assert.ok(
      hook.includes('enableCountdown = options?.enableCountdown ?? false'),
      'useLearnerTickets must default enableCountdown to false so global consumers do not re-render every second'
    );
    assert.ok(
      hook.includes('if (!enableCountdown) return;'),
      'useLearnerTickets must skip the 1000ms interval when enableCountdown is false'
    );
    assert.ok(
      drawer.includes('useLearnerTickets({ enableCountdown: isOpen })'),
      'TicketLedgerDrawer must enable countdown only while open'
    );
    assert.ok(
      pageView.includes('useLearnerTickets({ enableCountdown: true })'),
      'TicketsPageView must explicitly enable countdown'
    );
  });

  it('T005 & T006: Scroll listeners and sticky headers are throttled/narrowed and avoid layout-fighting transitions', () => {
    const tourProvider = readSrc('components/tour/TourProvider.tsx');
    const tourOverlay = readSrc('components/tour/TourSpotlightOverlay.tsx');
    const whatsapp = readSrc('components/layout/WhatsAppFallbackDialog.tsx');
    const headerHud = readSrc('components/layout/HeaderHUD.tsx');
    const adminShell = readSrc('components/admin/AdminShell.tsx');

    assert.ok(
      tourProvider.includes('window.requestAnimationFrame'),
      'TourProvider scroll/resize listener must throttle getBoundingClientRect via requestAnimationFrame'
    );
    assert.ok(
      !tourOverlay.includes('transition-all duration-300 pointer-events-none'),
      'TourSpotlightOverlay focus ring must not lag 300ms behind SVG cutout during scroll'
    );
    assert.ok(
      whatsapp.includes('window.requestAnimationFrame') && whatsapp.includes("scrollIntoView({ behavior: 'smooth' })"),
      'WhatsAppFallbackDialog must defer smooth scrollIntoView until after dialog close'
    );
    assert.ok(
      headerHud.includes('transition-[background-color,border-color,box-shadow]'),
      'HeaderHUD sticky header must narrow transition properties instead of transition-all'
    );
    assert.ok(
      adminShell.includes('transition-[background-color,border-color,box-shadow]'),
      'AdminShell sticky headers must narrow transition properties instead of transition-all'
    );
  });

  it('T003 & T006-T009: Custom overlays wire useAnimatedPresence and data-state for smooth open and exit transitions', () => {
    const overlays = [
      'components/notifications/NotificationDrawer.tsx',
      'components/notifications/NotificationPreferencesModal.tsx',
      'components/checkout/CheckoutBottomSheet.tsx',
      'components/checkout/AntiPiracyQuizModal.tsx',
      'components/quiz/AntiPiracyModal.tsx',
      'components/checkout/FirstPurchaseInterestModal.tsx',
      'components/admin/ConfirmDialog.tsx',
      'components/admin/FeedbackDialog.tsx',
      'components/admin/ReasonDialog.tsx',
      'components/admin/PayoutSettleDialog.tsx',
      'components/admin/AdminShell.tsx',
    ];

    for (const relPath of overlays) {
      const src = readSrc(relPath);
      assert.ok(
        src.includes('useAnimatedPresence'),
        `${relPath} must use useAnimatedPresence for exit animation lifecycle`
      );
      assert.ok(
        src.includes('data-state='),
        `${relPath} must bind data-state for open/close CSS keyframe transitions`
      );
    }
  });
});

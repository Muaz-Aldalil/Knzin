import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const srcRoot = path.resolve(__dirname, '..');

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(srcRoot, relPath), 'utf8');
}

describe('Feature 016 — Mobile Social-Media Bottom Navigation Invariants', () => {
  const headerHud = readSrc('components/layout/HeaderHUD.tsx');
  const mobileNavSheet = readSrc('components/layout/MobileNavSheet.tsx');
  const mobileMoreDrawer = readSrc('components/layout/MobileMoreDrawer.tsx');
  const mobileSettingsDrawer = readSrc('components/layout/MobileSettingsDrawer.tsx');
  const notificationDrawer = readSrc('components/notifications/NotificationDrawer.tsx');
  const siteFrame = readSrc('components/layout/SiteFrame.tsx');
  const whatsappBtn = readSrc('components/layout/FloatingWhatsAppButton.tsx');
  const learnerDashboard = readSrc('components/dashboard/LearnerDashboardView.tsx');
  const tourProvider = readSrc('components/tour/TourProvider.tsx');
  const tourOverlay = readSrc('components/tour/TourSpotlightOverlay.tsx');

  it('1. HeaderHUD renders full-width sticky solid top bar (Logo + KNZiN + inline Search Input + Wallet chip) and 5-tab sticky solid capsule bottom nav with "Profile" (Tab 4) and "More" (Tab 5)', () => {
    // Hamburger Menu icon removed from HeaderHUD
    assert.equal(headerHud.includes('<Menu '), false);
    assert.equal(headerHud.includes('setIsMobileMenuOpen(true)'), false);

    // Sticky full-width solid top bar + inline mobile search input + auth-conditional mobile Wallet chip vs Sign-In CTA (< 1024px)
    assert.equal(headerHud.includes('data-testid="top-glassy-navbar"'), true);
    assert.equal(headerHud.includes('backdrop-blur'), false);
    assert.equal(headerHud.includes('data-testid="mobile-top-search-container"'), true);
    assert.equal(headerHud.includes('data-testid="mobile-top-wallet-chip"'), true);
    assert.equal(headerHud.includes('data-testid="mobile-top-signin-cta"'), true);
    assert.match(
      headerHud,
      /data-testid="mobile-top-signin-cta"[\s\S]*?bg-primary hover:bg-primary-hover text-white/
    );
    assert.equal(headerHud.includes('href="/affiliate"'), true);
    assert.equal(headerHud.includes('<bdi dir="ltr"'), true);

    // Top Ticket button, Bell, and Guest Sign-In hidden below lg
    assert.match(headerHud, /data-tour="header-tickets"[\s\S]*?className="hidden lg:flex/);
    assert.equal(headerHud.includes('<div className="hidden lg:flex">'), true);
    assert.match(headerHud, /href="\/auth\/login"[\s\S]*?className="hidden lg:inline-flex/);

    // 5-tab sticky solid capsule bottom navigation bar (< 1024px) without top border/indicator bar above icons
    assert.equal(headerHud.includes('data-testid="mobile-bottom-capsule-nav"'), true);
    assert.equal(headerHud.includes('rounded-full bg-surface border border-border-subtle'), true);
    assert.equal(headerHud.includes('grid-cols-5 h-16'), true);
    assert.equal(headerHud.includes('h-0.5 w-6 rounded-full bg-primary'), false);
    assert.equal(headerHud.includes("'text-primary font-semibold'"), true);

    // Tab 4 is Profile (/profile); Tab 5 is "More" (المزيد) opening MobileMoreDrawer
    assert.equal(headerHud.includes('data-testid="mobile-bottom-nav-more"'), true);
    assert.equal(headerHud.includes('handleToggleMobileMore'), true);
    assert.equal(headerHud.includes('<MobileMoreDrawer'), true);
    assert.equal(headerHud.includes('<MobileSettingsDrawer'), true);
    assert.equal(headerHud.includes('handleToggleMobileProfile'), true);
    assert.equal(headerHud.includes("window.matchMedia('(min-width: 1024px)')"), true);
    assert.equal(headerHud.includes('knzin:open-tickets-drawer'), true);
    const profileTabIdx = headerHud.indexOf('onClick={handleToggleMobileProfile}');
    const moreTabIdx = headerHud.indexOf('data-testid="mobile-bottom-nav-more"');
    assert.equal(profileTabIdx !== -1 && moreTabIdx !== -1 && profileTabIdx < moreTabIdx, true);

    // MobileMoreDrawer contains Notifications, Settings, Tickets, and 40% Partner
    assert.equal(mobileMoreDrawer.includes('data-testid="mobile-more-item-notifications"'), true);
    assert.equal(mobileMoreDrawer.includes('data-testid="mobile-more-item-settings"'), true);
    assert.equal(mobileMoreDrawer.includes('data-testid="mobile-more-item-tickets"'), true);
    assert.equal(mobileMoreDrawer.includes('data-testid="mobile-more-item-affiliate"'), true);

    // MobileSettingsDrawer contains Theme, Language, Notification Preferences, and Sign Out
    assert.equal(mobileSettingsDrawer.includes('data-testid="settings-drawer-theme-btn"'), true);
    assert.equal(mobileSettingsDrawer.includes('data-testid="settings-drawer-language-btn"'), true);
    assert.equal(mobileSettingsDrawer.includes('data-testid="settings-pref-toggle-course_announcements"'), true);
    assert.equal(mobileSettingsDrawer.includes('data-testid="settings-drawer-logout-btn"'), true);
    assert.equal(mobileSettingsDrawer.includes('updateUserSettings'), true);
  });

  it('2. SiteFrame and FloatingWhatsAppButton reserve bottom bar + safe-area clearance on mobile', () => {
    assert.equal(
      /pb-\[calc\((4|6\.5)rem\+env\(safe-area-inset-bottom\)\)\]/.test(siteFrame),
      true
    );
    assert.equal(
      whatsappBtn.includes('bottom-32 lg:bottom-14') || whatsappBtn.includes('bottom-20 lg:bottom-6'),
      true
    );
  });

  it('3. NotificationDrawer uses logical end-0 positioning and renders guest sign-in prompt when unauthenticated', () => {
    assert.equal(notificationDrawer.includes('end-0'), true);
    assert.equal(/\bleft-0\b|\bright-0\b/.test(notificationDrawer), false);
    assert.equal(notificationDrawer.includes('Boolean(token && unreadCount > 0)'), true);
    assert.equal(notificationDrawer.includes('{effectiveIsAdmin && ('), true);
    assert.equal(notificationDrawer.includes('سجّل الدخول لتلقي الإشعارات'), true);
    assert.equal(notificationDrawer.includes('Sign in to get notified'), true);
    assert.equal(notificationDrawer.includes('href="/auth/login"'), true);
  });

  it('4. LearnerDashboardView Metric 3 (Active Raffle Tickets) opens TicketLedgerDrawer directly', () => {
    assert.equal(
      learnerDashboard.includes("import { TicketLedgerDrawer } from '@/components/layout/TicketLedgerDrawer'"),
      true
    );
    assert.equal(learnerDashboard.includes('setIsTicketsDrawerOpen(true)'), true);
    assert.equal(
      learnerDashboard.includes('<bdi dir="ltr">{summary.total_tickets_count}</bdi>'),
      true
    );
    assert.equal(learnerDashboard.includes('<TicketLedgerDrawer'), true);
  });

  it('5. MobileNavSheet supports vertical scrolling, Tickets drawer trigger, Wallet link, and authenticated Profile link without Tour replay', () => {
    assert.equal(mobileNavSheet.includes('overflow-y-auto'), true);
    assert.equal(mobileNavSheet.includes('onOpenTickets'), true);
    assert.equal(mobileNavSheet.includes('<bdi dir="ltr">{totalTickets}</bdi>'), true);
    assert.equal(mobileNavSheet.includes('href="/affiliate"'), true);
    assert.equal(mobileNavSheet.includes('data-testid="mobile-profile-link"'), true);
    assert.equal(mobileNavSheet.includes('data-testid="mobile-sheet-start-tour"'), false);
    assert.equal(mobileNavSheet.includes("startTour('public')"), false);
  });

  it('6. TourProvider resolves visible [data-tour] targets and TourSpotlightOverlay auto-flips above bottom bar', () => {
    assert.equal(tourProvider.includes('document.querySelectorAll(selector)'), true);
    assert.equal(tourProvider.includes('r.width > 0 && r.height > 0'), true);
    assert.equal(tourOverlay.includes('targetRect.top - popoverHeight - 12'), true);
  });

  it('7. Enforces CSS Logical Properties (zero physical left/right directional classes) across all 6 modified UI files', () => {
    const physicalRegex = /\b(left|right|ml|mr|pl|pr|text-left|text-right)-/;
    const targets = [
      { name: 'HeaderHUD.tsx', content: headerHud },
      { name: 'MobileNavSheet.tsx', content: mobileNavSheet },
      { name: 'MobileMoreDrawer.tsx', content: mobileMoreDrawer },
      { name: 'MobileSettingsDrawer.tsx', content: mobileSettingsDrawer },
      { name: 'NotificationDrawer.tsx', content: notificationDrawer },
      { name: 'SiteFrame.tsx', content: siteFrame },
      { name: 'FloatingWhatsAppButton.tsx', content: whatsappBtn },
      { name: 'LearnerDashboardView.tsx', content: learnerDashboard },
    ];

    for (const target of targets) {
      assert.equal(
        physicalRegex.test(target.content),
        false,
        `${target.name} contains physical directional classes`
      );
    }
  });
});

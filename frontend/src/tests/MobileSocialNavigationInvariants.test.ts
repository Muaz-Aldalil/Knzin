import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  resolveSocialLinks,
  isSocialPlatformEnabled,
  SOCIAL_PLATFORMS,
} from '../lib/social-links';

const srcRoot = path.resolve(__dirname, '..');

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(srcRoot, relPath), 'utf8');
}

describe('Feature 016 — Mobile Social-Media Bottom Navigation Invariants', () => {
  const headerHud = readSrc('components/layout/HeaderHUD.tsx');
  const mobileNavSheet = readSrc('components/layout/MobileNavSheet.tsx');
  const mobileMoreDrawer = readSrc('components/layout/MobileMoreDrawer.tsx');
  const footer = readSrc('components/layout/Footer.tsx');
  const socialLinksLib = readSrc('lib/social-links.tsx');
  const siteShellAdmin = readSrc('app/[locale]/admin/landing/site-shell/page.tsx');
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

    // 5-tab sticky solid capsule bottom navigation bar (< 1024px) without top border/indicator bar above icons.
    // Feature 042: the tab count is flag-aware — Draws tab (5) only when draws_section is active, else 4 tabs.
    assert.equal(headerHud.includes('data-testid="mobile-bottom-capsule-nav"'), true);
    assert.equal(headerHud.includes('rounded-full bg-surface border border-border-subtle'), true);
    assert.equal(
      headerHud.includes("'grid-cols-5' : 'grid-cols-4'"),
      true,
      'bottom nav must switch between 5 tabs (draws on) and 4 tabs (draws off)'
    );
    assert.equal(headerHud.includes('} h-16 max-w-lg mx-auto'), true);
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

    // MobileMoreDrawer contains Notifications, Settings, Tickets, and 40% Partner at the top
    assert.equal(mobileMoreDrawer.includes("testId: 'mobile-more-item-notifications'"), true);
    assert.equal(mobileMoreDrawer.includes("testId: 'mobile-more-item-settings'"), true);
    assert.equal(mobileMoreDrawer.includes("testId: 'mobile-more-item-tickets'"), true);
    assert.equal(mobileMoreDrawer.includes("testId: 'mobile-more-item-affiliate'"), true);

    // MobileMoreDrawer opens from the logical end (left in RTL Arabic) just like NotificationDrawer
    assert.equal(mobileMoreDrawer.includes('createPortal'), true);
    assert.equal(mobileMoreDrawer.includes('fixed inset-y-0 end-0'), true);
    assert.equal(mobileMoreDrawer.includes("isRtl ? '-translate-x-full' : 'translate-x-full'"), true);
    assert.equal(mobileMoreDrawer.includes('data-slot="drawer-overlay"'), true);
    assert.equal(mobileMoreDrawer.includes('data-slot="drawer-content"'), true);

    // MobileMoreDrawer bottom section orders strictly: Top 4 Options -> Social Media Row -> Support Email -> FAQ Link
    const topOptionsIdx = mobileMoreDrawer.indexOf('data-testid="mobile-more-top-options"');
    const socialRowIdx = mobileMoreDrawer.indexOf('data-testid="mobile-more-social-row"');
    const supportEmailIdx = mobileMoreDrawer.indexOf('data-testid="mobile-more-support-email"');
    const faqLinkIdx = mobileMoreDrawer.indexOf('data-testid="mobile-more-faq-link"');

    assert.equal(topOptionsIdx !== -1 && socialRowIdx !== -1 && supportEmailIdx !== -1 && faqLinkIdx !== -1, true);
    assert.equal(topOptionsIdx < socialRowIdx, true, 'Top 4 options must precede the social media row');
    assert.equal(socialRowIdx < supportEmailIdx, true, 'Social media row must precede the support email link');
    assert.equal(supportEmailIdx < faqLinkIdx, true, 'Support email link must precede the FAQ link');

    // Shared social-links registry & zero duplicate SVG definitions or dead modal code
    assert.equal(mobileMoreDrawer.includes("from '@/lib/social-links'"), true);
    assert.equal(footer.includes("from '@/lib/social-links'"), true);
    assert.equal(siteShellAdmin.includes("from '@/lib/social-links'"), true);
    assert.equal(mobileMoreDrawer.includes('function FacebookIcon'), false);
    assert.equal(footer.includes('function FacebookIcon'), false);
    assert.equal(footer.includes('activeLegalModal'), false);

    // Social media icons row includes all 6 platforms + mailto support email + /#faq link
    assert.equal(mobileMoreDrawer.includes('data-testid={`mobile-more-social-${social.id}`}'), true);
    assert.equal(socialLinksLib.includes("id: 'facebook'"), true);
    assert.equal(socialLinksLib.includes("id: 'instagram'"), true);
    assert.equal(socialLinksLib.includes("id: 'x'"), true);
    assert.equal(socialLinksLib.includes("id: 'tiktok'"), true);
    assert.equal(socialLinksLib.includes("id: 'youtube'"), true);
    assert.equal(socialLinksLib.includes("id: 'linkedin'"), true);
    assert.equal(mobileMoreDrawer.includes('href={`mailto:${supportEmail}`}'), true);
    assert.equal(mobileMoreDrawer.includes('href="/#faq"'), true);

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
      whatsappBtn.includes('return null') ||
        whatsappBtn.includes('bottom-32 lg:bottom-14') ||
        whatsappBtn.includes('bottom-20 lg:bottom-6'),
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
      { name: 'Footer.tsx', content: footer },
      { name: 'social-links.tsx', content: socialLinksLib },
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

  it('8. Admin has full visibility & URL control over each social media platform in MobileMoreDrawer and Footer', () => {
    // 1. Default state returns all 6 platforms
    const defaultLinks = resolveSocialLinks();
    assert.equal(defaultLinks.length, 6);
    assert.deepEqual(
      defaultLinks.map((s) => s.id),
      ['facebook', 'instagram', 'x', 'tiktok', 'youtube', 'linkedin']
    );

    // 2. Disabling Facebook via toggle removes only Facebook
    const withoutFacebook = resolveSocialLinks({
      social_facebook_enabled: false,
      social_facebook_url: 'https://facebook.com/knzin',
    });
    assert.equal(withoutFacebook.length, 5);
    assert.equal(
      withoutFacebook.some((s) => s.id === 'facebook'),
      false,
      'Disabled Facebook platform must not be rendered to users'
    );

    // 3. Clearing a platform URL (empty or whitespace) also hides that platform
    const withEmptyInstagramAndX = resolveSocialLinks({
      social_instagram_enabled: true,
      social_instagram_url: '',
      social_x_enabled: true,
      social_x_url: '   ',
      social_youtube_enabled: true,
      social_youtube_url: 'https://youtube.com/@knzin',
    });
    assert.equal(withEmptyInstagramAndX.length, 4);
    assert.equal(
      withEmptyInstagramAndX.some((s) => s.id === 'instagram' || s.id === 'x'),
      false,
      'Platforms with empty URLs must not be rendered'
    );
    assert.equal(
      withEmptyInstagramAndX.find((s) => s.id === 'youtube')?.href,
      'https://youtube.com/@knzin'
    );

    // 4. Disabling all 6 platforms returns empty array
    const allDisabled = resolveSocialLinks({
      social_facebook_enabled: false,
      social_instagram_enabled: false,
      social_x_enabled: false,
      social_tiktok_enabled: false,
      social_youtube_enabled: false,
      social_linkedin_enabled: false,
    });
    assert.equal(allDisabled.length, 0);
    for (const platform of SOCIAL_PLATFORMS) {
      assert.equal(
        isSocialPlatformEnabled(
          {
            social_facebook_enabled: false,
            social_instagram_enabled: false,
            social_x_enabled: false,
            social_tiktok_enabled: false,
            social_youtube_enabled: false,
            social_linkedin_enabled: false,
          },
          platform
        ),
        false
      );
    }

    // 5. MobileMoreDrawer and Footer cleanly hide their social sections when socialLinks.length === 0
    assert.equal(mobileMoreDrawer.includes('{socialLinks.length > 0 && ('), true);
    assert.equal(footer.includes('{socialLinks.length > 0 && ('), true);
    assert.equal(
      footer.includes("socialLinks.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'"),
      true
    );

    // 6. Admin Site Shell CMS exposes per-platform enable/disable toggles, URL inputs, and bulk Enable/Disable All
    assert.equal(siteShellAdmin.includes('data-testid={`toggle-social-${platform.id}`}'), true);
    assert.equal(siteShellAdmin.includes('data-testid={`input-social-${platform.id}`}'), true);
    assert.equal(siteShellAdmin.includes('data-testid={`admin-social-card-${platform.id}`}'), true);
    assert.equal(siteShellAdmin.includes('data-testid="enable-all-social-btn"'), true);
    assert.equal(siteShellAdmin.includes('data-testid="disable-all-social-btn"'), true);
    assert.equal(siteShellAdmin.includes('data-testid="admin-active-social-count"'), true);
  });
});

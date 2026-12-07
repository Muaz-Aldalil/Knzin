'use client';

import React, { useEffect, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Link, usePathname, useRouter, saveScrollForLocaleSwitch } from '@/i18n/routing';
import { useTheme } from '@/components/providers/ThemeProvider';
import { isTrustedOAuthOrigin } from '@/lib/safe-url';
import { AppImage } from '@/components/ui/AppImage';
import {
  Loader2,
  ChevronDown,
} from 'lucide-react';
import {
  HairlineTicketIcon as Ticket,
  HairlineWalletIcon as Wallet,
  HairlineUserIcon as UserIcon,
  HairlineLogInIcon as LogIn,
  HairlineLogOutIcon as LogOut,
  HairlineTrophyIcon as Trophy,
  HairlineHomeIcon as Home,
  HairlineBookOpenIcon as BookOpen,
  HairlineMoreIcon as MoreHorizontal,
  HairlineSunIcon as Sun,
  HairlineMoonIcon as Moon,
  HairlineUsersIcon as Users,
  HairlineGiftIcon as Gift,
  HairlineShieldIcon as Shield,
  HairlineGlobeIcon as Globe,
} from '@/components/ui/hairline-icons';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import dynamic from 'next/dynamic';
import { SearchCommandDialog } from '@/components/search/SearchCommandDialog';
import { KnzinTreasureIcon } from '@/components/ui/knzin-treasure-icon';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { NotificationDrawer } from '@/components/notifications/NotificationDrawer';
import { useFeatureFlags } from '@/components/layout/FeatureFlagsProvider';

const MobileNavSheet = dynamic(() => import('./MobileNavSheet'), { ssr: false });
const MobileMoreDrawer = dynamic(
  () => import('./MobileMoreDrawer').then((m) => m.MobileMoreDrawer),
  { ssr: false }
);
const MobileSettingsDrawer = dynamic(
  () => import('./MobileSettingsDrawer').then((m) => m.MobileSettingsDrawer),
  { ssr: false }
);
const TicketLedgerDrawer = dynamic(
  () => import('./TicketLedgerDrawer').then((m) => m.TicketLedgerDrawer),
  { ssr: false }
);
import { useNotifications } from '@/hooks/useNotifications';
import { useLearnerTickets } from '@/hooks/useLearnerTickets';
import { useAuth } from '@/hooks/useAuth';
import { useAdminAccess } from '@/hooks/admin/useAdminAccess';
import {
  ADMIN_DEVICE_EVENT,
  getPreferredLoginPath,
  isRegisteredAdminDevice,
  markAsAdminDevice,
} from '@/lib/admin/device';
import { USER_MENU_ITEMS, UserMenuItemId, filterUserMenuItems } from '@/lib/user-menu';
import { resolveAvatarUrl } from '@/lib/api/profile';

const USER_MENU_ICONS: Record<UserMenuItemId, { icon: React.ElementType; className: string }> = {
  'learning-hub': { icon: UserIcon, className: 'text-primary' },
  referral: { icon: Gift, className: 'text-rose-500' },
  transparency: { icon: Trophy, className: 'text-accent' },
  affiliate: { icon: Users, className: 'text-emerald-500' },
};

interface AuthUser {
  id: string;
  email: string;
  displayName: string | null;
  authProvider: string;
  avatarUrl?: string | null;
}

function getFirstName(nameOrEmail?: string | null): string {
  if (!nameOrEmail) return '';
  const clean = nameOrEmail.trim();
  if (clean.includes(' ')) {
    return clean.split(/\s+/)[0];
  }
  if (clean.includes('@')) {
    return clean.split('@')[0];
  }
  return clean;
}

export default function HeaderHUD() {
  const t = useTranslations('nav');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const pathname = usePathname();
  const isRtl = locale === 'ar';

  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const { totalTickets, wallet } = useLearnerTickets({ summaryOnly: true });
  const walletBalanceDisplay = wallet?.available_formatted || '$0.00';

  const router = useRouter();
  const { user: authUser, token, logout } = useAuth();
  const { isAdmin, capabilities } = useAdminAccess(token);

  const user = React.useMemo<AuthUser | null>(
    () =>
      authUser
        ? {
            id: authUser.id,
            email: authUser.email,
            displayName: authUser.displayName ?? authUser.display_name ?? null,
            authProvider: authUser.authProvider ?? authUser.auth_provider ?? '',
            avatarUrl: authUser.avatarUrl ?? authUser.avatar_url ?? null,
          }
        : null,
    [authUser]
  );
  const resolvedAvatarUrl = resolveAvatarUrl(user?.avatarUrl);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMoreDrawerOpen, setIsMoreDrawerOpen] = useState(false);
  const [isSettingsDrawerOpen, setIsSettingsDrawerOpen] = useState(false);
  const [isTicketsDrawerOpen, setIsTicketsDrawerOpen] = useState(false);
  const [isNotificationDrawerOpen, setIsNotificationDrawerOpen] = useState(false);
  const [openedDrawers, setOpenedDrawers] = useState({
    mobileNav: false,
    more: false,
    settings: false,
    tickets: false,
    notifications: false,
  });
  useEffect(() => {
    if (
      (isMobileMenuOpen && !openedDrawers.mobileNav) ||
      (isMoreDrawerOpen && !openedDrawers.more) ||
      (isSettingsDrawerOpen && !openedDrawers.settings) ||
      (isTicketsDrawerOpen && !openedDrawers.tickets) ||
      (isNotificationDrawerOpen && !openedDrawers.notifications)
    ) {
      setOpenedDrawers((prev) => ({
        mobileNav: prev.mobileNav || isMobileMenuOpen,
        more: prev.more || isMoreDrawerOpen,
        settings: prev.settings || isSettingsDrawerOpen,
        tickets: prev.tickets || isTicketsDrawerOpen,
        notifications: prev.notifications || isNotificationDrawerOpen,
      }));
    }
  }, [
    isMobileMenuOpen,
    isMoreDrawerOpen,
    isSettingsDrawerOpen,
    isTicketsDrawerOpen,
    isNotificationDrawerOpen,
    openedDrawers,
  ]);
  const { unreadCount } = useNotifications(1, 15, 'all', true, false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
        return;
      }
      const target = e.target as HTMLElement | null;
      const isEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;
      if (e.key === '/' && !isEditable && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };

    const handleCustomOpen = () => setIsSearchOpen(true);
    const handleCustomTicketsOpen = () => setIsTicketsDrawerOpen(true);

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('knzin:open-search', handleCustomOpen);
    window.addEventListener('knzin:open-tickets-drawer', handleCustomTicketsOpen);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('knzin:open-search', handleCustomOpen);
      window.removeEventListener('knzin:open-tickets-drawer', handleCustomTicketsOpen);
    };
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsMoreDrawerOpen(false);
    setIsSettingsDrawerOpen(false);
    setIsNotificationDrawerOpen(false);
    setIsTicketsDrawerOpen(false);
  }, [pathname]);

  // Handle Google OAuth 2.0 id_token redirect landing on root origin (/#id_token=...)
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      pathname.includes('/auth/login') ||
      pathname.includes('/admin/login') ||
      !window.location.hash.includes('id_token=')
    ) {
      return;
    }

    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const idToken = hashParams.get('id_token');
    const rawState = hashParams.get('state');
    if (!idToken) return;

    // Immediately scrub token from URL bar
    window.history.replaceState(null, '', window.location.pathname + window.location.search);

    if (window.opener && window.opener !== window) {
      let targetOrigin = window.location.origin;
      try {
        if (rawState) {
          const parsedState = JSON.parse(rawState);
          if (isTrustedOAuthOrigin(parsedState?.origin)) {
            targetOrigin = new URL(parsedState.origin).origin;
          }
        }
      } catch {
        // Default to current origin
      }
      window.opener.postMessage(
        { type: 'KNZIN_GOOGLE_OAUTH_ID_TOKEN', credential: idToken, state: rawState },
        targetOrigin
      );
      window.close();
      return;
    }

    // Same-window redirect: always forward back to the originating learner/admin login handler
    // so admin security-question challenges, error states, and post-login redirects are preserved.
    try {
      const parsed = rawState ? JSON.parse(rawState) : null;
      const targetLocale = parsed?.locale === 'en' ? 'en' : locale === 'en' ? 'en' : 'ar';
      const safeReturnPath =
        typeof parsed?.returnPath === 'string' && /^\/(ar|en)\/(auth|admin)\/login$/.test(parsed.returnPath)
          ? parsed.returnPath
          : `/${targetLocale}/auth/login`;
      const redirectQuery =
        typeof parsed?.redirect === 'string' && parsed.redirect.startsWith('/') && !parsed.redirect.startsWith('//')
          ? `?redirect=${encodeURIComponent(parsed.redirect)}`
          : '';
      const candidateOrigin = typeof parsed?.origin === 'string' ? parsed.origin : window.location.origin;

      if (isTrustedOAuthOrigin(candidateOrigin)) {
        const safeOrigin = new URL(candidateOrigin).origin;
        window.location.replace(
          `${safeOrigin}${safeReturnPath}${redirectQuery}#id_token=${encodeURIComponent(idToken)}`
        );
        return;
      }
    } catch {
      // Ignore state parse errors and fall back to local login handler
    }

    const fallbackLocale = locale === 'en' ? 'en' : 'ar';
    window.location.replace(
      `${window.location.origin}/${fallbackLocale}/auth/login#id_token=${encodeURIComponent(idToken)}`
    );
  }, [locale, pathname]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(min-width: 1024px)');
    const handleChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setIsMobileMenuOpen(false);
        setIsMoreDrawerOpen(false);
        setIsSettingsDrawerOpen(false);
      }
    };
    mql.addEventListener('change', handleChange);
    return () => mql.removeEventListener('change', handleChange);
  }, []);

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isAdminDevice, setIsAdminDevice] = useState(false);

  useEffect(() => {
    const syncAdminDevice = () => {
      setIsAdminDevice(isRegisteredAdminDevice());
    };
    syncAdminDevice();
    window.addEventListener('storage', syncAdminDevice);
    window.addEventListener(ADMIN_DEVICE_EVENT, syncAdminDevice);
    return () => {
      window.removeEventListener('storage', syncAdminDevice);
      window.removeEventListener(ADMIN_DEVICE_EVENT, syncAdminDevice);
    };
  }, [isAdmin, authUser?.id]);

  const loginHref: '/admin/login' | '/auth/login' = isAdminDevice ? '/admin/login' : '/auth/login';

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    const shouldRedirectToAdminLogin = Boolean(
      isAdmin ||
        authUser?.is_admin ||
        authUser?.isAdmin ||
        authUser?.is_protected_owner ||
        isRegisteredAdminDevice()
    );
    if (isAdmin || authUser?.is_admin || authUser?.isAdmin || authUser?.is_protected_owner) {
      markAsAdminDevice({ adminEmail: authUser?.email });
    }
    try {
      // Revokes the Sanctum token server-side, then clears local identity and cached data.
      await logout();
    } finally {
      window.location.href = shouldRedirectToAdminLogin
        ? `/${locale}/admin/login?logged_out=1`
        : `/${locale}/auth/login?logged_out=1`;
    }
  };

  const handleGoogleLogin = () => {
    router.push(getPreferredLoginPath());
  };

  const toggleLanguage = () => {
    const nextLocale = locale === 'ar' ? 'en' : 'ar';
    saveScrollForLocaleSwitch();
    router.replace(pathname, { locale: nextLocale, scroll: false });
  };

  const isCoursesActive = pathname === '/' || pathname.startsWith('/courses');
  const isRaffleActive = pathname.startsWith('/raffle');
  const isReferralActive = pathname.startsWith('/affiliate');

  // Presentation-level visibility switchboard (hidden-by-default; strict === true).
  const featureFlags = useFeatureFlags();
  const walletHref: '/affiliate' | '/tickets' | '/profile' = featureFlags.referral
    ? '/affiliate'
    : featureFlags.tickets
      ? '/tickets'
      : '/profile';

  const firstName = user ? getFirstName(user.displayName || user.email) : '';

  const closeMobileDrawers = () => {
    setIsNotificationDrawerOpen(false);
    setIsMobileMenuOpen(false);
    setIsMoreDrawerOpen(false);
    setIsSettingsDrawerOpen(false);
  };

  const handleRouteTabClick = (targetPath: '/' | '/raffle' | '/dashboard' | '/profile') => {
    closeMobileDrawers();
    if (pathname === targetPath && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleToggleMobileMore = () => {
    setIsMobileMenuOpen(false);
    setIsNotificationDrawerOpen(false);
    setIsSettingsDrawerOpen(false);
    setIsTicketsDrawerOpen(false);
    setIsMoreDrawerOpen((prev) => !prev);
  };

  const handleToggleMobileProfile = () => {
    handleRouteTabClick('/profile');
  };

  const isDrawerActive =
    isNotificationDrawerOpen || isMobileMenuOpen || isMoreDrawerOpen || isSettingsDrawerOpen;
  const isCourseLearnRoute = /^\/courses\/[^/]+\/learn(?:\/|$)/.test(pathname);
  const isHomeTabActive =
    !isDrawerActive && !isCourseLearnRoute && (pathname === '/' || pathname.startsWith('/courses'));
  const isDrawsTabActive =
    !isDrawerActive && (pathname.startsWith('/raffle') || pathname.startsWith('/draws'));
  const isLearningTabActive =
    !isDrawerActive &&
    (isCourseLearnRoute ||
      pathname.startsWith('/dashboard') ||
      pathname.startsWith('/course-player') ||
      pathname.startsWith('/lessons'));
  const isMoreTabActive =
    isMoreDrawerOpen ||
    isSettingsDrawerOpen ||
    isNotificationDrawerOpen ||
    isTicketsDrawerOpen ||
    (!isMobileMenuOpen &&
      (pathname.startsWith('/notifications') ||
        pathname.startsWith('/tickets') ||
        pathname.startsWith('/affiliate')));
  const isProfileTabActive =
    !isDrawerActive &&
    (pathname.startsWith('/account') ||
      pathname.startsWith('/orders') ||
      pathname.startsWith('/profile') ||
      pathname.startsWith('/auth'));

  return (
    <>
      <header
        dir={isRtl ? 'rtl' : 'ltr'}
        data-testid="top-glassy-navbar"
        data-hero-integrated="true"
        className="sticky top-0 z-40 w-full text-content-primary transition-[background-color,border-color,box-shadow] duration-200 border-b bg-surface border-border-subtle"
      >
      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2.5 sm:gap-4">
        {/* Logical Start: Logo & Main Navigation */}
        <div className="flex items-center gap-3 lg:gap-5 min-w-0 flex-1">
          <Link href="/" className="flex items-center gap-2 sm:gap-2.5 group focus:outline-none shrink-0">
            <KnzinTreasureIcon className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
            <div className="flex items-baseline gap-1.5">
              <span className="font-bold text-base sm:text-lg tracking-tight text-content-primary group-hover:text-primary transition-colors">
                {isRtl ? 'كنزين' : 'KNZIN'}
              </span>
            </div>
          </Link>


          {/* Full Desktop Navigation (>= 1024px) */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-1.5 min-w-0 flex-1 text-xs font-medium text-content-secondary">
            {/* 1. Vocational Course */}
            <Link
              href="/"
              className={`relative z-10 inline-flex items-center min-h-9 px-2.5 xl:px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer shrink-0 ${
                isCoursesActive
                  ? 'bg-surface-secondary text-primary font-bold shadow-2xs'
                  : 'text-content-secondary hover:text-content-primary hover:bg-surface-secondary/70'
              }`}
            >
              {t('courses')}
            </Link>

            {/* 2. Promotional (hidden while draws section is deactivated) */}
            {featureFlags.draws_section && (
              <Link
                href="/raffle"
                prefetch={false}
                className={`relative z-10 inline-flex items-center min-h-9 px-2.5 xl:px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer shrink-0 ${
                  isRaffleActive
                    ? 'bg-surface-secondary text-primary font-bold shadow-2xs'
                    : 'text-content-secondary hover:text-content-primary hover:bg-surface-secondary/70'
                }`}
              >
                {t('raffle')}
              </Link>
            )}

            {/* 3. Unified 40% Partners Link (شركاء الـ 40%) (hidden while referral is deactivated) */}
            {featureFlags.referral && (
              <Link
                href="/affiliate"
                prefetch={false}
                className={`relative z-10 inline-flex items-center min-h-9 px-2.5 xl:px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer shrink-0 ${
                  isReferralActive
                    ? 'bg-surface-secondary text-primary font-bold shadow-2xs'
                    : 'text-content-secondary hover:text-content-primary hover:bg-surface-secondary/70'
                }`}
              >
                {t('referral')}
              </Link>
            )}

            {/* 5. Global Inline Search & Anchored Dropdown (Desktop >= 1024px) */}
            <SearchCommandDialog
              open={isSearchOpen}
              onOpenChange={setIsSearchOpen}
              variant="desktop"
            />
          </nav>
        </div>

        {/* Mobile & Tablet Inline Search Input inside Sticky Top Bar (< 1024px) */}
        <div
          data-testid="mobile-top-search-container"
          className="lg:hidden flex-1 min-w-0 max-w-xs sm:max-w-md mx-1 sm:mx-2"
        >
          <SearchCommandDialog
            open={isSearchOpen}
            onOpenChange={setIsSearchOpen}
            variant="mobile"
          />
        </div>

        {/* Logical End: Tools & Dropdown Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Mobile / Tablet (< 1024px): Wallet chip when signed in; Sign-In button (no icon, primary color) when signed out */}
          {user ? (
            <Link
              href={walletHref}
              prefetch={false}
              data-testid="mobile-top-wallet-chip"
              className="lg:hidden flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-surface-secondary border border-border-subtle hover:border-border text-content-primary text-xs font-medium transition-colors shrink-0"
              title={isRtl ? 'رصيد المحفظة' : 'Wallet Balance'}
              aria-label={isRtl ? 'رصيد المحفظة' : 'Wallet Balance'}
            >
              <Wallet className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <bdi dir="ltr" className="tabular-nums font-semibold">{walletBalanceDisplay}</bdi>
            </Link>
          ) : (
            <Link
              href={loginHref}
              data-default-href="/auth/login"
              data-testid="mobile-top-signin-cta"
              className="lg:hidden inline-flex items-center justify-center px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors shadow-2xs shrink-0"
            >
              <span>{isRtl ? 'تسجيل الدخول' : 'Sign In'}</span>
            </Link>
          )}

          {/* Ticket Counter HUD: opens TicketLedgerDrawer without navigating (Desktop >= 1024px)
              (hidden while the tickets ledger is deactivated) */}
          {featureFlags.tickets && (
            <button
              type="button"
              data-tour="header-tickets"
              onClick={() => setIsTicketsDrawerOpen(true)}
              className="hidden lg:flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg text-content-secondary hover:text-content-primary hover:bg-surface-secondary text-xs font-medium transition-colors cursor-pointer shrink-0"
              title={isRtl ? 'دفتر تذاكر السحب الترويجية' : 'Promotional Raffle Tickets Ledger'}
              aria-label={isRtl ? 'دفتر تذاكر السحب الترويجية' : 'Promotional Raffle Tickets Ledger'}
            >
              <Ticket className="w-3.5 h-3.5 text-accent shrink-0" />
              <span>{totalTickets} <span className="hidden xl:inline text-content-muted">{tCommon('ticket')}</span></span>
            </button>
          )}

          {/* Notifications HUD Bell (Desktop >= 1024px; mobile uses Bottom Bar Tab 4) */}
          {user && (
            <div className="hidden lg:flex">
              <NotificationBell
                unreadCount={unreadCount}
                onClick={() => setIsNotificationDrawerOpen((prev) => !prev)}
                isOpen={isNotificationDrawerOpen}
              />
            </div>
          )}

          {/* Desktop Wallet Balance HUD: Interactive link for authenticated users on wide screens (>= 1280px) */}
          {user && (
            <Link
              href={walletHref}
              prefetch={false}
              data-testid="desktop-top-wallet-chip"
              className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-content-secondary hover:text-content-primary hover:bg-surface-secondary text-xs font-medium transition-colors cursor-pointer shrink-0"
              title={isRtl ? 'رصيد المحفظة والأرباح' : 'Wallet Balance & Earnings'}
              aria-label={isRtl ? 'رصيد المحفظة والأرباح' : 'Wallet Balance & Earnings'}
            >
              <Wallet className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <bdi dir="ltr" className="tabular-nums font-semibold">{walletBalanceDisplay}</bdi>
            </Link>
          )}

          {/* Sign In quick button when unauthenticated (Desktop >= 1024px) */}
          {!user && (
            <Link
              href={loginHref}
              data-default-href="/auth/login"
              data-testid="header-signin-cta"
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors shadow-2xs cursor-pointer shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{isRtl ? 'تسجيل الدخول' : 'Sign In'}</span>
            </Link>
          )}

          {/* Quick 1-Click Admin Access on Desktop Navbar */}
          {isAdmin && (
            <Link
              href="/admin"
              data-testid="header-admin-direct-link"
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-secondary hover:border-border border border-border-subtle text-content-primary text-xs font-semibold transition-colors shrink-0"
              title={isRtl ? 'لوحة التحكم الإدارية' : 'Admin Dashboard'}
            >
              <Shield className="w-3.5 h-3.5 text-brand-gold shrink-0" />
              <span>{isRtl ? 'لوحة الإدارة' : 'Admin Panel'}</span>
            </Link>
          )}

          {/* Primary Dropdown Menu: Compact Preferences Trigger for Visitors vs Account Menu for Authenticated Users */}
          <div className="hidden lg:flex items-center shrink-0">
            <DropdownMenu modal={false}>
              {user ? (
                <DropdownMenuTrigger
                  id="user-menu-trigger"
                  data-testid="user-menu-trigger"
                  data-tour="header-menu"
                  className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg bg-surface-secondary border border-border-subtle text-xs font-semibold text-content-primary hover:border-border transition-colors outline-none focus:ring-1 focus:ring-primary/40 cursor-pointer"
                >
                  {resolvedAvatarUrl ? (
                    <AppImage
                      src={resolvedAvatarUrl}
                      alt=""
                      data-testid="user-menu-avatar-img"
                      className="w-5 h-5 rounded-full object-cover shrink-0 border border-border-subtle"
                    />
                  ) : (
                    <UserIcon className="w-3.5 h-3.5 text-content-muted" />
                  )}
                  <span className="max-w-[100px] truncate">{firstName}</span>
                  <ChevronDown className="w-3 h-3 text-content-muted" />
                </DropdownMenuTrigger>
              ) : (
                <DropdownMenuTrigger
                  id="preferences-menu-trigger"
                  data-testid="preferences-menu-trigger"
                  data-tour="header-menu"
                  aria-label={isRtl ? 'التفضيلات والمساعدة' : 'Preferences & Help'}
                  title={isRtl ? 'التفضيلات والمساعدة' : 'Preferences & Help'}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-secondary border border-border-subtle text-xs font-semibold text-content-primary hover:border-border transition-colors outline-none focus:ring-1 focus:ring-primary/40 cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5 text-primary" />
                  <ChevronDown className="w-3 h-3 text-content-muted" />
                </DropdownMenuTrigger>
              )}

              <DropdownMenuContent align={isRtl ? 'start' : 'end'} className="w-56">
                {/* 1. Theme Toggle */}
                <DropdownMenuItem
                  onClick={toggleTheme}
                  className="flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    {isDark ? (
                      <Sun className="w-4 h-4 text-accent" />
                    ) : (
                      <Moon className="w-4 h-4 text-primary" />
                    )}
                    <span>{t('theme')}</span>
                  </div>
                  <span className="text-[11px] text-content-muted font-normal">
                    {isDark ? t('themeDark') : t('themeLight')}
                  </span>
                </DropdownMenuItem>

                {/* 2. Language Toggle directly underneath Theme */}
                <DropdownMenuItem
                  onClick={toggleLanguage}
                  className="flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-primary" />
                    <span>{t('language')}</span>
                  </div>
                  <span className="text-[11px] text-content-muted font-normal">
                    {locale === 'ar' ? 'English' : 'العربية'}
                  </span>
                </DropdownMenuItem>

                {/* 3. Authenticated Account & Role-Aware Actions Only */}
                {user && (
                  <>
                    <DropdownMenuSeparator />

                    {/* Profile / My Account link for authenticated users and admins */}
                    <DropdownMenuItem asChild>
                      <Link
                        href="/profile"
                        data-testid="header-profile-link"
                        className="flex items-center gap-2 w-full font-semibold text-content-primary hover:bg-surface-secondary py-2 rounded-lg cursor-pointer transition-colors"
                      >
                        <UserIcon className="w-4 h-4 text-primary" />
                        <span>{isRtl ? 'حسابي والملف الشخصي' : 'My Profile & Account'}</span>
                      </Link>
                    </DropdownMenuItem>

                    {/* For Admins visiting the public platform, provide explicit return link */}
                    {isAdmin && (
                      <>
                        <DropdownMenuItem asChild>
                          <Link
                            href="/admin"
                            data-testid="header-admin-dashboard-link"
                            className="flex items-center gap-2 w-full font-semibold text-content-primary hover:bg-surface-secondary py-2 rounded-lg cursor-pointer transition-colors"
                          >
                            <Shield className="w-4 h-4 text-brand-gold" />
                            <span>{isRtl ? 'لوحة التحكم الإدارية' : 'Admin Dashboard'}</span>
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                      </>
                    )}

                    <div data-testid="header-user-menu">
                      {filterUserMenuItems(USER_MENU_ITEMS, featureFlags).map((item) => {
                        const { icon: ItemIcon, className } = USER_MENU_ICONS[item.id];
                        return (
                          <DropdownMenuItem asChild key={item.id}>
                            <Link
                              href={item.href as any}
                              prefetch={false}
                              data-testid={`header-user-link-${item.id}`}
                              className="flex items-center gap-2 w-full"
                            >
                              <ItemIcon className={`w-4 h-4 ${className}`} />
                              <span>{isRtl ? item.labelAr : item.labelEn}</span>
                            </Link>
                          </DropdownMenuItem>
                        );
                      })}
                    </div>

                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={handleLogout}
                      onSelect={(e) => {
                        e.preventDefault();
                        void handleLogout();
                      }}
                      disabled={isLoggingOut}
                      className="text-red-600 dark:text-red-400 focus:bg-red-50 dark:focus:bg-red-950/20 cursor-pointer disabled:opacity-60 disabled:pointer-events-none"
                    >
                      {isLoggingOut ? (
                        <Loader2 className="w-4 h-4 ms-0 me-2 animate-spin" />
                      ) : (
                        <LogOut className="w-4 h-4 ms-0 me-2" />
                      )}
                      <span>{isLoggingOut ? t('loggingOut') : t('logout')}</span>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Navigation Sheet Drawer (lazy-loaded on first open) */}
      {(isMobileMenuOpen || openedDrawers.mobileNav) && (
        <MobileNavSheet
          open={isMobileMenuOpen}
          onOpenChange={setIsMobileMenuOpen}
          user={user}
          isAdmin={isAdmin}
          loginHref={loginHref}
          adminCapabilities={capabilities}
          onLogout={handleLogout}
          isLoggingOut={isLoggingOut}
          onGoogleLogin={handleGoogleLogin}
          onOpenSearch={() => setIsSearchOpen(true)}
          totalTickets={totalTickets}
          onOpenTickets={() => setIsTicketsDrawerOpen(true)}
        />
      )}

      {/* Ticket Ledger Sliding Drawer (lazy-loaded on first open) */}
      {(isTicketsDrawerOpen || openedDrawers.tickets) && (
        <TicketLedgerDrawer
          isOpen={isTicketsDrawerOpen}
          onClose={() => setIsTicketsDrawerOpen(false)}
        />
      )}

      {/* Feature 009: In-App Notifications Center Drawer (lazy-loaded on first open) */}
      {(isNotificationDrawerOpen || openedDrawers.notifications) && (
        <NotificationDrawer
          isOpen={isNotificationDrawerOpen}
          onClose={() => setIsNotificationDrawerOpen(false)}
          isAdmin={isAdmin}
        />
      )}

      {/* Mobile "More" Bottom Sheet (lazy-loaded on first open) */}
      {(isMoreDrawerOpen || openedDrawers.more) && (
        <MobileMoreDrawer
          isOpen={isMoreDrawerOpen}
          onClose={() => setIsMoreDrawerOpen(false)}
          isAuthenticated={Boolean(user)}
          unreadCount={unreadCount}
          totalTickets={totalTickets}
          onOpenNotifications={() => setIsNotificationDrawerOpen(true)}
          onOpenSettings={() => setIsSettingsDrawerOpen(true)}
          onOpenTickets={() => setIsTicketsDrawerOpen(true)}
        />
      )}

      {/* Mobile Unified Settings Bottom Sheet (lazy-loaded on first open) */}
      {(isSettingsDrawerOpen || openedDrawers.settings) && (
        <MobileSettingsDrawer
          isOpen={isSettingsDrawerOpen}
          onClose={() => setIsSettingsDrawerOpen(false)}
          onLogout={handleLogout}
          isLoggingOut={isLoggingOut}
        />
      )}
    </header>

    {/* 5-Tab Sticky Mobile & Tablet Capsule Bottom Navigation (< 1024px) */}
    <nav
      dir={isRtl ? 'rtl' : 'ltr'}
      data-testid="mobile-bottom-capsule-nav"
      aria-label={isRtl ? 'شريط التنقل السفلي للهاتف' : 'Mobile bottom navigation'}
      className="fixed bottom-[calc(0.65rem+env(safe-area-inset-bottom))] inset-x-3 sm:inset-x-6 z-[45] lg:hidden max-w-md sm:max-w-lg mx-auto rounded-full bg-surface border border-border-subtle shadow-[0_8px_32px_rgba(0,0,0,0.45)] transition-[transform,opacity,background-color,border-color,box-shadow] duration-300"
    >
      <div className={`grid ${featureFlags.draws_section ? 'grid-cols-5' : 'grid-cols-4'} h-16 max-w-lg mx-auto px-2 items-center`}>
        {/* Tab 1: Home (1 word) */}
        <Link
          href="/"
          onClick={() => handleRouteTabClick('/')}
          aria-current={isHomeTabActive ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center gap-1 min-h-12 transition-colors active:scale-[0.95] cursor-pointer select-none ${
            isHomeTabActive
              ? 'text-primary font-semibold'
              : 'text-content-muted hover:text-content-primary font-medium'
          }`}
        >
          <Home className="w-5 h-5 shrink-0" />
          <span className="text-[10px] leading-tight truncate max-w-full px-1">
            {isRtl ? 'الرئيسية' : 'Home'}
          </span>
        </Link>

        {/* Tab 2: Draws (1 word) (hidden while draws section is deactivated) */}
        {featureFlags.draws_section && (
          <Link
            href="/raffle"
            prefetch={false}
            onClick={() => handleRouteTabClick('/raffle')}
            data-tour="nav-draws"
            aria-current={isDrawsTabActive ? 'page' : undefined}
            className={`relative flex flex-col items-center justify-center gap-1 min-h-12 transition-colors active:scale-[0.95] cursor-pointer select-none ${
              isDrawsTabActive
                ? 'text-primary font-semibold'
                : 'text-content-muted hover:text-content-primary font-medium'
            }`}
          >
            <Trophy className="w-5 h-5 shrink-0" />
            <span className="text-[10px] leading-tight truncate max-w-full px-1">
              {isRtl ? 'السحوبات' : 'Draws'}
            </span>
          </Link>
        )}

        {/* Tab 3: Learning (1 word) */}
        <Link
          href="/dashboard"
          onClick={() => handleRouteTabClick('/dashboard')}
          data-tour="header-tickets"
          aria-current={isLearningTabActive ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center gap-1 min-h-12 transition-colors active:scale-[0.95] cursor-pointer select-none ${
            isLearningTabActive
              ? 'text-primary font-semibold'
              : 'text-content-muted hover:text-content-primary font-medium'
          }`}
        >
          <div className="relative flex items-center justify-center">
            <BookOpen className="w-5 h-5 shrink-0" />
          </div>
          <span className="text-[10px] leading-tight truncate max-w-full px-1">
            {isRtl ? 'دوراتي' : 'Learning'}
          </span>
        </Link>

        {/* Tab 4: Account / Profile Page Route (1 word) */}
        <Link
          href="/profile"
          data-tour="header-menu"
          onClick={handleToggleMobileProfile}
          aria-current={isProfileTabActive ? 'page' : undefined}
          aria-label={isRtl ? 'حسابي والقائمة' : 'My Account & Menu'}
          className={`relative flex flex-col items-center justify-center gap-1 min-h-12 transition-colors active:scale-[0.95] cursor-pointer select-none ${
            isProfileTabActive
              ? 'text-primary font-semibold'
              : 'text-content-muted hover:text-content-primary font-medium'
          }`}
        >
          {user ? (
            <div
              className={`relative w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold transition-colors ${
                isProfileTabActive
                  ? 'bg-surface-secondary text-primary ring-1.5 ring-primary'
                  : 'bg-surface-secondary text-content-primary'
              }`}
            >
              {resolvedAvatarUrl ? (
                <AppImage
                  src={resolvedAvatarUrl}
                  alt=""
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <span>{(firstName || user.email).charAt(0).toUpperCase()}</span>
              )}
              {isAdmin && (
                <span className="absolute -bottom-0.5 -end-0.5 w-2 h-2 rounded-full bg-brand-gold ring-1 ring-surface" />
              )}
            </div>
          ) : (
            <UserIcon className="w-5 h-5 shrink-0" />
          )}
          <span className="text-[10px] leading-tight truncate max-w-full px-1">
            {user ? (isRtl ? 'حسابي' : 'Profile') : (isRtl ? 'الحساب' : 'Account')}
          </span>
        </Link>

        {/* Tab 5: More Options Drawer Toggle (1 word) */}
        <button
          type="button"
          data-testid="mobile-bottom-nav-more"
          onClick={handleToggleMobileMore}
          aria-expanded={isMoreTabActive}
          aria-label={isRtl ? 'المزيد' : 'More'}
          className={`relative flex flex-col items-center justify-center gap-1 min-h-12 transition-colors active:scale-[0.95] cursor-pointer select-none touch-manipulation ${
            isMoreTabActive
              ? 'text-primary font-semibold'
              : 'text-content-muted hover:text-content-primary font-medium'
          }`}
        >
          <div className="relative flex items-center justify-center pointer-events-none">
            <MoreHorizontal className="w-5 h-5 shrink-0 pointer-events-none" />
            {Boolean(user && unreadCount > 0) && (
              <span className="absolute -top-1.5 -end-2 min-w-4 h-4 px-1 rounded-full bg-primary text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-surface pointer-events-none">
                <bdi dir="ltr">{unreadCount > 9 ? '9+' : unreadCount}</bdi>
              </span>
            )}
          </div>
          <span className="text-[10px] leading-tight truncate max-w-full px-1 pointer-events-none">
            {isRtl ? 'المزيد' : 'More'}
          </span>
        </button>
      </div>
    </nav>
    </>
  );
}

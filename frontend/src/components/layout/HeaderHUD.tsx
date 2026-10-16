'use client';

import React, { useEffect, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Link, usePathname, useRouter } from '@/i18n/routing';
import { useTheme } from '@/components/providers/ThemeProvider';
import {
  Ticket,
  Wallet,
  User as UserIcon,
  LogIn,
  LogOut,
  Loader2,
  Search,
  Trophy,
  ChevronDown,
  Home,
  BookOpen,
  Bell,
  Sun,
  Moon,
  HelpCircle,
  Users,
  Gift,
  Shield,
  Globe,
  Sparkles,
} from 'lucide-react';
import { useTour } from '@/components/tour/TourProvider';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { SearchCommandDialog } from '@/components/search/SearchCommandDialog';
import MobileNavSheet from './MobileNavSheet';
import { HowItWorksModal } from './HowItWorksModal';
import { TicketLedgerDrawer } from './TicketLedgerDrawer';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { NotificationDrawer } from '@/components/notifications/NotificationDrawer';
import { useNotifications } from '@/hooks/useNotifications';
import { useLearnerTickets } from '@/hooks/useLearnerTickets';
import { useAuth } from '@/hooks/useAuth';
import { useAdminAccess } from '@/hooks/admin/useAdminAccess';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import { USER_MENU_ITEMS, UserMenuItemId } from '@/lib/user-menu';
import { getApiBaseUrl } from '@/lib/api-client';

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
  const tHowItWorks = useTranslations('howItWorks');
  const locale = useLocale();
  const pathname = usePathname();
  const isRtl = locale === 'ar';

  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const { totalTickets } = useLearnerTickets();

  const router = useRouter();
  const { user: authUser, token, logout } = useAuth();
  const { isAdmin, capabilities } = useAdminAccess(token);
  const { startTour } = useTour();

  const user = React.useMemo<AuthUser | null>(
    () =>
      authUser
        ? {
            id: authUser.id,
            email: authUser.email,
            displayName: authUser.displayName ?? authUser.display_name ?? null,
            authProvider: authUser.authProvider ?? authUser.auth_provider ?? '',
          }
        : null,
    [authUser]
  );
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState(false);
  const [isTicketsDrawerOpen, setIsTicketsDrawerOpen] = useState(false);
  const [isNotificationDrawerOpen, setIsNotificationDrawerOpen] = useState(false);
  const { unreadCount } = useNotifications();
  const [isMac, setIsMac] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const { data: cmsData } = useSiteWideCms();
  const siteShell = cmsData?.sections?.site_shell;

  useEffect(() => {
    if (typeof navigator !== 'undefined') {
      setIsMac(/Mac|iPod|iPhone|iPad/.test(navigator.userAgent));
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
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
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 15);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsNotificationDrawerOpen(false);
    setIsTicketsDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(min-width: 1024px)');
    const handleChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setIsMobileMenuOpen(false);
      }
    };
    mql.addEventListener('change', handleChange);
    return () => mql.removeEventListener('change', handleChange);
  }, []);

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      // Revokes the Sanctum token server-side, then clears local identity and cached data.
      await logout();
    } finally {
      window.location.href = `/${locale}/auth/login?logged_out=1`;
    }
  };

  const handleGoogleLogin = () => {
    const backendUrl = getApiBaseUrl();
    window.location.href = `${backendUrl}/auth/google/redirect`;
  };

  const toggleLanguage = () => {
    const nextLocale = locale === 'ar' ? 'en' : 'ar';
    router.replace(pathname, { locale: nextLocale });
  };

  const isCoursesActive = pathname === '/' || pathname.startsWith('/courses');
  const isRaffleActive = pathname.startsWith('/raffle');
  const isReferralActive = pathname.startsWith('/affiliate');

  const firstName = user ? getFirstName(user.displayName || user.email) : '';

  const closeMobileDrawers = () => {
    setIsNotificationDrawerOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleRouteTabClick = (targetPath: '/' | '/raffle' | '/dashboard' | '/profile') => {
    closeMobileDrawers();
    if (pathname === targetPath && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleToggleMobileNotifications = () => {
    setIsMobileMenuOpen(false);
    setIsNotificationDrawerOpen((prev) => !prev);
  };

  const handleToggleMobileProfile = () => {
    handleRouteTabClick('/profile');
  };

  const isDrawerActive = isNotificationDrawerOpen || isMobileMenuOpen;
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
      pathname.startsWith('/lessons') ||
      pathname.startsWith('/tickets'));
  const isNotificationsTabActive =
    isNotificationDrawerOpen || (!isMobileMenuOpen && pathname.startsWith('/notifications'));
  const isProfileTabActive =
    !isNotificationDrawerOpen &&
    (isMobileMenuOpen ||
      pathname.startsWith('/affiliate') ||
      pathname.startsWith('/account') ||
      pathname.startsWith('/orders') ||
      pathname.startsWith('/profile') ||
      pathname.startsWith('/auth'));

  return (
    <>
      <header
        dir={isRtl ? 'rtl' : 'ltr'}
        className={`sticky top-0 z-40 w-full text-content-primary transition-all duration-200 border-b ${
          isScrolled
            ? 'bg-surface/95 backdrop-blur-md border-border-subtle shadow-xs'
            : 'bg-surface border-border-subtle'
        }`}
      >
      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Logical Start: Logo & Main Navigation */}
        <div className="flex items-center gap-4 lg:gap-6 min-w-0">
          <Link href="/" className="flex items-center gap-2.5 group focus:outline-none shrink-0">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center transition-colors">
              <span className="text-white font-bold text-sm tracking-wider">
                {isRtl ? 'ك' : 'K'}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-bold text-lg tracking-tight text-content-primary group-hover:text-primary transition-colors">
                {isRtl ? 'كَنزين' : 'KNZIN'}
              </span>
            </div>
          </Link>


          {/* Full Desktop Navigation (>= 1024px) */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-1.5 text-xs font-medium text-content-secondary">
            {/* 1. Vocational Course */}
            <Link
              href="/"
              className={`px-2.5 xl:px-3 py-1.5 rounded-lg transition-colors shrink-0 ${
                isCoursesActive
                  ? 'bg-surface-secondary text-primary font-bold shadow-2xs'
                  : 'text-content-secondary hover:text-content-primary hover:bg-surface-secondary/70'
              }`}
            >
              {t('courses')}
            </Link>

            {/* 2. Promotional */}
            <Link
              href="/raffle"
              className={`px-2.5 xl:px-3 py-1.5 rounded-lg transition-colors shrink-0 ${
                isRaffleActive
                  ? 'bg-surface-secondary text-primary font-bold shadow-2xs'
                  : 'text-content-secondary hover:text-content-primary hover:bg-surface-secondary/70'
              }`}
            >
              {t('raffle')}
            </Link>

            {/* 3. Unified 40% Partners Link (شركاء الـ 40%) */}
            <Link
              href="/affiliate"
              className={`px-2.5 xl:px-3 py-1.5 rounded-lg transition-colors shrink-0 ${
                isReferralActive
                  ? 'bg-surface-secondary text-primary font-bold shadow-2xs'
                  : 'text-content-secondary hover:text-content-primary hover:bg-surface-secondary/70'
              }`}
            >
              {t('referral')}
            </Link>

            {/* 5. Global Search Trigger */}
            {/* Compact button on lg (1024px - 1279px) */}
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="ms-1 hidden lg:flex xl:hidden items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-secondary/70 hover:bg-surface-elevated border border-border-subtle hover:border-border text-content-muted hover:text-content-primary transition-all duration-150 text-xs font-normal group cursor-pointer shadow-2xs shrink-0"
              title={isRtl ? 'البحث الذكي في كَنزين (Ctrl + K)' : 'Smart Search in KNZiN (Ctrl + K)'}
              aria-label={t('searchPlaceholder')}
            >
              <Search className="w-3.5 h-3.5 text-content-muted group-hover:text-primary shrink-0 transition-colors" />
              <kbd className="inline-flex items-center px-1 py-0.5 text-[9px] font-mono text-content-muted bg-surface-primary border border-border-subtle rounded select-none shrink-0">
                {isMac ? '⌘' : 'Ctrl'} K
              </kbd>
            </button>

            {/* Full search input on xl+ (>= 1280px) */}
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="ms-1.5 hidden xl:flex items-center justify-between gap-2.5 w-40 xl:w-48 2xl:w-56 px-3 py-1.5 rounded-xl bg-surface-secondary/70 hover:bg-surface-elevated border border-border-subtle hover:border-border text-content-muted hover:text-content-primary transition-all duration-150 text-xs font-normal group cursor-pointer shadow-2xs text-start shrink-0"
              title={isRtl ? 'البحث الذكي في كَنزين (Ctrl + K)' : 'Smart Search in KNZiN (Ctrl + K)'}
              aria-label={t('searchPlaceholder')}
            >
              <div className="flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 text-content-muted group-hover:text-primary shrink-0 transition-colors" />
                <span className="truncate text-[11px] sm:text-xs">
                  {t('searchPlaceholder')}
                </span>
              </div>
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-content-muted bg-surface-primary border border-border-subtle rounded select-none shrink-0">
                {isMac ? '⌘' : 'Ctrl'} K
              </kbd>
            </button>
          </nav>
        </div>

        {/* Logical End: Tools & Dropdown Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Mobile / Tablet search trigger (< 1024px) */}
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            className="lg:hidden p-2 rounded-lg bg-surface-secondary/80 hover:bg-surface-secondary text-content-secondary hover:text-content-primary transition-colors cursor-pointer"
            aria-label={isRtl ? 'البحث الذكي' : 'Search'}
            title={isRtl ? 'البحث الذكي' : 'Search'}
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Mobile / Tablet persistent Wallet balance chip (< 1024px) */}
          <Link
            href="/affiliate"
            className="lg:hidden flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-secondary/80 hover:bg-surface-secondary text-content-primary text-xs font-medium transition-colors shrink-0"
            title={isRtl ? 'رصيد المحفظة' : 'Wallet Balance'}
            aria-label={isRtl ? 'رصيد المحفظة' : 'Wallet Balance'}
          >
            <Wallet className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <bdi dir="ltr" className="tabular-nums font-semibold">$0.00</bdi>
          </Link>

          {/* Ticket Counter HUD — opens TicketLedgerDrawer without navigating (Desktop >= 1024px) */}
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

          {/* Notifications HUD Bell (Desktop >= 1024px; mobile uses Bottom Bar Tab 4) */}
          {user && (
            <div className="hidden lg:flex">
              <NotificationBell
                unreadCount={unreadCount}
                onClick={() => setIsNotificationDrawerOpen(true)}
                isOpen={isNotificationDrawerOpen}
              />
            </div>
          )}

          {/* Desktop Wallet Balance HUD: Shown only for authenticated users on wide screens (>= 1280px) */}
          {user && (
            <div
              className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-content-secondary text-xs font-medium shrink-0"
              title={isRtl ? 'رصيد المحفظة' : 'Wallet Balance'}
            >
              <Wallet className="w-3.5 h-3.5 text-content-muted shrink-0" />
              <bdi dir="ltr" className="tabular-nums">$0.00</bdi>
            </div>
          )}

          {/* Sign In quick button when unauthenticated (Desktop >= 1024px) */}
          {!user && (
            <Link
              href="/auth/login"
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all shadow-2xs cursor-pointer shrink-0"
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
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-content-primary text-xs font-semibold transition-colors shrink-0"
              title={isRtl ? 'لوحة التحكم الإدارية' : 'Admin Dashboard'}
            >
              <Shield className="w-3.5 h-3.5 text-brand-gold shrink-0" />
              <span>{isRtl ? 'لوحة الإدارة' : 'Admin Panel'}</span>
            </Link>
          )}

          {/* Primary Dropdown Menu (Theme, Language, How It Works, Account/Actions) */}
          <div className="hidden lg:flex items-center shrink-0">
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger
                data-tour="header-menu"
                className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg bg-surface-secondary border border-border-subtle text-xs font-semibold text-content-primary hover:bg-surface-elevated transition-colors outline-none focus:ring-1 focus:ring-primary/40 cursor-pointer"
              >
                <UserIcon className="w-3.5 h-3.5 text-content-muted" />
                <span className="max-w-[100px] truncate">
                  {user ? firstName : t('guestBadge')}
                </span>
                <ChevronDown className="w-3 h-3 text-content-muted" />
              </DropdownMenuTrigger>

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
                      <Moon className="w-4 h-4 text-blue-500" />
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

                {/* 3. How It Works directly underneath Language */}
                <DropdownMenuItem
                  onClick={() => setIsHowItWorksOpen(true)}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4 text-primary" />
                  <span>{tHowItWorks('trigger')}</span>
                </DropdownMenuItem>

                {/* 4. Interactive Tour Replay Trigger */}
                <DropdownMenuItem
                  onClick={() => startTour('public')}
                  data-testid="header-start-tour"
                  className="flex items-center gap-2 cursor-pointer font-semibold text-content-primary hover:bg-surface-secondary"
                >
                  <Sparkles className="w-4 h-4 text-brand-gold" />
                  <span>{isRtl ? 'الجولة الإرشادية التفاعلية' : 'Interactive Tour'}</span>
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                {/* 4. Other Existing Menu Actions */}
                {user ? (
                  <>
                    <DropdownMenuLabel>
                      {isAdmin
                        ? (isRtl ? 'حساب المشرف' : 'Administrator Account')
                        : (isRtl ? 'حساب المتدرب' : 'Learner Account')}
                    </DropdownMenuLabel>
                    <div className="px-2.5 pb-2 text-[11px] text-content-muted truncate">
                      {user.displayName && (
                        <span className="font-semibold block text-content-primary truncate">
                          {user.displayName}
                        </span>
                      )}
                      <span className="truncate block">{user.email}</span>
                    </div>

                    {/* Quick Wallet Balance item inside dropdown */}
                    <div className="mx-2 mb-2 px-2.5 py-1.5 rounded-md bg-surface-secondary flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 text-content-secondary">
                        <Wallet className="w-3.5 h-3.5 text-content-muted" />
                        <span>{tCommon('wallet')}</span>
                      </span>
                      <bdi dir="ltr" className="font-semibold text-content-primary tabular-nums">$0.00</bdi>
                    </div>
                    <DropdownMenuSeparator />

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
                      {USER_MENU_ITEMS.map((item) => {
                        const { icon: ItemIcon, className } = USER_MENU_ICONS[item.id];
                        return (
                          <DropdownMenuItem asChild key={item.id}>
                            <Link
                              href={item.href as any}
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
                ) : (
                  <>
                    <DropdownMenuLabel>
                      {t('guestBadge')}
                    </DropdownMenuLabel>
                    <DropdownMenuItem asChild>
                      <Link href="/auth/login" className="flex items-center gap-2 text-primary font-semibold w-full cursor-pointer">
                        <LogIn className="w-4 h-4" />
                        <span>{isRtl ? 'تسجيل الدخول / حساب جديد' : 'Sign In / Register'}</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={handleGoogleLogin}
                      className="flex items-center gap-2 text-content-secondary hover:text-content-primary cursor-pointer text-xs"
                    >
                      <UserIcon className="w-4 h-4" />
                      <span>{t('loginWithGoogle')}</span>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Global In-Place Search Command Palette (Ctrl + K) */}
      <SearchCommandDialog open={isSearchOpen} onOpenChange={setIsSearchOpen} />

      {/* Mobile & Tablet Navigation Sheet Drawer */}
      <MobileNavSheet
        open={isMobileMenuOpen}
        onOpenChange={setIsMobileMenuOpen}
        user={user}
        isAdmin={isAdmin}
        adminCapabilities={capabilities}
        onLogout={handleLogout}
        isLoggingOut={isLoggingOut}
        onGoogleLogin={handleGoogleLogin}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenHowItWorks={() => setIsHowItWorksOpen(true)}
        totalTickets={totalTickets}
        onOpenTickets={() => setIsTicketsDrawerOpen(true)}
      />

      {/* How It Works Onboarding Modal Dialog */}
      <HowItWorksModal
        open={isHowItWorksOpen}
        onOpenChange={setIsHowItWorksOpen}
      />

      {/* Ticket Ledger Sliding Drawer */}
      <TicketLedgerDrawer
        isOpen={isTicketsDrawerOpen}
        onClose={() => setIsTicketsDrawerOpen(false)}
      />

      {/* Feature 009: In-App Notifications Center Drawer */}
      <NotificationDrawer
        isOpen={isNotificationDrawerOpen}
        onClose={() => setIsNotificationDrawerOpen(false)}
        isAdmin={isAdmin}
      />
    </header>

    {/* Feature 016: 5-Tab Fixed Mobile Bottom Navigation Bar (< 1024px) */}
    <nav
      dir={isRtl ? 'rtl' : 'ltr'}
      aria-label={isRtl ? 'شريط التنقل السفلي للهاتف' : 'Mobile bottom navigation'}
      className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-surface/95 backdrop-blur-md border-t border-border-subtle pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-16 max-w-lg mx-auto px-1">
        {/* Tab 1: Home / Courses */}
        <Link
          href="/"
          onClick={() => handleRouteTabClick('/')}
          aria-current={isHomeTabActive ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center gap-1 min-h-12 transition-all active:scale-[0.95] cursor-pointer select-none ${
            isHomeTabActive
              ? 'text-primary font-semibold'
              : 'text-content-muted hover:text-content-primary font-medium'
          }`}
        >
          {isHomeTabActive && (
            <span className="absolute top-0 inset-x-0 mx-auto h-0.5 w-6 rounded-full bg-primary" />
          )}
          <Home className="w-5 h-5 shrink-0" />
          <span className="text-[10px] leading-tight truncate max-w-full px-1">
            {isRtl ? 'الرئيسية' : 'Home'}
          </span>
        </Link>

        {/* Tab 2: Draws */}
        <Link
          href="/raffle"
          onClick={() => handleRouteTabClick('/raffle')}
          data-tour="nav-draws"
          aria-current={isDrawsTabActive ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center gap-1 min-h-12 transition-all active:scale-[0.95] cursor-pointer select-none ${
            isDrawsTabActive
              ? 'text-primary font-semibold'
              : 'text-content-muted hover:text-content-primary font-medium'
          }`}
        >
          {isDrawsTabActive && (
            <span className="absolute top-0 inset-x-0 mx-auto h-0.5 w-6 rounded-full bg-primary" />
          )}
          <Trophy className="w-5 h-5 shrink-0" />
          <span className="text-[10px] leading-tight truncate max-w-full px-1">
            {t('raffle')}
          </span>
        </Link>

        {/* Tab 3: My Learning */}
        <Link
          href="/dashboard"
          onClick={() => handleRouteTabClick('/dashboard')}
          data-tour="header-tickets"
          aria-current={isLearningTabActive ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center gap-1 min-h-12 transition-all active:scale-[0.95] cursor-pointer select-none ${
            isLearningTabActive
              ? 'text-primary font-semibold'
              : 'text-content-muted hover:text-content-primary font-medium'
          }`}
        >
          {isLearningTabActive && (
            <span className="absolute top-0 inset-x-0 mx-auto h-0.5 w-6 rounded-full bg-primary" />
          )}
          <div className="relative flex items-center justify-center">
            <BookOpen className="w-5 h-5 shrink-0" />
            {Boolean(user && totalTickets > 0) && (
              <span className="absolute -top-1.5 -end-2.5 min-w-4 h-4 px-1 rounded-full bg-brand-gold text-brand-navy-dark text-[9px] font-extrabold flex items-center justify-center ring-2 ring-surface">
                <bdi dir="ltr">{totalTickets > 99 ? '99+' : totalTickets}</bdi>
              </span>
            )}
          </div>
          <span className="text-[10px] leading-tight truncate max-w-full px-1">
            {isRtl ? 'دوراتي' : 'My Learning'}
          </span>
        </Link>

        {/* Tab 4: Notifications Drawer Toggle */}
        <button
          type="button"
          onClick={handleToggleMobileNotifications}
          aria-expanded={isNotificationsTabActive}
          aria-label={isRtl ? 'الإشعارات' : 'Notifications'}
          className={`relative flex flex-col items-center justify-center gap-1 min-h-12 transition-all active:scale-[0.95] cursor-pointer select-none ${
            isNotificationsTabActive
              ? 'text-primary font-semibold'
              : 'text-content-muted hover:text-content-primary font-medium'
          }`}
        >
          {isNotificationsTabActive && (
            <span className="absolute top-0 inset-x-0 mx-auto h-0.5 w-6 rounded-full bg-primary" />
          )}
          <div className="relative flex items-center justify-center">
            <Bell className="w-5 h-5 shrink-0" />
            {Boolean(user && unreadCount > 0) && (
              <span className="absolute -top-1.5 -end-2 min-w-4 h-4 px-1 rounded-full bg-primary text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-surface">
                <bdi dir="ltr">{unreadCount > 99 ? '99+' : unreadCount}</bdi>
              </span>
            )}
          </div>
          <span className="text-[10px] leading-tight truncate max-w-full px-1">
            {isRtl ? 'الإشعارات' : 'Alerts'}
          </span>
        </button>

        {/* Tab 5: Account / Profile Page Route */}
        <Link
          href="/profile"
          data-tour="header-menu"
          onClick={handleToggleMobileProfile}
          aria-current={isProfileTabActive ? 'page' : undefined}
          aria-label={isRtl ? 'حسابي والقائمة' : 'My Account & Menu'}
          className={`relative flex flex-col items-center justify-center gap-1 min-h-12 transition-all active:scale-[0.95] cursor-pointer select-none ${
            isProfileTabActive
              ? 'text-primary font-semibold'
              : 'text-content-muted hover:text-content-primary font-medium'
          }`}
        >
          {isProfileTabActive && (
            <span className="absolute top-0 inset-x-0 mx-auto h-0.5 w-6 rounded-full bg-primary" />
          )}
          {user ? (
            <div
              className={`relative w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ${
                isProfileTabActive
                  ? 'bg-surface-secondary text-primary ring-1.5 ring-primary'
                  : 'bg-surface-secondary text-content-primary'
              }`}
            >
              <span>{(firstName || user.email).charAt(0).toUpperCase()}</span>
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
      </div>
    </nav>
    </>
  );
}

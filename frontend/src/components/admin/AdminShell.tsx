'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { saveScrollForLocaleSwitch } from '@/i18n/routing';
import { useAdminSession } from '@/hooks/admin/useAdminSession';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/components/providers/ThemeProvider';
import { AdminNav } from './AdminNav';
import { AdminSessionTimeoutModal } from './AdminSessionTimeoutModal';
import { DraftRestoreBanner } from './DraftRestoreBanner';
import { AdminSectionSummary } from './AdminSectionSummary';
import { saveCurrentPageDraft } from '@/lib/admin/draft-preservation';
import { markAsAdminDevice } from '@/lib/admin/device';
import { AdminFeedbackProvider } from './AdminFeedbackContext';
import { AppImage } from '@/components/ui/AppImage';
import {
  Menu,
  X,
  Shield,
  LogOut,
  Loader2,
  Globe,
  Eye,
  ExternalLink,
  Sun,
  Moon,
  User as UserIcon,
} from 'lucide-react';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';
import { resolveAvatarUrl } from '@/lib/api/profile';
import { KnzinTreasureIcon } from '@/components/ui/knzin-treasure-icon';
import { useNotifications } from '@/hooks/useNotifications';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { NotificationDrawer } from '@/components/notifications/NotificationDrawer';

interface AdminShellProps {
  children: React.ReactNode;
}

export function AdminShell({ children }: AdminShellProps) {
  const {
    user,
    capabilities,
    remainingSeconds,
    isWarning,
    isExpired,
    extendSession,
    isExtending,
  } = useAdminSession();
  const { logout } = useAuth();
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  // Session expiration handler: Auto-save client draft, clear session, and cleanly redirect to dedicated Admin login
  useEffect(() => {
    if (!isExpired) return;

    if (typeof window !== 'undefined') {
      saveCurrentPageDraft(window.location.pathname);
      void logout().then(() => {
        const redirectUrl = `/${locale}/admin/login?expired=1&redirect=${encodeURIComponent(window.location.pathname)}`;
        window.location.href = redirectUrl;
      });
    }
  }, [isExpired, locale, logout]);

  const tNav = useTranslations('nav');

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { shouldRender: shouldRenderMobileMenu, dataState: mobileMenuDataState } =
    useAnimatedPresence(mobileMenuOpen, 200);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isNotificationDrawerOpen, setIsNotificationDrawerOpen] = useState(false);

  // Mount live notificationunread-count polling & top slide-down toast alerts inside Admin Panel (list fetched lazily when drawer opens)
  const { unreadCount } = useNotifications(1, 15, 'all', Boolean(user), false);

  useEffect(() => {
    const handleScroll = () => {
      const scrolled = window.scrollY > 16;
      setIsScrolled((prev) => (prev !== scrolled ? scrolled : prev));
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Lock body scroll when mobile menu is open to prevent underlying page from scrolling
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [mobileMenuOpen]);

  // Escape key dismisses mobile menu
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const toggleLocale = () => {
    const nextLocale = isAr ? 'en' : 'ar';
    const newPath = window.location.pathname.replace(
      new RegExp(`^/${locale}(?=/|$)`),
      `/${nextLocale}`
    );
    saveScrollForLocaleSwitch();
    window.location.href = newPath;
  };

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    markAsAdminDevice({ adminEmail: user?.email });
    try {
      await logout();
    } finally {
      window.location.href = `/${locale}/admin/login?logged_out=1`;
    }
  };

  return (
    <AdminFeedbackProvider>
      <div className="min-h-screen bg-app-bg text-content-primary flex flex-col md:flex-row scroll-pt-16 md:scroll-pt-20" dir={isAr ? 'rtl' : 'ltr'}>
      {/* Desktop Sidebar */}
      <aside data-tour="admin-sidebar" className="hidden md:flex flex-col w-64 lg:w-72 bg-surface border-e border-border-subtle shrink-0 sticky top-0 h-dvh z-20">
        <div className="p-6 border-b border-border-subtle flex items-center justify-between">
          <Link href={`/${locale}/admin`} className="flex items-center gap-2.5">
            <KnzinTreasureIcon className="w-8 h-8 shrink-0" />
            <div>
              <span className="font-bold text-lg text-content-primary block leading-tight">
                {isAr ? 'كنزين الإدارة' : 'KNZiN Admin'}
              </span>
              <span className="text-xs text-primary font-medium">
                {isAr ? 'لوحة العمليات والرقابة' : 'Back-Office Portal'}
              </span>
            </div>
          </Link>
        </div>

        {/* View Platform Shortcut in Sidebar */}
        <div className="px-4 py-2.5 border-b border-border-subtle">
          <Link
            href={`/${locale}`}
            data-testid="admin-sidebar-view-platform"
            className="flex items-center justify-between gap-2 px-2 py-1.5 text-xs font-semibold text-primary hover:text-primary-hover transition-colors group"
          >
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-primary" />
              <span>{isAr ? 'عرض المنصة للجمهور' : 'View Platform'}</span>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-primary/60 group-hover:text-primary transition-colors" />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto">
          <AdminNav capabilities={capabilities} />
        </div>

        {/* Desktop Sidebar Controls: Theme, Language, Profile / My Account */}
        <div
          data-tour="admin-sidebar-guide"
          className="p-3 border-t border-border-subtle space-y-1.5"
        >
          <button
            type="button"
            onClick={toggleTheme}
            data-testid="admin-sidebar-theme"
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-surface-secondary hover:bg-surface-elevated text-xs font-semibold text-content-primary transition-colors cursor-pointer text-start"
          >
            <div className="flex items-center gap-2">
              {isDark ? <Sun className="w-4 h-4 text-accent" /> : <Moon className="w-4 h-4 text-blue-500" />}
              <span>{tNav('theme')}</span>
            </div>
            <span className="text-[11px] text-content-muted font-normal">
              {isDark ? tNav('themeDark') : tNav('themeLight')}
            </span>
          </button>
          <button
            type="button"
            onClick={toggleLocale}
            data-testid="admin-sidebar-language"
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-surface-secondary hover:bg-surface-elevated text-xs font-semibold text-content-primary transition-colors cursor-pointer text-start"
          >
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-primary" />
              <span>{tNav('language')}</span>
            </div>
            <span className="text-[11px] text-content-muted font-normal">
              {isAr ? 'English' : 'العربية'}
            </span>
          </button>
          <Link
            href={`/${locale}/profile`}
            data-testid="admin-sidebar-profile-link"
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-surface-secondary hover:bg-surface-elevated text-xs font-semibold text-content-primary transition-colors cursor-pointer text-start"
          >
            <div className="flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-primary" />
              <span className="font-semibold text-content-primary">
                {isAr ? 'حسابي والملف الشخصي' : 'My Profile & Account'}
              </span>
            </div>
          </Link>
        </div>

        {/* User Footer Profile */}
        <div className="p-4 border-t border-border-subtle bg-surface-secondary/40">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {resolveAvatarUrl(user?.avatarUrl ?? user?.avatar_url) ? (
                <AppImage
                  src={resolveAvatarUrl(user?.avatarUrl ?? user?.avatar_url)}
                  alt=""
                  className="w-8 h-8 rounded-full object-cover shrink-0 border border-border-subtle"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-surface border border-border-subtle flex items-center justify-center shrink-0">
                  <UserIcon className="w-4 h-4 text-content-muted" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-bold text-content-primary truncate">
                  {user?.displayName || user?.display_name || user?.email}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <Shield className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="text-xs text-content-secondary truncate tabular-nums">
                    {capabilities.length} {isAr ? 'صلاحيات مفعلة' : 'Capabilities'}
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              title={isAr ? 'تسجيل الخروج' : 'Sign Out'}
              data-testid="admin-sidebar-logout"
              className="p-2 rounded-lg text-content-muted hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-60 disabled:pointer-events-none"
            >
              {isLoggingOut ? <Loader2 className="w-4 h-4 animate-spin text-rose-500" /> : <LogOut className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <div
        className={`md:hidden flex items-center justify-between p-4 sticky top-0 z-30 border-b motion-safe:transition-[background-color,border-color,box-shadow] motion-safe:duration-200 motion-reduce:transition-none ${
          isScrolled
            ? 'bg-surface/95 backdrop-blur-md border-border-subtle shadow-xs'
            : 'bg-surface border-border-subtle'
        }`}
      >
        <Link href={`/${locale}/admin`} className="flex items-center gap-2">
          <KnzinTreasureIcon className="w-7 h-7 shrink-0" />
          <span className="font-bold text-content-primary">
            {isAr ? 'لوحة التحكم الإدارية' : 'Admin Panel'}
          </span>
        </Link>
        <div className="flex items-center gap-1.5">
          <NotificationBell
            unreadCount={unreadCount}
            onClick={() => setIsNotificationDrawerOpen(true)}
          />
          <Link
            href={`/${locale}`}
            data-testid="admin-mobile-header-view-platform"
            title={isAr ? 'عرض المنصة للجمهور' : 'View Platform'}
            className="p-2 text-primary hover:text-primary-hover transition-colors"
          >
            <Eye className="w-4 h-4" />
          </Link>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg bg-surface-secondary text-content-primary cursor-pointer"
            aria-label={isAr ? 'فتح قائمة التنقل' : 'Toggle navigation menu'}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {shouldRenderMobileMenu && (
        <div
          role="dialog"
          aria-modal="true"
          data-state={mobileMenuDataState}
          className="md:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:duration-200 data-[state=closed]:duration-150"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            data-state={mobileMenuDataState}
            onClick={(e) => e.stopPropagation()}
            className="w-72 bg-surface text-content-primary h-full flex flex-col p-4 shadow-2xl border-e border-border-subtle relative z-10 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:slide-in-from-start data-[state=closed]:slide-out-to-start data-[state=open]:duration-240 data-[state=closed]:duration-180"
          >
            <div className="flex items-center justify-between pb-4 border-b border-border-subtle">
              <span className="font-bold text-primary">
                {isAr ? 'قائمة الإدارة' : 'Admin Navigation'}
              </span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 rounded-lg text-content-muted hover:text-content-primary hover:bg-surface-secondary transition-colors cursor-pointer"
                aria-label={isAr ? 'إغلاق القائمة' : 'Close menu'}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* View Platform in Mobile Drawer */}
            <div className="py-2.5 border-b border-border-subtle">
              <Link
                href={`/${locale}`}
                onClick={() => setMobileMenuOpen(false)}
                data-testid="admin-drawer-view-platform"
                className="flex items-center justify-center gap-2 w-full py-2 px-3 text-xs font-bold text-primary hover:text-primary-hover transition-colors"
              >
                <Eye className="w-4 h-4" />
                <span>{isAr ? 'عرض المنصة للجمهور' : 'View Platform'}</span>
              </Link>
            </div>

            {/* Mobile Drawer Controls: 1. Theme, 2. Language directly underneath, 3. Profile / My Account */}
            <div className="py-3 border-b border-border-subtle space-y-2">
              <button
                type="button"
                onClick={toggleTheme}
                data-testid="admin-drawer-theme"
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-surface-secondary hover:bg-surface-elevated text-xs font-semibold text-content-primary transition-colors cursor-pointer text-start"
              >
                <div className="flex items-center gap-2">
                  {isDark ? <Sun className="w-4 h-4 text-accent" /> : <Moon className="w-4 h-4 text-blue-500" />}
                  <span>{tNav('theme')}</span>
                </div>
                <span className="text-[11px] text-content-muted font-normal">
                  {isDark ? tNav('themeDark') : tNav('themeLight')}
                </span>
              </button>
              <button
                type="button"
                onClick={toggleLocale}
                data-testid="admin-drawer-language"
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-surface-secondary hover:bg-surface-elevated text-xs font-semibold text-content-primary transition-colors cursor-pointer text-start"
              >
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-primary" />
                  <span>{tNav('language')}</span>
                </div>
                <span className="text-[11px] text-content-muted font-normal">
                  {isAr ? 'English' : 'العربية'}
                </span>
              </button>
              <Link
                href={`/${locale}/profile`}
                onClick={() => setMobileMenuOpen(false)}
                data-testid="admin-drawer-profile-link"
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-surface-secondary hover:bg-surface-elevated text-xs font-semibold text-content-primary transition-colors cursor-pointer text-start"
              >
                <div className="flex items-center gap-2">
                  <UserIcon className="w-4 h-4 text-primary" />
                  <span className="font-semibold text-content-primary">
                    {isAr ? 'حسابي والملف الشخصي' : 'My Profile & Account'}
                  </span>
                </div>
              </Link>
            </div>

            <div className="flex-1 overflow-y-auto pt-2">
              <AdminNav capabilities={capabilities} onItemClick={() => setMobileMenuOpen(false)} />
            </div>

            <div className="pt-4 border-t border-border-subtle flex items-center justify-between">
              <span className="text-xs text-content-secondary truncate">{user?.email}</span>
              <button
                onClick={handleLogout}
                disabled={isLoggingOut}
                data-testid="admin-drawer-logout"
                className="text-xs text-rose-500 font-bold hover:underline cursor-pointer flex items-center gap-1.5 disabled:opacity-60 disabled:pointer-events-none"
              >
                {isLoggingOut && <Loader2 className="w-3 h-3 animate-spin" />}
                <span>{isLoggingOut ? (isAr ? 'جارِ تسجيل الخروج...' : 'Signing out...') : (isAr ? 'تسجيل الخروج' : 'Sign Out')}</span>
              </button>
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Desktop Topbar / Navbar */}
        <header
          className={`hidden md:flex items-center justify-between px-8 py-4 sticky top-0 z-30 border-b motion-safe:transition-[background-color,border-color,box-shadow] motion-safe:duration-200 motion-reduce:transition-none ${
            isScrolled
              ? 'bg-surface/95 backdrop-blur-md border-border-subtle shadow-xs'
              : 'bg-surface border-border-subtle'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-content-secondary">
            <span className="text-primary font-bold">
              {isAr ? 'منطقة الرقابة والإدارة' : 'Administrative Operations Zone'}
            </span>
            <span>•</span>
            <span>{user?.email}</span>
          </div>

          <div className="flex items-center gap-3">
            {/* Admin Notification Bell (Sales, Payouts & Platform Alerts) */}
            <NotificationBell
              unreadCount={unreadCount}
              onClick={() => setIsNotificationDrawerOpen(true)}
            />

            {/* Profile / My Account Shortcut */}
            <Link
              href={`/${locale}/profile`}
              data-testid="admin-topbar-profile-link"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-secondary hover:bg-surface-elevated text-xs font-semibold text-content-primary transition-colors"
              title={isAr ? 'حسابي والملف الشخصي' : 'My Profile & Account'}
            >
              <UserIcon className="w-4 h-4 text-primary" />
              <span>{isAr ? 'حسابي' : 'My Account'}</span>
            </Link>

            {/* View Platform Shortcut */}
            <Link
              href={`/${locale}`}
              data-testid="admin-topbar-view-platform"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-secondary hover:bg-surface-elevated text-xs font-semibold text-content-primary transition-colors"
              title={isAr ? 'عرض المنصة للجمهور' : 'View Platform'}
            >
              <Eye className="w-4 h-4 text-primary" />
              <span>{isAr ? 'عرض المنصة للجمهور' : 'View Platform'}</span>
            </Link>

            {/* Quick 1-click Sign Out Button */}
            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              data-testid="admin-topbar-logout"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-60 disabled:pointer-events-none"
              title={isAr ? 'تسجيل الخروج' : 'Sign Out'}
            >
              {isLoggingOut ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogOut className="w-3.5 h-3.5" />}
              <span>{isLoggingOut ? (isAr ? 'جارِ تسجيل الخروج...' : 'Signing out...') : (isAr ? 'تسجيل الخروج' : 'Sign Out')}</span>
            </button>
          </div>
        </header>

        {/* Page Inner Content */}
        <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto">
          <DraftRestoreBanner />
          <AdminSectionSummary />
          {children}
        </main>
      </div>

      {/* Shared Notification Drawer (Defaults to Admin & Sales tab inside Admin Portal) */}
      <NotificationDrawer
        isOpen={isNotificationDrawerOpen}
        onClose={() => setIsNotificationDrawerOpen(false)}
        isAdmin={true}
        defaultScope="admin"
      />

      {/* 1-Minute Warning Countdown Modal for Admin Session */}
      <AdminSessionTimeoutModal
        isOpen={isWarning}
        remainingSeconds={remainingSeconds}
        onExtend={async () => {
          await extendSession();
        }}
        onSignOut={handleLogout}
        isSigningOut={isLoggingOut}
        isExtending={isExtending}
      />
    </div>
    </AdminFeedbackProvider>
  );
}

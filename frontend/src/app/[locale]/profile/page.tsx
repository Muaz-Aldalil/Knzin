'use client';

import React, { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname, useRouter } from '@/i18n/routing';
import { useTheme } from '@/components/providers/ThemeProvider';
import { useAuth } from '@/hooks/useAuth';
import { useLearnerTickets } from '@/hooks/useLearnerTickets';
import { useAdminAccess } from '@/hooks/admin/useAdminAccess';
import { usePwa } from '@/components/pwa/PwaProvider';
import {
  User as UserIcon,
  Ticket,
  BookOpen,
  Users,
  Trophy,
  Shield,
  Sun,
  Moon,
  Globe,
  LogOut,
  LogIn,
  Loader2,
  Copy,
  Check,
  ChevronRight,
  ChevronLeft,
  Smartphone,
} from 'lucide-react';

export default function ProfilePage() {
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const pathname = usePathname();
  const router = useRouter();
  const tNav = useTranslations('nav');
  const tCommon = useTranslations('common');
  const tPwa = useTranslations('pwa');

  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const { isStandalone, triggerInstall } = usePwa();

  const { user, token, logout, isLoading } = useAuth();
  const { totalTickets } = useLearnerTickets();
  const { isAdmin } = useAdminAccess(token);

  const [copiedCode, setCopiedCode] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const displayName = user?.displayName ?? user?.display_name ?? null;
  const learnerCode =
    (user as unknown as { learner_code?: string; learnerCode?: string } | null)?.learner_code ??
    (user as unknown as { learner_code?: string; learnerCode?: string } | null)?.learnerCode ??
    null;

  const toggleLanguage = () => {
    const nextLocale = locale === 'ar' ? 'en' : 'ar';
    router.replace(pathname, { locale: nextLocale });
  };

  const handleCopyCode = () => {
    if (!learnerCode || typeof navigator === 'undefined') return;
    void navigator.clipboard.writeText(learnerCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      window.location.href = `/${locale}/auth/login?logged_out=1`;
    }
  };

  const ChevronIcon = isRtl ? ChevronLeft : ChevronRight;

  return (
    <main
      dir={isRtl ? 'rtl' : 'ltr'}
      className="min-h-[calc(100dvh-4rem)] bg-background text-content-primary py-8 sm:py-12 px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Page Header */}
        <div className="space-y-1.5">
          <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-primary">
            {isRtl ? 'الحساب الشخصي والإعدادات' : 'Personal Account & Settings'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-content-primary tracking-tight">
            {isRtl ? 'حسابي في كَنزين' : 'My KNZiN Profile'}
          </h1>
          <p className="text-xs sm:text-sm text-content-secondary">
            {isRtl
              ? 'إدارة بيانات حسابك، تذاكر السحب النشطة، دوراتك المهنية، وإعدادات المظهر واللغة.'
              : 'Manage your account profile, active draw tickets, vocational courses, and preferences.'}
          </p>
        </div>

        {/* Identity Card */}
        <section className="rounded-2xl bg-surface border border-border-subtle p-5 sm:p-6 shadow-xs">
          {isLoading ? (
            <div className="flex items-center gap-3 py-4 text-content-muted text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              <span>{tCommon('loading')}</span>
            </div>
          ) : user ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-14 h-14 rounded-2xl bg-surface-secondary border border-border-subtle flex items-center justify-center text-xl font-black text-content-primary shrink-0">
                  {(displayName || user.email).charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base sm:text-lg font-bold text-content-primary truncate">
                      {displayName || user.email.split('@')[0]}
                    </h2>
                    <span className="inline-flex items-center bg-transparent border-0 p-0 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      {isAdmin
                        ? isRtl
                          ? '• مشرف النظام'
                          : '• Administrator'
                        : isRtl
                          ? '• متدرب معتمد'
                          : '• Verified Learner'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-content-secondary truncate">
                    <bdi dir="ltr">{user.email}</bdi>
                  </p>
                  {learnerCode && (
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[11px] text-content-muted">
                        {isRtl ? 'رمز الإحالة:' : 'Referral Code:'}
                      </span>
                      <bdi
                        dir="ltr"
                        className="tabular-nums text-xs font-bold text-content-primary bg-surface-secondary px-2 py-0.5 rounded border border-border-subtle"
                      >
                        {learnerCode}
                      </bdi>
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                      >
                        {copiedCode ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                            <span>{isRtl ? 'تم النسخ' : 'Copied'}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>{isRtl ? 'نسخ' : 'Copy'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Active Tickets Counter Box */}
              <Link
                href="/tickets"
                className="flex items-center justify-between sm:justify-center gap-3 px-4 py-3 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle transition-colors shrink-0"
              >
                <div className="flex items-center gap-2.5">
                  <Ticket className="w-5 h-5 text-accent shrink-0" />
                  <div className="text-start">
                    <div className="text-lg font-black text-content-primary tabular-nums leading-none">
                      <bdi dir="ltr">{totalTickets}</bdi>
                    </div>
                    <div className="text-[11px] text-content-muted mt-0.5">
                      {isRtl ? 'تذاكر سحب نشطة' : 'Active Draw Tickets'}
                    </div>
                  </div>
                </div>
                <ChevronIcon className="w-4 h-4 text-content-muted sm:hidden" />
              </Link>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-surface-secondary border border-border-subtle flex items-center justify-center text-content-muted shrink-0">
                  <UserIcon className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-content-primary">
                    {isRtl ? 'تصفح كزائر' : 'Browsing as Guest'}
                  </h2>
                  <p className="text-xs text-content-secondary">
                    {isRtl
                      ? 'سجّل الدخول لحفظ دوراتك التدريبية، متابعة تذاكر السحب، وتفعيل رابط شركاء الـ 40%.'
                      : 'Sign in to access your courses, track your draw tickets, and activate 40% partner commissions.'}
                  </p>
                </div>
              </div>
              <Link
                href="/auth/login"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors shrink-0"
              >
                <LogIn className="w-4 h-4" />
                <span>{isRtl ? 'تسجيل الدخول / حساب جديد' : 'Sign In / Register'}</span>
              </Link>
            </div>
          )}
        </section>

        {/* Quick Navigation Grid */}
        <section className="space-y-3">
          <h2 className="text-xs font-bold text-content-muted px-1">
            {isRtl ? 'الوصول السريع للمنصة' : 'Quick Platform Access'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              href="/dashboard"
              className="flex items-center justify-between p-4 rounded-xl bg-surface hover:bg-surface-secondary border border-border-subtle transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-surface-secondary border border-border-subtle flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5 text-primary" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-content-primary group-hover:text-primary transition-colors truncate">
                    {isRtl ? 'لوحة تدريبي ودوراتي' : 'My Learning Hub'}
                  </div>
                  <div className="text-xs text-content-muted truncate">
                    {isRtl ? 'متابعة الدروس وملفات التدريب' : 'Resume courses & PDF workbooks'}
                  </div>
                </div>
              </div>
              <ChevronIcon className="w-4 h-4 text-content-muted shrink-0" />
            </Link>

            <Link
              href="/tickets"
              className="flex items-center justify-between p-4 rounded-xl bg-surface hover:bg-surface-secondary border border-border-subtle transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-surface-secondary border border-border-subtle flex items-center justify-center shrink-0">
                  <Ticket className="w-5 h-5 text-accent" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-content-primary group-hover:text-primary transition-colors truncate">
                    {isRtl ? 'دفتر تذاكر السحب' : 'My Draw Tickets Ledger'}
                  </div>
                  <div className="text-xs text-content-muted truncate">
                    {isRtl ? 'استعراض أرقام التذاكر الموثقة' : 'View verified #KNZ ticket serials'}
                  </div>
                </div>
              </div>
              <ChevronIcon className="w-4 h-4 text-content-muted shrink-0" />
            </Link>

            <Link
              href="/affiliate"
              className="flex items-center justify-between p-4 rounded-xl bg-surface hover:bg-surface-secondary border border-border-subtle transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-surface-secondary border border-border-subtle flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5 text-emerald-500" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-content-primary group-hover:text-primary transition-colors truncate">
                    {isRtl ? 'شركاء الـ 40% (بوابة المسوّقين)' : '40% Partners & Affiliate Portal'}
                  </div>
                  <div className="text-xs text-content-muted truncate">
                    {isRtl
                      ? 'رابط الإحالة وسحب الأرباح الفورية (40%)'
                      : 'Referral link & 40% instant commission payouts'}
                  </div>
                </div>
              </div>
              <ChevronIcon className="w-4 h-4 text-content-muted shrink-0" />
            </Link>

            <Link
              href="/raffle"
              className="flex items-center justify-between p-4 rounded-xl bg-surface hover:bg-surface-secondary border border-border-subtle transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-surface-secondary border border-border-subtle flex items-center justify-center shrink-0">
                  <Trophy className="w-5 h-5 text-accent" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-content-primary group-hover:text-primary transition-colors truncate">
                    {isRtl ? 'ساحة السحوبات وآخر 10 فائزين' : 'Draws Arena & Last 10 Winners'}
                  </div>
                  <div className="text-xs text-content-muted truncate">
                    {isRtl
                      ? 'السحوبات الثلاثة المباشرة وسجل الفائزين'
                      : 'Live 3-track draws & verified winners'}
                  </div>
                </div>
              </div>
              <ChevronIcon className="w-4 h-4 text-content-muted shrink-0" />
            </Link>

            {isAdmin && (
              <Link
                href="/admin"
                className="sm:col-span-2 flex items-center justify-between p-4 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-surface border border-border-subtle flex items-center justify-center shrink-0">
                    <Shield className="w-5 h-5 text-brand-gold" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-content-primary group-hover:text-primary transition-colors truncate">
                      {isRtl ? 'لوحة التحكم الإدارية والمالية' : 'Admin & Financial Command Center'}
                    </div>
                    <div className="text-xs text-content-muted truncate">
                      {isRtl
                        ? 'إدارة السحوبات، الأرباح، المسوقين، والدورات'
                        : 'Manage draws, financial analytics, affiliates & courses'}
                    </div>
                  </div>
                </div>
                <ChevronIcon className="w-4 h-4 text-content-muted shrink-0" />
              </Link>
            )}
          </div>
        </section>

        {/* Standalone PWA Install Card (Visible when not in standalone mode) */}
        {!isStandalone && (
          <section className="rounded-2xl bg-surface border border-border-subtle p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-surface-secondary border border-border-subtle flex items-center justify-center shrink-0 text-primary">
                <Smartphone className="w-5 h-5" />
              </div>
              <div className="space-y-1 min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-content-primary">
                  {tPwa('installTitle')}
                </h2>
                <p className="text-xs text-content-secondary leading-relaxed">
                  {tPwa('installSubtitle')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void triggerInstall()}
              data-testid="profile-install-pwa-btn"
              className="min-h-11 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-extrabold transition-colors shrink-0 cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <Smartphone className="w-4 h-4" />
              <span>{tPwa('installCta')}</span>
            </button>
          </section>
        )}

        {/* Preferences (Theme & Language) + Logout */}
        <section className="rounded-2xl bg-surface border border-border-subtle space-y-1 p-1.5 overflow-hidden">
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-between px-5 py-4 hover:bg-surface-secondary/70 transition-colors cursor-pointer text-start"
          >
            <div className="flex items-center gap-3">
              {isDark ? (
                <Sun className="w-5 h-5 text-accent" />
              ) : (
                <Moon className="w-5 h-5 text-blue-500" />
              )}
              <div>
                <div className="text-sm font-bold text-content-primary">{tNav('theme')}</div>
                <div className="text-xs text-content-muted">
                  {isRtl ? 'التبديل بين الوضع الفاتح والداكن' : 'Switch between light and dark mode'}
                </div>
              </div>
            </div>
            <span className="text-xs font-semibold text-content-secondary bg-surface-secondary px-3 py-1 rounded-lg border border-border-subtle">
              {isDark ? tNav('themeDark') : tNav('themeLight')}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleLanguage}
            className="w-full flex items-center justify-between px-5 py-4 hover:bg-surface-secondary/70 transition-colors cursor-pointer text-start"
          >
            <div className="flex items-center gap-3">
              <Globe className="w-5 h-5 text-primary" />
              <div>
                <div className="text-sm font-bold text-content-primary">{tNav('language')}</div>
                <div className="text-xs text-content-muted">
                  {isRtl ? 'تغيير لغة واجهة المنصة' : 'Switch interface language'}
                </div>
              </div>
            </div>
            <span className="text-xs font-semibold text-content-secondary bg-surface-secondary px-3 py-1 rounded-lg border border-border-subtle">
              {locale === 'ar' ? 'English' : 'العربية'}
            </span>
          </button>

          {user && (
            <button
              type="button"
              disabled={isLoggingOut}
              onClick={handleLogout}
              className="w-full flex items-center justify-between px-5 py-4 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors cursor-pointer text-start disabled:opacity-60"
            >
              <div className="flex items-center gap-3">
                {isLoggingOut ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <LogOut className="w-5 h-5" />
                )}
                <span className="text-sm font-bold">
                  {isLoggingOut ? tNav('loggingOut') : tNav('logout')}
                </span>
              </div>
              <ChevronIcon className="w-4 h-4 opacity-70" />
            </button>
          )}
        </section>
      </div>
    </main>
  );
}

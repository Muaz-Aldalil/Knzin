'use client';

import React, { useState, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname, useRouter, saveScrollForLocaleSwitch } from '@/i18n/routing';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from '@/components/ui/drawer';
import {
  Loader2,
  Check,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  HairlineSettingsIcon as Settings,
  HairlineSunIcon as Sun,
  HairlineMoonIcon as Moon,
  HairlineGlobeIcon as Globe,
  HairlineBellIcon as Bell,
  HairlineShieldIcon as ShieldCheck,
  HairlineLogOutIcon as LogOut,
  HairlineLogInIcon as LogIn,
} from '@/components/ui/hairline-icons';
import { useTheme } from '@/components/providers/ThemeProvider';
import { useAuth } from '@/hooks/useAuth';
import { updateUserSettings } from '@/lib/api/profile';
import {
  fetchNotificationPreferences,
  updateNotificationPreferences,
  normalizeNotificationPreferences,
} from '@/lib/api/notifications';
import { NotificationPreferences } from '@/types/notification';

interface MobileSettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => Promise<void> | void;
  isLoggingOut?: boolean;
}

export function MobileSettingsDrawer({
  isOpen,
  onClose,
  onLogout,
  isLoggingOut = false,
}: MobileSettingsDrawerProps) {
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const router = useRouter();
  const pathname = usePathname();
  const tNav = useTranslations('nav');
  const queryClient = useQueryClient();
  const ChevronIcon = isRtl ? ChevronLeft : ChevronRight;

  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const { user, token, updateUser } = useAuth();

  const [userEdits, setUserEdits] = useState<Partial<NotificationPreferences>>({});
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  const { data: notifPrefsData, isLoading: isLoadingNotifPrefs } = useQuery({
    queryKey: ['notifications', 'preferences'],
    queryFn: fetchNotificationPreferences,
    enabled: Boolean(isOpen && token),
  });

  const persistedPrefs = normalizeNotificationPreferences(notifPrefsData);
  const formState: NotificationPreferences = {
    ...persistedPrefs,
    ...userEdits,
  };

  useEffect(() => {
    if (!isOpen) {
      setUserEdits({});
    }
  }, [isOpen]);

  const updateNotifMutation = useMutation({
    mutationFn: (updated: Partial<NotificationPreferences>) =>
      updateNotificationPreferences(updated),
    onSuccess: async (savedPrefs) => {
      await queryClient.cancelQueries({ queryKey: ['notifications', 'preferences'] });
      queryClient.setQueryData(['notifications', 'preferences'], savedPrefs);
      setUserEdits({});
      toast.success(
        isRtl
          ? 'تم حفظ تفضيلات الإشعارات بنجاح.'
          : 'Notification preferences saved.'
      );
    },
    onError: () => {
      toast.error(
        isRtl
          ? 'تعذّر حفظ تفضيلات الإشعارات. يرجى المحاولة مرة أخرى.'
          : 'Failed to save notification preferences. Please try again.'
      );
    },
  });

  const handleToggleTheme = async () => {
    const nextTheme = isDark ? 'light' : 'dark';
    toggleTheme();
    if (token && user) {
      try {
        setIsSavingSettings(true);
        const res = await updateUserSettings({ preferred_theme: nextTheme });
        if (res?.user) {
          updateUser(res.user);
        }
      } catch {
        // Local theme already applied; ignore background sync network error
      } finally {
        setIsSavingSettings(false);
      }
    }
  };

  const handleToggleLanguage = async () => {
    const nextLocale = locale === 'ar' ? 'en' : 'ar';
    if (token && user) {
      try {
        setIsSavingSettings(true);
        const res = await updateUserSettings({ preferred_locale: nextLocale });
        if (res?.user) {
          updateUser(res.user);
        }
      } catch {
        // Proceed with locale switch even if offline
      } finally {
        setIsSavingSettings(false);
      }
    }
    saveScrollForLocaleSwitch();
    onClose();
    router.replace(pathname, { locale: nextLocale, scroll: false });
  };

  const handleToggleNotifPref = (key: keyof NotificationPreferences) => {
    const nextValue = !formState[key];
    const nextPayload: Partial<NotificationPreferences> = {
      course_announcements:
        key === 'course_announcements' ? Boolean(nextValue) : formState.course_announcements,
      prize_draw_promotions:
        key === 'prize_draw_promotions' ? Boolean(nextValue) : formState.prize_draw_promotions,
      admin_broadcasts:
        key === 'admin_broadcasts' ? Boolean(nextValue) : formState.admin_broadcasts,
    };
    setUserEdits((prev) => ({
      ...prev,
      [key]: nextValue,
    }));
    updateNotifMutation.mutate(nextPayload);
  };

  return (
    <Drawer open={isOpen} onOpenChange={(open) => (!open ? onClose() : null)}>
      <DrawerContent
        dir={isRtl ? 'rtl' : 'ltr'}
        data-testid="mobile-settings-drawer"
        className="p-0 flex flex-col justify-between bg-surface border-border-subtle text-content-primary"
      >
        {/* Header */}
        <div className="px-5 pt-4 pb-3 border-b border-border-subtle flex items-center justify-between gap-3">
          <DrawerHeader className="p-0 text-start">
            <div className="flex items-center gap-2">
              <Settings className="w-5 h-5 text-primary shrink-0" />
              <DrawerTitle className="text-base font-extrabold text-content-primary">
                {isRtl ? 'إعدادات التطبيق والحساب' : 'App & Account Settings'}
              </DrawerTitle>
            </div>
            <DrawerDescription className="text-xs text-content-muted mt-0.5">
              {isRtl
                ? 'تخصيص المظهر واللغة وإشعارات المنصة'
                : 'Customize appearance, language, and notification preferences'}
            </DrawerDescription>
          </DrawerHeader>
          {(isSavingSettings || updateNotifMutation.isPending) && (
            <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
          )}
        </div>

        {/* Scrollable Body */}
        <div className="p-4 space-y-5 overflow-y-auto max-h-[75dvh]">
          {/* Section 1: Appearance & Language */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-content-secondary px-1">
              {isRtl ? 'المظهر واللغة' : 'Appearance & Language'}
            </div>

            <div className="rounded-2xl bg-surface-secondary/50 border border-border-subtle p-1.5 space-y-1">
              {/* Theme Toggle */}
              <button
                type="button"
                onClick={() => void handleToggleTheme()}
                data-testid="settings-drawer-theme-btn"
                className="w-full min-h-12 flex items-center justify-between px-3.5 py-3 hover:bg-surface-secondary rounded-xl transition-colors cursor-pointer text-start"
              >
                <div className="flex items-center gap-3">
                  {isDark ? (
                    <Sun className="w-5 h-5 text-accent shrink-0" />
                  ) : (
                    <Moon className="w-5 h-5 text-blue-500 shrink-0" />
                  )}
                  <div>
                    <div className="text-sm font-bold text-content-primary">{tNav('theme')}</div>
                    <div className="text-xs text-content-muted">
                      {isRtl ? 'التبديل بين الوضع الفاتح والداكن' : 'Switch between light and dark mode'}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-content-secondary bg-surface px-3 py-1 rounded-lg border border-border-subtle shrink-0">
                  {isDark ? tNav('themeDark') : tNav('themeLight')}
                </span>
              </button>

              {/* Language Toggle */}
              <button
                type="button"
                onClick={() => void handleToggleLanguage()}
                data-testid="settings-drawer-language-btn"
                className="w-full min-h-12 flex items-center justify-between px-3.5 py-3 hover:bg-surface-secondary rounded-xl transition-colors cursor-pointer text-start"
              >
                <div className="flex items-center gap-3">
                  <Globe className="w-5 h-5 text-primary shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-content-primary">{tNav('language')}</div>
                    <div className="text-xs text-content-muted">
                      {isRtl ? 'تغيير لغة واجهة المنصة' : 'Switch interface language'}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-content-secondary bg-surface px-3 py-1 rounded-lg border border-border-subtle shrink-0">
                  {locale === 'ar' ? 'English' : 'العربية'}
                </span>
              </button>
            </div>
          </div>

          {/* Section 2: Notification & Marketing Preferences (DB-backed) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-content-secondary">
                {isRtl ? 'تفضيلات الإشعارات والتسويق' : 'Notification & Marketing Preferences'}
              </span>
              {Boolean(token && !isLoadingNotifPrefs && !updateNotifMutation.isPending) && (
                <span className="inline-flex items-center gap-1 bg-transparent border-0 p-0 text-[11px] font-semibold text-emerald-500">
                  <Check className="w-3 h-3" />
                  <span>{isRtl ? 'محفوظ تلقائياً' : 'Auto-saved'}</span>
                </span>
              )}
            </div>

            {!token ? (
              <div className="p-4 rounded-2xl bg-surface-secondary/50 border border-border-subtle flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Bell className="w-5 h-5 text-primary shrink-0" />
                  <p className="text-xs text-content-secondary leading-relaxed">
                    {isRtl
                      ? 'سجّل الدخول لتخصيص تفضيلات إشعارات الدورات والسحوبات.'
                      : 'Sign in to customize your course and draw notification preferences.'}
                  </p>
                </div>
                <Link
                  href="/auth/login"
                  onClick={onClose}
                  className="px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors shrink-0 inline-flex items-center gap-1.5"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'دخول' : 'Sign In'}</span>
                </Link>
              </div>
            ) : isLoadingNotifPrefs ? (
              <div className="py-6 flex items-center justify-center gap-2 text-xs text-content-muted">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                <span>{isRtl ? 'جارٍ تحميل التفضيلات...' : 'Loading preferences...'}</span>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="p-3 rounded-xl bg-surface-secondary text-content-secondary flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <div className="text-[11px] leading-relaxed">
                    <span className="font-bold text-content-primary">
                      {isRtl ? 'الإشعارات الإلزامية نشطة دائماً: ' : 'Mandatory Notices Active: '}
                    </span>
                    <span>
                      {isRtl
                        ? 'تأكيدات الشراء وأرقام التذاكر وإشعارات الفوز تصلك دائماً.'
                        : 'Order receipts, ticket grants, and winner alerts are always delivered.'}
                    </span>
                  </div>
                </div>

                {/* Toggle 1: Course Announcements */}
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-border-subtle bg-surface-secondary/40">
                  <div className="min-w-0">
                    <h4 className="font-bold text-content-primary text-xs">
                      {isRtl ? 'إعلانات الدورات التعليمية' : 'New Course Announcements'}
                    </h4>
                    <p className="text-[11px] text-content-muted truncate">
                      {isRtl
                        ? 'تنبيهات عند إطلاق دورات ومسارات مهنية جديدة'
                        : 'Alerts when new vocational courses launch'}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="settings-pref-toggle-course_announcements"
                    onClick={() => handleToggleNotifPref('course_announcements')}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      formState.course_announcements ? 'bg-primary' : 'bg-surface-secondary'
                    }`}
                    role="switch"
                    aria-checked={formState.course_announcements}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                        formState.course_announcements
                          ? isRtl
                            ? '-translate-x-4'
                            : 'translate-x-4'
                          : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Toggle 2: Prize & Draw Promotions */}
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-border-subtle bg-surface-secondary/40">
                  <div className="min-w-0">
                    <h4 className="font-bold text-content-primary text-xs">
                      {isRtl ? 'عروض الجوائز والسحوبات' : 'Prize & Draw Announcements'}
                    </h4>
                    <p className="text-[11px] text-content-muted truncate">
                      {isRtl
                        ? 'تنبيهات الجوائز الكبرى ومواعيد السحوبات المباشرة'
                        : 'Alerts for marquee prizes and live draws'}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="settings-pref-toggle-prize_draw_promotions"
                    onClick={() => handleToggleNotifPref('prize_draw_promotions')}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      formState.prize_draw_promotions ? 'bg-primary' : 'bg-surface-secondary'
                    }`}
                    role="switch"
                    aria-checked={formState.prize_draw_promotions}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                        formState.prize_draw_promotions
                          ? isRtl
                            ? '-translate-x-4'
                            : 'translate-x-4'
                          : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Toggle 3: Admin Broadcasts */}
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-border-subtle bg-surface-secondary/40">
                  <div className="min-w-0">
                    <h4 className="font-bold text-content-primary text-xs">
                      {isRtl ? 'تحديثات المنصة العامة' : 'General Platform Broadcasts'}
                    </h4>
                    <p className="text-[11px] text-content-muted truncate">
                      {isRtl
                        ? 'الرسائل الترويجية والتحديثات الصادرة من الإدارة'
                        : 'Platform-wide announcements and updates'}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="settings-pref-toggle-admin_broadcasts"
                    onClick={() => handleToggleNotifPref('admin_broadcasts')}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      formState.admin_broadcasts ? 'bg-primary' : 'bg-surface-secondary'
                    }`}
                    role="switch"
                    aria-checked={formState.admin_broadcasts}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                        formState.admin_broadcasts
                          ? isRtl
                            ? '-translate-x-4'
                            : 'translate-x-4'
                          : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Section 3: Account Sign Out (Authenticated Users) */}
          {user && (
            <div className="pt-2 border-t border-border-subtle">
              <button
                type="button"
                disabled={isLoggingOut}
                onClick={() => void onLogout()}
                data-testid="settings-drawer-logout-btn"
                className="w-full min-h-12 flex items-center justify-between px-4 py-3 rounded-2xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-red-600 dark:text-red-400 transition-colors cursor-pointer text-start disabled:opacity-60"
              >
                <div className="flex items-center gap-3">
                  {isLoggingOut ? (
                    <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                  ) : (
                    <LogOut className="w-5 h-5 shrink-0" />
                  )}
                  <span className="text-sm font-bold">
                    {isLoggingOut ? tNav('loggingOut') : tNav('logout')}
                  </span>
                </div>
                <ChevronIcon className="w-4 h-4 opacity-70 shrink-0" />
              </button>
            </div>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}

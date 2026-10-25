'use client';

import React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from '@/components/ui/drawer';
import {
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  HairlineBellIcon as Bell,
  HairlineSettingsIcon as Settings,
  HairlineTicketIcon as Ticket,
  HairlineUsersIcon as Users,
} from '@/components/ui/hairline-icons';

interface MobileMoreDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  isAuthenticated: boolean;
  unreadCount: number;
  totalTickets: number;
  onOpenNotifications: () => void;
  onOpenSettings: () => void;
  onOpenTickets: () => void;
}

export function MobileMoreDrawer({
  isOpen,
  onClose,
  isAuthenticated,
  unreadCount,
  totalTickets,
  onOpenNotifications,
  onOpenSettings,
  onOpenTickets,
}: MobileMoreDrawerProps) {
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const tCommon = useTranslations('common');
  const tNav = useTranslations('nav');
  const ChevronIcon = isRtl ? ChevronLeft : ChevronRight;

  return (
    <Drawer open={isOpen} onOpenChange={(open) => (!open ? onClose() : null)}>
      <DrawerContent
        dir={isRtl ? 'rtl' : 'ltr'}
        data-testid="mobile-more-drawer"
        className="p-0 flex flex-col justify-between bg-surface border-border-subtle text-content-primary"
      >
        <div className="px-5 pt-4 pb-3 border-b border-border-subtle">
          <DrawerHeader className="p-0 text-start">
            <DrawerTitle className="text-base font-extrabold text-content-primary">
              {isRtl ? 'المزيد من الخيارات' : 'More Options'}
            </DrawerTitle>
            <DrawerDescription className="text-xs text-content-muted mt-0.5">
              {isRtl
                ? 'الوصول السريع للإشعارات، الإعدادات، تذاكر السحب، وبوابة شركاء الـ 40%'
                : 'Quick access to notifications, settings, draw tickets & 40% partners'}
            </DrawerDescription>
          </DrawerHeader>
        </div>

        <div className="p-4 space-y-2.5 overflow-y-auto max-h-[70dvh]">
          {/* 1. Notifications */}
          <button
            type="button"
            data-testid="mobile-more-item-notifications"
            onClick={() => {
              onClose();
              onOpenNotifications();
            }}
            className="w-full min-h-14 p-3.5 rounded-2xl bg-surface-secondary/70 hover:bg-surface-secondary border border-border-subtle flex items-center justify-between gap-3 text-start transition-colors cursor-pointer group touch-manipulation"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-surface border border-border-subtle flex items-center justify-center shrink-0 text-primary">
                <Bell className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-content-primary group-hover:text-primary transition-colors truncate">
                    {isRtl ? 'الإشعارات' : 'Notifications'}
                  </span>
                  {Boolean(isAuthenticated && unreadCount > 0) && (
                    <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-extrabold text-primary tabular-nums">
                      <bdi dir="ltr">({unreadCount > 99 ? '99+' : unreadCount})</bdi>
                    </span>
                  )}
                </div>
                <p className="text-xs text-content-muted truncate mt-0.5">
                  {isRtl
                    ? 'تنبيهات دوراتك وتذاكرك ونتائج السحوبات'
                    : 'Your course, ticket & draw alerts'}
                </p>
              </div>
            </div>
            <ChevronIcon className="w-4 h-4 text-content-muted group-hover:text-primary transition-colors shrink-0" />
          </button>

          {/* 2. Settings */}
          <button
            type="button"
            data-testid="mobile-more-item-settings"
            onClick={() => {
              onClose();
              onOpenSettings();
            }}
            className="w-full min-h-14 p-3.5 rounded-2xl bg-surface-secondary/70 hover:bg-surface-secondary border border-border-subtle flex items-center justify-between gap-3 text-start transition-colors cursor-pointer group touch-manipulation"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-surface border border-border-subtle flex items-center justify-center shrink-0 text-content-primary">
                <Settings className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-content-primary group-hover:text-primary transition-colors truncate">
                  {isRtl ? 'الإعدادات' : 'Settings'}
                </div>
                <p className="text-xs text-content-muted truncate mt-0.5">
                  {isRtl
                    ? 'المظهر، اللغة، تفضيلات الإشعارات، وتسجيل الخروج'
                    : 'Theme, language, notification preferences & sign out'}
                </p>
              </div>
            </div>
            <ChevronIcon className="w-4 h-4 text-content-muted group-hover:text-primary transition-colors shrink-0" />
          </button>

          {/* 3. Tickets */}
          <button
            type="button"
            data-testid="mobile-more-item-tickets"
            onClick={() => {
              onClose();
              onOpenTickets();
            }}
            className="w-full min-h-14 p-3.5 rounded-2xl bg-surface-secondary/70 hover:bg-surface-secondary border border-border-subtle flex items-center justify-between gap-3 text-start transition-colors cursor-pointer group touch-manipulation"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-surface border border-border-subtle flex items-center justify-center shrink-0 text-accent">
                <Ticket className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-content-primary group-hover:text-primary transition-colors truncate">
                    {tCommon('tickets')}
                  </span>
                  <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-extrabold text-accent tabular-nums">
                    <bdi dir="ltr">({totalTickets})</bdi>
                  </span>
                </div>
                <p className="text-xs text-content-muted truncate mt-0.5">
                  {isRtl
                    ? 'استعرض أرقام تذاكرك والسحوبات النشطة'
                    : 'View your ticket serials & active draws'}
                </p>
              </div>
            </div>
            <ChevronIcon className="w-4 h-4 text-content-muted group-hover:text-primary transition-colors shrink-0" />
          </button>

          {/* 4. 40% Partner */}
          <Link
            href="/affiliate"
            data-testid="mobile-more-item-affiliate"
            onClick={onClose}
            className="w-full min-h-14 p-3.5 rounded-2xl bg-surface-secondary/70 hover:bg-surface-secondary border border-border-subtle flex items-center justify-between gap-3 text-start transition-colors group touch-manipulation"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-surface border border-border-subtle flex items-center justify-center shrink-0 text-emerald-500">
                <Users className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-content-primary group-hover:text-primary transition-colors truncate">
                  {tNav('referral')}
                </div>
                <p className="text-xs text-content-muted truncate mt-0.5">
                  {isRtl
                    ? 'بوابة الشركاء ورابط الإحالة والمحفظة'
                    : 'Partner portal, referral link & wallet'}
                </p>
              </div>
            </div>
            <ChevronIcon className="w-4 h-4 text-content-muted group-hover:text-primary transition-colors shrink-0" />
          </Link>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

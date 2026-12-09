'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/routing';
import {
  ChevronLeft,
  ChevronRight,
  X,
  Mail,
  HelpCircle,
} from 'lucide-react';
import {
  HairlineBellIcon as Bell,
  HairlineSettingsIcon as Settings,
  HairlineTicketIcon as Ticket,
  HairlineUsersIcon as Users,
} from '@/components/ui/hairline-icons';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import {
  isBarePlaceholderSocialUrl,
  resolveSocialLinks,
  resolveSupportEmail,
} from '@/lib/social-links';
import { useFeatureFlags } from '@/components/layout/FeatureFlagsProvider';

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

interface MoreOptionItem {
  id: 'notifications' | 'settings' | 'tickets' | 'affiliate';
  testId: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColorClass: string;
  badgeText?: string | number | null;
  badgeColorClass?: string;
  href?: '/affiliate';
  onSelect?: () => void;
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
  const pathname = usePathname();
  const tCommon = useTranslations('common');
  const tNav = useTranslations('nav');
  const ChevronIcon = isRtl ? ChevronLeft : ChevronRight;

  const { data: cmsData } = useSiteWideCms();
  const siteShell = cmsData?.sections?.site_shell;

  // Presentation-level visibility switchboard (hidden-by-default; strict === true).
  const featureFlags = useFeatureFlags();

  const [mounted, setMounted] = useState(false);
  const { shouldRender, dataState } = useAnimatedPresence(isOpen, 340);
  const [isEntered, setIsEntered] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Smooth two-phase enter & exit transition lifecycle matching NotificationDrawer
  useEffect(() => {
    if (isOpen) {
      let raf1 = 0;
      let raf2 = 0;
      raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setIsEntered(true);
        });
      });
      return () => {
        window.cancelAnimationFrame(raf1);
        window.cancelAnimationFrame(raf2);
      };
    } else {
      setIsEntered(false);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!shouldRender || !mounted) return null;

  const offscreenTranslateClass = isRtl ? '-translate-x-full' : 'translate-x-full';

  const supportEmail = resolveSupportEmail(siteShell);
  const socialLinks = resolveSocialLinks(siteShell).filter(
    (link) => !isBarePlaceholderSocialUrl(link.href)
  );

  const topOptions: MoreOptionItem[] = [
    {
      id: 'notifications',
      testId: 'mobile-more-item-notifications',
      title: isRtl ? 'الإشعارات' : 'Notifications',
      subtitle: isRtl
        ? 'تنبيهات دوراتك وتذاكرك ونتائج السحوبات'
        : 'Your course, ticket & draw alerts',
      icon: Bell,
      iconColorClass: 'text-primary',
      badgeText:
        isAuthenticated && unreadCount > 0
          ? unreadCount > 9
            ? '9+'
            : unreadCount
          : null,
      badgeColorClass: 'text-primary',
      onSelect: () => {
        onClose();
        onOpenNotifications();
      },
    },
    {
      id: 'settings',
      testId: 'mobile-more-item-settings',
      title: isRtl ? 'الإعدادات' : 'Settings',
      subtitle: isRtl
        ? 'المظهر، اللغة، تفضيلات الإشعارات، وتسجيل الخروج'
        : 'Theme, language, notification preferences & sign out',
      icon: Settings,
      iconColorClass: 'text-content-primary',
      onSelect: () => {
        onClose();
        onOpenSettings();
      },
    },
    // Tickets item: hidden while the tickets ledger is deactivated
    ...(featureFlags.tickets
      ? [
          {
            id: 'tickets' as const,
            testId: 'mobile-more-item-tickets',
            title: tCommon('tickets'),
            subtitle: isRtl
              ? 'استعرض أرقام تذاكرك والسحوبات النشطة'
              : 'View your ticket serials & active draws',
            icon: Ticket,
            iconColorClass: 'text-accent',
            badgeText: totalTickets,
            badgeColorClass: 'text-accent',
            onSelect: () => {
              onClose();
              onOpenTickets();
            },
          },
        ]
      : []),
    // 40% Partners item: hidden while referral is deactivated
    ...(featureFlags.referral
      ? [
          {
            id: 'affiliate' as const,
            testId: 'mobile-more-item-affiliate',
            title: tNav('referral'),
            subtitle: isRtl
              ? 'بوابة الشركاء ورابط الإحالة والمحفظة'
              : 'Partner portal, referral link & wallet',
            icon: Users,
            iconColorClass: 'text-emerald-500',
            href: '/affiliate' as const,
          },
        ]
      : []),
  ];

  const handleFaqClick = () => {
    onClose();
    if (pathname === '/' && typeof document !== 'undefined') {
      window.setTimeout(() => {
        const faqEl = document.getElementById('faq');
        if (faqEl && typeof faqEl.scrollIntoView === 'function') {
          faqEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 120);
    }
  };

  const cardClassName =
    'w-full min-h-14 p-3.5 rounded-2xl bg-surface-secondary/70 hover:bg-surface-secondary border border-border-subtle flex items-center justify-between gap-3 text-start transition-colors cursor-pointer group touch-manipulation';

  const renderOptionInner = (item: MoreOptionItem) => {
    const OptionIcon = item.icon;
    return (
      <>
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl bg-surface border border-border-subtle flex items-center justify-center shrink-0 ${item.iconColorClass}`}
          >
            <OptionIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-content-primary group-hover:text-primary transition-colors truncate">
                {item.title}
              </span>
              {item.badgeText !== undefined && item.badgeText !== null && (
                <span
                  className={`inline-flex items-center bg-transparent border-0 p-0 text-xs font-extrabold tabular-nums ${
                    item.badgeColorClass || 'text-primary'
                  }`}
                >
                  <bdi dir="ltr">({item.badgeText})</bdi>
                </span>
              )}
            </div>
            <p className="text-xs text-content-muted truncate mt-0.5">{item.subtitle}</p>
          </div>
        </div>
        <ChevronIcon className="w-4 h-4 text-content-muted group-hover:text-primary transition-colors shrink-0" />
      </>
    );
  };

  const drawerContent = (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      data-slot="drawer-overlay"
      data-state={dataState}
      className={`fixed inset-0 z-[100] flex justify-end bg-black/60 backdrop-blur-xs transition-opacity duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
        isEntered ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        data-slot="drawer-content"
        data-state={dataState}
        data-testid="mobile-more-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={isRtl ? 'المزيد من الخيارات' : 'More Options'}
        className={`fixed inset-y-0 end-0 w-full max-w-md bg-surface text-content-primary h-dvh max-h-dvh shadow-2xl border-s border-border-subtle flex flex-col justify-between overflow-hidden transform-gpu will-change-transform transition-transform duration-350 ease-[cubic-bezier(0.32,0.72,0,1)] ${
          isEntered ? 'translate-x-0' : offscreenTranslateClass
        }`}
      >
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-border-subtle bg-surface shrink-0">
          <div className="text-start min-w-0">
            <h3 className="text-base font-extrabold text-content-primary">
              {isRtl ? 'المزيد من الخيارات' : 'More Options'}
            </h3>
            <p className="text-xs text-content-muted mt-0.5 leading-relaxed">
              {isRtl
                ? 'الوصول السريع للإشعارات، الإعدادات، تذاكر السحب، وبوابة شركاء الـ 40%'
                : 'Quick access to notifications, settings, draw tickets & 40% partners'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            data-testid="mobile-more-close-btn"
            aria-label={isRtl ? 'إغلاق' : 'Close'}
            className="p-2 rounded-xl text-content-muted hover:text-content-primary hover:bg-surface-secondary transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content Container: Top 4 Options + Bottom Social, Support Email & FAQ */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain flex flex-col justify-between p-4 gap-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          {/* TOP SECTION: Notifications, Settings, Tickets, and 40% Partners */}
          <div className="space-y-2.5" data-testid="mobile-more-top-options">
            {topOptions.map((item) =>
              item.href ? (
                <Link
                  key={item.id}
                  href={item.href}
                  prefetch={false}
                  data-testid={item.testId}
                  onClick={onClose}
                  className={cardClassName}
                >
                  {renderOptionInner(item)}
                </Link>
              ) : (
                <button
                  key={item.id}
                  type="button"
                  data-testid={item.testId}
                  onClick={item.onSelect}
                  className={cardClassName}
                >
                  {renderOptionInner(item)}
                </button>
              )
            )}
          </div>

          {/* BOTTOM SECTION: Social Media Row -> Support Email -> FAQ Link */}
          <div className="pt-4 border-t border-border-subtle space-y-3" data-testid="mobile-more-help-social-section">
            {/* 1. Row with enabled Social Media Links (hidden cleanly if all platforms are disabled) */}
            {socialLinks.length > 0 && (
              <div
                data-testid="mobile-more-social-row"
                className={`flex items-center ${
                  socialLinks.length >= 5 ? 'justify-between gap-2' : 'justify-center gap-3'
                } px-1`}
              >
                {socialLinks.map((social) => {
                  const SocialIcon = social.icon;
                  return (
                    <a
                      key={social.id}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.label}
                      title={social.label}
                      data-testid={`mobile-more-social-${social.id}`}
                      className="w-11 h-11 rounded-xl bg-surface-secondary/70 hover:bg-surface-secondary border border-border-subtle flex items-center justify-center text-content-secondary hover:text-primary transition-colors touch-manipulation"
                    >
                      <SocialIcon className="w-4 h-4" />
                    </a>
                  );
                })}
              </div>
            )}

            {/* 2. Support Email (Directly under Social Media Row) */}
            <a
              href={`mailto:${supportEmail}`}
              data-testid="mobile-more-support-email"
              className="w-full min-h-12 px-3.5 py-3 rounded-xl bg-surface-secondary/60 hover:bg-surface-secondary border border-border-subtle flex items-center justify-between gap-3 text-start transition-colors group touch-manipulation"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Mail className="w-4 h-4 text-primary shrink-0" />
                <span className="text-xs font-bold text-content-primary group-hover:text-primary transition-colors truncate">
                  {isRtl ? 'الدعم الفني عبر البريد' : 'Email Support'}
                </span>
              </div>
              <bdi
                dir="ltr"
                className="text-xs font-mono font-semibold text-content-secondary group-hover:text-primary transition-colors truncate"
              >
                {supportEmail}
              </bdi>
            </a>

            {/* 3. FAQ Link (Directly under Support Email) */}
            <Link
              href="/#faq"
              onClick={handleFaqClick}
              data-testid="mobile-more-faq-link"
              className="w-full min-h-12 px-3.5 py-3 rounded-xl bg-surface-secondary/60 hover:bg-surface-secondary border border-border-subtle flex items-center justify-between gap-3 text-start transition-colors group touch-manipulation"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <HelpCircle className="w-4 h-4 text-primary shrink-0" />
                <span className="text-xs font-bold text-content-primary group-hover:text-primary transition-colors truncate">
                  {isRtl ? 'الأسئلة الشائعة (FAQ)' : 'Frequently Asked Questions (FAQ)'}
                </span>
              </div>
              <ChevronIcon className="w-4 h-4 text-content-muted group-hover:text-primary transition-colors shrink-0" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(drawerContent, document.body);
}

'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import {
  X,
  CheckCheck,
  Settings,
  BellOff,
  Loader2,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  GraduationCap,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useNotifications } from '@/hooks/useNotifications';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';
import { NotificationItem } from './NotificationItem';
import { NotificationPreferencesModal } from './NotificationPreferencesModal';
import { useFeatureFlags } from '@/components/layout/FeatureFlagsProvider';
import type { NotificationScope } from '@/types/notification';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  isAdmin?: boolean;
  defaultScope?: 'learner' | 'admin';
}

export function NotificationDrawer({
  isOpen,
  onClose,
  isAdmin = false,
  defaultScope = 'learner',
}: NotificationDrawerProps) {
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const { token } = useAuth();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [activeScope, setActiveScope] = useState<NotificationScope>(
    isAdmin && defaultScope === 'admin' ? 'admin' : 'learner'
  );
  const [isPrefsOpen, setIsPrefsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { shouldRender, dataState } = useAnimatedPresence(isOpen, 340);
  const [isEntered, setIsEntered] = useState(false);
  const [hasAdminUnread, setHasAdminUnread] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Smooth two-phase enter & exit transition lifecycle (wait for portal mount before entering)
  useEffect(() => {
    if (isOpen && mounted) {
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
    } else if (!isOpen) {
      setIsEntered(false);
    }
  }, [isOpen, mounted]);

  useEffect(() => {
    if (isAdmin && defaultScope === 'admin') {
      setActiveScope('admin');
    }
  }, [isAdmin, defaultScope]);

  const effectiveIsAdmin = Boolean(isAdmin || hasAdminUnread);
  const currentScope: NotificationScope = effectiveIsAdmin ? activeScope : 'all';

  const {
    notifications,
    unreadCount,
    learnerUnreadCount,
    adminUnreadCount,
    isLoading,
    markAsRead,
    markAllAsRead,
    isMarkingAllRead,
  } = useNotifications(1, 15, filter, true, isOpen, currentScope);

  // Presentation-level visibility switchboard: prize-draw promo items hide
  // while the draws section is deactivated (backend keeps dispatching).
  const featureFlags = useFeatureFlags();
  const visibleNotifications = featureFlags.draws_section
    ? notifications
    : notifications.filter((n) => n.category !== 'prize_draw_promotions');

  useEffect(() => {
    if (adminUnreadCount > 0 && !hasAdminUnread) {
      setHasAdminUnread(true);
    }
  }, [adminUnreadCount, hasAdminUnread]);

  // Auto-switch tab based on unread counts and current surface when opening drawer
  useEffect(() => {
    if (!isOpen || !effectiveIsAdmin) return;
    if (defaultScope === 'learner' && learnerUnreadCount > 0) {
      setActiveScope('learner');
    } else if (adminUnreadCount > 0 && learnerUnreadCount === 0) {
      setActiveScope('admin');
    }
  }, [isOpen, effectiveIsAdmin, defaultScope, adminUnreadCount, learnerUnreadCount]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !isPrefsOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isPrefsOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!shouldRender || !mounted) return null;

  const showUnreadBadge = Boolean(token && unreadCount > 0);
  const activeTabUnread = effectiveIsAdmin
    ? activeScope === 'admin'
      ? adminUnreadCount
      : learnerUnreadCount
    : unreadCount;

  const offscreenTranslateClass = isRtl ? '-translate-x-full' : 'translate-x-full';

  const drawerContent = (
    <>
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
          className={`fixed inset-y-0 end-0 w-full max-w-md bg-background h-dvh max-h-dvh shadow-2xl border-s border-border flex flex-col overflow-hidden transform-gpu will-change-transform transition-transform duration-350 ease-[cubic-bezier(0.32,0.72,0,1)] ${
            isEntered ? 'translate-x-0' : offscreenTranslateClass
          }`}
        >
          {/* Drawer Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-card/50 shrink-0">
            <div className="flex items-center gap-2.5">
              <h3 className="text-base font-bold text-foreground">
                {isRtl ? 'مركز الإشعارات' : 'Notifications'}
              </h3>
              {showUnreadBadge && (
                <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-primary/15 text-primary">
                  <bdi>{unreadCount}</bdi>
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setIsPrefsOpen(true)}
                title={isRtl ? 'إعدادات الإشعارات' : 'Notification Preferences'}
                className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label={isRtl ? 'إغلاق' : 'Close'}
                className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Dual-Persona Segmented Tabs (Strictly visible to Administrators) */}
          {effectiveIsAdmin && (
            <div className="px-4 pt-3 pb-2 bg-muted/30 border-b border-border shrink-0">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-muted/70 border border-border/60">
                <button
                  type="button"
                  onClick={() => setActiveScope('learner')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    activeScope === 'learner'
                      ? 'bg-background text-foreground shadow-xs ring-1 ring-border'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{isRtl ? 'نشاطي كمتعلم' : 'My Activity'}</span>
                  {learnerUnreadCount > 0 && (
                    <span className="px-1.5 py-0.2 text-[10px] font-extrabold rounded-full bg-primary/15 text-primary">
                      <bdi>{learnerUnreadCount}</bdi>
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveScope('admin')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    activeScope === 'admin'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{isRtl ? 'الإدارة والمبيعات' : 'Admin & Sales'}</span>
                  {adminUnreadCount > 0 && (
                    <span
                      className={`px-1.5 py-0.2 text-[10px] font-extrabold rounded-full ${
                        activeScope === 'admin'
                          ? 'bg-white/20 text-white'
                          : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      <bdi>{adminUnreadCount}</bdi>
                    </span>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Filter & Mark All Read Bar */}
          <div className="flex items-center justify-between px-5 py-2.5 border-b border-border bg-muted/20 shrink-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  filter === 'all'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted'
                }`}
              >
                {isRtl ? 'الكل' : 'All'}
              </button>
              <button
                type="button"
                onClick={() => setFilter('unread')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  filter === 'unread'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted'
                }`}
              >
                {isRtl ? 'غير المقروءة' : 'Unread'}
              </button>
            </div>

            {activeTabUnread > 0 && (
              <button
                type="button"
                onClick={() => markAllAsRead(currentScope)}
                disabled={isMarkingAllRead}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline cursor-pointer disabled:opacity-50"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>{isRtl ? 'تحديد الكل كمقروء' : 'Mark all as read'}</span>
              </button>
            )}
          </div>

          {/* Notification Feed */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain divide-y divide-border">
            {!token ? (
              <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center text-muted-foreground mb-3">
                  <BellOff className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-foreground">
                  {isRtl ? 'سجّل الدخول لتلقي الإشعارات' : 'Sign in to get notified'}
                </p>
                <p className="mt-1 text-xs text-muted-foreground max-w-xs">
                  {isRtl
                    ? 'سجّل دخولك لمتابعة تذاكرك، طلباتك، ونتائج السحوبات المباشرة.'
                    : 'Sign in to track your tickets, orders, and live draw results.'}
                </p>
                <Link
                  href="/auth/login"
                  onClick={onClose}
                  className="mt-4 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition-opacity"
                >
                  {isRtl ? 'تسجيل الدخول' : 'Sign In'}
                </Link>
              </div>
            ) : isLoading ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-3">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
                <span className="text-xs">
                  {isRtl ? 'جاري تحميل الإشعارات...' : 'Loading notifications...'}
                </span>
              </div>
            ) : visibleNotifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center text-muted-foreground mb-3">
                  <BellOff className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-foreground">
                  {filter === 'unread'
                    ? isRtl
                      ? 'لا توجد إشعارات غير مقروءة'
                      : 'No unread notifications'
                    : effectiveIsAdmin && activeScope === 'admin'
                      ? isRtl
                        ? 'لا توجد إشعارات مبيعات أو إدارة حالياً'
                        : 'No admin or sales notifications yet'
                      : isRtl
                        ? 'صندوق الإشعارات فارغ حالياً'
                        : 'Your notification inbox is empty'}
                </p>
                <p className="mt-1 text-xs text-muted-foreground max-w-xs">
                  {effectiveIsAdmin && activeScope === 'admin'
                    ? isRtl
                      ? 'ستظهر هنا إشعارات مبيعات الدورات وطلبات سحب المسوقين فور حدوثها.'
                      : 'Course sales and affiliate payout requests will appear here in real time.'
                    : isRtl
                      ? 'سنقوم بإعلامك هنا فور صدور تذاكرك، طلباتك، أو السحوبات المباشرة.'
                      : 'We will notify you here about your orders, tickets, and live draws.'}
                </p>
              </div>
            ) : (
              visibleNotifications.map((item) => (
                <NotificationItem
                  key={item.id}
                  notification={item}
                  onMarkAsRead={markAsRead}
                  onCloseDrawer={onClose}
                />
              ))
            )}
          </div>

          {/* Drawer Footer */}
          <div className="p-3.5 border-t border-border bg-card/50 shrink-0">
            <Link
              href="/notifications"
              onClick={onClose}
              className="w-full py-2.5 px-4 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <span>{isRtl ? 'عرض سجل الإشعارات الكامل' : 'View Full Notification History'}</span>
              {isRtl ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
            </Link>
          </div>
        </div>
      </div>

      <NotificationPreferencesModal
        isOpen={isPrefsOpen}
        onClose={() => setIsPrefsOpen(false)}
      />
    </>
  );

  return createPortal(drawerContent, document.body);
}

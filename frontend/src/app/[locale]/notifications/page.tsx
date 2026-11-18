'use client';

import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { useRouter } from '@/i18n/routing';
import {
  Bell,
  BellOff,
  CheckCheck,
  Settings,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  GraduationCap,
  ShieldCheck,
} from 'lucide-react';
import { useNotifications } from '@/hooks/useNotifications';
import { useAuth } from '@/hooks/useAuth';
import { useAdminAccess } from '@/hooks/admin/useAdminAccess';
import { NotificationItem } from '@/components/notifications/NotificationItem';
import { NotificationPreferencesModal } from '@/components/notifications/NotificationPreferencesModal';
import { useFeatureFlags } from '@/components/layout/FeatureFlagsProvider';
import type { NotificationScope } from '@/types/notification';

export default function NotificationsPage() {
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const router = useRouter();
  const { user, token } = useAuth();
  const { isAdmin: hasAdminAccess } = useAdminAccess(token);
  const isAdmin = Boolean(user?.is_admin || user?.isAdmin || hasAdminAccess);

  const handleGoBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/');
    }
  };

  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [activeScope, setActiveScope] = useState<NotificationScope>('learner');
  const [isPrefsOpen, setIsPrefsOpen] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const hl = params.get('highlight');
    const sc = params.get('scope');
    if (hl) setHighlightedId(hl);
    if (sc === 'admin' && isAdmin) setActiveScope('admin');
  }, [isAdmin]);

  const currentScope: NotificationScope = isAdmin ? activeScope : 'all';

  const {
    notifications,
    meta,
    unreadCount,
    learnerUnreadCount,
    adminUnreadCount,
    isLoading,
    markAsRead,
    markAllAsRead,
    isMarkingAllRead,
  } = useNotifications(page, 15, filter, true, true, currentScope);

  // Presentation-level visibility switchboard: prize-draw promo items hide
  // while the draws section is deactivated (backend keeps dispatching).
  const featureFlags = useFeatureFlags();
  const visibleNotifications = featureFlags.draws_section
    ? notifications
    : notifications.filter((n) => n.category !== 'prize_draw_promotions');

  // If Admin opens /notifications and only has unread admin sales/ops alerts, auto-select Admin tab
  useEffect(() => {
    if (isAdmin && adminUnreadCount > 0 && learnerUnreadCount === 0 && !highlightedId) {
      setActiveScope('admin');
    }
  }, [isAdmin, adminUnreadCount, learnerUnreadCount, highlightedId]);

  const activeTabUnread = isAdmin
    ? activeScope === 'admin'
      ? adminUnreadCount
      : learnerUnreadCount
    : unreadCount;

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="max-w-3xl mx-auto py-8 px-4">
      {/* Top Back Navigation Button */}
      <div className="mb-5">
        <button
          type="button"
          data-testid="notifications-back-button"
          onClick={handleGoBack}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          {isRtl ? (
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{isRtl ? 'العودة إلى الصفحة السابقة' : 'Back to Previous Page'}</span>
        </button>
      </div>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-foreground">
                {isRtl ? 'مركز الإشعارات' : 'Notification Center'}
              </h1>
              {unreadCount > 0 && (
                <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-primary text-primary-foreground">
                  <bdi>{unreadCount}</bdi>
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isRtl
                ? 'تابع تنبيهات طلباتك، التذاكر، السحوبات المباشرة، وتحديثات الدورات.'
                : 'Track your order alerts, tickets, live draws, and course updates.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeTabUnread > 0 && (
            <button
              type="button"
              onClick={() => markAllAsRead(currentScope)}
              disabled={isMarkingAllRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-primary/10 text-primary hover:bg-primary/20 transition-colors cursor-pointer disabled:opacity-50"
            >
              <CheckCheck className="w-4 h-4" />
              <span>{isRtl ? 'تحديد الكل كمقروء' : 'Mark all as read'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsPrefsOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-border bg-card hover:bg-muted text-foreground transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            <span>{isRtl ? 'الإعدادات' : 'Preferences'}</span>
          </button>
        </div>
      </div>

      {/* Dual-Persona Segmented Tabs (Strictly visible to Administrators) */}
      {isAdmin && (
        <div className="mb-4 p-1.5 rounded-2xl bg-muted/60 border border-border grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveScope('learner');
              setPage(1);
            }}
            className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeScope === 'learner'
                ? 'bg-background text-foreground shadow-xs ring-1 ring-border'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <GraduationCap className="w-4 h-4 shrink-0" />
            <span>{isRtl ? 'نشاطي كمتعلم' : 'My Activity'}</span>
            {learnerUnreadCount > 0 && (
              <span className="px-2 py-0.5 text-[11px] font-extrabold rounded-full bg-primary/15 text-primary">
                <bdi>{learnerUnreadCount}</bdi>
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveScope('admin');
              setPage(1);
            }}
            className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeScope === 'admin'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{isRtl ? 'الإدارة والمبيعات' : 'Admin & Sales'}</span>
            {adminUnreadCount > 0 && (
              <span
                className={`px-2 py-0.5 text-[11px] font-extrabold rounded-full ${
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
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 mb-4">
        <button
          type="button"
          onClick={() => {
            setFilter('all');
            setPage(1);
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
            filter === 'all'
              ? 'bg-primary text-primary-foreground shadow-xs'
              : 'bg-card border border-border text-muted-foreground hover:text-foreground'
          }`}
        >
          {isRtl ? 'جميع الإشعارات' : 'All Notifications'}
        </button>
        <button
          type="button"
          onClick={() => {
            setFilter('unread');
            setPage(1);
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
            filter === 'unread'
              ? 'bg-primary text-primary-foreground shadow-xs'
              : 'bg-card border border-border text-muted-foreground hover:text-foreground'
          }`}
        >
          {isRtl ? 'غير المقروءة فقط' : 'Unread Only'}
        </button>
      </div>

      {/* Main List Card */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-3">
            <Loader2 className="w-7 h-7 animate-spin text-primary" />
            <span className="text-xs">
              {isRtl ? 'جاري تحميل الإشعارات...' : 'Loading notifications...'}
            </span>
          </div>
        ) : visibleNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center text-muted-foreground mb-4">
              <BellOff className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-foreground">
              {filter === 'unread'
                ? isRtl
                  ? 'لا توجد إشعارات غير مقروءة'
                  : 'No unread notifications'
                : isAdmin && activeScope === 'admin'
                  ? isRtl
                    ? 'لا توجد إشعارات مبيعات أو إدارة حالياً'
                    : 'No admin or sales notifications yet'
                  : isRtl
                    ? 'لا توجد إشعارات حتى الآن'
                    : 'No notifications yet'}
            </h3>
            <p className="mt-1 text-xs text-muted-foreground max-w-sm">
              {isAdmin && activeScope === 'admin'
                ? isRtl
                  ? 'ستظهر هنا إشعارات مبيعات الدورات وطلبات سحب المسوقين فور حدوثها.'
                  : 'Course sales and affiliate payout requests will appear here in real time.'
                : isRtl
                  ? 'عندما تشتري دورة، تحصل على تذاكر سحب، أو يتم تحديث محتوى دورة، ستظهر إشعاراتك هنا.'
                  : 'When you purchase a course, earn draw tickets, or course content updates, your alerts will appear here.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {visibleNotifications.map((item) => (
              <div
                key={item.id}
                className={
                  highlightedId === item.id ? 'ring-2 ring-inset ring-primary bg-primary/5' : ''
                }
              >
                <NotificationItem
                  notification={item}
                  onMarkAsRead={markAsRead}
                  defaultExpanded={highlightedId === item.id}
                />
              </div>
            ))}
          </div>
        )}

        {/* Pagination Controls */}
        {meta && meta.last_page > 1 && (
          <div className="flex items-center justify-between px-5 py-3.5 border-t border-border bg-muted/20">
            <span className="text-xs text-muted-foreground">
              {isRtl
                ? `صفحة ${meta.current_page} من ${meta.last_page}`
                : `Page ${meta.current_page} of ${meta.last_page}`}
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-2 rounded-lg border border-border bg-card hover:bg-muted disabled:opacity-40 cursor-pointer"
                aria-label={isRtl ? 'الصفحة السابقة' : 'Previous Page'}
              >
                {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </button>
              <button
                type="button"
                disabled={page >= meta.last_page}
                onClick={() => setPage((p) => Math.min(meta.last_page, p + 1))}
                className="p-2 rounded-lg border border-border bg-card hover:bg-muted disabled:opacity-40 cursor-pointer"
                aria-label={isRtl ? 'الصفحة التالية' : 'Next Page'}
              >
                {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}
      </div>

      <NotificationPreferencesModal
        isOpen={isPrefsOpen}
        onClose={() => setIsPrefsOpen(false)}
      />
    </div>
  );
}

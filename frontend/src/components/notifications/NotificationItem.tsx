'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { useRouter, usePathname } from '@/i18n/routing';
import { useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Gift,
  Megaphone,
  RefreshCw,
  CheckCircle2,
  ExternalLink,
  TrendingUp,
  ShieldAlert,
  Ticket,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { sanitizeCtaUrl } from '@/lib/safe-url';
import type { NotificationItem as NotificationItemType } from '@/types/notification';

interface NotificationItemProps {
  notification: NotificationItemType;
  onMarkAsRead: (id: string) => void;
  onCloseDrawer?: () => void;
  defaultExpanded?: boolean;
}

/**
 * Reusable destination resolver shared by NotificationItem, NotificationDrawer,
 * NotificationsPage, and the real-time top slide-down notification toast banner.
 */
export function resolveNotificationDestination(notification: NotificationItemType): string | null {
  const rawUrl = notification.action_url;
  if (!rawUrl) return null;

  const meta = (notification.metadata || {}) as Record<string, unknown>;

  // 1. Admin Course Sale -> append ?from=admin_sales so /orders/[id] renders Admin Sale Verification Receipt
  if (notification.category === 'admin_sales' && rawUrl.startsWith('/orders/')) {
    const sep = rawUrl.includes('?') ? '&' : '?';
    return `${rawUrl}${sep}from=admin_sales`;
  }

  // 2. Draw Alerts & New Prize Promotions -> deep-link to specific draw card & Moving Belt on /draws
  if (
    (notification.entity_type === 'draw' || notification.category === 'prize_draw_promotions') &&
    rawUrl === '/draws'
  ) {
    const params = new URLSearchParams();
    const drawId = (meta.draw_id as string) || notification.entity_id || '';
    const tier = (meta.tier as string) || '';
    const shouldAutoSpin =
      meta.autospin === true ||
      meta.alert_window === 'imminent_60s' ||
      meta.alert_window === 'live_spin' ||
      typeof meta.active_ticket_count === 'number';
    if (drawId) params.set('draw', drawId);
    if (tier) params.set('tier', tier);
    if (shouldAutoSpin) params.set('autospin', '1');
    const qs = params.toString();
    const hash = shouldAutoSpin ? '#admin-moving-belt-studio' : '';
    return qs ? `/draws?${qs}${hash}` : `/draws${hash}`;
  }

  // 3. Winner KYC Notification -> pass winning ticket serial & prize context to /account/kyc
  if (notification.entity_type === 'winner' && rawUrl === '/account/kyc') {
    const params = new URLSearchParams();
    if (notification.entity_id) params.set('winner_id', notification.entity_id);
    if (typeof meta.winning_ticket_serial === 'string' && meta.winning_ticket_serial) {
      params.set('serial', meta.winning_ticket_serial);
    }
    if (typeof meta.draw_id === 'string' && meta.draw_id) {
      params.set('draw_id', meta.draw_id);
    }
    const qs = params.toString();
    return qs ? `/account/kyc?${qs}` : '/account/kyc';
  }

  // 3b. Admin Winner Claim Notification -> deep-link to specific claim in /admin/winner-claims
  if (notification.entity_type === 'winner_claim' && rawUrl.startsWith('/admin/winner-claims')) {
    if (rawUrl.includes('?claim=')) {
      return rawUrl;
    }
    if (notification.entity_id) {
      return `/admin/winner-claims?claim=${encodeURIComponent(notification.entity_id)}`;
    }
    return '/admin/winner-claims';
  }

  // 3c. Admin Affiliate Payout Request Notification -> route directly to /admin/payouts
  if (notification.entity_type === 'payout' && notification.category === 'admin_ops') {
    return '/admin/payouts';
  }

  // 3d. Promotional Cash Award -> route directly to /tickets#wallet
  if (notification.entity_type === 'promotional_award') {
    return '/tickets#wallet';
  }

  // 4. Admin Broadcast -> highlight the broadcast on /notifications
  if (notification.category === 'admin_broadcasts' && rawUrl === '/notifications') {
    return `/notifications?highlight=${encodeURIComponent(notification.id)}`;
  }

  return sanitizeCtaUrl(rawUrl, '/notifications');
}

export function getNotificationCategoryVisual(category: string) {
  switch (category) {
    case 'admin_sales':
      return {
        icon: <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
        bg: 'bg-emerald-500/15 ring-1 ring-emerald-500/30',
        badgeAr: 'مبيعات الإدارة',
        badgeEn: 'Admin Sale',
      };
    case 'admin_ops':
      return {
        icon: <ShieldAlert className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />,
        bg: 'bg-indigo-500/15 ring-1 ring-indigo-500/30',
        badgeAr: 'عمليات الإدارة',
        badgeEn: 'Admin Ops',
      };
    case 'course_announcements':
      return {
        icon: <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />,
        bg: 'bg-blue-500/10',
        badgeAr: 'دورة جديدة',
        badgeEn: 'New Course',
      };
    case 'course_updates':
      return {
        icon: <RefreshCw className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
        bg: 'bg-sky-500/10',
        badgeAr: 'تحديث دورة',
        badgeEn: 'Course Update',
      };
    case 'prize_draw_promotions':
      return {
        icon: <Gift className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
        bg: 'bg-amber-500/10',
        badgeAr: 'السحوبات والجوائز',
        badgeEn: 'Prize Draw',
      };
    case 'admin_broadcasts':
      return {
        icon: <Megaphone className="w-4 h-4 text-purple-600 dark:text-purple-400" />,
        bg: 'bg-purple-500/10',
        badgeAr: 'إعلان المنصة',
        badgeEn: 'Broadcast',
      };
    case 'transactional':
    default:
      return {
        icon: <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
        bg: 'bg-emerald-500/10',
        badgeAr: 'إشعار الحساب',
        badgeEn: 'Account Alert',
      };
  }
}

export function NotificationItem({
  notification,
  onMarkAsRead,
  onCloseDrawer,
  defaultExpanded = false,
}: NotificationItemProps) {
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const {
    id,
    category,
    title,
    body,
    action_type,
    action_url,
    metadata,
    is_read,
    created_at,
  } = notification;

  const meta = (metadata || {}) as Record<string, unknown>;
  const visual = getNotificationCategoryVisual(category);

  const handleRefreshCourse = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsRefreshing(true);

    try {
      if (!is_read) {
        onMarkAsRead(id);
      }

      const courseSlug = meta.slug as string | undefined;

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['courses'] }),
        queryClient.invalidateQueries({ queryKey: ['catalog'] }),
        queryClient.invalidateQueries({ queryKey: ['learner', 'courses'] }),
        ...(courseSlug
          ? [queryClient.invalidateQueries({ queryKey: ['course', courseSlug] })]
          : []),
      ]);

      toast.success(
        isRtl
          ? 'تم تحديث محتوى الدورة بنجاح!'
          : 'Course content refreshed successfully!'
      );

      if (action_url) {
        onCloseDrawer?.();
        router.push(action_url as any);
      }
    } finally {
      setTimeout(() => setIsRefreshing(false), 400);
    }
  };

  const handleCardClick = () => {
    if (!is_read) {
      onMarkAsRead(id);
    }

    if (action_type === 'refresh_course') {
      const courseSlug = meta.slug as string | undefined;
      void Promise.all([
        queryClient.invalidateQueries({ queryKey: ['courses'] }),
        queryClient.invalidateQueries({ queryKey: ['catalog'] }),
        queryClient.invalidateQueries({ queryKey: ['learner', 'courses'] }),
        ...(courseSlug
          ? [queryClient.invalidateQueries({ queryKey: ['course', courseSlug] })]
          : []),
      ]);
      if (action_url) {
        onCloseDrawer?.();
        router.push(action_url as any);
      }
      return;
    }

    // For broadcast announcements when already on /notifications, toggle full text expansion
    if (category === 'admin_broadcasts' && pathname === '/notifications' && !onCloseDrawer) {
      setIsExpanded((prev) => !prev);
      return;
    }

    const destination = resolveNotificationDestination(notification);
    if (action_type === 'navigate' && destination) {
      onCloseDrawer?.();
      router.push(destination as any);
    }
  };

  const formattedTime = (() => {
    try {
      const date = new Date(created_at);
      return new Intl.DateTimeFormat(isRtl ? 'ar-IQ' : 'en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(date);
    } catch {
      return '';
    }
  })();

  // Extract contextual chips (serial numbers, order numbers, amounts)
  const sampleSerials: string[] = Array.isArray(meta.sample_serials)
    ? (meta.sample_serials as string[]).slice(0, 3)
    : Array.isArray(meta.serials)
      ? (meta.serials as string[]).slice(0, 3)
      : typeof meta.winning_ticket_serial === 'string' && meta.winning_ticket_serial
        ? [meta.winning_ticket_serial]
        : [];

  const orderNumberChip =
    typeof meta.order_number === 'string' && meta.order_number ? meta.order_number : null;

  const usdAmountChip =
    typeof meta.total_amount_cents === 'number'
      ? `$${(meta.total_amount_cents / 100).toFixed(2)} USD`
      : typeof meta.commission_usd === 'string'
        ? meta.commission_usd
        : typeof meta.amount_usd === 'string'
          ? `$${meta.amount_usd} USD`
          : typeof meta.valuation_usd === 'string' && meta.valuation_usd
            ? `${meta.valuation_usd} USD`
            : null;

  // Dynamic CTA label based on notification type
  const actionCtaLabel = (() => {
    if (category === 'admin_sales') {
      return isRtl ? 'عرض إيصال البيع والطلب' : 'View Sale & Order Receipt';
    }
    if (notification.entity_type === 'winner_claim') {
      return isRtl ? 'مراجعة طلب الفائز والرد عليه' : 'Review Winner Claim & Respond';
    }
    if (notification.entity_type === 'winner_claim_response') {
      return isRtl ? 'عرض رد الإدارة وحالة الجائزة' : 'View Admin Response & Prize Status';
    }
    if (category === 'admin_ops') {
      if (notification.entity_type === 'course') {
        return isRtl ? 'مراجعة الدورة في الإدارة' : 'Review Course in Admin';
      }
      return isRtl ? 'مراجعة الطلب في الإدارة' : 'Review in Admin Portal';
    }
    if (notification.entity_type === 'winner') {
      return isRtl ? 'إكمال توثيق الفائز (KYC)' : 'Complete Winner KYC';
    }
    if (notification.entity_type === 'promotional_award' || action_url === '/tickets#wallet') {
      return isRtl ? 'عرض المحفظة والجائزة النقدية' : 'View Wallet & Cash Prize';
    }
    if (notification.entity_type === 'draw' || category === 'prize_draw_promotions') {
      return isRtl ? 'فتح ساحة السحب والتفاصيل' : 'Open Draw Arena & Details';
    }
    if (action_url === '/tickets') {
      return isRtl ? 'عرض تذاكر السحب' : 'View My Tickets';
    }
    if (action_url?.includes('/learn')) {
      return isRtl ? 'متابعة الدراسة الآن' : 'Resume Learning Now';
    }
    if (action_url?.startsWith('/courses/')) {
      return isRtl ? 'استعراض الدورة' : 'View Course';
    }
    if (action_url === '/affiliate') {
      return isRtl ? 'فتح بوابة الشركاء والأرباح' : 'Open Partner Earnings';
    }
    if (category === 'admin_broadcasts') {
      if (pathname === '/notifications' && !onCloseDrawer) {
        return isExpanded
          ? isRtl
            ? 'طي الرسالة'
            : 'Collapse Message'
          : isRtl
            ? 'قراءة الإعلان كاملاً'
            : 'Read Full Announcement';
      }
      return isRtl ? 'قراءة الإعلان كاملاً' : 'Read Full Announcement';
    }
    return isRtl ? 'عرض التفاصيل' : 'View Details';
  })();

  return (
    <div
      onClick={handleCardClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleCardClick();
        }
      }}
      className={`group relative flex items-start gap-3.5 p-4 border-b border-border transition-colors cursor-pointer text-start ${
        is_read
          ? 'bg-background hover:bg-muted/40 opacity-85'
          : 'bg-primary/[0.04] dark:bg-primary/[0.08] hover:bg-primary/[0.08]'
      }`}
    >
      {/* Unread Accent Indicator Dot */}
      {!is_read && (
        <span
          aria-label={isRtl ? 'غير مقروء' : 'Unread'}
          className={`mt-2 w-2.5 h-2.5 rounded-full bg-primary shrink-0 shadow-xs shadow-primary/50`}
        />
      )}

      {/* Category Icon */}
      <div
        className={`mt-0.5 w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${visual.bg}`}
      >
        {visual.icon}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <h4
            className={`text-sm leading-snug ${
              is_read ? 'font-medium text-foreground/90' : 'font-bold text-foreground'
            } ${isExpanded ? '' : 'line-clamp-2'}`}
          >
            <bdi>{title}</bdi>
          </h4>
          {formattedTime && (
            <span className="text-[11px] text-muted-foreground whitespace-nowrap shrink-0">
              <bdi>{formattedTime}</bdi>
            </span>
          )}
        </div>

        <p
          className={`mt-1 text-xs text-muted-foreground leading-relaxed ${
            isExpanded ? 'whitespace-pre-line' : 'line-clamp-2'
          }`}
        >
          <bdi>{body}</bdi>
        </p>

        {/* Contextual Metadata Chips (Order #, USD Amount, Ticket Serials) */}
        {(orderNumberChip || usdAmountChip || sampleSerials.length > 0) && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {orderNumberChip && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-muted text-[10px] font-mono font-bold text-foreground/80">
                <bdi dir="ltr">#{orderNumberChip}</bdi>
              </span>
            )}
            {usdAmountChip && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-500/10 text-[10px] font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
                <bdi dir="ltr">{usdAmountChip}</bdi>
              </span>
            )}
            {sampleSerials.map((serial) => (
              <span
                key={serial}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 text-[10px] font-mono font-bold text-amber-600 dark:text-amber-400"
              >
                <Ticket className="w-2.5 h-2.5 shrink-0" />
                <bdi dir="ltr">{serial}</bdi>
              </span>
            ))}
          </div>
        )}

        {/* Action Button Row */}
        <div className="mt-2.5 flex items-center gap-2">
          {action_type === 'refresh_course' ? (
            <button
              type="button"
              onClick={handleRefreshCourse}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-primary/10 text-primary hover:bg-primary/20 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>{isRtl ? 'تحديث المحتوى وعرض الدورة' : 'Refresh & View Course'}</span>
            </button>
          ) : action_type === 'navigate' && action_url ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary group-hover:underline">
              <span>{actionCtaLabel}</span>
              {category === 'admin_broadcasts' && pathname === '/notifications' && !onCloseDrawer ? (
                isExpanded ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )
              ) : (
                <ExternalLink className="w-3 h-3 rtl:-scale-x-100" />
              )}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { useRouter } from '@/i18n/routing';
import { toast } from 'sonner';
import {
  fetchNotifications,
  fetchUnreadCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  fetchNotificationPreferences,
  updateNotificationPreferences,
} from '@/lib/api/notifications';
import {
  getNotificationCategoryVisual,
  resolveNotificationDestination,
} from '@/components/notifications/NotificationItem';
import type {
  NotificationItem,
  NotificationPreferences,
  NotificationScope,
  PaginatedNotificationsResponse,
  UnreadCountResponse,
} from '@/types/notification';

const TOASTED_STORAGE_KEY = 'knzin_toasted_notif_ids_v1';
const inMemoryToastedIds = new Set<string>();
let globalBaselineUnreadCount: number | null = null;
let isCheckingIncomingToast = false;

function hasBeenToasted(id: string): boolean {
  if (inMemoryToastedIds.has(id)) return true;
  if (typeof window === 'undefined') return false;
  try {
    const raw = sessionStorage.getItem(TOASTED_STORAGE_KEY);
    if (!raw) return false;
    const arr = JSON.parse(raw) as string[];
    return Array.isArray(arr) && arr.includes(id);
  } catch {
    return false;
  }
}

function markAsToasted(id: string): void {
  inMemoryToastedIds.add(id);
  if (typeof window === 'undefined') return;
  try {
    const raw = sessionStorage.getItem(TOASTED_STORAGE_KEY);
    const arr: string[] = raw ? JSON.parse(raw) : [];
    if (!arr.includes(id)) {
      const next = [id, ...arr].slice(0, 100);
      sessionStorage.setItem(TOASTED_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function extractNotificationArray(payload: unknown): NotificationItem[] {
  if (Array.isArray(payload)) {
    return payload as NotificationItem[];
  }
  const obj = payload as {
    data?: NotificationItem[] | { data?: NotificationItem[] };
  } | null;
  if (Array.isArray(obj?.data)) {
    return obj.data;
  }
  if (Array.isArray((obj?.data as { data?: NotificationItem[] })?.data)) {
    return (obj!.data as { data: NotificationItem[] }).data;
  }
  return [];
}

export function useNotifications(
  page = 1,
  perPage = 15,
  filter: 'all' | 'unread' = 'all',
  enabled = true,
  listEnabled = true,
  scope: NotificationScope = 'all'
) {
  const hasToken =
    typeof window !== 'undefined'
      ? !!localStorage.getItem('knzin_auth_token')
      : false;
  const canQuery = enabled && hasToken;

  const queryClient = useQueryClient();
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const router = useRouter();
  const prevUnreadRef = useRef<number | null>(null);

  const notificationsQuery = useQuery({
    queryKey: ['notifications', scope, page, perPage, filter],
    queryFn: () => fetchNotifications(page, perPage, filter, scope),
    enabled: canQuery && listEnabled,
    staleTime: 15 * 1000,
    refetchOnWindowFocus: false,
  });

  const unreadCountQuery = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: fetchUnreadCount,
    enabled: canQuery,
    staleTime: 15 * 1000,
    // Smart adaptive polling (20s while visible & online) for real-time bell + top-banner arrival
    refetchInterval: () => {
      if (!canQuery) return false;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return false;
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return false;
      }
      return 20 * 1000;
    },
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });

  // Online / Offline & Visibility Re-Sync Listener
  useEffect(() => {
    if (!canQuery || typeof window === 'undefined') return;

    const handleOnlineOrVisible = () => {
      if (document.visibilityState === 'visible' && navigator.onLine !== false) {
        void queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] });
        if (listEnabled) {
          void queryClient.invalidateQueries({ queryKey: ['notifications'] });
        }
      }
    };

    window.addEventListener('online', handleOnlineOrVisible);
    document.addEventListener('visibilitychange', handleOnlineOrVisible);
    return () => {
      window.removeEventListener('online', handleOnlineOrVisible);
      document.removeEventListener('visibilitychange', handleOnlineOrVisible);
    };
  }, [canQuery, listEnabled, queryClient]);

  const markReadMutation = useMutation({
    mutationFn: (id: string) => markNotificationAsRead(id),
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: ['notifications'] });

      const prevUnread = queryClient.getQueryData<UnreadCountResponse>([
        'notifications',
        'unread-count',
      ]);
      const previousList = queryClient.getQueryData<unknown>([
        'notifications',
        scope,
        page,
        perPage,
        filter,
      ]);

      const currentItems = extractNotificationArray(previousList);
      const targetItem = currentItems.find((i) => i.id === id);

      if (prevUnread && (!targetItem || !targetItem.is_read)) {
        const currentTotal =
          typeof prevUnread.unread_count === 'number'
            ? prevUnread.unread_count
            : prevUnread.data?.unread_count ?? 0;
        const currentLearner =
          typeof prevUnread.learner_unread_count === 'number'
            ? prevUnread.learner_unread_count
            : prevUnread.data?.learner_unread_count ?? currentTotal;
        const currentAdmin =
          typeof prevUnread.admin_unread_count === 'number'
            ? prevUnread.admin_unread_count
            : prevUnread.data?.admin_unread_count ?? 0;

        const isAdminCategory = targetItem
          ? ['admin_sales', 'admin_ops'].includes(targetItem.category)
          : scope === 'admin';

        const newTotal = Math.max(0, currentTotal - 1);
        const newLearner = !isAdminCategory
          ? Math.max(0, currentLearner - 1)
          : currentLearner;
        const newAdmin = isAdminCategory
          ? Math.max(0, currentAdmin - 1)
          : currentAdmin;

        queryClient.setQueryData<UnreadCountResponse>(
          ['notifications', 'unread-count'],
          {
            unread_count: newTotal,
            learner_unread_count: newLearner,
            admin_unread_count: newAdmin,
            data: {
              unread_count: newTotal,
              learner_unread_count: newLearner,
              admin_unread_count: newAdmin,
            },
          }
        );
      }

      if (previousList) {
        if (Array.isArray(previousList)) {
          queryClient.setQueryData(
            ['notifications', scope, page, perPage, filter],
            previousList.map((item: NotificationItem) =>
              item.id === id
                ? { ...item, is_read: true, read_at: new Date().toISOString() }
                : item
            )
          );
        } else if (Array.isArray((previousList as PaginatedNotificationsResponse)?.data)) {
          const typedPrev = previousList as PaginatedNotificationsResponse;
          queryClient.setQueryData<PaginatedNotificationsResponse>(
            ['notifications', scope, page, perPage, filter],
            {
              ...typedPrev,
              data: typedPrev.data.map((item: NotificationItem) =>
                item.id === id
                  ? { ...item, is_read: true, read_at: new Date().toISOString() }
                  : item
              ),
            }
          );
        }
      }

      return { previousList, prevUnread };
    },
    onError: (_err, _id, context) => {
      if (context?.prevUnread) {
        queryClient.setQueryData(['notifications', 'unread-count'], context.prevUnread);
      }
      if (context?.previousList) {
        queryClient.setQueryData(
          ['notifications', scope, page, perPage, filter],
          context.previousList
        );
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: (targetScope?: NotificationScope) =>
      markAllNotificationsAsRead(targetScope ?? scope),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const rawList = notificationsQuery.data as unknown as
    | NotificationItem[]
    | {
        data?: NotificationItem[] | { data?: NotificationItem[] };
        meta?: PaginatedNotificationsResponse['meta'];
      };

  // Support both unwrapped NotificationItem[] (returned directly by apiClient) and { data, meta } envelopes
  const notifications: NotificationItem[] = Array.isArray(rawList)
    ? rawList
    : Array.isArray(rawList?.data)
      ? rawList.data
      : Array.isArray((rawList?.data as { data?: NotificationItem[] })?.data)
        ? (rawList.data as { data: NotificationItem[] }).data
        : [];

  const meta = Array.isArray(rawList)
    ? undefined
    : rawList?.meta ??
      (rawList?.data as unknown as { meta?: PaginatedNotificationsResponse['meta'] })?.meta;

  const rawUnread = unreadCountQuery.data as unknown as {
    unread_count?: number;
    learner_unread_count?: number;
    admin_unread_count?: number;
    data?: {
      unread_count?: number;
      learner_unread_count?: number;
      admin_unread_count?: number;
    };
  };

  const unreadCount =
    typeof rawUnread?.unread_count === 'number'
      ? rawUnread.unread_count
      : typeof rawUnread?.data?.unread_count === 'number'
        ? rawUnread.data.unread_count
        : 0;

  const learnerUnreadCount =
    typeof rawUnread?.learner_unread_count === 'number'
      ? rawUnread.learner_unread_count
      : typeof rawUnread?.data?.learner_unread_count === 'number'
        ? rawUnread.data.learner_unread_count
        : unreadCount;

  const adminUnreadCount =
    typeof rawUnread?.admin_unread_count === 'number'
      ? rawUnread.admin_unread_count
      : typeof rawUnread?.data?.admin_unread_count === 'number'
        ? rawUnread.data.admin_unread_count
        : 0;

  // Phone-style Top Slide-Down Notification Toast when a new unread notification arrives while online
  useEffect(() => {
    if (!canQuery || unreadCountQuery.isLoading) return;

    if (globalBaselineUnreadCount === null) {
      globalBaselineUnreadCount = unreadCount;
      prevUnreadRef.current = unreadCount;
      return;
    }

    const previousCount = prevUnreadRef.current ?? globalBaselineUnreadCount;
    prevUnreadRef.current = unreadCount;

    if (unreadCount > previousCount && !isCheckingIncomingToast) {
      globalBaselineUnreadCount = unreadCount;
      isCheckingIncomingToast = true;

      void fetchNotifications(1, 3, 'unread', 'all')
        .then((res) => {
          const items = extractNotificationArray(res);

          // Invalidate cached notification lists so drawer & page immediately reflect the new item
          void queryClient.invalidateQueries({ queryKey: ['notifications'] });

          for (const item of items) {
            if (!item || item.is_read || hasBeenToasted(item.id)) {
              continue;
            }
            markAsToasted(item.id);

            const visual = getNotificationCategoryVisual(item.category);
            const destination = resolveNotificationDestination(item);

            toast.custom(
              (toastId) =>
                React.createElement(
                  'div',
                  {
                    dir: isRtl ? 'rtl' : 'ltr',
                    role: 'alert',
                    onClick: () => {
                      toast.dismiss(toastId);
                      markReadMutation.mutate(item.id);
                      if (destination) {
                        router.push(destination as any);
                      }
                    },
                    className:
                      'w-[92vw] max-w-md rounded-2xl bg-surface/95 backdrop-blur-xl border border-border shadow-2xl p-4 cursor-pointer transition-all hover:border-primary/40 flex items-start gap-3.5 text-start',
                  },
                  React.createElement(
                    'div',
                    {
                      className: `mt-0.5 w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${visual.bg}`,
                    },
                    visual.icon
                  ),
                  React.createElement(
                    'div',
                    { className: 'flex-1 min-w-0' },
                    React.createElement(
                      'div',
                      { className: 'flex items-center justify-between gap-2 mb-0.5' },
                      React.createElement(
                        'span',
                        { className: 'text-[10px] font-extrabold text-primary uppercase tracking-wider' },
                        isRtl ? visual.badgeAr : visual.badgeEn
                      ),
                      React.createElement(
                        'span',
                        { className: 'text-[10px] text-content-muted font-semibold' },
                        isRtl ? 'الآن' : 'Just now'
                      )
                    ),
                    React.createElement(
                      'h4',
                      { className: 'text-xs sm:text-sm font-extrabold text-content-primary line-clamp-1' },
                      React.createElement('bdi', null, item.title)
                    ),
                    React.createElement(
                      'p',
                      { className: 'text-xs text-content-secondary line-clamp-2 mt-0.5 leading-relaxed' },
                      React.createElement('bdi', null, item.body)
                    ),
                    destination
                      ? React.createElement(
                          'div',
                          { className: 'mt-2 flex items-center gap-2' },
                          React.createElement(
                            'span',
                            {
                              className:
                                'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary text-white text-[11px] font-bold shadow-xs',
                            },
                            isRtl ? 'عرض التفاصيل' : 'View Details'
                          )
                        )
                      : null
                  )
                ),
              { duration: 6500 }
            );
            break; // Show top-most new notification banner cleanly
          }
        })
        .catch(() => {
          // Ignore transient network errors while polling
        })
        .finally(() => {
          isCheckingIncomingToast = false;
        });
    } else {
      globalBaselineUnreadCount = unreadCount;
    }
  }, [unreadCount, unreadCountQuery.isLoading, canQuery, isRtl, markReadMutation, queryClient, router]);

  return {
    notifications,
    meta,
    unreadCount,
    learnerUnreadCount,
    adminUnreadCount,
    isLoading: notificationsQuery.isLoading,
    isError: notificationsQuery.isError,
    isLoadingUnreadCount: unreadCountQuery.isLoading,
    refetch: notificationsQuery.refetch,
    refetchUnreadCount: unreadCountQuery.refetch,
    markAsRead: markReadMutation.mutate,
    isMarkingAsRead: markReadMutation.isPending,
    markAllAsRead: markAllReadMutation.mutate,
    isMarkingAllRead: markAllReadMutation.isPending,
    isMarkingAllAsRead: markAllReadMutation.isPending,
  };
}

export function useNotificationPreferences(enabled = true) {
  const queryClient = useQueryClient();

  const preferencesQuery = useQuery({
    queryKey: ['notifications', 'preferences'],
    queryFn: fetchNotificationPreferences,
    enabled,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const updateMutation = useMutation({
    mutationFn: (payload: Partial<NotificationPreferences>) =>
      updateNotificationPreferences(payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(['notifications', 'preferences'], updated);
    },
  });

  return {
    preferences: preferencesQuery.data,
    isLoading: preferencesQuery.isLoading,
    updatePreferences: updateMutation.mutate,
    isUpdating: updateMutation.isPending,
  };
}

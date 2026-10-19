import { apiClient } from '../api-client';
import type {
  NotificationsResponse,
  UnreadCountResponse,
  NotificationActionResponse,
  NotificationPreferencesResponse,
  NotificationPreferences,
  NotificationScope,
} from '@/types/notification';

/**
 * Fetch paginated in-app notifications.
 */
export async function fetchNotifications(
  page = 1,
  perPage = 15,
  filter: 'all' | 'unread' = 'all',
  scope: NotificationScope = 'all'
): Promise<NotificationsResponse> {
  const scopeQuery = scope !== 'all' ? `&scope=${scope}` : '';
  return apiClient<NotificationsResponse>(
    `/notifications?page=${page}&per_page=${perPage}&filter=${filter}${scopeQuery}`,
    { method: 'GET' }
  );
}

/**
 * Fetch real-time count of unread notifications for badge calculation.
 */
export async function fetchUnreadCount(): Promise<UnreadCountResponse> {
  return apiClient<UnreadCountResponse>('/notifications/unread-count', {
    method: 'GET',
  });
}

/**
 * Mark a single notification as read.
 */
export async function markNotificationAsRead(
  id: string
): Promise<NotificationActionResponse> {
  return apiClient<NotificationActionResponse>(`/notifications/${id}/read`, {
    method: 'PATCH',
  });
}

/**
 * Mark all user notifications as read in a single action (optionally scoped).
 */
export async function markAllNotificationsAsRead(
  scope: NotificationScope = 'all'
): Promise<{
  status: string;
  message: string;
}> {
  const scopeQuery = scope !== 'all' ? `?scope=${scope}` : '';
  return apiClient<{ status: string; message: string }>(
    `/notifications/mark-all-read${scopeQuery}`,
    { method: 'POST' }
  );
}

/**
 * Normalize notification preferences from either an unwrapped JSend payload
 * or a raw { status, data } envelope while preserving explicit false booleans.
 */
export function normalizeNotificationPreferences(
  payload: unknown
): NotificationPreferences {
  const raw = (payload && typeof payload === 'object' ? payload : {}) as Record<
    string,
    unknown
  >;
  const source = (
    raw.data && typeof raw.data === 'object' ? raw.data : raw
  ) as Record<string, unknown>;

  return {
    course_announcements:
      typeof source.course_announcements === 'boolean'
        ? source.course_announcements
        : true,
    prize_draw_promotions:
      typeof source.prize_draw_promotions === 'boolean'
        ? source.prize_draw_promotions
        : true,
    admin_broadcasts:
      typeof source.admin_broadcasts === 'boolean'
        ? source.admin_broadcasts
        : true,
    is_unsubscribed_from_all:
      typeof source.is_unsubscribed_from_all === 'boolean'
        ? source.is_unsubscribed_from_all
        : false,
  };
}

/**
 * Fetch user notification preferences for marketing categories.
 */
export async function fetchNotificationPreferences(): Promise<NotificationPreferences> {
  const res = await apiClient<NotificationPreferencesResponse | NotificationPreferences>(
    '/notifications/preferences',
    {
      method: 'GET',
    }
  );
  return normalizeNotificationPreferences(res);
}

/**
 * Update user notification preferences.
 */
export async function updateNotificationPreferences(
  preferences: Partial<NotificationPreferences>
): Promise<NotificationPreferences> {
  const res = await apiClient<NotificationPreferencesResponse | NotificationPreferences>(
    '/notifications/preferences',
    {
      method: 'PUT',
      body: JSON.stringify(preferences),
    }
  );
  return normalizeNotificationPreferences(res);
}


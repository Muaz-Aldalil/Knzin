# Phase 1 Technical Contracts: `024-notification-preferences-and-consent`

**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/024-notification-preferences-and-consent/spec.md) | **Plan**: [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/024-notification-preferences-and-consent/plan.md)  
**Date**: 2026-10-18

---

## 1. Frontend Preference Normalization Contract (`frontend/src/lib/api/notifications.ts`)

```ts
export interface NotificationPreferencesData {
  course_announcements: boolean;
  prize_draw_promotions: boolean;
  admin_broadcasts: boolean;
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferencesData = {
  course_announcements: true,
  prize_draw_promotions: true,
  admin_broadcasts: true,
};

export function normalizeNotificationPreferences(
  payload: unknown
): NotificationPreferencesData {
  const raw =
    payload &&
    typeof payload === 'object' &&
    'data' in payload &&
    payload.data &&
    typeof payload.data === 'object'
      ? (payload.data as Record<string, unknown>)
      : (payload as Record<string, unknown> | null | undefined);

  return {
    course_announcements:
      typeof raw?.course_announcements === 'boolean'
        ? raw.course_announcements
        : DEFAULT_NOTIFICATION_PREFERENCES.course_announcements,
    prize_draw_promotions:
      typeof raw?.prize_draw_promotions === 'boolean'
        ? raw.prize_draw_promotions
        : DEFAULT_NOTIFICATION_PREFERENCES.prize_draw_promotions,
    admin_broadcasts:
      typeof raw?.admin_broadcasts === 'boolean'
        ? raw.admin_broadcasts
        : DEFAULT_NOTIFICATION_PREFERENCES.admin_broadcasts,
  };
}
```

---

## 2. Backend Consent Gate Contract (`User.php` & Notification Classes)

```php
// backend/app/Models/User.php
public function allowsNotificationCategory(string $category, bool $refresh = false): bool
{
    if (! in_array($category, ['course_announcements', 'prize_draw_promotions', 'admin_broadcasts'], true)) {
        return true;
    }

    if ($refresh) {
        $this->unsetRelation('notificationPreferences');
    }

    $prefs = $this->notificationPreferences;
    if (! $prefs) {
        return true;
    }

    return (bool) ($prefs->{$category} ?? true);
}
```

```php
// In NewCourseNotification, NewPrizeNotification, LiveDrawAlertNotification, AdminBroadcastNotification:
public function via(object $notifiable): array
{
    if (method_exists($notifiable, 'allowsNotificationCategory') && ! $notifiable->allowsNotificationCategory(self::PREFERENCE_CATEGORY)) {
        return [];
    }

    return ['mail', 'database'];
}

public function shouldSend(object $notifiable, string $channel): bool
{
    if (method_exists($notifiable, 'allowsNotificationCategory')) {
        return $notifiable->allowsNotificationCategory(self::PREFERENCE_CATEGORY, refresh: true);
    }

    return true;
}
```

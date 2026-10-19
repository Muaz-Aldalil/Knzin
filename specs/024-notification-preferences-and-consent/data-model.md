# Phase 1 Data Model: Fix Notification Preference Persistence & Enforce User Consent (`024-notification-preferences-and-consent`)

**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/024-notification-preferences-and-consent/spec.md) | **Plan**: [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/024-notification-preferences-and-consent/plan.md)  
**Date**: 2026-10-18  
**Database Impact**: Zero new SQL migrations (`0` schema changes). Uses existing `notification_preferences` table.

---

## 1. Entity: `NotificationPreferencesData` (`frontend/src/lib/api/notifications.ts`)

| Field | Type | Default (First-Time User Only) | Backend Column (`notification_preferences`) | Controlled Notifications |
| :--- | :--- | :--- | :--- | :--- |
| `course_announcements` | `boolean` | `true` | `course_announcements` (`TINYINT(1)`) | `NewCourseNotification` (`mail` & `database`) |
| `prize_draw_promotions` | `boolean` | `true` | `prize_draw_promotions` (`TINYINT(1)`) | `NewPrizeNotification`, `LiveDrawAlertNotification` (`mail` & `database` — Option `13A`) |
| `admin_broadcasts` | `boolean` | `true` | `admin_broadcasts` (`TINYINT(1)`) | `AdminBroadcastNotification` (`mail` & `database`) |

---

## 2. Entity: `User::allowsNotificationCategory` (`backend/app/Models/User.php`)

| Parameter | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `$category` | `string` | Required | One of `'course_announcements'`, `'prize_draw_promotions'`, `'admin_broadcasts'` |
| `$refresh` | `bool` | `false` | When `true` (inside `shouldSend()`), unsets cached `notificationPreferences` relation and queries fresh DB state |
| **Return Value** | `bool` | `true` if no row exists yet | Returns `(bool) $prefs->{$category}` when row exists |

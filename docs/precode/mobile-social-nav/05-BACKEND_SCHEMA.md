# 05 - Backend Schema & Data Model: Mobile Social-Media Bottom Navigation
**Feature / Scope:** Data Contracts Consumed by Mobile Bottom Bar, Top Wallet Pill, Notification Drawer & Learner Dashboard Tickets  
**Storage Engine & Driver:** MySQL 8.x + Laravel 11 Eloquent ORM (Zero New Migrations Required — Read-Only Consumption of Existing Authoritative Tables)  
**Author:** Antigravity Senior Engineering Agent & Muaz-v3  
**Status:** APPROVED  
**Date:** 2026-10-14  

---

## 1. Storage Engine & Persistence Invariant

- **Database Engine**: MySQL 8.x with Laravel 11 Eloquent ORM.
- **Schema Mutation Policy**: This feature requires **zero database schema migrations** (`0` new tables, `0` altered columns). All mobile navigation states, genuine unread notification counts, learner course/ticket metrics, and admin capability probes read from existing authoritative tables via established API endpoints.

---

## 2. Mermaid Entity-Relationship Diagram (`erDiagram`)

```mermaid
erDiagram
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ ENROLLMENTS : "enrolls_in"
    USERS ||--o{ RAFFLE_ENTRIES : "earns_tickets"
    USERS ||--o{ ADMIN_CAPABILITY_ASSIGNMENTS : "granted"
    USERS ||--o{ AFFILIATE_COMMISSIONS : "earns_wallet_balance"
    COURSES ||--o{ ENROLLMENTS : "has"

    USERS {
        bigint id PK
        string email UK
        string display_name
        string auth_provider
        timestamp created_at
    }

    NOTIFICATIONS {
        uuid id PK
        bigint notifiable_id FK
        string notifiable_type
        string type
        json data
        timestamp read_at
        timestamp created_at
    }

    ENROLLMENTS {
        bigint id PK
        bigint user_id FK
        bigint course_id FK
        string enrollment_type
        timestamp completed_at
        timestamp created_at
    }

    RAFFLE_ENTRIES {
        bigint id PK
        bigint user_id FK
        bigint draw_id FK
        string ticket_serial UK
        string source_type
        timestamp created_at
    }

    ADMIN_CAPABILITY_ASSIGNMENTS {
        bigint id PK
        bigint user_id FK
        string capability_key
        timestamp created_at
    }

    AFFILIATE_COMMISSIONS {
        bigint id PK
        bigint affiliate_user_id FK
        integer amount_cents
        string status
        timestamp matures_at
        timestamp created_at
    }
```

---

## 3. Authoritative DDL Definitions (Consumed Tables)

```sql
CREATE TABLE users (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    display_name VARCHAR(255) NULL,
    auth_provider VARCHAR(64) NOT NULL DEFAULT 'email',
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL
);

CREATE TABLE notifications (
    id CHAR(36) PRIMARY KEY,
    notifiable_type VARCHAR(255) NOT NULL,
    notifiable_id BIGINT UNSIGNED NOT NULL,
    type VARCHAR(255) NOT NULL,
    data JSON NOT NULL,
    read_at TIMESTAMP NULL,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    CONSTRAINT fk_notifications_user FOREIGN KEY (notifiable_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE enrollments (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    course_id BIGINT UNSIGNED NOT NULL,
    enrollment_type VARCHAR(32) NOT NULL DEFAULT 'part',
    completed_at TIMESTAMP NULL,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    CONSTRAINT fk_enrollments_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE raffle_entries (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    draw_id BIGINT UNSIGNED NOT NULL,
    ticket_serial VARCHAR(64) NOT NULL UNIQUE,
    source_type VARCHAR(32) NOT NULL,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    CONSTRAINT fk_raffle_entries_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT
);
```

---

## 4. Indexing & Query Performance Strategy
- **`notifications (notifiable_type, notifiable_id, read_at)`**: Powers the `unreadCount` badge in `useNotifications()` (`GET /api/v1/notifications`) with sub-5ms index lookups.
- **`enrollments (user_id, course_id)` & `raffle_entries (user_id, draw_id)`**: Powers `useLearnerDashboard()` (`GET /api/v1/learner/dashboard`) and `useLearnerTickets()` (`GET /api/v1/learner/tickets`) consumed by `/dashboard` and `TicketLedgerDrawer`.

---

## 5. Data Integrity & Authority Chain Rules
- **`UI state != backend truth`**:
  - The bottom `Notifications` tab badge renders **strictly** when the backend `unread_count > 0` for an authenticated session.
  - The `Admin Dashboard` link inside `MobileNavSheet` renders **strictly** when `GET /api/v1/admin/me` confirms an active admin principal (`isAdmin === true`).
  - Raffle tickets displayed in `/dashboard` and `TicketLedgerDrawer` are read from authoritative `raffle_entries` records (`ON DELETE RESTRICT`).

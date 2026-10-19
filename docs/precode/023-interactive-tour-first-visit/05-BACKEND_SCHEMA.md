# 05 — Backend Schema, Relational ERD & Persistence Architecture: Make the Interactive Tour First-Visit Only (`023-interactive-tour-first-visit`)

## 1. Persistence Strategy & Zero-Migration Invariant
Feature `023-interactive-tour-first-visit` uses KNZiN's existing client-side `localStorage` persistence mechanism managed by `TourProvider.tsx` (`knzin_public_tour_v1`, `knzin_user_tour_done_v1`, `knzin_admin_tour_v1`) alongside the authenticated user's session role from `/api/v1/auth/me` (`users.role`). **Zero new SQL migrations or backend endpoints are required.**

---

## 2. Entity-Relationship Diagram (ERD) — Role Context & Client Tour Persistence

```mermaid
erDiagram
    users ||--o{ personal_access_tokens : "authenticates"

    users {
        bigint id PK "Primary Key"
        string name "Display Name"
        string email UK "Unique Email"
        string role "learner | admin (read by TourProvider)"
        timestamp created_at
    }

    personal_access_tokens {
        bigint id PK "Primary Key"
        bigint tokenable_id FK "References users(id)"
        string name "Token Name"
        string token UK "SHA-256 Token Hash"
    }
```

---

## 3. Authoritative Relational DDL Reference

```sql
-- Authoritative users table (read via AuthProvider -> TourProvider to distinguish visitor vs learner vs admin)
CREATE TABLE `users` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(255) NOT NULL,
    `email` VARCHAR(255) NOT NULL,
    `role` VARCHAR(32) NOT NULL DEFAULT 'learner',
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `users_email_unique` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sanctum personal_access_tokens table (links authenticated session to users.id)
CREATE TABLE `personal_access_tokens` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `tokenable_type` VARCHAR(255) NOT NULL,
    `tokenable_id` BIGINT UNSIGNED NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `token` VARCHAR(64) NOT NULL,
    `Created_at` TIMESTAMP NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `personal_access_tokens_token_unique` (`token`),
    CONSTRAINT `pat_user_fk` FOREIGN KEY (`tokenable_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 4. Client `localStorage` Tour Persistence Keys (`TourProvider.tsx`)

| Key Name | Target Persona | Trigger Condition | Persistence Rule |
|---|---|---|---|
| `knzin_public_tour_v1` | First-time unauthenticated visitor (`!isAuthenticated`) | Auto-starts after `800ms` on `/ar` or `/en` when key is absent | Set to `'true'` when `finishTour()` or `dismissTour()` is called; prevents automatic replay on subsequent visits |
| `knzin_user_tour_done_v1` | First-time signed-in learner (`user.role !== 'admin'`) | Auto-starts after `900ms` when key is absent | Set to `'true'` on completion or dismissal |
| `knzin_admin_tour_v1` | First-time signed-in admin (`user.role === 'admin'`) | Auto-starts on `/admin` after `900ms` when key is absent | Set to `'true'` on completion or dismissal |

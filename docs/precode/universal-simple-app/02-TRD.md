# 02 — Technical Requirements Document (TRD): KNZiN Universal Simple App

**Project:** KNZiN (`كنزين`)  
**Feature Scope:** `universal-simple-app` (`017-universal-simple-app`)  
**Date:** 2026-10-15

---

## 1. System Topology, UI Preservation & Rendering Strategy

KNZiN uses a decoupled full-stack web architecture preserving 100% of the approved **Waves 1–5 Polymarket UI system** and **Feature 016 5-Tab Mobile Bottom Navigation**:
* **Frontend Application (`frontend/`)**: Next.js 16 App Router (`React 19`, `TypeScript`, `next-intl` for bilingual `/ar` RTL and `/en` LTR routing, `TanStack Query v5` for client state hydration, and `Tailwind CSS v4` with CSS logical properties).
  * **Hybrid SSR + Client Hydration**: `/[locale]/page.tsx` pre-fetches the initial 20 courses (`?limit=20&sort=newest`) on the server (`getCatalogCoursesServer`) for fast Largest Contentful Paint (`LCP`), then hydrates `CatalogClientView` with the opening brand tagline, moving news ticker, Hall of Fame winners strip, 3 cash countdown timers, funnel sort dropdown (`الأحدث` / `الأكثر شراءً`), and `CheckoutBottomSheet`.
  * **Navigation & Shell Preservation (`HeaderHUD.tsx` + `MobileNavSheet.tsx`)**: Preserves the existing Feature 016 5-tab mobile bottom bar (`Home` `/`, `Draws` `/raffle`, `My Learning` `/dashboard`, `Notifications` drawer, `Account/Menu` `MobileNavSheet`) and all 7 pinned navigation invariant test suites, while docking the dismissible `HowItWorksBottomBar.tsx` directly above the bottom bar (`bottom-16 lg:bottom-0`).
* **Backend API (`backend/`)**: Laravel 11 REST API (`/api/v1/*`) using `UUID` primary keys (`HasUuids`) across core domain models (`User`, `Course`, `CoursePart`, `Order`, `Draw`, `Prize`, `Ticket`), `Laravel Sanctum` authentication, row-level pessimistic locking (`lockForUpdate()`), and append-only financial/ticket ledgers.

---

## 2. Tech Stack Matrix

| Layer | Technology | Role & Version |
| :--- | :--- | :--- |
| **Frontend Framework** | Next.js 16.3 (Turbopack) + React 19 | App Router, Server/Client Components, localized routing (`/ar`, `/en`) |
| **Styling & UI Craft** | Tailwind CSS v4 + Lucide Icons | Preserved Polymarket flat `rounded-xl` surface hierarchy, `tabular-nums`, RTL/LTR logical properties |
| **Client State & Caching** | TanStack React Query v5 | Real-time draw polling, notification badge sync, catalog funnel sorting, optimistic mutations |
| **Backend Framework** | Laravel 11 (PHP 8.3+) | RESTful API controllers, FormRequest validation, Sanctum auth, queued notifications |
| **Database Engine** | MySQL 8.0 / MariaDB 10.6+ (SQLite in isolated tests) | Relational ACID storage with `CHAR(36)` UUID keys and pessimistic locking (`SELECT ... FOR UPDATE`) |
| **Testing & Quality Gates** | Vitest / Node Test Runner (FE) + PHPUnit/Pest (BE) | 256+ frontend invariant tests + backend financial, concurrency, and RBAC test suites |

---

## 3. Third-Party APIs & Media Delivery Services

1. **Payment Processing (`PaymentGatewayManager`)**:
   * Universal USD (`$`) checkout supporting **Stripe / Bank Cards (`Visa / MasterCard`)**, **Digital Wallets**, and the **Developer Sandbox Simulator (`simulator`)** for end-to-end verification.
2. **Protected Media & Lesson Delivery (`MediaProtectionService` & `LessonPlaybackController`)**:
   * **PDF Guides**: Cryptographically signed download URLs backed by `course_parts.pdf_url`.
   * **Built-In MP3/AAC Audio Lessons**: HTML5 `<audio>` player streaming signed audio routes backed by `course_parts.audio_url` (`audio/mpeg` / `audio/aac`).
   * **Future Private YouTube Embeds**: Sanitized `youtube-nocookie.com/embed/{videoId}` slot backed by `course_parts.video_url` when configured, or a clean `"مساحة مجهزة لفيديو يوتيوب خاص مستقبلاً"` placeholder card when `video_url` is null.
3. **Transactional Email & In-App Joy Notifications (`NotificationController`)**:
   * Instant referrer notification on every referred purchase (`"مبروك! ربحك زاد 0.80$ الآن بسبب عملية شراء جديدة"`) written to the `notifications` table and dispatched via Laravel notification channels.

---

## 4. Security Boundary & Country-Agnostic Invariants

1. **Zero Default Country (`Country-Agnostic Schema & API`)**:
   * `users.country_code` is strictly `CHAR(2) NULL DEFAULT NULL`—never defaulting to any country code. When a flag icon is displayed in the Hall of Fame or Top 5 Weekly Promoters Leaderboard, only the flag icon/badge is rendered with zero country name text.
2. **Server-Side Authority Chain (`Zero Client Price/Commission Trust`)**:
   * Order totals (`$2` part = `200` cents; `$10` 6-part bundle = `1000` cents), included draw tickets (`1` part ticket; `12` bundle tickets), and `40%` referral commissions (`4000` bps) are computed exclusively on the server inside `OrderService`, `TicketMintingService`, and `AffiliateCommissionService`.
3. **Instant Commission Availability & Threshold Synchronization**:
   * `AffiliateCommissionService::creditSalesCommission()` sets `status = 'available'` and `matures_at = now()` when `config('knzin.affiliate.maturation_hours') === 0`, so the `40%` commission (`$0.80` or `$4.00`) is immediately withdrawable.
   * Both `config/knzin.php` and `PlatformSettingsService` (`platform_settings` table) synchronize `affiliate.commission_rate_bps = 4000` (`40%`) and `affiliate.payout_min_cents = 1500` (`$15.00`).
4. **Anti-IDOR & Entitlement Verification**:
   * `LessonPlaybackController` verifies `CourseEntitlement` ownership for the authenticated `User` before returning PDF, MP3, or video playback URLs.
5. **Anti-Self-Referral & Verified-Only Signup Ticket Minting**:
   * `AffiliateAttributionService::isSelfReferral()` blocks self-referral across both `users.learner_code` and `affiliate_profiles.custom_slug`.
   * The `"Every 3 Referred Signups = 1 Invite Bonus Ticket"` counter (`users.referral_signup_count`) only increments when a newly registered user completes **verified authentication (`OtpAuthService::verifyOtp` or `GoogleAuthService`)** and has a non-null `referred_by_user_id` set once at registration—preventing unverified bot signup farming.
6. **Pessimistic Locking & Idempotency**:
   * Order commission credits (`idempotency_key = "order_commission_{$order->id}"`), 3-signup bonus ticket mints (`source_reference = "signup_bonus_{$referrer->id}_batch_{$batch}"`), and `$15.00+` payout requests execute inside `DB::transaction()` with `lockForUpdate()`.
7. **Input Validation & URL Sanitization**:
   * All backend endpoints validate inputs via `FormRequest` classes. All frontend external URLs (`broadcast_url`, media URLs) pass through `sanitizeCtaUrl()`.

---

## 5. Performance Budgets

* **Largest Contentful Paint (`LCP`)**: `<= 2.0s` on 4G mobile (SSR top 20 courses, zero heavy WebGL/blur backdrops).
* **Interaction to Next Paint (`INP`)**: `<= 150ms` (instant 5-tab switching and client-side/cached funnel sorting).
* **Cumulative Layout Shift (`CLS`)**: `<= 0.05` (fixed-height ticker/marquee strips and `tabular-nums` timers).
* **API Response Latency**: `< 100ms` p95 for `/api/v1/catalog/courses?limit=20` and `/api/v1/draws/active`.

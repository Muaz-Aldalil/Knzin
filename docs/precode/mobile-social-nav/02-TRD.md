# 02 - Technical Requirements Document (TRD): Mobile Social-Media Bottom Navigation
**Feature / Scope:** Mobile 5-Tab Bottom Navigation Bar, Top Header Wallet Pill & Learner Dashboard Tickets Integration  
**Author:** Antigravity Senior Engineering Agent & Muaz-v3  
**Status:** APPROVED  
**Date:** 2026-10-14  

---

## 1. System Architecture & Topology
- **Rendering Architecture**: Next.js 16 App Router (Server Components for route entrypoints + Leaf Client Components `"use client"` for interactive navigation shells `HeaderHUD.tsx`, `MobileNavSheet.tsx`, `NotificationDrawer.tsx`, and `LearnerDashboardView.tsx`).
- **State Management**: React local state (`useState`) for drawer/sheet visibility + TanStack React Query hooks (`useNotifications`, `useLearnerTickets`, `useLearnerDashboard`, `useAdminAccess`, `useSiteWideCms`).
- **API Convention**: RESTful JSON API consumed via `api-client.ts` with Bearer token authentication (Laravel Sanctum).
- **Execution Runtime**: Node.js 22 LTS + Next.js 16 (Turbopack) on Frontend; PHP 8.4 + Laravel 11 on Backend.

---

## 2. Technology Stack Selection & Rationale

| Layer | Selected Technology | Version | Rationale & Trade-offs |
| :--- | :--- | :--- | :--- |
| **Frontend** | Next.js App Router + React | `16.x` / `19.x` | Fast client transitions via `@/i18n/routing` (`Link`, `usePathname`, `useRouter`). |
| **Styling** | Tailwind CSS v4 | `4.x` | Native CSS Logical Properties (`start-*`, `end-*`, `ms-*`, `me-*`), responsive breakpoint isolation (`lg:hidden` vs `lg:flex`), and safe-area env support (`pb-[env(safe-area-inset-bottom)]`). |
| **Icons** | `lucide-react` | Existing | Recognizable social-media icons (`Home`, `Trophy`, `BookOpen`, `Bell`, `User`, `Wallet`, `Search`, `Shield`) with zero extra bundle cost. |
| **Backend / API** | Laravel 11 REST API | `11.x` | Provides authoritative `/api/v1/notifications`, `/api/v1/learner/dashboard`, `/api/v1/learner/tickets`, and `/api/v1/admin/me` endpoints. |
| **Database** | MySQL (Eloquent ORM) | `8.x` | Stores users, notifications, course enrollments, raffle tickets, and affiliate ledger balances with strict relational integrity. |
| **Authentication** | Laravel Sanctum + `useAuth` | Existing | Token-based session management with server-side revocation (`POST /auth/logout`) and `/admin/me` capability probing. |

---

## 3. Third-Party Integrations & External Services
- **Internationalization (`next-intl`)**: Provides locale detection (`useLocale`), dictionary translations (`useTranslations('nav')`, `useTranslations('common')`), and locale-prefixed routing (`Link`, `usePathname`).
- **UI Primitives (`@radix-ui/react-dialog` / `Sheet`)**: Powers `MobileNavSheet` (Profile & secondary navigation drawer) with focus trapping, `Escape` dismissal, and ARIA dialog semantics.

---

## 4. Security Architecture & Boundary Invariants
- **Authentication Derivation**: Never trust client-manipulated role flags or email strings. Admin visibility (`isAdmin`) is derived strictly from `useAdminAccess(token)` which probes the authenticated backend `/api/v1/admin/me` endpoint.
- **Authorization & Anti-IDOR**: All learner dashboard data (`/api/v1/learner/dashboard`), ticket ledgers (`/api/v1/learner/tickets`), and notifications (`/api/v1/notifications`) are scoped server-side to `$request->user()->id`.
- **Zero Hardcoded Email Branching**: Enforced by `RoleAwareNavigation.test.ts`—navigation components (`HeaderHUD.tsx`, `MobileNavSheet.tsx`) must never compare against email literals or read identity directly from `localStorage`.
- **Genuine Notification Badges Only**: Unread badge on the bottom `Notifications` tab is rendered strictly when `Boolean(user && unreadCount > 0)` using real backend data from `useNotifications()`.
- **Input Sanitization & Validation**: All dynamic URLs and post-login redirects pass through `resolvePostLoginDestination` and `sanitizeCtaUrl`.

---

## 5. Performance Budgets & Core Web Vitals
- **Largest Contentful Paint (LCP)**: `<= 2.5s` (Zero new blocking requests or heavy assets added).
- **Interaction to Next Paint (INP)**: `<= 200ms` (Instant client-side tab switching and drawer toggles).
- **Cumulative Layout Shift (CLS)**: `<= 0.05` (Fixed `h-16` bottom bar height with matching `pb-16 lg:pb-0` page frame reserve).
- **Bundle Budget**: `0 KB` new third-party dependencies; reuses already-imported `lucide-react` icons and existing drawer components.

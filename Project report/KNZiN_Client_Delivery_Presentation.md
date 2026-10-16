# KNZiN (كنزين) — Executive Project Delivery & Platform Presentation

**Document Status:** Final Delivery Presentation / Client-Ready Technical Brief  
**Prepared For:** Platform Leadership & Client Stakeholders  
**Engineering Organization:** DigAge (ديجتال أيج) for Tech Solutions  
**Date:** October 2026  
**Governing Architecture:** Next.js 16 (React 19) App Router · Laravel 11 REST API · MySQL 8 · Redis Queue Topology  
**Delivery Verification:** 388 Backend Feature Tests Passed · 249 Frontend Invariant Tests Passed · 0 TypeScript Errors · 103 Routes Compiled  

---

## Page 1: Project Overview, Problem Solved, Dual Engine & Visual Identity

### 1.1 Executive Summary & Vision
**KNZiN (كنزين)** is an Arabic-first educational e-commerce and promotional sweepstakes platform engineered to solve two intertwined challenges facing Arab youth: the absence of modern, monetizable vocational trade skills and the severe lack of micro-capital to start real-world businesses.

> *"نحن نؤمن بأن الشباب يحتاجون إلى المهارة ورأس المال معاً. لذلك، نحن نعلمك مهارات العمل الحر، ونمنحك فرصة لربح تمويل مشروعك في نفس الوقت."*  
> *(We believe youth need both skill and capital together. Therefore, we teach you freelance and vocational skills, while giving you the chance to win funding for your project at the same time.)*

### 1.2 The Problems Solved
1. **Youth Unemployment & Capital Scarcity:** Traditional curricula do not teach fast-monetizing trades (car detailing, mobile repair, solar installation, CCTV, barbering, freelance design). Banks and investors offer virtually zero micro-grants to young entrepreneurs.
2. **Online Learning Abandonment:** Conventional MOOCs suffer from sub-5% completion rates because learners lack immediate tangible motivation.
3. **Legal & Cultural Compliance (Gambling Shield):** Pure lotteries and cash gambling face severe legal and religious prohibitions across the Arab world. KNZiN operates under a compliant **Promotional Reward Model**: customers purchase valuable digital educational courses and receive promotional sweepstakes tickets strictly as free, non-cashable gifts.

### 1.3 The Dual-Engine Platform Architecture
- **Engine 1: The Educational & Vocational Engine (المحرك التعليمي / المالي)**  
  Modular, high-yield digital micro-courses structured into individual parts ($2.00 USD / ~2,000 IQD) or full comprehensive bundles ($10.00 USD / ~10,000 IQD). Lessons include protected video streaming, downloadable certified PDF workbooks with magic-byte security inspection, and actionable tool/equipment checklists.
- **Engine 2: The Promotional Raffle Engine (محرك السحوبات والتمويل)**  
  Every educational purchase awards complimentary promotional draw entries: 1 ticket per $2 part, and 15 tickets per $10 bundle (a 2.5x bulk yield). Tickets enter users into transparent, automated draws across hourly ($100), daily ($50,000 / gadgets), and monthly grand prize tiers ($500,000 / vehicle / venture funding). Standalone ticket purchases are strictly impossible.

### 1.4 Visual Identity & "Mesopotamian Prestige" Design System
Built on modern Gulf luxury glassmorphism and fintech rigor:
- **Color Palette:** Deep Midnight Navy canvas (`#070E1B`, `#0B1E3A`), Educational Brand Blue (`#1877F2`), Prize Gold (`#F5B301`), High-Trust Emerald (`#10B981`), and Pure White (`#FFFFFF`).
- **100dvh Hero Experience:** True 100dvh mobile-first hero fold without artificial top voids, integrating an institutional trust strip showcasing Iraqi payment corridors (ZainCash, AsiaHawala, Qi Card, FastPay).
- **Numeric Isolation Architecture:** Enforced `<bdi dir="ltr" class="font-mono">` tags on all currencies, countdown timers, and ticket serials to prevent bidirectional layout shifting in RTL Arabic.
- **Interactive First-Visit Spotlight Tours:** SVG cutout spotlight masks and glowing rings guiding first-time learners (4-step public tour) and administrators (5-step operations tour).

---

## Page 2: Core Implemented Features & End-to-End User Workflows

### 2.1 Frictionless Discovery & Guest Checkout
- **30-Second Guest Checkout:** Users purchase courses using only an email address—zero forced account creation, password setup, or onboarding barriers before payment.
- **Mandatory Verbatim Legal Shield:** Checkbox requiring character-for-character Arabic consent before order dispatch; rejected by backend validation if text is altered.
- **Psychological Anti-Piracy Profiler:** Interactive 3-step survey watermarking each copy with a dynamic personalization badge (*"تم تخصيص هذه النسخة المبرمجة حصرياً لبياناتك"*).
- **Multi-Gateway Payment Processing:** Instant settlement via Iraqi local mobile wallets (ZainCash, AsiaHawala) and international card/Apple Pay checkout via Stripe Sessions in integer USD cents (`amount_cents` BIGINT).

### 2.2 Learner Hub & Certified Course Delivery
- **Bilingual Interface:** Flawless RTL/LTR switching across Arabic (`/ar`, default) and English (`/en`).
- **Protected Course Player:** Streaming video lessons secured with short-lived HMAC-signed URLs, preventing hotlinking.
- **Certified PDF Reader:** PDF downloads validated with magic byte (`%PDF-`) inspection and 25MB safety caps.
- **Granular Lesson Controls:** Admin toggle to enable/disable video streaming per lesson without detaching or affecting the certified PDF workbook.
- **Progress Tracking & Bookmarks:** Automated bookmarking allowing students to resume lessons right where they left off.

### 2.3 Transparent Promotional Draws & Hall of Fame
- **Live Synchronized Countdowns:** Real-time countdowns (`Days : Hours : Mins : Secs`) syncing directly with official live stream broadcasts.
- **Provably Fair Commit-Reveal RNG:** Draw server seeds are hashed (SHA-256) and published *before* draws; raw seeds are revealed post-draw for deterministic client-side verification.
- **Hall of Fame (حائط الشرف):** Public winner registry recording winner name, governorate, ticket serial, prize description, and cryptographic proof of fairness.

### 2.4 Dual Viral Referral & Influencer Partner Engine
- **40% Co-Prize Model:** If an invited friend wins the grand prize, the referrer receives an automated 40% co-prize funded entirely from the platform marketing pool.
- **Dedicated Influencer Portal:** 3 real-time KPI cards (Unpaid Due Balance, Total Withdrawn, Total Driven Sales), custom referral slug generator, and campaign click/conversion tables.
- **Payout Management:** Payout requests via Western Union and ZainCash with automated status tracking.

### 2.5 Administrative Command & Dynamic CMS
- **48 Capability-Guarded Routes:** Admin shell strictly gated by fine-grained capabilities (`manage_platform_settings`, `settle_affiliate_payout`, `issue_kyc_approval`, etc.).
- **App-Wide Dynamic CMS:** 20 landing sections editable in real-time with live preview links to consumer pages.
- **Financial Payout Settlement:** Administrative "Mark as Paid" action recording wire transfer references and auto-zeroing due balances into the immutable ledger.
- **Multi-Channel Notification Center:** In-app notification bell with unread badge, interactive slide-out drawer, transactional emails, and cryptographic one-click unsubscribe.

---

## Page 3: Engineering Strengths, Security Controls, Quality Gates & Deployment

### 3.1 Enterprise Security & Financial Integrity
- **Append-Only Financial Ledger:** Wallets do not use mutable integer balances. Every transaction is recorded in an immutable ledger with database row-level locking (`SELECT ... FOR UPDATE`).
- **Zero-Float Math:** All currencies stored in smallest integer units (USD cents / IQD fils) as `BIGINT`, eliminating rounding errors.
- **Server-to-Server Webhook Authority:** Order fulfillment and ticket minting driven exclusively by signed server webhooks; client-side redirects are purely cosmetic.
- **Double-Fulfillment Safeguard:** Primary webhook processing complemented by active status polling reconciliation on return.
- **Asynchronous Concurrency:** Redis queue workers (`GenerateTicketsJob`) with atomic sequence reservation eliminate unique index deadlocks during draw countdown traffic spikes.
- **Penetration Testing Verified:** 100% of audit findings remediated across 31 dynamic HTTP local penetration probes with zero data egress.

### 3.2 Automated Verification & Quality Gates (The Evidence)
| Subsystem / Metric | Target Standard | Verified Result | Status |
| :--- | :--- | :--- | :--- |
| **Backend Feature & Unit Tests** | Full route & transaction coverage | **388 tests passed (7,280 assertions)** | 100% Passed |
| **Frontend Invariant & UI Tests** | Component, routing & state logic | **249 tests passed (70 test suites)** | 100% Passed |
| **Static Type Verification** | Strict TypeScript compilation | **0 type errors (`npx tsc --noEmit`)** | 100% Clean |
| **Production Build Compilation** | Turbopack compilation | **103 static/dynamic routes compiled** | 100% Success |
| **Admin Route Security** | Capability-based access control | **48 admin routes capability-guarded** | Verified |
| **Penetration Test Remediation** | PENT-01 to PENT-07 remediated | **100% vulnerabilities eliminated** | Verified |

### 3.3 Production Deployment Topology
- **Frontend (Netlify):** Next.js 16 App Router on Netlify with SSR, edge routing rewrites (`/api/v1/*`), and strict security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`).
- **Backend (Render Blueprint):** Containerized Laravel 11 / PHP 8.4 on Render with Apache OPcache, embedded queue workers, and automated 1-minute cron schedulers.
- **Database Architecture:** Managed MySQL 8 with TLS/SSL CA certificate verification (`storage/ca.pem`).
- **Proxy Security:** `trustProxies` restricted to RFC1918 private subnets to prevent client IP spoofing on legal shield consent.

### 3.4 Delivery Status & Partner Attribution
- **Current Operational Status:** **READY FOR PRODUCTION ACCEPTANCE** (Implementation complete, 100% passing tests, zero blocker debt).
- **Engineering Partner:** **DigAge (ديجتال أيج) for Tech Solutions** (`#00bcd4` / `#e91e63`).

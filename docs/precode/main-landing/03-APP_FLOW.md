# 03 - App Flow & State Machine (APP_FLOW.md)
**Feature / Scope:** Main Landing Page UX State Transitions & Navigation Flow  
**Target URL:** `http://localhost:3000/ar`  
**Status:** APPROVED / IMPLEMENTED  
**Date:** 2026-10-11  

---

## 1. Route Map & Surface Topology

| Route | Type | Access Level | Rendering Mode | Purpose |
|---|---|---|---|---|
| `/[locale]` (`/ar`) | Public | Anonymous / Guest | SSR + Hydrated Client View | Primary consumer landing, trust establishment, course entry |
| `/[locale]#catalog` | Public Anchor | Anonymous / Guest | In-page smooth scroll | Immediate jump to course offerings |
| `/[locale]#vision` | Public Anchor | Anonymous / Guest | In-page smooth scroll | Immediate jump to Skill Capital manifesto |
| `/[locale]#faq` | Public Anchor | Anonymous / Guest | In-page smooth scroll | Immediate jump to objection handling & compliance |
| `/[locale]/raffle` | Public | Anonymous / Guest | SSR + Client Interactive | Complete promotional sweepstakes arena |
| `/[locale]/affiliate` | Public / Hybrid | Authenticated / Guest | Client View | Partner commission dashboard & referral link manager |

---

## 2. Mermaid UX State Machine

```mermaid
flowchart TD
    Start([Visitor lands on /ar]) --> LoadSSR[Next.js SSR: Pre-fetch courses & layout]
    LoadSSR --> RenderHero[Render Mesopotamian Prestige Hero]
    
    RenderHero --> CheckResume{Active learner token?}
    CheckResume -- Yes --> ShowResume[Display ResumeHeroCard]
    CheckResume -- No --> HideResume[Omit ResumeHeroCard]
    
    ShowResume --> ShowMarquee[Display Grand Prize Countdown Marquee]
    HideResume --> ShowMarquee
    
    ShowMarquee --> ShowVision[Display TheHookSection: Skill Capital]
    ShowVision --> ShowLadder[Display Promotional Ticket Ladder]
    ShowLadder --> ShowReferrals[Display Partner & Free Ticket Cards]
    ShowReferrals --> ShowCourses[Display Certified Curricula & Courses Grid]
    ShowCourses --> ShowFAQ[Display FAQ & KYC Compliance Accordion]
    
    %% User Interactions
    RenderHero -- Click 'استكشف المساقات' --> ScrollCatalog[Smooth scroll to #catalog]
    RenderHero -- Click 'رؤية المنصة' --> ScrollVision[Smooth scroll to #vision]
    ShowMarquee -- Click 'اشترك بالدورة لدخول السحب' --> ScrollCatalog
    ShowMarquee -- Click 'سجل السحوبات' --> NavRaffle[Navigate to /raffle]
    ShowReferrals -- Click 'برنامج الشركاء' --> NavAffiliate[Navigate to /affiliate]
    ShowCourses -- Click 'شراء سريع' --> OpenCheckout[Open CheckoutBottomSheet]
    
    OpenCheckout --> PayGateway{Select Payment Gateway}
    PayGateway -- ZainCash / AsiaHawala / QiCard --> LocalPayment[Redirect to Merchant Wallet / USSD]
    PayGateway -- Visa / Mastercard --> StripePortal[Redirect to Stripe Hosted Checkout]
    
    LocalPayment --> WebhookWait[Backend Webhook Wait & Ticket Minting]
    StripePortal --> WebhookWait
    WebhookWait --> SuccessPage[Order Summary & Tickets Minted]
```

---

## 3. The 5-State UI Matrix (Main Landing Components)

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                 THE 5-STATE UI MATRIX                                  │
├───────────────┬────────────────────────────────────────────────────────────────────────┤
│ State         │ Concrete Implementation on /ar                                         │
├───────────────┼────────────────────────────────────────────────────────────────────────┤
│ 1. Idle       │ Pristine resting state: Hero glowing badge, live countdown running,   │
│               │ interactive hover micro-shadows, FAQ items collapsed/accessible.       │
├───────────────┼────────────────────────────────────────────────────────────────────────┤
│ 2. Loading /  │ In-flight status: TanStack Query skeleton during catalog refetch;      │
│    Pending    │ button spinners and disabled triggers during checkout submission;      │
│               │ countdown clock tick updates every 1,000ms.                            │
├───────────────┼────────────────────────────────────────────────────────────────────────┤
│ 3. Success    │ Live CMS content applied via ContentUpdateNotification bar;            │
│               │ successful checkout redirect to /orders/{id}; copy link tooltip active.│
├───────────────┼────────────────────────────────────────────────────────────────────────┤
│ 4. Error /    │ Network failure alert card with red-50/dark:red-950 container, warning │
│    Failure    │ icon, localized error message, and high-visibility "Retry" button.     │
├───────────────┼────────────────────────────────────────────────────────────────────────┤
│ 5. Empty /    │ Graceful empty state: "لا توجد مساقات متاحة حالياً" with clear CTA     │
│    Zero-Data  │ to return or refresh when catalog returns zero active courses.         │
└───────────────┴────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Session & Auth Sequence

- **Guest Visitors:** Can browse all landing sections, view countdowns, inspect ticket ladder calculations, and initiate checkout as guest with mobile verification.
- **Authenticated Students:** `ResumeHeroCard` automatically fetches active learning session (`/api/v1/user/learning-progress/active`). If an active module exists, it surfaces the continuing lesson with progress bar.
- **Session Timeout & Re-auth:** Admin or student token expiry does not break the public landing view; public CMS content falls back gracefully to static bundled translations.

---

## 5. Edge & Resilience Protocols

1. **Network Disconnection / Offline Mode:**
   - Public view caches course catalog and static copy. If the user disconnects, browsing remains functional.
   - TanStack Query retains query cache (`staleTime: 5 * 60 * 1000`).
2. **CMS Service Degradation Fallback:**
   - If `GET /api/v1/cms/landing/public` fails or times out, `usePublicLandingCms()` gracefully falls back to static `messages/ar.json` dictionaries without throwing exceptions or showing broken UI placeholders.
3. **Countdown Clock Clock-Skew Reconciliation:**
   - Client countdown clock calculates drift against `serverTimeUtc` returned by the backend, ensuring accurate draw termination even if the user's device clock is altered.

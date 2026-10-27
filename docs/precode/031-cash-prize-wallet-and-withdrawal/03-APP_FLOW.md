# 03 — App Flow & UX State Machine (`03-APP_FLOW.md`): Cash Prize Wallet, Promotional Award Ledger & Admin-Coordinated Withdrawal (`031-cash-prize-wallet-and-withdrawal`)

## 1. Route & Endpoint Map

| Surface / Layer | Route / Endpoint | Access Guard | Purpose |
| :--- | :--- | :--- | :--- |
| **Learner Wallet & Tickets Page** | `/[locale]/tickets` (`#wallet`) | Authenticated Learner (`auth:sanctum`) | Displays **My Cash Wallet & Prizes (`محفظتي النقدية والجوائز`)** at the top (`#wallet`), Withdrawal Request Modal trigger, Granted Cash Prizes list, Withdrawal Requests history, and Draw Tickets below. |
| **Learner Affiliate Wallet Page** | `/[locale]/affiliate` | Authenticated Learner (`auth:sanctum`) | Displays unified Wallet KPIs (including promotional cash awards), Referral tools, Ledger table (`promotional_award_credit` included), and Withdrawal Request Modal. |
| **Admin Awards Page** | `/[locale]/admin/awards` | `AdminGuard` (`grant_promotional_award`) | Admin form to grant promotional awards (`valuation_usd_cents`), which now atomically credits the recipient's wallet ledger. |
| **Admin Payouts Queue** | `/[locale]/admin/payouts` | `AdminGuard` (`settle_affiliate_payout`) | Admin table & mobile cards to review user withdrawal requests, view recipient contact details/notes, and Settle (`تسوية`) or Reject (`رفض`) requests. |
| **Tickets & Wallet API** | `GET /api/v1/user/tickets` | `auth:sanctum` | Syncs promotional awards to ledger and returns `wallet` summary, `promotional_awards`, `recent_payouts`, `total_tickets`, `active_draws`, and `tickets`. |
| **Withdrawal Request API** | `POST /api/v1/affiliate/payouts/request` | `auth:sanctum` (Verified User) | Locks user balance, creates `AffiliatePayout` + `payout_debit` ledger entry, and notifies Admins via in-app Notification Box + Email. |

---

## 2. Mermaid UX & Financial State Machine

```mermaid
flowchart TD
    A["Admin Grants $10 Promotional Award in /admin/awards"] -->|"PromotionalAwardService::grant()"| B[("MySQL: promotional_awards + affiliate_ledger_entries")]
    B -->|"PromotionalAwardGrantedNotification"| C["User Notification Box: 'View Wallet & Cash Prize'"]
    C -->|"Clicks Notification (/tickets#wallet)"| D["/[locale]/tickets#wallet: My Cash Wallet & Prizes ($10.00 USD)"]
    D -->|"Clicks 'Request Cash Withdrawal & Contact Admin'"| E["PayoutRequestModal (No WhatsApp — Trusted Channels + Contact Info)"]
    E -->|"POST /api/v1/affiliate/payouts/request"| F{"Validate Balance & Lock User Row"}
    F -->|"Valid ($10.00 <= Available)"| G[("Create AffiliatePayout (requested) + payout_debit (-$10.00)")]
    F -->|"Insufficient Balance / Invalid Input"| H["Inline Field Error + Viewport Scroll"]
    G -->|"DB::afterCommit"| I["Admin Notification Box (in-app) + Admin Email Alert"]
    I -->|"Admin Opens /admin/payouts"| J{"Admin Action after Contacting User"}
    J -->|"Settle with Transfer Ref"| K["Payout Status = completed + User Notified"]
    J -->|"Reject with Reason"| L["Payout Status = rejected + reversal_credit (+$10.00) Restores Wallet"]
```

---

## 3. The 5-State UI Matrix (`/[locale]/tickets#wallet` & `PayoutRequestModal`)

Every core view explicitly implements all 5 UI states:

| UI State | Visual & Behavioral Specification |
| :--- | :--- |
| **1. Idle** | Displays the **My Cash Wallet & Prizes (`محفظتي النقدية والجوائز`)** card with current Available Balance (`$10.00 USD`), Total Prizes & Earnings, Total Withdrawn, the granted prize cards (`you won — $10.00 USD`), and the primary **`طلب سحب الرصيد النقدي والتواصل مع الإدارة` / `Request Cash Withdrawal & Contact Admin`** button. |
| **2. Loading / Pending** | While `GET /api/v1/user/tickets` is fetching, renders skeleton placeholders (`animate-pulse`) for wallet balance cards and ticket cards. During `POST /api/v1/affiliate/payouts/request`, the submit button displays `<Loader2 className="animate-spin" />` (`جاري الإرسال...` / `Submitting...`) and disables inputs to prevent duplicate submissions. |
| **3. Success** | Upon submitting a withdrawal request, `PayoutRequestModal` transitions to the confirmation screen showing the generated request number (`KNZ-PAY-...`) and explaining that the Administration has been notified via in-app alert and email to coordinate the transfer. React Query invalidates `['learner', 'tickets']`, `['affiliate', 'dashboard']`, `['affiliate', 'ledger']`, and `['affiliate', 'payouts']` so the updated balance (`$0.00`) and pending withdrawal request row appear immediately. |
| **4. Error / Rejection** | If `401 Unauthorized`, renders the Sign-In prompt card with `redirect=/tickets`. If `422 Unprocessable Entity` in `PayoutRequestModal` (e.g., missing full name, missing contact phone/email, or amount exceeding balance), displays inline error feedback under the offending field and scrolls it into viewport center. If `500` network error on `/tickets`, renders the retry card with an **`إعادة المحاولة` / `Retry`** button. |
| **5. Empty** | When a user has `$0.00` wallet balance and `0` promotional awards, the Wallet section displays `$0.00 USD` with an informative note explaining that cash prizes and promotional rewards granted to their account appear here and can be withdrawn by contacting the Admin. When `tickets` is empty (`0` draw tickets), the Draw Tickets section below still renders its empty state independently so a user with a `$10.00` cash prize and `0` draw tickets clearly sees their `$10.00` prize in the Wallet section! |

---

## 4. Session & Auth Sequence

1. **Authenticated Token Resolution**: `useLearnerTickets` and `useAffiliatePayouts` attach `Authorization: Bearer <knzin_auth_token>` and `X-Locale: <ar|en>` on all requests.
2. **Unauthenticated Guard**: If no token exists or the backend returns `401`, `TicketsPageView` and `TicketLedgerDrawer` display a clean Sign-In prompt redirecting to `/auth/login?redirect=/tickets`.
3. **Verified Account Guard on Withdrawal**: `AffiliatePayoutController::requestPayout` rejects unverified guest tokens (`403 ERR_FORBIDDEN`) while allowing any authenticated learner/winner to submit a withdrawal request.

---

## 5. Edge & Resilience Protocols

- **Resilient Admin Notification Delivery (SMTP Firewall / Timeout Guard)**:
  - On Render Free Tier or restricted networks where outbound SMTP may time out, `AffiliatePayoutService::requestPayout()` wraps `$admin->notify($notification)` in a `try / catch (\Throwable $e)` block that logs a warning and immediately executes `$admin->notifyNow($notification, ['database'])`. This guarantees that the Admin's in-app Notification Box (`مركز الإشعارات`) always receives the withdrawal alert and the user's `POST /api/v1/affiliate/payouts/request` always succeeds (`201 Created`).
- **Retroactive Idempotent Award Sync**:
  - If an award was granted prior to this release (such as the user's `$10.00` `"you won"` award on Render), `PromotionalAwardService::syncUserPromotionalAwardsToLedger()` checks `AffiliateLedgerEntry::where('idempotency_key', "promotional_award_{$award->id}")->exists()` and inserts the missing credit row inside a transaction with `recordNotFound` / duplicate-key safety.

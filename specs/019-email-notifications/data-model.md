# Phase 1 Data Model: Email Automation, Transactional Notifications & Marketing Broadcast List (`019-email-notifications`)

**Date**: 2026-10-17  
**Branch**: `019-email-notifications`

---

## 1. MySQL / SQLite Schema Changes

### 1.1 `admin_broadcasts` Table Extension (`database/migrations/2026_03_20_100000_add_target_segment_to_admin_broadcasts_table.php`)

| Column | Type | Nullable | Default | Index | Purpose |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `target_segment` | `varchar(64)` | `NO` | `'all_learners'` | `admin_broadcasts_segment_created_idx (target_segment, created_at)` | Records which of the 5 canonical audience segments (`all_learners`, `course_buyers`, `ticket_holders`, `active_draw_ticket_holders`, `affiliates`) was targeted by the campaign. |

### 1.2 `App\Models\AdminBroadcast` (`backend/app/Models/AdminBroadcast.php`)
- **Added to `$fillable`**: `'target_segment'`

---

## 2. Deterministic Notification Entities (`notifications` Table)

All 7 email/in-app notification classes persist to Laravel's `notifications` table (`id` UUID PK, `type`, `notifiable_type`, `notifiable_id`, `data` JSON, `read_at`, `created_at`) using deterministic UUIDv5 (`Ramsey\Uuid\Uuid::uuid5(Uuid::NAMESPACE_OID, $seed)`):

### 2.1 `LiveDrawAlertNotification`
- **UUIDv5 Seed**: `"draw_15m:{$draw->id}:{$user->id}"`
- **Channels**: `['database', 'mail']` (`ShouldQueue`)
- **`data` JSON Schema**:
  ```json
  {
    "category": "transactional",
    "title_ar": "السحب المباشر سيبدأ خلال 15 دقيقة!",
    "title_en": "Live Draw starts in 15 minutes!",
    "body_ar": "السحب على جائزة {title_ar} سيبدأ قريباً. لديك {active_ticket_count} تذكرة نشطة مؤهلة!",
    "body_en": "The live draw for {title_en} is starting soon. You have {active_ticket_count} active eligible tickets!",
    "action_type": "navigate",
    "action_url": "/draws",
    "entity_type": "draw",
    "entity_id": "uuid",
    "metadata": {
      "draw_id": "uuid",
      "tier": "daily",
      "title_en": "Weekly Bronze Draw",
      "ends_at": "2026-10-17T18:00:00+00:00",
      "active_ticket_count": 12,
      "sample_serials": ["#KNZ-10001", "#KNZ-10002"]
    }
  }
  ```

### 2.2 `AffiliatePayoutStatusNotification` (NEW)
- **UUIDv5 Seed**: `"affiliate_payout:{$payout->id}:{$eventType}"` where `$eventType` $\in$ `{'settled', 'rejected', 'manual_zeroed'}`
- **Channels**: `['database', 'mail']` (`ShouldQueue`)
- **`data` JSON Schema**:
  ```json
  {
    "category": "transactional",
    "title_ar": "تمت تسوية أرباح التسويق بالعمولة",
    "title_en": "Your Affiliate Payout Has Been Settled",
    "body_ar": "تم تحويل مبلغ $25.00 USD للطلب رقم KNZ-PAY-2026-A1B2C3 (مرجع التحويل: WU-998877).",
    "body_en": "Your affiliate payout #KNZ-PAY-2026-A1B2C3 of $25.00 USD has been settled (Ref: WU-998877).",
    "action_type": "navigate",
    "action_url": "/affiliate",
    "entity_type": "payout",
    "entity_id": "7",
    "metadata": {
      "payout_id": 7,
      "payout_number": "KNZ-PAY-2026-A1B2C3",
      "event_type": "settled",
      "amount_cents": 2500,
      "amount_usd": "25.00",
      "currency": "USD",
      "admin_reference_number": "WU-998877",
      "rejection_reason": null,
      "admin_notes": null
    }
  }
  ```

### 2.2b `AffiliateCommissionEarnedNotification` (NEW — "إشعار الفرحة الفوري")
- **UUIDv5 Seed**: `"affiliate_commission_earned:{$entry->id}"`
- **Channels**: `['database', 'mail']` (`ShouldQueue`)
- **Trigger Point**: `AffiliateCommissionService::creditSalesCommission(Order $order)` inside `DB::afterCommit()` when a new `sales_commission` ledger entry is minted (`$0.80` on a `$2.00` part or `$4.00` on a `$10.00` bundle).
- **`data` JSON Schema**:
  ```json
  {
    "category": "transactional",
    "title_ar": "🎉 مبروك! ربحك زاد $4.00 الآن",
    "title_en": "🎉 Congrats! You just earned $4.00 (40% commission)",
    "body_ar": "تمت إضافة عمولة فورية بقيمة $4.00 (40%) إلى رصيدك بسبب عملية شراء جديدة. رصيدك المتاح الآن: $12.80.",
    "body_en": "An instant 40% commission of $4.00 was added to your balance from a new referral purchase. Available balance: $12.80.",
    "action_type": "navigate",
    "action_url": "/affiliate",
    "entity_type": "affiliate_commission",
    "entity_id": "42",
    "metadata": {
      "ledger_entry_id": 42,
      "order_id": "uuid",
      "order_number": "KNZ-ORD-2026-0001",
      "commission_cents": 400,
      "commission_usd": "$4.00",
      "available_balance_cents": 1280,
      "available_balance_usd": "$12.80",
      "currency": "USD"
    }
  }
  ```

### 2.3 `WinnerKycNotification` (Canonical Seed & `updateWinnerMetadata` Hook)
- **UUIDv5 Seed**: `"winner_kyc:{$winner->id}"`
- **Channels**: `['database', 'mail']` (`ShouldQueue`)
- **Trigger Points**:
  1. `DrawLifecycleService::complete()` (`DB::afterCommit`)
  2. `DrawLifecycleService::updateWinnerMetadata()` (`DB::afterCommit` when `$matchedTicket?->user` holds a real non-reserve ticket `source_type != 'admin_reserve'`; clears any prior `winner_kyc:{$winner->id}` row if `winning_ticket_serial` changed)

### 2.4 `OrderConfirmationNotification` (USD-Pure Sanitization)
- **UUIDv5 Seed**: `"order_confirmed:{$order->id}:{$order->user_id}"`
- **Channels**: `['database', 'mail']` (`ShouldQueue`)
- **USD Formatting Rule**: Computes `'$' . number_format($order->total_amount_cents / 100, 2)` and overrides `display_price_label` whenever `display_price_label` is empty or contains `IQD`, `د.ع`, or `دينار`.

### 2.5 `AdminBroadcastNotification`
- **UUIDv5 Seed**: `"broadcast:{$broadcast->id}:{$user->id}"`
- **Channels**: Maps `$broadcast->channels` (`'in_app' => 'database'`, `'email' => 'mail'`) with `ShouldQueue` and signed unsubscribe link (`api.v1.notifications.unsubscribe`).

---

## 3. Canonical Audience Segments (`AdminBroadcastController`)

| Segment Key | Query Definition on `App\Models\User` |
| :--- | :--- |
| `all_learners` | `where('status', 'active')` |
| `course_buyers` | `where('status', 'active')->whereHas('orders', fn ($q) => $q->where('status', 'completed'))` |
| `ticket_holders` | `where('status', 'active')->whereHas('tickets', fn ($q) => $q->whereNull('source_type')->orWhere('source_type', '!=', 'admin_reserve'))` |
| `active_draw_ticket_holders` | `where('status', 'active')->whereHas('tickets', fn ($q) => $q->where('status', 'active')->where(fn ($sq) => $sq->whereNull('source_type')->orWhere('source_type', '!=', 'admin_reserve')))` |
| `affiliates` | `where('status', 'active')->where(fn ($q) => $q->whereHas('referredUsers')->orWhereHas('affiliateLedgerEntries'))` |

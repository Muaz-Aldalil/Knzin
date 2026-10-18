<?php

namespace App\Notifications;

use App\Models\AffiliateLedgerEntry;
use App\Models\Order;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Ramsey\Uuid\Uuid;

class AffiliateCommissionEarnedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public AffiliateLedgerEntry $entry,
        public Order $order,
        public int $availableBalanceCents = 0
    ) {
        $this->id = Uuid::uuid5(
            Uuid::NAMESPACE_OID,
            "affiliate_commission_earned:{$entry->id}"
        )->toString();
    }

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        $this->id = Uuid::uuid5(
            Uuid::NAMESPACE_OID,
            "affiliate_commission_earned:{$this->entry->id}"
        )->toString();

        return ['database', 'mail'];
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        $commissionUsd = '$' . number_format($this->entry->amount_cents / 100, 2);
        $orderTotalUsd = '$' . number_format($this->order->total_amount_cents / 100, 2);
        $availableBalanceUsd = '$' . number_format($this->availableBalanceCents / 100, 2);
        $affiliateUrl = rtrim((string) config('app.frontend_url', 'http://localhost:3000'), '/') . '/affiliate';

        return (new MailMessage)
            ->subject("🎉 مبروك! ربحت عمولة فورية 40% ({$commissionUsd} USD) من منصة كنزين | Instant 40% Commission Earned")
            ->greeting("مبارك يا {$notifiable->display_name}! 🎉")
            ->line("إشعار الفرحة الفوري: تمت عملية شراء جديدة بقيمة {$orderTotalUsd} USD عبر رابط الإحالة الخاص بك!")
            ->line("تم إيداع عمولتك الفورية بنسبة 40% بقيمة {$commissionUsd} USD مباشرة في حسابك (الطلب رقم {$this->order->order_number}).")
            ->line("رصيدك المتاح للسحب الآن: {$availableBalanceUsd} USD.")
            ->action('عرض أرباحي في بوابة الشركاء / View My Earnings', $affiliateUrl)
            ->line("استمر في مشاركة رابطك لزيادة أرباحك الفورية وفرصك في السحوبات الكبرى!")
            ->view('emails.layout', [
                'badgeLabel' => '40% INSTANT COMMISSION',
                'calloutLabel' => 'إشعار الفرحة الفوري — عمولتك المضافة الآن (40%)',
                'calloutValue' => "{$commissionUsd} USD",
                'calloutMeta' => "الطلب: {$this->order->order_number} | الرصيد المتاح الآن: {$availableBalanceUsd} USD",
            ]);
    }

    /**
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $commissionUsd = '$' . number_format($this->entry->amount_cents / 100, 2);
        $availableBalanceUsd = '$' . number_format($this->availableBalanceCents / 100, 2);

        return [
            'category' => 'transactional',
            'title_ar' => "🎉 مبروك! ربحك زاد {$commissionUsd} الآن",
            'title_en' => "🎉 Congrats! You just earned {$commissionUsd} (40% commission)",
            'body_ar' => "تمت إضافة عمولة فورية بقيمة {$commissionUsd} (40%) إلى رصيدك بسبب عملية شراء جديدة. رصيدك المتاح الآن: {$availableBalanceUsd}.",
            'body_en' => "An instant 40% commission of {$commissionUsd} was added to your balance from a new referral purchase. Available balance: {$availableBalanceUsd}.",
            'action_type' => 'navigate',
            'action_url' => '/affiliate',
            'entity_type' => 'affiliate_commission',
            'entity_id' => (string) $this->entry->id,
            'metadata' => [
                'ledger_entry_id' => $this->entry->id,
                'order_id' => (string) $this->order->id,
                'order_number' => $this->order->order_number,
                'commission_cents' => (int) $this->entry->amount_cents,
                'commission_usd' => $commissionUsd,
                'available_balance_cents' => $this->availableBalanceCents,
                'available_balance_usd' => $availableBalanceUsd,
                'currency' => 'USD',
            ],
        ];
    }
}

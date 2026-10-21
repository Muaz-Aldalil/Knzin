<?php

namespace App\Notifications;

use App\Models\AffiliatePayout;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Ramsey\Uuid\Uuid;

class AffiliatePayoutStatusNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public AffiliatePayout $payout,
        public string $eventType = 'settled',
        public ?int $overrideAmountCents = null,
        public ?string $recipientId = null
    ) {
        $key = $this->eventType === 'requested_admin' && $this->recipientId
            ? "affiliate_payout:{$payout->id}:{$eventType}:{$this->recipientId}"
            : "affiliate_payout:{$payout->id}:{$eventType}";

        $this->id = Uuid::uuid5(Uuid::NAMESPACE_OID, $key)->toString();
    }

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        $key = $this->eventType === 'requested_admin'
            ? "affiliate_payout:{$this->payout->id}:{$this->eventType}:{$notifiable->id}"
            : "affiliate_payout:{$this->payout->id}:{$this->eventType}";

        $this->id = Uuid::uuid5(Uuid::NAMESPACE_OID, $key)->toString();

        return ['database', 'mail'];
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        $effectiveCents = $this->overrideAmountCents ?? (int) $this->payout->amount_cents;
        $amountFormatted = '$' . number_format($effectiveCents / 100, 2) . ' USD';
        $payoutNumber = $this->payout->payout_number;
        $affiliateUrl = rtrim((string) config('app.frontend_url', 'http://localhost:3000'), '/') . '/affiliate';

        if ($this->eventType === 'requested_admin') {
            $affiliateName = $this->payout->user?->display_name ?? 'شريك كنزين';
            $adminUrl = rtrim((string) config('app.frontend_url', 'http://localhost:3000'), '/') . '/admin';

            return (new MailMessage)
                ->subject("💸 طلب سحب أرباح عمولة جديد #{$payoutNumber} ({$amountFormatted}) | New Affiliate Payout Request")
                ->greeting("مرحباً {$notifiable->display_name}")
                ->line("قدّم الشريك {$affiliateName} طلب سحب أرباح تسويق بالعمولة رقم #{$payoutNumber} بقيمة {$amountFormatted}.")
                ->action('مراجعة وتسوية الطلب في لوحة الإدارة / Review Payout Request', $adminUrl);
        }

        if ($this->eventType === 'rejected') {
            $reason = $this->payout->rejection_reason ?: ($this->payout->admin_notes ?: 'يرجى مراجعة بيانات الاستلام والمحاولة مجدداً.');

            return (new MailMessage)
                ->subject("تحديث حالة طلب سحب الأرباح #{$payoutNumber} | Payout Request Update")
                ->greeting("مرحباً {$notifiable->display_name}")
                ->line("تعذر إتمام طلب سحب أرباح التسويق بالعمولة رقم {$payoutNumber} بقيمة {$amountFormatted}.")
                ->line("سبب الرفض: {$reason}")
                ->line("تمت إعادة المبلغ بالكامل ({$amountFormatted}) إلى رصيدك المتاح في محفظة المسوقين.")
                ->action('مراجعة محفظة الشركاء / View Partner Wallet', $affiliateUrl)
                ->line("شكراً لكونك شريك نجاح في منصة كَنزين.")
                ->view('emails.layout', [
                    'badgeLabel' => 'PAYOUT RETURNED',
                    'calloutLabel' => 'المبلغ المسترد إلى رصيدك المتاح',
                    'calloutValue' => $amountFormatted,
                    'calloutMeta' => "رقم الطلب: {$payoutNumber} — السبب: {$reason}",
                ]);
        }

        $ref = $this->payout->admin_reference_number ?: 'MANUAL-TRANSFER';
        $subject = $this->eventType === 'manual_zeroed'
            ? "تأكيد تحويل وتصفير رصيد أرباح العمولة ({$amountFormatted}) | Affiliate Balance Settled"
            : "تمت تسوية أرباح التسويق بالعمولة #{$payoutNumber} ({$amountFormatted}) | Affiliate Payout Settled";

        return (new MailMessage)
            ->subject($subject)
            ->greeting("مبارك يا {$notifiable->display_name}!")
            ->line("تم تحويل وتسوية أرباح التسويق بالعمولة الخاصة بك بقيمة {$amountFormatted} بنجاح.")
            ->line("رقم طلب التسوية: {$payoutNumber} | مرجع التحويل: {$ref}")
            ->action('عرض سجل الأرباح / View Affiliate Dashboard', $affiliateUrl)
            ->line("استمر في مشاركة رابط الإحالة الخاص بك لكسب 40% عمولة فورية على كل عملية شراء!")
            ->view('emails.layout', [
                'badgeLabel' => 'PAYOUT SETTLED',
                'calloutLabel' => 'المبلغ المحول والمسوى بالدولار',
                'calloutValue' => $amountFormatted,
                'calloutMeta' => "رقم التسوية: {$payoutNumber} | المرجع: {$ref}",
            ]);
    }

    /**
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $effectiveCents = $this->overrideAmountCents ?? (int) $this->payout->amount_cents;
        $amountNumber = number_format($effectiveCents / 100, 2, '.', '');
        $amountDisplay = '$' . $amountNumber . ' USD';
        $payoutNumber = $this->payout->payout_number;
        $ref = $this->payout->admin_reference_number;

        if ($this->eventType === 'requested_admin') {
            $affiliateName = $this->payout->user?->display_name ?? 'شريك كنزين';

            return [
                'category' => 'admin_ops',
                'title_ar' => "💸 طلب سحب أرباح شريك جديد (#{$payoutNumber})",
                'title_en' => "💸 New Affiliate Payout Request (#{$payoutNumber})",
                'body_ar' => "قدّم الشريك {$affiliateName} طلب سحب أرباح عمولة بقيمة {$amountDisplay}. انقر لمراجعة وتسوية الطلب.",
                'body_en' => "Partner {$affiliateName} submitted an affiliate payout request of {$amountDisplay}. Click to review and settle.",
                'action_type' => 'navigate',
                'action_url' => '/admin',
                'entity_type' => 'payout',
                'entity_id' => (string) $this->payout->id,
                'metadata' => [
                    'payout_id' => $this->payout->id,
                    'payout_number' => $payoutNumber,
                    'event_type' => $this->eventType,
                    'amount_cents' => $effectiveCents,
                    'amount_usd' => $amountNumber,
                    'currency' => 'USD',
                    'affiliate_name' => $affiliateName,
                ],
            ];
        }

        if ($this->eventType === 'rejected') {
            $reason = $this->payout->rejection_reason ?: $this->payout->admin_notes;

            return [
                'category' => 'transactional',
                'title_ar' => 'تحديث بخصوص طلب سحب أرباح العمولة',
                'title_en' => 'Affiliate Payout Request Returned',
                'body_ar' => "تم رفض طلب السحب رقم {$payoutNumber} بقيمة {$amountDisplay} وإعادة الرصيد إلى محفظتك المتاحة.",
                'body_en' => "Your affiliate payout #{$payoutNumber} of {$amountDisplay} was rejected and restored to your available balance.",
                'action_type' => 'navigate',
                'action_url' => '/affiliate',
                'entity_type' => 'payout',
                'entity_id' => (string) $this->payout->id,
                'metadata' => [
                    'payout_id' => $this->payout->id,
                    'payout_number' => $payoutNumber,
                    'event_type' => $this->eventType,
                    'amount_cents' => $effectiveCents,
                    'amount_usd' => $amountNumber,
                    'currency' => 'USD',
                    'admin_reference_number' => $ref,
                    'rejection_reason' => $reason,
                    'admin_notes' => $this->payout->admin_notes,
                ],
            ];
        }

        return [
            'category' => 'transactional',
            'title_ar' => 'تمت تسوية أرباح التسويق بالعمولة',
            'title_en' => 'Your Affiliate Payout Has Been Settled',
            'body_ar' => "تم تحويل مبلغ {$amountDisplay} للطلب رقم {$payoutNumber}" . ($ref ? " (مرجع التحويل: {$ref})." : '.'),
            'body_en' => "Your affiliate payout #{$payoutNumber} of {$amountDisplay} has been settled" . ($ref ? " (Ref: {$ref})." : '.'),
            'action_type' => 'navigate',
            'action_url' => '/affiliate',
            'entity_type' => 'payout',
            'entity_id' => (string) $this->payout->id,
            'metadata' => [
                'payout_id' => $this->payout->id,
                'payout_number' => $payoutNumber,
                'event_type' => $this->eventType,
                'amount_cents' => $effectiveCents,
                'amount_usd' => $amountNumber,
                'currency' => 'USD',
                'admin_reference_number' => $ref,
                'rejection_reason' => null,
                'admin_notes' => $this->payout->admin_notes,
            ],
        ];
    }
}

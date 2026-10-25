<?php

declare(strict_types=1);

namespace App\Notifications;

use App\Models\WinnerPrizeClaim;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Ramsey\Uuid\Uuid;

class WinnerClaimResponseNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public WinnerPrizeClaim $claim,
        public string $responseKey = 'v1'
    ) {
        $this->id = Uuid::uuid5(
            Uuid::NAMESPACE_OID,
            "winner_claim_response:{$claim->id}:{$claim->status}:{$responseKey}"
        )->toString();
    }

    public function via(object $notifiable): array
    {
        $this->id = Uuid::uuid5(
            Uuid::NAMESPACE_OID,
            "winner_claim_response:{$this->claim->id}:{$this->claim->status}:{$this->responseKey}"
        )->toString();

        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $serialParam = urlencode((string) $this->claim->winning_ticket_serial);
        $url = config('app.frontend_url', config('app.url')) . "/account/kyc?serial={$serialParam}";
        [$titleAr] = $this->resolveCopy();

        return (new MailMessage)
            ->subject("{$titleAr} | KNZiN Prize Fulfillment")
            ->greeting("مرحباً {$this->claim->full_name}")
            ->line("تحديث بخصوص طلب استلام جائزتك رقم {$this->claim->claim_number} للتذكرة الفائزة {$this->claim->winning_ticket_serial}:")
            ->line($this->claim->admin_response_message ?: 'تم تحديث حالة طلبك من قبل فريق تسليم الجوائز.')
            ->action('عرض رد الإدارة وتفاصيل الجائزة / View Admin Response', $url)
            ->view('emails.layout', [
                'badgeLabel' => 'PRIZE CLAIM UPDATE',
                'calloutLabel' => 'تحديث حالة طلب استلام الجائزة',
                'calloutValue' => (string) $this->claim->winning_ticket_serial,
                'calloutMeta' => "رقم الطلب: {$this->claim->claim_number} | الحالة: " . strtoupper((string) $this->claim->status),
                'serialBadges' => [(string) $this->claim->winning_ticket_serial],
            ]);
    }

    public function toArray(object $notifiable): array
    {
        [$titleAr, $titleEn, $defaultBodyAr, $defaultBodyEn] = $this->resolveCopy();
        $customMessage = trim((string) $this->claim->admin_response_message);
        $serialParam = urlencode((string) $this->claim->winning_ticket_serial);

        return [
            'category' => 'transactional',
            'title_ar' => $titleAr,
            'title_en' => $titleEn,
            'body_ar' => $customMessage !== '' ? $customMessage : $defaultBodyAr,
            'body_en' => $customMessage !== '' ? $customMessage : $defaultBodyEn,
            'action_type' => 'navigate',
            'action_url' => "/account/kyc?serial={$serialParam}",
            'entity_type' => 'winner_claim_response',
            'entity_id' => (string) $this->claim->id,
            'metadata' => [
                'claim_id' => (string) $this->claim->id,
                'claim_number' => (string) $this->claim->claim_number,
                'status' => (string) $this->claim->status,
                'winning_ticket_serial' => (string) $this->claim->winning_ticket_serial,
                'admin_response_message' => $customMessage ?: null,
                'payout_reference' => $this->claim->payout_reference,
                'prize_valuation_usd' => (int) $this->claim->prize_valuation_usd,
            ],
        ];
    }

    /**
     * @return array{0: string, 1: string, 2: string, 3: string}
     */
    protected function resolveCopy(): array
    {
        $serial = $this->claim->winning_ticket_serial;

        return match ($this->claim->status) {
            'contacted' => [
                "📞 تحديث طلب جائزتك ({$serial}): جاري التواصل والتنسيق",
                "📞 Prize Claim Update ({$serial}): Coordination in Progress",
                "قام فريق تسليم الجوائز بمراجعة طلبك للتذكرة {$serial} وجاري التواصل معك لاستكمال تسليم الجائزة.",
                "Our prize fulfillment team reviewed your claim for ticket {$serial} and is coordinating delivery with you.",
            ],
            'approved' => [
                "✅ تم توثيق هويتك واعتماد طلب الجائزة ({$serial})",
                "✅ KYC Verified & Prize Claim Approved ({$serial})",
                "تم التحقق من بيانات هويتك الرسمية بنجاح للتذكرة الفائزة {$serial}. جاري إتمام إجراءات تحويل الجائزة.",
                "Your KYC identity verification for winning ticket {$serial} has been officially approved. Prize payout is being finalized.",
            ],
            'delivered' => [
                "🎉 تم تسليم جائزتك رسمياً للتذكرة ({$serial})",
                "🎉 Your Prize Has Been Officially Delivered ({$serial})",
                "مبارك لك! تم إتمام تسليم جائزتك رسمياً للتذكرة {$serial}." . ($this->claim->payout_reference ? " رقم المرجع: {$this->claim->payout_reference}" : ''),
                "Congratulations! Your prize for ticket {$serial} has been officially delivered." . ($this->claim->payout_reference ? " Reference: {$this->claim->payout_reference}" : ''),
            ],
            'rejected' => [
                "⚠️ يرجى مراجعة وتحديث بيانات استلام الجائزة ({$serial})",
                "⚠️ Action Required: Update Your Prize Claim Details ({$serial})",
                "يرجى مراجعة ملاحظة الإدارة وتحديث بيانات الهوية أو رقم الهاتف للتذكرة الفائزة {$serial}.",
                "Please review the admin note and update your identity or phone details for winning ticket {$serial}.",
            ],
            default => [
                "📋 تحديث من إدارة الجوائز بخصوص تذكرتك ({$serial})",
                "📋 Prize Fulfillment Update for Ticket ({$serial})",
                "تم إضافة رد جديد من إدارة تسليم الجوائز بخصوص طلبك للتذكرة {$serial}.",
                "A new response from the prize fulfillment team was posted for your ticket {$serial}.",
            ],
        };
    }
}

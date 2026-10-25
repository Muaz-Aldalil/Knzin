<?php

declare(strict_types=1);

namespace App\Notifications;

use App\Models\User;
use App\Models\WinnerPrizeClaim;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Ramsey\Uuid\Uuid;

class WinnerClaimSubmittedAdminNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public WinnerPrizeClaim $claim,
        public User $admin,
        public string $versionKey = 'v1'
    ) {
        $this->id = Uuid::uuid5(
            Uuid::NAMESPACE_OID,
            "winner_claim_admin:{$claim->id}:{$versionKey}:{$admin->id}"
        )->toString();
    }

    public function via(object $notifiable): array
    {
        $this->id = Uuid::uuid5(
            Uuid::NAMESPACE_OID,
            "winner_claim_admin:{$this->claim->id}:{$this->versionKey}:{$notifiable->id}"
        )->toString();

        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $url = config('app.frontend_url', config('app.url')) . '/admin/winner-claims';

        return (new MailMessage)
            ->subject("🏆 طلب استلام جائزة وتوثيق هوية جديد | Winner Claim #{$this->claim->claim_number}")
            ->greeting("مرحباً {$notifiable->display_name}")
            ->line("قام الفائز {$this->claim->full_name} بإرسال نموذج التحقق من الهوية واستلام الجائزة (KYC):")
            ->line("رقم التذكرة الفائزة: {$this->claim->winning_ticket_serial}")
            ->line("رقم الهاتف للتواصل: {$this->claim->phone}")
            ->line("المحافظة / المدينة: {$this->claim->governorate}")
            ->action('مراجعة الطلب والرد على الفائز / Review Winner Claim', $url);
    }

    public function toArray(object $notifiable): array
    {
        $usdLabel = $this->claim->prize_valuation_usd > 0
            ? ('$' . number_format((int) $this->claim->prize_valuation_usd) . ' USD')
            : '';

        return [
            'category' => 'admin_ops',
            'title_ar' => "🏆 طلب استلام جائزة جديد ({$this->claim->winning_ticket_serial})",
            'title_en' => "🏆 New Winner Prize Claim ({$this->claim->winning_ticket_serial})",
            'body_ar' => "أرسل الفائز {$this->claim->full_name} بيانات الهوية ورقم الهاتف ({$this->claim->phone}) لاستلام الجائزة {$usdLabel}. اضغط للمراجعة والرد.",
            'body_en' => "Winner {$this->claim->full_name} submitted KYC & phone ({$this->claim->phone}) to claim prize {$usdLabel}. Click to review & respond.",
            'action_type' => 'navigate',
            'action_url' => "/admin/winner-claims?claim={$this->claim->id}",
            'entity_type' => 'winner_claim',
            'entity_id' => (string) $this->claim->id,
            'metadata' => [
                'claim_id' => (string) $this->claim->id,
                'claim_number' => (string) $this->claim->claim_number,
                'winning_ticket_serial' => (string) $this->claim->winning_ticket_serial,
                'full_name' => (string) $this->claim->full_name,
                'phone' => (string) $this->claim->phone,
                'governorate' => (string) $this->claim->governorate,
                'prize_valuation_usd' => (int) $this->claim->prize_valuation_usd,
            ],
        ];
    }
}

<?php

declare(strict_types=1);

namespace App\Notifications;

use App\Models\PromotionalAward;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Ramsey\Uuid\Uuid;

class PromotionalAwardGrantedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public PromotionalAward $award)
    {
        $this->id = Uuid::uuid5(
            Uuid::NAMESPACE_OID,
            "promotional_award:{$award->id}:{$award->recipient_user_id}"
        )->toString();
    }

    public function via(object $notifiable): array
    {
        $this->id = Uuid::uuid5(
            Uuid::NAMESPACE_OID,
            "promotional_award:{$this->award->id}:{$notifiable->id}"
        )->toString();

        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $ticketsUrl = rtrim((string) config('app.frontend_url', config('app.url')), '/') . '/tickets#wallet';
        $valuationUsd = $this->award->valuation_usd_cents !== null
            ? ('$' . number_format(((int) $this->award->valuation_usd_cents) / 100, 2) . ' USD')
            : null;

        return (new MailMessage)
            ->subject("🎁 مبروك! تم منحك مكافأة تشجيعية من منصة كنزين: {$this->award->award_title} | Promotional Award Granted")
            ->greeting("مبارك لك يا {$notifiable->display_name}! 🎁")
            ->line("يسعدنا إبلاغك بأن إدارة منصة كنزين منحتك مكافأة تشجيعية خاصة: {$this->award->award_title}" . ($valuationUsd ? " وتمت إضافة مبلغ ({$valuationUsd}) إلى محفظتك النقدية." : '.'))
            ->line($this->award->award_details ?: "سبب المنح: {$this->award->reason}")
            ->action('عرض محفظتي النقدية ومكافآتي / View My Cash Wallet & Awards', $ticketsUrl)
            ->line("يمكنك طلب سحب رصيدك النقدي من قسم محفظتي للتنسيق مع الإدارة واستلام المبلغ عبر القنوات المعتمدة.")
            ->view('emails.layout', [
                'badgeLabel' => 'PROMOTIONAL AWARD',
                'calloutLabel' => 'مكافأة تشجيعية مضافة إلى محفظتك النقدية',
                'calloutValue' => $valuationUsd ?: (string) $this->award->award_title,
                'calloutMeta' => (string) ($this->award->award_details ?: $this->award->reason),
            ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $valuationUsd = $this->award->valuation_usd_cents !== null
            ? ('$' . number_format(((int) $this->award->valuation_usd_cents) / 100, 2) . ' USD')
            : null;

        return [
            'category' => 'transactional',
            'title_ar' => "🎁 مكافأة تشجيعية جديدة: {$this->award->award_title}",
            'title_en' => "🎁 Promotional Award Granted: {$this->award->award_title}",
            'body_ar' => "تم منحك مكافأة تشجيعية ({$this->award->award_title})" . ($valuationUsd ? " بقيمة {$valuationUsd} وإضافتها إلى محفظتك النقدية" : '') . ". " . ($this->award->award_details ?: $this->award->reason),
            'body_en' => "You have been granted a promotional award ({$this->award->award_title})" . ($valuationUsd ? " valued at {$valuationUsd} and credited to your cash wallet" : '') . ". " . ($this->award->award_details ?: $this->award->reason),
            'action_type' => 'navigate',
            'action_url' => '/tickets#wallet',
            'entity_type' => 'promotional_award',
            'entity_id' => (string) $this->award->id,
            'metadata' => [
                'award_id' => (string) $this->award->id,
                'draw_id' => $this->award->draw_id,
                'award_title' => (string) $this->award->award_title,
                'valuation_usd_cents' => $this->award->valuation_usd_cents,
                'valuation_usd' => $valuationUsd,
            ],
        ];
    }
}

<?php

declare(strict_types=1);

namespace App\Notifications;

use App\Models\Ticket;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Ramsey\Uuid\Uuid;

class ReferralBonusTicketNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public Ticket $ticket,
        public int $batchNumber = 1
    ) {
        $this->id = Uuid::uuid5(
            Uuid::NAMESPACE_OID,
            "referral_bonus_ticket:{$ticket->id}"
        )->toString();
    }

    public function via(object $notifiable): array
    {
        $this->id = Uuid::uuid5(
            Uuid::NAMESPACE_OID,
            "referral_bonus_ticket:{$this->ticket->id}"
        )->toString();

        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $ticketsUrl = rtrim((string) config('app.frontend_url', config('app.url')), '/') . '/tickets';
        $serial = (string) $this->ticket->serial_number;

        return (new MailMessage)
            ->subject("🎟️ تذكرة سحب مجانية جديدة من إحالاتك ({$serial}) | Referral Bonus Ticket Issued")
            ->greeting("مبارك لك يا {$notifiable->display_name}! 🎉")
            ->line("تم إصدار تذكرة سحب ترويجية مجانية جديدة في محفظتك بعد إتمام 3 مشترين للدورات عبر رابط الإحالة الخاص بك!")
            ->line("رقم تذكرتك المجانية الجديدة: {$serial}")
            ->action('عرض محفظة التذاكر / View My Tickets', $ticketsUrl)
            ->line("استمر في مشاركة رابط الإحالة الخاص بك لمضاعفة تذاكرك المجانية وفرصك في السحوبات!")
            ->view('emails.layout', [
                'badgeLabel' => 'REFERRAL BONUS TICKET',
                'calloutLabel' => 'تذكرة سحب مجانية من برنامج إحالة الأصدقاء',
                'calloutValue' => $serial,
                'calloutMeta' => "الدفعة رقم #{$this->batchNumber} (لكل 3 مشترين للدورات)",
                'serialBadges' => [$serial],
            ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $serial = (string) $this->ticket->serial_number;

        return [
            'category' => 'transactional',
            'title_ar' => "🎟️ ربحت تذكرة سحب مجانية من إحالاتك ({$serial})",
            'title_en' => "🎟️ You Earned a Free Referral Bonus Ticket ({$serial})",
            'body_ar' => "تمت إضافة تذكرة سحب ترويجية مجانية رقم {$serial} إلى محفظتك بعد إتمام 3 مشترين للدورات عبر رابط الإحالة الخاص بك.",
            'body_en' => "A free promotional draw ticket ({$serial}) has been added to your wallet for completing 3 referred course buyers via your link.",
            'action_type' => 'navigate',
            'action_url' => '/tickets',
            'entity_type' => 'referral_bonus_ticket',
            'entity_id' => (string) $this->ticket->id,
            'metadata' => [
                'ticket_id' => (string) $this->ticket->id,
                'serial_number' => $serial,
                'batch_number' => $this->batchNumber,
            ],
        ];
    }
}

<?php

namespace App\Notifications;

use App\Models\Draw;
use App\Models\DrawWinner;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Ramsey\Uuid\Uuid;

class WinnerKycNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public DrawWinner $winner, public ?Draw $draw = null)
    {
        $this->id = Uuid::uuid5(
            Uuid::NAMESPACE_OID,
            "winner_kyc:{$winner->id}"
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
            "winner_kyc:{$this->winner->id}"
        )->toString();

        if (method_exists($notifiable, 'allowsNotificationCategory')) {
            $channels = [];
            if ($notifiable->allowsNotificationCategory('prize_draw_promotions', false, 'database')) {
                $channels[] = 'database';
            }
            if ($notifiable->allowsNotificationCategory('prize_draw_promotions', false, 'mail')) {
                $channels[] = 'mail';
            }

            return $channels;
        }

        $prefs = $notifiable->notificationPreferences ?? null;
        if ($prefs && ($prefs->unsubscribed_at !== null || $prefs->prize_draw_promotions === false)) {
            return [];
        }

        return ['database', 'mail'];
    }

    /**
     * Re-verify user channel preference at worker delivery time.
     */
    public function shouldSend(object $notifiable, string $channel): bool
    {
        if (method_exists($notifiable, 'allowsNotificationCategory')) {
            return $notifiable->allowsNotificationCategory('prize_draw_promotions', refresh: true, channel: $channel);
        }

        return true;
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        $kycUrl = config('app.frontend_url', config('app.url')) . '/account/kyc';

        return (new MailMessage)
            ->subject("تهانينا! لقد فزت في سحب كنزين | You Won the KNZiN Draw!")
            ->greeting("مبارك لك يا {$notifiable->display_name}!")
            ->line("يسعدنا إبلاغك بأن تذكرتك الترويجية رقم {$this->winner->winning_ticket_serial} قد تم سحبها كفائز رسمي!")
            ->line("للمطالبة بجائزتك وتأكيد أهليتك القانونية، يرجى تقديم وثائق التحقق من الهوية (KYC) عبر حسابك الشخصي.")
            ->line("المستندات المطلوبة: بطاقة الهوية الوطنية أو جواز السفر ساري المفعول وتأكيد بيانات الاتصال.")
            ->action('إكمال التحقق من الهوية / Complete KYC Verification', $kycUrl)
            ->line("فريق كنزين يبارك لك هذا الفوز ويتمنى لك دوام النجاح.")
            ->view('emails.layout', [
                'badgeLabel' => 'OFFICIAL WINNER',
                'calloutLabel' => 'رقم التذكرة الفائزة في السحب',
                'calloutValue' => (string) $this->winner->winning_ticket_serial,
                'serialBadges' => [(string) $this->winner->winning_ticket_serial],
            ]);
    }

    /**
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $prize = $this->winner->prize ?? $this->draw?->prize;
        $draw = $this->draw ?? $this->winner->draw;
        $prizeValuationUsd = $prize && isset($prize->valuation_usd_cents)
            ? (int) round($prize->valuation_usd_cents / 100)
            : null;

        return [
            'category' => 'transactional',
            'title_ar' => "تهانينا! لقد فزت في سحب كنزين",
            'title_en' => "Congratulations! You won the KNZiN draw",
            'body_ar' => "تهانينا! لقد فازت تذكرتك رقم {$this->winner->winning_ticket_serial} بالسحب. يرجى إكمال التحقق من الهوية (KYC) لاستلام جائزتك.",
            'body_en' => "Congratulations! Your ticket #{$this->winner->winning_ticket_serial} won the draw. Please complete KYC identity verification to claim your prize.",
            'action_type' => 'navigate',
            'action_url' => "/account/kyc",
            'entity_type' => 'winner',
            'entity_id' => (string) $this->winner->id,
            'metadata' => [
                'draw_id' => $this->winner->draw_id,
                'draw_tier' => $draw?->tier,
                'prize_id' => $this->winner->prize_id,
                'prize_title_ar' => $prize?->title_ar,
                'prize_title_en' => $prize?->title_en,
                'prize_valuation_usd' => $prizeValuationUsd,
                'winning_ticket_serial' => $this->winner->winning_ticket_serial,
            ],
        ];
    }
}

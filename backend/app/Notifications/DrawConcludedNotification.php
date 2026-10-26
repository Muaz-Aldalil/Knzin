<?php

declare(strict_types=1);

namespace App\Notifications;

use App\Models\Draw;
use App\Models\DrawWinner;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\URL;
use Ramsey\Uuid\Uuid;

class DrawConcludedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public Draw $draw,
        public DrawWinner $winner,
        public ?User $user = null
    ) {
        if ($user) {
            $this->id = Uuid::uuid5(
                Uuid::NAMESPACE_OID,
                "draw_concluded:{$draw->id}:{$user->id}"
            )->toString();
        }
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
            "draw_concluded:{$this->draw->id}:{$notifiable->id}"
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
        $drawTitle = $this->draw->title_ar ?: $this->draw->title_en;
        $raffleUrl = rtrim((string) config('app.frontend_url', 'http://localhost:3000'), '/') . '/raffle';
        $unsubscribeUrl = URL::signedRoute('api.v1.notifications.unsubscribe', [
            'user' => $notifiable->id,
            'category' => 'prize_draw_promotions',
        ]);
        $winningSerial = (string) $this->winner->winning_ticket_serial;
        $maskedName = (string) ($this->winner->winner_masked_name ?: 'فائز موثق');

        return (new MailMessage)
            ->subject("نتيجة السحب الرسمي: {$drawTitle} | Official Draw Result")
            ->greeting("مرحباً {$notifiable->display_name}")
            ->line("تم إجراء السحب الرسمي على ({$drawTitle}) وإعلان التذكرة الفائزة.")
            ->line("التذكرة الفائزة: {$winningSerial} — الفائز: {$maskedName}.")
            ->action('عرض نتائج السحب / View Draw Results', $raffleUrl)
            ->line("تذاكرك النشطة تظل مؤهلة للسحوبات القادمة على منصة كنزين.")
            ->view('emails.layout', [
                'badgeLabel' => 'DRAW RESULT ANNOUNCED',
                'calloutLabel' => 'رقم التذكرة الفائزة في السحب',
                'calloutValue' => $winningSerial,
                'calloutMeta' => "السحب: {$drawTitle} | الفائز: {$maskedName}",
                'serialBadges' => [$winningSerial],
                'unsubscribeUrl' => $unsubscribeUrl,
            ]);
    }

    /**
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $prize = $this->winner->prize ?? $this->draw->prize;
        $prizeValuationUsd = $prize && isset($prize->valuation_usd_cents)
            ? (int) round($prize->valuation_usd_cents / 100)
            : null;
        $winningSerial = (string) $this->winner->winning_ticket_serial;
        $maskedName = (string) ($this->winner->winner_masked_name ?: 'فائز موثق');

        return [
            'category' => 'prize_draw_promotions',
            'title_ar' => "تم إعلان نتيجة السحب: {$this->draw->title_ar}",
            'title_en' => "Draw Result Announced: {$this->draw->title_en}",
            'body_ar' => "اكتمل السحب على {$this->draw->title_ar}. التذكرة الفائزة هي {$winningSerial} ({$maskedName}).",
            'body_en' => "The draw for {$this->draw->title_en} has concluded. Winning ticket: {$winningSerial} ({$maskedName}).",
            'action_type' => 'navigate',
            'action_url' => '/raffle',
            'entity_type' => 'draw_result',
            'entity_id' => (string) $this->draw->id,
            'metadata' => [
                'draw_id' => (string) $this->draw->id,
                'tier' => (string) $this->draw->tier,
                'winning_ticket_serial' => $winningSerial,
                'winner_masked_name' => $maskedName,
                'prize_valuation_usd' => $prizeValuationUsd,
            ],
        ];
    }
}

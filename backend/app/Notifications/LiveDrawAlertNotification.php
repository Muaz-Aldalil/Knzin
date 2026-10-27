<?php

declare(strict_types=1);

namespace App\Notifications;

use App\Models\Draw;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\URL;
use Ramsey\Uuid\Uuid;

class LiveDrawAlertNotification extends Notification implements ShouldQueue
{
    use Queueable;

    /**
     * @param array<int, string> $sampleSerials
     */
    public function __construct(
        public Draw $draw,
        public ?User $user = null,
        public readonly int $activeTicketCount = 1,
        public readonly array $sampleSerials = [],
        public readonly string $alertWindow = '3h',
        public readonly ?string $spinId = null
    ) {
        if ($user) {
            $this->id = Uuid::uuid5(
                Uuid::NAMESPACE_OID,
                $this->buildIdempotencySeed((string) $user->id)
            )->toString();
        }
    }

    protected function buildIdempotencySeed(string $userId): string
    {
        if ($this->alertWindow === 'live_spin' && $this->spinId) {
            return "draw_live_spin:{$this->spinId}:{$userId}";
        }
        if ($this->alertWindow === 'imminent_60s') {
            $cycleKey = $this->draw->ends_at?->timestamp ?? 'active';
            return "draw_imminent_60s:{$this->draw->id}:{$cycleKey}:{$userId}";
        }

        return "draw_15m:{$this->draw->id}:{$userId}";
    }

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        // Enforce deterministic UUIDv5 primary key per notifiable user
        $this->id = Uuid::uuid5(
            Uuid::NAMESPACE_OID,
            $this->buildIdempotencySeed((string) $notifiable->id)
        )->toString();

        $isImminentOrLiveSpin = in_array($this->alertWindow, ['imminent_60s', 'live_spin'], true);

        // Option 13A: Governed by prize_draw_promotions consent toggle per channel
        if (method_exists($notifiable, 'allowsNotificationCategory')) {
            $channels = [];
            if ($notifiable->allowsNotificationCategory('prize_draw_promotions', false, 'database')) {
                $channels[] = 'database';
            }
            if (!$isImminentOrLiveSpin && $notifiable->allowsNotificationCategory('prize_draw_promotions', false, 'mail')) {
                $channels[] = 'mail';
            }
            return $channels;
        }

        $prefs = $notifiable->notificationPreferences;
        if ($prefs && ($prefs->unsubscribed_at !== null || $prefs->prize_draw_promotions === false)) {
            return [];
        }

        return $isImminentOrLiveSpin ? ['database'] : ['database', 'mail'];
    }

    /**
     * Re-verify user marketing consent at worker delivery time.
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
        $drawsArenaUrl = rtrim((string) config('app.frontend_url', 'http://localhost:3000'), '/') . '/draws';
        $unsubscribeUrl = URL::signedRoute('api.v1.notifications.unsubscribe', [
            'user' => $notifiable->id,
            'category' => 'prize_draw_promotions',
        ]);
        $serialsPreview = !empty($this->sampleSerials)
            ? implode(', ', array_slice($this->sampleSerials, 0, 5))
            : '';

        $mail = (new MailMessage)
            ->subject("تنبيه: السحب المباشر سيبدأ خلال 3 ساعات! | Live Draw Alert")
            ->greeting("مرحباً {$notifiable->display_name}")
            ->line("نود تذكيرك بأن السحب على {$drawTitle} سيبدأ خلال أقل من 3 ساعات!")
            ->line("لديك {$this->activeTicketCount} تذكرة سحب نشطة ومؤهلة في هذا المسار.");

        if ($serialsPreview !== '') {
            $mail->line("أرقام تذاكرك النشطة: {$serialsPreview}");
        }

        return $mail
            ->action('مشاهدة السحوبات المباشرة / Watch Live Draws', $drawsArenaUrl)
            ->line("نتمنى لك حظاً موفقاً في السحب القادم.")
            ->view('emails.layout', [
                'badgeLabel' => 'LIVE DRAW ALERT',
                'calloutLabel' => 'عدد تذاكرك النشطة المؤهلة للسحب',
                'calloutValue' => "{$this->activeTicketCount} ACTIVE TICKET(S)",
                'calloutMeta' => "السحب: {$drawTitle}",
                'serialBadges' => array_slice($this->sampleSerials, 0, 5),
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
        $isImminent = $this->alertWindow === 'imminent_60s';
        $isLiveSpin = $this->alertWindow === 'live_spin';

        if ($isLiveSpin) {
            $titleAr = 'شريط السحب المباشر يتحرك الآن!';
            $titleEn = 'Live Draw Moving Belt is spinning NOW!';
            $bodyAr = "بدأ السحب المباشر على {$this->draw->title_ar}! اضغط هنا للانتقال مباشرة إلى صفحة السحوبات ومشاهدة شريط التذاكر المتحرك.";
            $bodyEn = "The live draw for {$this->draw->title_en} is spinning now! Tap here to open the Draw page and watch the moving ticket belt.";
        } elseif ($isImminent) {
            $titleAr = 'السحب المباشر يبدأ خلال ثوانٍ! شاهد الشريط المتحرك';
            $titleEn = 'Live Draw starts in seconds! Watch the Moving Belt';
            $bodyAr = "السحب على جائزة {$this->draw->title_ar} على وشك البدء خلال أقل من دقيقة! اضغط هنا لمشاهدة شريط التذاكر المتحرك مباشرة.";
            $bodyEn = "The draw for {$this->draw->title_en} is about to happen in under a minute! Tap here to watch the moving ticket belt live.";
        } else {
            $titleAr = 'اقترب موعد السحب المباشر (تبقّى أقل من 3 ساعات)!';
            $titleEn = 'Live Draw starts within 3 hours!';
            $bodyAr = "السحب على جائزة {$this->draw->title_ar} سيبدأ خلال أقل من 3 ساعات. لديك {$this->activeTicketCount} تذكرة نشطة مؤهلة!";
            $bodyEn = "The live draw for {$this->draw->title_en} starts within 3 hours. You have {$this->activeTicketCount} active eligible tickets!";
        }

        return [
            'category' => 'prize_draw_promotions',
            'title_ar' => $titleAr,
            'title_en' => $titleEn,
            'body_ar' => $bodyAr,
            'body_en' => $bodyEn,
            'action_type' => 'navigate',
            'action_url' => '/draws',
            'entity_type' => 'draw',
            'entity_id' => (string) $this->draw->id,
            'metadata' => [
                'draw_id' => $this->draw->id,
                'tier' => $this->draw->tier,
                'title_en' => $this->draw->title_en,
                'broadcast_url' => $this->draw->broadcast_url,
                'ends_at' => $this->draw->ends_at?->toIso8601String(),
                'active_ticket_count' => $this->activeTicketCount,
                'sample_serials' => array_values(array_slice($this->sampleSerials, 0, 5)),
                'alert_window' => $this->alertWindow,
                'spin_id' => $this->spinId,
                'autospin' => true,
                'target_section' => 'admin-moving-belt-studio',
            ],
        ];
    }
}

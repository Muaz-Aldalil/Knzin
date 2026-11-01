<?php

declare(strict_types=1);

namespace App\Notifications;

use App\Models\AdminBroadcast;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\URL;
use Ramsey\Uuid\Uuid;

class AdminBroadcastNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public AdminBroadcast $broadcast, public ?User $user = null)
    {
        if ($user) {
            $this->id = Uuid::uuid5(
                Uuid::NAMESPACE_OID,
                "broadcast:{$broadcast->id}:{$user->id}"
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
            "broadcast:{$this->broadcast->id}:{$notifiable->id}"
        )->toString();

        // Check marketing preference for admin_broadcasts per channel
        $selected = (array) ($this->broadcast->channels ?? ['in_app', 'email']);
        $email = strtolower(trim((string) ($notifiable->email ?? '')));
        $canSendSmtp = config('mail.default') !== 'smtp'
            || ($email !== '' && !self::isNonRoutableSyntheticEmail($email));

        if (method_exists($notifiable, 'allowsNotificationCategory')) {
            $channels = [];
            if (in_array('in_app', $selected, true) && $notifiable->allowsNotificationCategory('admin_broadcasts', false, 'database')) {
                $channels[] = 'database';
            }
            if ($canSendSmtp && in_array('email', $selected, true) && $notifiable->allowsNotificationCategory('admin_broadcasts', false, 'mail')) {
                $channels[] = 'mail';
            }
            return $channels;
        }

        $prefs = $notifiable->notificationPreferences;
        if ($prefs && ($prefs->unsubscribed_at !== null || $prefs->admin_broadcasts === false)) {
            return [];
        }

        $channels = [];
        if (in_array('in_app', $selected, true)) {
            $channels[] = 'database';
        }
        if ($canSendSmtp && in_array('email', $selected, true)) {
            $channels[] = 'mail';
        }

        return $channels;
    }

    /**
     * Re-verify user marketing consent at worker delivery time.
     */
    public function shouldSend(object $notifiable, string $channel): bool
    {
        if ($channel === 'mail' && config('mail.default') === 'smtp') {
            $email = strtolower(trim((string) ($notifiable->email ?? '')));
            if ($email === '' || self::isNonRoutableSyntheticEmail($email)) {
                return false;
            }
        }

        if (method_exists($notifiable, 'allowsNotificationCategory')) {
            return $notifiable->allowsNotificationCategory('admin_broadcasts', refresh: true, channel: $channel);
        }

        return true;
    }

    public const SYNTHETIC_SYSTEM_EMAILS = [
        'admin@knzin.com',
        'reserve-pool@knzin.com',
        'demo@knzin.com',
        'student@knzin.com',
        'alifaraj_affiliate@knzin.com',
        'mock_student@example.com',
    ];

    public const NON_ROUTABLE_EMAIL_SUFFIXES = [
        '@example.com',
        '@example.org',
        '@example.net',
        '.test',
        '.invalid',
        '.local',
        '@localhost',
        '@test.knzin.com',
    ];

    /**
     * Detect RFC-2606 / synthetic local benchmark addresses that must not be dispatched over live SMTP.
     */
    public static function isNonRoutableSyntheticEmail(string $email): bool
    {
        $normalized = strtolower(trim($email));

        if (in_array($normalized, self::SYNTHETIC_SYSTEM_EMAILS, true)) {
            return true;
        }

        foreach (self::NON_ROUTABLE_EMAIL_SUFFIXES as $suffix) {
            if (str_ends_with($normalized, $suffix)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        $subject = "{$this->broadcast->title_ar} | {$this->broadcast->title_en}";
        $unsubscribeUrl = URL::signedRoute('api.v1.notifications.unsubscribe', [
            'user' => $notifiable->id,
            'category' => 'admin_broadcasts',
        ]);

        return (new MailMessage)
            ->subject($subject)
            ->greeting("مرحباً {$notifiable->display_name}")
            ->line($this->broadcast->body_ar)
            ->line($this->broadcast->body_en)
            ->line("---")
            ->line("لإلغاء الاشتراك من إشعارات الإعلانات الترويجية:")
            ->action('إلغاء الاشتراك / Unsubscribe', $unsubscribeUrl)
            ->view('emails.layout', [
                'badgeLabel' => 'PLATFORM UPDATE',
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
        return [
            'category' => 'admin_broadcasts',
            'title_ar' => $this->broadcast->title_ar,
            'title_en' => $this->broadcast->title_en,
            'body_ar' => $this->broadcast->body_ar,
            'body_en' => $this->broadcast->body_en,
            'action_type' => 'navigate',
            'action_url' => "/notifications",
            'entity_type' => 'broadcast',
            'entity_id' => (string) $this->broadcast->id,
            'metadata' => [
                'broadcast_id' => $this->broadcast->id,
                'target_segment' => $this->broadcast->target_segment ?? 'all_learners',
            ],
        ];
    }
}

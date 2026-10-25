<?php

declare(strict_types=1);

namespace App\Notifications;

use App\Models\Course;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\URL;
use Ramsey\Uuid\Uuid;

class CourseContentUpdatedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public Course $course,
        public int $contentVersion,
        public ?User $user = null
    ) {
        if ($user) {
            $this->id = Uuid::uuid5(
                Uuid::NAMESPACE_OID,
                "admin_update:course:{$course->id}:v{$contentVersion}:{$user->id}"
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
            "admin_update:course:{$this->course->id}:v{$this->contentVersion}:{$notifiable->id}"
        )->toString();

        if (!method_exists($notifiable, 'allowsNotificationCategory')) {
            return ['database', 'mail'];
        }

        $channels = [];
        if ($notifiable->allowsNotificationCategory('course_updates', false, 'database')) {
            $channels[] = 'database';
        }
        if ($notifiable->allowsNotificationCategory('course_updates', false, 'mail')) {
            $channels[] = 'mail';
        }

        return $channels;
    }

    /**
     * Re-verify user preference at worker delivery time.
     */
    public function shouldSend(object $notifiable, string $channel): bool
    {
        if (method_exists($notifiable, 'allowsNotificationCategory')) {
            return $notifiable->allowsNotificationCategory('course_updates', refresh: true, channel: $channel);
        }

        return true;
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        $courseTitle = $this->course->title_ar ?: $this->course->title_en;
        $courseUrl = rtrim((string) config('app.frontend_url', config('app.url')), '/') . "/courses/{$this->course->slug}";
        $unsubscribeUrl = URL::signedRoute('api.v1.notifications.unsubscribe', [
            'user' => $notifiable->id,
            'category' => 'course_updates',
        ]);

        return (new MailMessage)
            ->subject("تحديث جديد في محتوى دورة {$courseTitle} | Course Content Updated")
            ->greeting("مرحباً {$notifiable->display_name}")
            ->line("قام فريق التدريب بإضافة أو تحديث دروس وملفات تعليمية جديدة في دورة {$courseTitle}.")
            ->line("يمكنك الآن تصفح المحتوى المحدث (الفيديو، الصوتيات، أو ملفات PDF) ومتابعة تقدمك فوراً.")
            ->action('استعراض المحتوى المحدث / View Updated Course', $courseUrl)
            ->line("لإلغاء الاشتراك من إشعارات تحديثات الدورات: {$unsubscribeUrl}")
            ->view('emails.layout', [
                'badgeLabel' => 'COURSE CONTENT UPDATED',
                'calloutLabel' => 'تحديث محتوى الدورة التدريبية المسجل بها',
                'calloutValue' => $courseTitle,
                'calloutMeta' => "الإصدار المحدث: v{$this->contentVersion}",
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
            'category' => 'transactional',
            'title_ar' => "تم تحديث محتوى دورة {$this->course->title_ar}",
            'title_en' => "Course content updated: {$this->course->title_en}",
            'body_ar' => "قام المشرف بتحديث محتوى الدورة التدريبية. انقر على تحديث لتحميل الدروس الجديدة فوراً دون إعادة تحميل الصفحة.",
            'body_en' => "New lessons have been updated for {$this->course->title_en}. Click refresh to view the latest content.",
            'action_type' => 'refresh_course',
            'action_url' => "/courses/{$this->course->slug}",
            'entity_type' => 'course',
            'entity_id' => (string) $this->course->id,
            'metadata' => [
                'course_id' => $this->course->id,
                'slug' => $this->course->slug,
                'course_slug' => $this->course->slug,
                'content_version' => $this->contentVersion,
            ],
        ];
    }
}

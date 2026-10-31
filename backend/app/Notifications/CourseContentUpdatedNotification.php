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

    /**
     * @param array<string, mixed> $changeContext
     */
    public function __construct(
        public Course $course,
        public int $contentVersion,
        public ?User $user = null,
        public string $changeType = 'content_updated',
        public array $changeContext = []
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

        // Administrators always receive in-app My Activity notifications when course activity changes
        if (empty($channels) && method_exists($notifiable, 'isAdmin') && $notifiable->isAdmin()) {
            return ['database', 'mail'];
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

        [$subject, $line1, $line2, $calloutLabel, $calloutMeta] = $this->resolveMailCopy($courseTitle);

        return (new MailMessage)
            ->subject($subject)
            ->greeting("مرحباً {$notifiable->display_name}")
            ->line($line1)
            ->line($line2)
            ->action('استعراض المحتوى المحدث / View Updated Course', $courseUrl)
            ->line("لإلغاء الاشتراك من إشعارات تحديثات الدورات: {$unsubscribeUrl}")
            ->view('emails.layout', [
                'badgeLabel' => 'COURSE CONTENT UPDATED',
                'calloutLabel' => $calloutLabel,
                'calloutValue' => $courseTitle,
                'calloutMeta' => $calloutMeta,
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
        [$titleAr, $titleEn, $bodyAr, $bodyEn] = $this->resolveInAppCopy();

        $bundlePriceCents = (int) ($this->changeContext['bundle_price_cents'] ?? $this->course->bundle_price_cents ?? 0);
        $compareAtPriceCents = (int) ($this->changeContext['compare_at_price_cents'] ?? $this->course->compare_at_price_cents ?? 0);
        $promotionalTickets = (int) ($this->changeContext['bundle_promotional_tickets'] ?? $this->course->bundle_promotional_tickets ?? 0);
        $partsCount = (int) ($this->changeContext['parts_count'] ?? $this->course->parts()->count());

        return [
            'category' => 'course_updates',
            'title_ar' => $titleAr,
            'title_en' => $titleEn,
            'body_ar' => $bodyAr,
            'body_en' => $bodyEn,
            'action_type' => 'refresh_course',
            'action_url' => "/courses/{$this->course->slug}",
            'entity_type' => 'course',
            'entity_id' => (string) $this->course->id,
            'metadata' => array_merge([
                'course_id' => $this->course->id,
                'slug' => $this->course->slug,
                'course_slug' => $this->course->slug,
                'content_version' => $this->contentVersion,
                'change_type' => $this->changeType,
                'total_amount_cents' => $bundlePriceCents,
                'compare_at_price_cents' => $compareAtPriceCents > $bundlePriceCents ? $compareAtPriceCents : null,
                'bundle_promotional_tickets' => $promotionalTickets,
                'parts_count' => $partsCount,
            ], $this->changeContext),
        ];
    }

    /**
     * Resolve localized in-app notification title and body based on changeType.
     *
     * @return array{0: string, 1: string, 2: string, 3: string}
     */
    protected function resolveInAppCopy(): array
    {
        $titleAr = $this->course->title_ar;
        $titleEn = $this->course->title_en ?: $this->course->title_ar;
        $bundleUsd = '$' . number_format(((int) $this->course->bundle_price_cents) / 100, 2, '.', '');
        $compareCents = (int) ($this->course->compare_at_price_cents ?? 0);
        $compareUsd = $compareCents > (int) $this->course->bundle_price_cents
            ? '$' . number_format($compareCents / 100, 2, '.', '')
            : null;
        $tickets = (int) ($this->course->bundle_promotional_tickets ?? 0);
        $partsCount = (int) ($this->changeContext['parts_count'] ?? $this->course->parts()->count());
        $partTitleAr = (string) ($this->changeContext['part_title_ar'] ?? '');
        $partTitleEn = (string) ($this->changeContext['part_title_en'] ?? $partTitleAr);

        return match ($this->changeType) {
            'price_updated' => [
                "تحديث سعر دورة {$titleAr}",
                "Course price updated: {$titleEn}",
                "تم تحديث سعر الباقة الكاملة إلى {$bundleUsd}" . ($compareUsd ? " بدلاً من {$compareUsd}" : '') . " ({$tickets} تذكرة سحب • {$partsCount} أجزاء). انقر لتحديث بيانات الدورة.",
                "Full bundle price updated to {$bundleUsd}" . ($compareUsd ? " instead of {$compareUsd}" : '') . " ({$tickets} draw tickets • {$partsCount} parts). Click refresh to view the latest pricing.",
            ],
            'price_and_details_updated' => [
                "تحديث تفاصيل وسعر دورة {$titleAr}",
                "Course details & price updated: {$titleEn}",
                "تم تحديث تفاصيل الدورة وسعر الباقة ({$bundleUsd}" . ($compareUsd ? " بدلاً من {$compareUsd}" : '') . " • {$tickets} تذكرة سحب). انقر لتحديث محتوى الدورة فوراً.",
                "Course details and bundle pricing ({$bundleUsd}" . ($compareUsd ? " instead of {$compareUsd}" : '') . " • {$tickets} draw tickets) have been updated. Click refresh to load the latest version.",
            ],
            'details_updated' => [
                "تم تحديث تفاصيل دورة {$titleAr}",
                "Course details updated: {$titleEn}",
                "قام المشرف بتحديث وصف وتفاصيل الدورة التدريبية. انقر على تحديث لاستعراض أحدث التغييرات فوراً.",
                "Course details and overview for {$titleEn} have been updated. Click refresh to view the latest changes.",
            ],
            'part_added' => [
                "تمت إضافة جزء جديد في دورة {$titleAr}",
                "New part added to {$titleEn}",
                "تمت إضافة جزء تدريبي جديد" . ($partTitleAr ? " ({$partTitleAr})" : '') . " ليصبح إجمالي الدورة {$partsCount} أجزاء. انقر لتحديث المحتوى فوراً.",
                "A new training part" . ($partTitleEn ? " ({$partTitleEn})" : '') . " was added ({$partsCount} parts total). Click refresh to load the new lesson.",
            ],
            'part_deleted', 'part_archived' => [
                "تحديث أجزاء دورة {$titleAr}",
                "Course parts updated: {$titleEn}",
                "تم إزالة أو أرشفة جزء" . ($partTitleAr ? " ({$partTitleAr})" : '') . " وتحديث هيكل الدورة ({$partsCount} أجزاء حالياً • الباقة {$bundleUsd}). انقر لتحديث الدورة.",
                "A course part" . ($partTitleEn ? " ({$partTitleEn})" : '') . " was removed and the curriculum now has {$partsCount} parts (Bundle: {$bundleUsd}). Click refresh to sync.",
            ],
            'part_restored' => [
                "تمت استعادة جزء في دورة {$titleAr}",
                "Course part restored: {$titleEn}",
                "تمت إعادة تفعيل الجزء التدريبي" . ($partTitleAr ? " ({$partTitleAr})" : '') . " ضمن دورة {$titleAr}. انقر لتحديث المحتوى.",
                "Training part" . ($partTitleEn ? " ({$partTitleEn})" : '') . " has been restored in {$titleEn}. Click refresh to view the updated curriculum.",
            ],
            'parts_reordered' => [
                "تم تحديث ترتيب أجزاء دورة {$titleAr}",
                "Curriculum order updated: {$titleEn}",
                "تم تحديث تسلسل وترتيب الأجزاء التدريبية في دورة {$titleAr}. انقر لتحديث عرض المنهج.",
                "The lesson sequence for {$titleEn} has been reordered. Click refresh to view the updated curriculum.",
            ],
            'status_changed' => [
                "تحديث حالة دورة {$titleAr}",
                "Course status updated: {$titleEn}",
                $this->course->is_active
                    ? "تم تفعيل ونشر دورة {$titleAr} في الكتالوج التدريبي ({$bundleUsd})."
                    : "تم إيقاف أو أرشفة دورة {$titleAr} مؤقتاً مع الاحتفاظ بكامل صلاحيات المتعلمين المسجلين.",
                $this->course->is_active
                    ? "{$titleEn} is now active and published in the catalog ({$bundleUsd})."
                    : "{$titleEn} has been paused/archived while preserving enrolled learner access.",
            ],
            default => [
                "تم تحديث محتوى دورة {$titleAr}",
                "Course content updated: {$titleEn}",
                "قام المشرف بتحديث محتوى الدورة التدريبية" . ($partTitleAr ? " ({$partTitleAr})" : '') . ". انقر على تحديث لتحميل الدروس الجديدة فوراً دون إعادة تحميل الصفحة.",
                "New lessons have been updated for {$titleEn}" . ($partTitleEn ? " ({$partTitleEn})" : '') . ". Click refresh to view the latest content.",
            ],
        };
    }

    /**
     * Resolve localized email subject, body lines, and callout metadata.
     *
     * @return array{0: string, 1: string, 2: string, 3: string, 4: string}
     */
    protected function resolveMailCopy(string $courseTitle): array
    {
        $bundleUsd = '$' . number_format(((int) $this->course->bundle_price_cents) / 100, 2, '.', '');
        $tickets = (int) ($this->course->bundle_promotional_tickets ?? 0);
        $partsCount = (int) ($this->changeContext['parts_count'] ?? $this->course->parts()->count());
        $partTitleAr = (string) ($this->changeContext['part_title_ar'] ?? '');

        return match ($this->changeType) {
            'price_updated', 'price_and_details_updated' => [
                "تحديث سعر وتفاصيل دورة {$courseTitle} ({$bundleUsd}) | Course Pricing & Details Updated",
                "تم تحديث السعر أو التفاصيل الخاصة بدورة {$courseTitle} لتصبح الباقة الكاملة بقيمة {$bundleUsd} مع {$tickets} تذكرة سحب ({$partsCount} أجزاء).",
                "يمكنك استعراض تفاصيل الدورة وأجزائها المحدثة مباشرة عبر المنصة.",
                'تحديث سعر وتفاصيل الدورة التدريبية',
                "السعر الحالي: {$bundleUsd} | التذاكر: {$tickets} | الإصدار: v{$this->contentVersion}",
            ],
            'part_deleted', 'part_archived' => [
                "تحديث هيكل وأجزاء دورة {$courseTitle} | Course Parts Updated",
                "قام فريق التدريب بتحديث أجزاء دورة {$courseTitle}" . ($partTitleAr ? " (حذف/أرشفة: {$partTitleAr})" : '') . " وإعادة ضبط تسعير الأجزاء ({$partsCount} أجزاء حالياً).",
                "يمكنك زيارة صفحة الدورة لاستعراض المنهج المحدث ومتابعة دراستك.",
                'تحديث أجزاء ومنهج الدورة التدريبية',
                "عدد الأجزاء الحالي: {$partsCount} | سعر الباقة: {$bundleUsd} | الإصدار: v{$this->contentVersion}",
            ],
            default => [
                "تحديث جديد في محتوى دورة {$courseTitle} | Course Content Updated",
                "قام فريق التدريب بإضافة أو تحديث دروس وملفات تعليمية جديدة في دورة {$courseTitle}.",
                "يمكنك الآن تصفح المحتوى المحدث (الفيديو، الصوتيات، أو ملفات PDF) ومتابعة تقدمك فوراً.",
                'تحديث محتوى الدورة التدريبية المسجل بها',
                "الإصدار المحدث: v{$this->contentVersion} | عدد الأجزاء: {$partsCount}",
            ],
        };
    }
}

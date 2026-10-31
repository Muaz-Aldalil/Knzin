<?php

declare(strict_types=1);

namespace App\Notifications;

use App\Models\Course;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Ramsey\Uuid\Uuid;

class AdminCourseActivityNotification extends Notification implements ShouldQueue
{
    use Queueable;

    /**
     * @param array<string, mixed> $activityContext
     */
    public function __construct(
        public Course $course,
        public string $eventType,
        public int $contentVersion,
        public ?User $actor = null,
        public ?User $recipient = null,
        public array $activityContext = []
    ) {
        if ($recipient) {
            $this->id = Uuid::uuid5(
                Uuid::NAMESPACE_OID,
                "admin_course_ops:{$course->id}:{$eventType}:v{$contentVersion}:{$recipient->id}"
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
            "admin_course_ops:{$this->course->id}:{$this->eventType}:v{$this->contentVersion}:{$notifiable->id}"
        )->toString();

        return ['database', 'mail'];
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        [$titleAr, $titleEn, $bodyAr, $bodyEn] = $this->resolveCopy();
        $courseTitle = $this->course->title_ar ?: $this->course->title_en;
        $bundleUsd = '$' . number_format(((int) $this->course->bundle_price_cents) / 100, 2, '.', '');
        $partsCount = (int) ($this->activityContext['parts_count'] ?? $this->course->parts()->count());
        $adminUrl = rtrim((string) config('app.frontend_url', config('app.url')), '/') . "/admin/courses/{$this->course->id}";

        return (new MailMessage)
            ->subject("{$titleAr} | {$titleEn}")
            ->greeting("مرحباً {$notifiable->display_name}")
            ->line($bodyAr)
            ->line($bodyEn)
            ->action('مراجعة الدورة في لوحة الإدارة / Review Course in Admin', $adminUrl)
            ->view('emails.layout', [
                'badgeLabel' => 'ADMIN COURSE OPS',
                'calloutLabel' => 'نشاط إداري على الكتالوج التدريبي',
                'calloutValue' => "{$courseTitle} ({$bundleUsd})",
                'calloutMeta' => "الحدث: {$this->eventType} | الأجزاء: {$partsCount} | الإصدار: v{$this->contentVersion}",
            ]);
    }

    /**
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        [$titleAr, $titleEn, $bodyAr, $bodyEn] = $this->resolveCopy();

        $bundlePriceCents = (int) ($this->activityContext['bundle_price_cents'] ?? $this->course->bundle_price_cents ?? 0);
        $compareAtPriceCents = (int) ($this->activityContext['compare_at_price_cents'] ?? $this->course->compare_at_price_cents ?? 0);
        $tickets = (int) ($this->activityContext['bundle_promotional_tickets'] ?? $this->course->bundle_promotional_tickets ?? 0);
        $partsCount = (int) ($this->activityContext['parts_count'] ?? $this->course->parts()->count());
        $actionUrl = ($this->eventType === 'course_deleted')
            ? '/admin/courses'
            : "/admin/courses/{$this->course->id}";

        return [
            'category' => 'admin_ops',
            'title_ar' => $titleAr,
            'title_en' => $titleEn,
            'body_ar' => $bodyAr,
            'body_en' => $bodyEn,
            'action_type' => 'navigate',
            'action_url' => $actionUrl,
            'entity_type' => 'course',
            'entity_id' => (string) $this->course->id,
            'metadata' => array_merge([
                'course_id' => $this->course->id,
                'course_slug' => $this->course->slug,
                'slug' => $this->course->slug,
                'event_type' => $this->eventType,
                'content_version' => $this->contentVersion,
                'actor_id' => $this->actor?->id,
                'actor_name' => $this->actor?->display_name ?? $this->actor?->email ?? 'Admin',
                'total_amount_cents' => $bundlePriceCents,
                'compare_at_price_cents' => $compareAtPriceCents > $bundlePriceCents ? $compareAtPriceCents : null,
                'bundle_promotional_tickets' => $tickets,
                'parts_count' => $partsCount,
            ], $this->activityContext),
        ];
    }

    /**
     * Resolve localized admin operational title and body.
     *
     * @return array{0: string, 1: string, 2: string, 3: string}
     */
    protected function resolveCopy(): array
    {
        $titleAr = $this->course->title_ar;
        $titleEn = $this->course->title_en ?: $this->course->title_ar;
        $actorName = $this->actor?->display_name ?: ($this->actor?->email ?: 'المشرف');
        $bundleUsd = '$' . number_format(((int) $this->course->bundle_price_cents) / 100, 2, '.', '');
        $compareCents = (int) ($this->course->compare_at_price_cents ?? 0);
        $compareUsd = $compareCents > (int) $this->course->bundle_price_cents
            ? '$' . number_format($compareCents / 100, 2, '.', '')
            : null;
        $tickets = (int) ($this->course->bundle_promotional_tickets ?? 0);
        $partsCount = (int) ($this->activityContext['parts_count'] ?? $this->course->parts()->count());
        $partTitleAr = (string) ($this->activityContext['part_title_ar'] ?? '');
        $partTitleEn = (string) ($this->activityContext['part_title_en'] ?? $partTitleAr);

        return match ($this->eventType) {
            'course_created' => [
                "⚙️ تم إنشاء دورة جديدة: {$titleAr}",
                "⚙️ New Course Created: {$titleEn}",
                "قام {$actorName} بإنشاء دورة جديدة ({$bundleUsd} • {$tickets} تذكرة سحب).",
                "{$actorName} created a new course ({$bundleUsd} • {$tickets} draw tickets).",
            ],
            'price_updated' => [
                "⚙️ تحديث تسعير دورة: {$titleAr}",
                "⚙️ Course Pricing Updated: {$titleEn}",
                "قام {$actorName} بتحديث سعر الباقة إلى {$bundleUsd}" . ($compareUsd ? " (بدلاً من {$compareUsd})" : '') . " مع {$tickets} تذكرة سحب ({$partsCount} أجزاء) وتم إشعار المتعلمين.",
                "{$actorName} updated bundle pricing to {$bundleUsd}" . ($compareUsd ? " (was {$compareUsd})" : '') . " with {$tickets} draw tickets ({$partsCount} parts) and notified learners.",
            ],
            'price_and_details_updated' => [
                "⚙️ تحديث تفاصيل وسعر دورة: {$titleAr}",
                "⚙️ Course Details & Price Updated: {$titleEn}",
                "قام {$actorName} بتحديث تفاصيل وسعر الدورة ({$bundleUsd}" . ($compareUsd ? " بدلاً من {$compareUsd}" : '') . " • {$tickets} تذكرة • {$partsCount} أجزاء) وتم إشعار المتعلمين.",
                "{$actorName} updated course details and pricing ({$bundleUsd}" . ($compareUsd ? " instead of {$compareUsd}" : '') . " • {$tickets} tickets • {$partsCount} parts) and notified learners.",
            ],
            'details_updated' => [
                "⚙️ تحديث تفاصيل دورة: {$titleAr}",
                "⚙️ Course Details Updated: {$titleEn}",
                "قام {$actorName} بتحديث بيانات ووصف دورة {$titleAr} (الإصدار v{$this->contentVersion}) وتم إشعار المتعلمين.",
                "{$actorName} updated course details for {$titleEn} (v{$this->contentVersion}) and notified learners.",
            ],
            'part_added' => [
                "⚙️ إضافة جزء جديد في دورة: {$titleAr}",
                "⚙️ Part Added to Course: {$titleEn}",
                "قام {$actorName} بإضافة الجزء" . ($partTitleAr ? " ({$partTitleAr})" : '') . " ليصبح إجمالي الأجزاء {$partsCount} (سعر الباقة: {$bundleUsd}).",
                "{$actorName} added part" . ($partTitleEn ? " ({$partTitleEn})" : '') . " ({$partsCount} parts total • Bundle: {$bundleUsd}).",
            ],
            'part_updated' => [
                "⚙️ تحديث جزء تدريبي في دورة: {$titleAr}",
                "⚙️ Course Part Updated: {$titleEn}",
                "قام {$actorName} بتحديث محتوى الجزء" . ($partTitleAr ? " ({$partTitleAr})" : '') . " في دورة {$titleAr} وتم إشعار المتعلمين.",
                "{$actorName} updated training part" . ($partTitleEn ? " ({$partTitleEn})" : '') . " in {$titleEn} and notified learners.",
            ],
            'part_deleted', 'part_archived' => [
                "⚙️ حذف/أرشفة جزء من دورة: {$titleAr}",
                "⚙️ Course Part Removed: {$titleEn}",
                "قام {$actorName} بحذف أو أرشفة الجزء" . ($partTitleAr ? " ({$partTitleAr})" : '') . " وإعادة توزيع السعر على {$partsCount} أجزاء ({$bundleUsd}) وتم إشعار المتعلمين.",
                "{$actorName} removed/archived part" . ($partTitleEn ? " ({$partTitleEn})" : '') . " and redistributed pricing across {$partsCount} parts ({$bundleUsd}); learners notified.",
            ],
            'part_restored' => [
                "⚙️ استعادة جزء في دورة: {$titleAr}",
                "⚙️ Course Part Restored: {$titleEn}",
                "قام {$actorName} باستعادة الجزء" . ($partTitleAr ? " ({$partTitleAr})" : '') . " في دورة {$titleAr} ({$partsCount} أجزاء).",
                "{$actorName} restored part" . ($partTitleEn ? " ({$partTitleEn})" : '') . " in {$titleEn} ({$partsCount} parts).",
            ],
            'parts_reordered' => [
                "⚙️ إعادة ترتيب أجزاء دورة: {$titleAr}",
                "⚙️ Course Parts Reordered: {$titleEn}",
                "قام {$actorName} بتحديث ترتيب الأجزاء التدريبية ({$partsCount} أجزاء) في دورة {$titleAr}.",
                "{$actorName} reordered the {$partsCount} training parts in {$titleEn}.",
            ],
            'status_changed' => [
                $this->course->is_active
                    ? "⚙️ تم تفعيل ونشر دورة: {$titleAr}"
                    : "⚙️ تم إيقاف/أرشفة دورة: {$titleAr}",
                $this->course->is_active
                    ? "⚙️ Course Activated: {$titleEn}"
                    : "⚙️ Course Paused/Archived: {$titleEn}",
                $this->course->is_active
                    ? "قام {$actorName} بتفعيل دورة {$titleAr} ونشرها في الكتالوج العام ({$bundleUsd})."
                    : "قام {$actorName} بإيقاف/أرشفة دورة {$titleAr} من الكتالوج العام.",
                $this->course->is_active
                    ? "{$actorName} activated and published {$titleEn} in the public catalog ({$bundleUsd})."
                    : "{$actorName} paused/archived {$titleEn} from the public catalog.",
            ],
            'course_deleted' => [
                "⚙️ تم حذف دورة تدريبية: {$titleAr}",
                "⚙️ Course Deleted: {$titleEn}",
                "قام {$actorName} بحذف دورة {$titleAr} نهائياً.",
                "{$actorName} permanently deleted course {$titleEn}.",
            ],
            default => [
                "⚙️ نشاط إداري على دورة: {$titleAr}",
                "⚙️ Admin Course Activity: {$titleEn}",
                "قام {$actorName} بتحديث دورة {$titleAr} (الإصدار v{$this->contentVersion}).",
                "{$actorName} updated course {$titleEn} (v{$this->contentVersion}).",
            ],
        };
    }
}

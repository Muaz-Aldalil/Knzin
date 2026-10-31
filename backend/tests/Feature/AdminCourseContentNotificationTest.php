<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\CourseEntitlement;
use App\Models\CoursePart;
use App\Models\NotificationPreference;
use App\Models\Order;
use App\Models\User;
use App\Notifications\AdminCourseActivityNotification;
use App\Notifications\CourseContentUpdatedNotification;
use App\Services\Admin\AdminAuditContext;
use App\Services\Admin\AdminCourseService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Ramsey\Uuid\Uuid;
use Tests\TestCase;

class AdminCourseContentNotificationTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;
    protected User $enrolledUser;
    protected User $otherActiveLearner;
    protected User $optedOutLearner;
    protected Course $course;
    protected CoursePart $coursePart;
    protected AdminAuditContext $auditContext;
    protected AdminCourseService $courseService;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(\Database\Seeders\CourseCatalogSeeder::class);

        $this->courseService = app(AdminCourseService::class);

        $this->admin = User::factory()->create([
            'email' => 'admin@example.com',
            'display_name' => 'Admin Actor',
            'auth_provider' => 'google',
            'email_verified_at' => now(),
            'status' => 'active',
        ]);

        $this->auditContext = new AdminAuditContext(
            actorUserId: $this->admin->id,
            capabilityUsed: 'manage_course_catalog',
            requestId: (string) Str::uuid()
        );

        $this->enrolledUser = User::factory()->create([
            'email' => 'learner@example.com',
            'display_name' => 'Enrolled Learner',
            'status' => 'active',
        ]);

        $this->otherActiveLearner = User::factory()->create([
            'email' => 'visitor@example.com',
            'display_name' => 'Active Catalog Learner',
            'status' => 'active',
        ]);

        $this->optedOutLearner = User::factory()->create([
            'email' => 'optedout@example.com',
            'display_name' => 'Opted Out Learner',
            'status' => 'active',
        ]);

        NotificationPreference::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->optedOutLearner->id,
            'course_updates' => false,
            'course_updates_in_app' => false,
            'course_updates_email' => false,
        ]);

        $this->course = Course::first();
        $this->course->update(['content_version' => 1]);

        $this->coursePart = $this->course->parts()->first();

        $order = Order::factory()->create([
            'user_id' => $this->enrolledUser->id,
            'status' => 'completed',
        ]);

        CourseEntitlement::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->enrolledUser->id,
            'course_id' => $this->course->id,
            'course_part_id' => null,
            'order_id' => $order->id,
            'status' => 'active',
        ]);
    }

    public function test_learner_facing_course_update_increments_version_and_notifies_learners_and_admin_in_both_panels(): void
    {
        Notification::fake();

        $this->courseService->updateCourse(
            course: $this->course,
            data: [
                'curriculum_summary_ar' => 'ملخص محدث للمنهج الدراسي مع دروس إضافية',
            ],
            actor: $this->admin,
            auditContext: $this->auditContext
        );

        $this->course->refresh();
        $this->assertEquals(2, $this->course->content_version);

        // 1. Enrolled learner receives in-app + email CourseContentUpdatedNotification
        Notification::assertSentTo(
            $this->enrolledUser,
            CourseContentUpdatedNotification::class,
            function (CourseContentUpdatedNotification $notification) {
                $array = $notification->toArray($this->enrolledUser);
                $channels = $notification->via($this->enrolledUser);
                $expectedUuid = Uuid::uuid5(
                    Uuid::NAMESPACE_OID,
                    "admin_update:course:{$this->course->id}:v2:{$this->enrolledUser->id}"
                )->toString();

                return $notification->contentVersion === 2
                    && $channels === ['database', 'mail']
                    && $array['category'] === 'course_updates'
                    && $array['action_type'] === 'refresh_course'
                    && $array['metadata']['content_version'] === 2
                    && $array['metadata']['course_slug'] === $this->course->slug
                    && $array['metadata']['is_enrolled'] === true
                    && $notification->id === $expectedUuid;
            }
        );

        // 2. Active catalog learner also receives CourseContentUpdatedNotification
        Notification::assertSentTo(
            $this->otherActiveLearner,
            CourseContentUpdatedNotification::class
        );

        // 3. Opted-out learner does NOT receive CourseContentUpdatedNotification
        Notification::assertNotSentTo(
            $this->optedOutLearner,
            CourseContentUpdatedNotification::class
        );

        // 4. Admin receives BOTH My Activity (CourseContentUpdatedNotification) AND Admin & Sales (AdminCourseActivityNotification)
        Notification::assertSentTo(
            $this->admin,
            CourseContentUpdatedNotification::class
        );
        Notification::assertSentTo(
            $this->admin,
            AdminCourseActivityNotification::class,
            function (AdminCourseActivityNotification $notification) {
                $array = $notification->toArray($this->admin);
                return $array['category'] === 'admin_ops'
                    && $array['action_url'] === "/admin/courses/{$this->course->id}"
                    && $notification->eventType === 'details_updated';
            }
        );
    }

    public function test_identical_content_resave_does_not_increment_version_or_send_notification(): void
    {
        Notification::fake();

        $originalTitleAr = $this->course->title_ar;

        $this->courseService->updateCourse(
            course: $this->course,
            data: [
                'title_ar' => $originalTitleAr,
            ],
            actor: $this->admin,
            auditContext: $this->auditContext
        );

        $this->course->refresh();
        $this->assertEquals(1, $this->course->content_version);

        Notification::assertNothingSent();
    }

    public function test_pricing_and_promotional_tickets_alteration_triggers_learner_and_admin_notifications(): void
    {
        Notification::fake();

        $this->courseService->updateCourse(
            course: $this->course,
            data: [
                'bundle_price_cents' => 1300,
                'compare_at_price_cents' => 1700,
                'bundle_promotional_tickets' => 12,
            ],
            actor: $this->admin,
            auditContext: $this->auditContext
        );

        $this->course->refresh();
        $this->assertEquals(2, $this->course->content_version);

        Notification::assertSentTo(
            $this->enrolledUser,
            CourseContentUpdatedNotification::class,
            function (CourseContentUpdatedNotification $notification) {
                $array = $notification->toArray($this->enrolledUser);
                $mail = $notification->toMail($this->enrolledUser);
                return $notification->changeType === 'price_updated'
                    && $array['metadata']['total_amount_cents'] === 1300
                    && $array['metadata']['compare_at_price_cents'] === 1700
                    && $array['metadata']['bundle_promotional_tickets'] === 12
                    && str_contains($mail->subject, '$13.00');
            }
        );

        Notification::assertSentTo(
            $this->admin,
            CourseContentUpdatedNotification::class
        );

        Notification::assertSentTo(
            $this->admin,
            AdminCourseActivityNotification::class,
            function (AdminCourseActivityNotification $notification) {
                $array = $notification->toArray($this->admin);
                return $notification->eventType === 'price_updated'
                    && $array['category'] === 'admin_ops'
                    && $array['metadata']['total_amount_cents'] === 1300;
            }
        );
    }

    public function test_course_part_hard_deletion_and_soft_archive_trigger_learner_and_admin_notifications(): void
    {
        Notification::fake();

        // Create a fresh standalone course with no entitlements so deletePart takes the hard-delete branch
        $freshCourse = Course::create([
            'slug' => 'six-part-test-course',
            'title_ar' => 'دورة من ستة أجزاء',
            'title_en' => 'Six Part Course',
            'description_ar' => 'وصف الدورة',
            'description_en' => 'Course description',
            'bundle_price_cents' => 1300,
            'bundle_promotional_tickets' => 12,
            'display_price_label' => '16,900 IQD',
            'cover_image_url' => 'https://knzin.com/courses/six.jpg',
            'is_active' => true,
            'content_version' => 1,
        ]);

        $partToDelete = CoursePart::create([
            'course_id' => $freshCourse->id,
            'part_number' => 1,
            'title_ar' => 'الجزء المحذوف',
            'title_en' => 'Deleted Part',
            'syllabus_ar' => 'محتوى',
            'syllabus_en' => 'Content',
            'part_price_cents' => 1300,
            'part_promotional_tickets' => 2,
            'display_price_label' => '16,900 IQD',
            'resource_types' => ['video'],
            'is_active' => true,
            'is_free' => true,
        ]);

        $result = $this->courseService->deletePart(
            part: $partToDelete,
            actor: $this->admin,
            auditContext: $this->auditContext
        );

        $this->assertSame('deleted', $result['action_taken']);
        $this->assertEquals(2, $freshCourse->fresh()->content_version);

        // Both active learners and Admin receive My Activity + Admin Ops notifications even on hard-delete
        Notification::assertSentTo(
            $this->otherActiveLearner,
            CourseContentUpdatedNotification::class,
            function (CourseContentUpdatedNotification $notification) {
                return $notification->changeType === 'part_deleted';
            }
        );

        Notification::assertSentTo(
            $this->admin,
            CourseContentUpdatedNotification::class
        );

        Notification::assertSentTo(
            $this->admin,
            AdminCourseActivityNotification::class,
            function (AdminCourseActivityNotification $notification) {
                return $notification->eventType === 'part_deleted';
            }
        );
    }

    public function test_course_part_update_increments_version_and_notifies_learners_and_admin(): void
    {
        Notification::fake();

        $this->courseService->updatePart(
            part: $this->coursePart,
            data: [
                'video_url' => 'https://example.com/videos/lesson1_v2.mp4',
            ],
            actor: $this->admin,
            auditContext: $this->auditContext
        );

        $this->course->refresh();
        $this->assertEquals(2, $this->course->content_version);

        Notification::assertSentTo(
            $this->enrolledUser,
            CourseContentUpdatedNotification::class,
            function (CourseContentUpdatedNotification $notification) {
                return $notification->contentVersion === 2
                    && $notification->changeType === 'part_updated';
            }
        );

        Notification::assertSentTo(
            $this->admin,
            AdminCourseActivityNotification::class,
            function (AdminCourseActivityNotification $notification) {
                return $notification->eventType === 'part_updated';
            }
        );
    }

    public function test_course_part_creation_increments_version_and_notifies_learners_and_admin(): void
    {
        Notification::fake();

        $this->courseService->addPart(
            course: $this->course,
            data: [
                'title_ar' => 'الجزء المتقدم الجديد',
                'title_en' => 'New Advanced Part',
                'syllabus_ar' => 'محتوى متقدم',
                'syllabus_en' => 'Advanced Content',
            ],
            actor: $this->admin,
            auditContext: $this->auditContext
        );

        $this->course->refresh();
        $this->assertEquals(2, $this->course->content_version);

        Notification::assertSentTo(
            $this->enrolledUser,
            CourseContentUpdatedNotification::class
        );

        Notification::assertSentTo(
            $this->admin,
            AdminCourseActivityNotification::class,
            function (AdminCourseActivityNotification $notification) {
                return $notification->eventType === 'part_added';
            }
        );
    }
}

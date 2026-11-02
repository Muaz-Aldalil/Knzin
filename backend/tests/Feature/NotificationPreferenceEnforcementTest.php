<?php

namespace Tests\Feature;

use App\Models\AdminBroadcast;
use App\Models\Course;
use App\Models\Draw;
use App\Models\NotificationPreference;
use App\Models\Order;
use App\Models\Prize;
use App\Models\User;
use App\Notifications\AdminBroadcastNotification;
use App\Notifications\LiveDrawAlertNotification;
use App\Notifications\NewCourseNotification;
use App\Notifications\NewPrizeNotification;
use App\Notifications\OrderConfirmationNotification;
use App\Services\Admin\AdminAuditContext;
use App\Services\Admin\AdminCourseService;
use App\Services\Admin\DrawLifecycleService;
use App\Support\AdminCapabilities;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class NotificationPreferenceEnforcementTest extends TestCase
{
    use RefreshDatabase;

    protected User $optedInUser;
    protected User $optedOutUser;
    protected User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->optedInUser = User::factory()->create([
            'email' => 'optedin@example.com',
            'display_name' => 'Opted In Learner',
            'status' => 'active',
        ]);

        $this->optedOutUser = User::factory()->create([
            'email' => 'optedout-all@example.com',
            'display_name' => 'Opted Out Learner',
            'status' => 'active',
        ]);

        NotificationPreference::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->optedOutUser->id,
            'course_announcements' => false,
            'prize_draw_promotions' => false,
            'admin_broadcasts' => false,
        ]);

        $this->admin = User::factory()->create([
            'email' => 'admin-enforcer@example.com',
            'display_name' => 'Admin Enforcer',
            'status' => 'active',
            'auth_provider' => 'google',
            'email_verified_at' => now(),
        ]);
        $this->admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');
    }

    public function test_put_and_get_preferences_round_trip_persists_false_toggles(): void
    {
        Sanctum::actingAs($this->optedInUser);

        $putResponse = $this->putJson('/api/v1/notifications/preferences', [
            'course_announcements' => false,
            'prize_draw_promotions' => false,
            'admin_broadcasts' => false,
        ]);

        $putResponse->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'course_announcements' => false,
                    'prize_draw_promotions' => false,
                    'admin_broadcasts' => false,
                ],
            ]);

        $getResponse = $this->getJson('/api/v1/notifications/preferences');

        $getResponse->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'course_announcements' => false,
                    'prize_draw_promotions' => false,
                    'admin_broadcasts' => false,
                ],
            ]);
    }

    public function test_via_and_should_send_enforce_category_consent_across_all_4_marketing_notifications(): void
    {
        $course = Course::factory()->create([
            'title_ar' => 'دورة الأمن السيبراني',
            'title_en' => 'Cybersecurity Course',
            'slug' => 'cybersecurity-course',
            'is_active' => true,
        ]);

        $draw = Draw::factory()->create([
            'title_ar' => 'سحب الجائزة الكبرى',
            'title_en' => 'Grand Prize Draw',
            'starts_at' => now()->addHours(2),
            'ends_at' => now()->addDays(2),
        ]);

        $prize = Prize::create([
            'draw_id' => $draw->id,
            'title_ar' => 'جائزة نقدية كبرى',
            'title_en' => 'Major Cash Prize',
            'description_ar' => 'وصف الجائزة',
            'description_en' => 'Prize description',
            'category' => 'cash',
            'valuation_usd_cents' => 100000,
            'display_iqd_label' => '$1,000 USD',
            'image_url' => 'https://example.com/prize.jpg',
        ]);

        $broadcast = AdminBroadcast::create([
            'id' => (string) Str::uuid(),
            'admin_user_id' => $this->admin->id,
            'title_ar' => 'إعلان إداري',
            'title_en' => 'Admin Broadcast',
            'body_ar' => 'تفاصيل الإعلان',
            'body_en' => 'Broadcast details',
            'channels' => ['in_app', 'email'],
            'target_segment' => 'all_learners',
            'dispatched_at' => now(),
        ]);

        $newCourseNotif = new NewCourseNotification($course, $this->optedOutUser);
        $newPrizeNotif = new NewPrizeNotification($prize, $draw, $this->optedOutUser);
        $liveDrawNotif = new LiveDrawAlertNotification($draw, $this->optedOutUser, 3, ['KNZ-001']);
        $broadcastNotif = new AdminBroadcastNotification($broadcast, $this->optedOutUser);

        // Opted-out user receives empty channels in via() and false in shouldSend()
        $this->assertSame([], $newCourseNotif->via($this->optedOutUser));
        $this->assertFalse($newCourseNotif->shouldSend($this->optedOutUser, 'mail'));
        $this->assertFalse($newCourseNotif->shouldSend($this->optedOutUser, 'database'));

        $this->assertSame([], $newPrizeNotif->via($this->optedOutUser));
        $this->assertFalse($newPrizeNotif->shouldSend($this->optedOutUser, 'mail'));

        $this->assertSame([], $liveDrawNotif->via($this->optedOutUser));
        $this->assertFalse($liveDrawNotif->shouldSend($this->optedOutUser, 'mail'));
        $this->assertSame('prize_draw_promotions', $liveDrawNotif->toArray($this->optedOutUser)['category']);

        $this->assertSame([], $broadcastNotif->via($this->optedOutUser));
        $this->assertFalse($broadcastNotif->shouldSend($this->optedOutUser, 'database'));

        // Opted-in user receives ['database', 'mail'] in via() and true in shouldSend()
        $this->assertSame(['database', 'mail'], $newCourseNotif->via($this->optedInUser));
        $this->assertTrue($newCourseNotif->shouldSend($this->optedInUser, 'mail'));

        // Simulate user opting out AFTER job was queued (stale relation in memory)
        $_ = $this->optedInUser->notificationPreferences; // warm relation
        NotificationPreference::updateOrCreate(
            ['user_id' => $this->optedInUser->id],
            [
                'id' => (string) Str::uuid(),
                'course_announcements' => false,
                'prize_draw_promotions' => false,
                'admin_broadcasts' => false,
            ]
        );

        // shouldSend(..., refresh: true) must reload fresh DB state and block delivery
        $this->assertFalse($newCourseNotif->shouldSend($this->optedInUser, 'mail'));
        $this->assertFalse($newPrizeNotif->shouldSend($this->optedInUser, 'mail'));
        $this->assertFalse($liveDrawNotif->shouldSend($this->optedInUser, 'mail'));
        $this->assertFalse($broadcastNotif->shouldSend($this->optedInUser, 'mail'));
    }

    public function test_course_and_prize_services_only_notify_opted_in_users_and_include_signed_unsubscribe_links(): void
    {
        Notification::fake();

        $auditContext = new AdminAuditContext(
            actorUserId: (string) $this->admin->id,
            capabilityUsed: AdminCapabilities::MANAGE_PLATFORM_SETTINGS,
            requestId: (string) Str::uuid(),
            ipHash: '127.0.0.1'
        );

        /** @var AdminCourseService $courseService */
        $courseService = app(AdminCourseService::class);
        $course = $courseService->createCourse([
            'title_ar' => 'دورة التجارة الإلكترونية',
            'title_en' => 'E-Commerce Course',
            'description_ar' => 'وصف الدورة',
            'description_en' => 'Course description',
            'bundle_price_cents' => 2500,
            'bundle_promotional_tickets' => 5,
            'is_active' => true,
        ], $this->admin, $auditContext);

        Notification::assertSentTo($this->optedInUser, NewCourseNotification::class);
        Notification::assertNotSentTo($this->optedOutUser, NewCourseNotification::class);

        $courseMail = (new NewCourseNotification($course, $this->optedInUser))->toMail($this->optedInUser);
        $this->assertNotEmpty($courseMail->viewData['unsubscribeUrl'] ?? null);
        $this->assertStringContainsString('category=course_announcements', $courseMail->viewData['unsubscribeUrl']);
        $this->assertStringContainsString('signature=', $courseMail->viewData['unsubscribeUrl']);

        $draw = Draw::factory()->create([
            'title_ar' => 'سحب الجوائز الأسبوعي',
            'title_en' => 'Weekly Prize Draw',
            'is_published' => false,
            'server_seed_hash' => null,
            'starts_at' => now()->addHours(4),
            'ends_at' => now()->addDays(3),
        ]);

        $prize = Prize::create([
            'draw_id' => $draw->id,
            'title_ar' => 'جائزة الألف دولار',
            'title_en' => '$1,000 Prize',
            'description_ar' => 'وصف الجائزة',
            'description_en' => 'Prize description',
            'category' => 'cash',
            'valuation_usd_cents' => 100000,
            'display_iqd_label' => '$1,000 USD',
            'image_url' => 'https://example.com/prize2.jpg',
        ]);

        /** @var DrawLifecycleService $drawService */
        $drawService = app(DrawLifecycleService::class);
        $drawService->publish($draw, $this->admin, $auditContext);

        Notification::assertSentTo($this->optedInUser, NewPrizeNotification::class);
        Notification::assertNotSentTo($this->optedOutUser, NewPrizeNotification::class);

        $prizeMail = (new NewPrizeNotification($prize, $draw, $this->optedInUser))->toMail($this->optedInUser);
        $this->assertNotEmpty($prizeMail->viewData['unsubscribeUrl'] ?? null);
        $this->assertStringContainsString('category=prize_draw_promotions', $prizeMail->viewData['unsubscribeUrl']);
        $this->assertStringContainsString('signature=', $prizeMail->viewData['unsubscribeUrl']);
    }

    public function test_transactional_order_confirmation_notification_is_unaffected_by_marketing_opt_out(): void
    {
        $order = Order::factory()->create([
            'user_id' => $this->optedOutUser->id,
            'total_amount_cents' => 2500,
            'status' => 'completed',
        ]);

        $transactionalNotif = new OrderConfirmationNotification($order);
        $this->assertSame(['database', 'mail'], $transactionalNotif->via($this->optedOutUser));
    }

    public function test_independent_inner_in_app_vs_email_channel_toggles_and_course_content_update_email_and_audio_triggers(): void
    {
        Notification::fake();

        // Configure optedInUser to allow Inner (in_app) ONLY for course_updates (mute email)
        Sanctum::actingAs($this->optedInUser);
        $res = $this->putJson('/api/v1/notifications/preferences', [
            'course_updates_in_app' => true,
            'course_updates_email' => false,
            'course_announcements_in_app' => false,
            'course_announcements_email' => true,
        ]);

        $res->assertStatus(200)
            ->assertJsonPath('data.course_updates', true)
            ->assertJsonPath('data.course_updates_in_app', true)
            ->assertJsonPath('data.course_updates_email', false)
            ->assertJsonPath('data.course_announcements', true)
            ->assertJsonPath('data.course_announcements_in_app', false)
            ->assertJsonPath('data.course_announcements_email', true);

        $this->optedInUser->refresh();

        $auditContext = new AdminAuditContext(
            actorUserId: (string) $this->admin->id,
            capabilityUsed: AdminCapabilities::MANAGE_PLATFORM_SETTINGS,
            requestId: (string) Str::uuid(),
            ipHash: '127.0.0.1'
        );

        /** @var AdminCourseService $courseService */
        $courseService = app(AdminCourseService::class);
        $course = $courseService->createCourse([
            'title_ar' => 'دورة البرمجة المتقدمة',
            'title_en' => 'Advanced Coding Course',
            'description_ar' => 'وصف الدورة',
            'description_en' => 'Course description',
            'bundle_price_cents' => 1000,
            'bundle_promotional_tickets' => 12,
            'is_active' => true,
        ], $this->admin, $auditContext);

        // NewCourseNotification should only return ['mail'] for optedInUser (since course_announcements_in_app = false)
        $newCourseNotif = new NewCourseNotification($course, $this->optedInUser);
        $this->assertSame(['mail'], $newCourseNotif->via($this->optedInUser));
        $this->assertFalse($newCourseNotif->shouldSend($this->optedInUser, 'database'));
        $this->assertTrue($newCourseNotif->shouldSend($this->optedInUser, 'mail'));

        // Grant active entitlement to optedInUser
        $order = Order::factory()->create([
            'user_id' => $this->optedInUser->id,
            'total_amount_cents' => 1000,
            'status' => 'completed',
        ]);
        \App\Models\CourseEntitlement::create([
            'user_id' => $this->optedInUser->id,
            'course_id' => $course->id,
            'order_id' => $order->id,
            'access_type' => 'full_bundle',
            'status' => 'active',
        ]);

        $part = $courseService->addPart($course, [
            'title_ar' => 'الجزء الأول',
            'title_en' => 'Part 1',
            'syllabus_ar' => 'محتوى الجزء',
            'syllabus_en' => 'Part syllabus',
            'video_url' => 'https://example.com/v1.mp4',
        ], $this->admin, $auditContext);

        Notification::fake();

        // Updating audio_url on the part MUST trigger CourseContentUpdatedNotification
        $courseService->updatePart($part, [
            'audio_url' => 'https://example.com/audio-lesson-1.mp3',
            'audio_title_ar' => 'ملف صوتي جديد',
        ], $this->admin, $auditContext);

        Notification::assertSentTo(
            $this->optedInUser,
            \App\Notifications\CourseContentUpdatedNotification::class,
            function (\App\Notifications\CourseContentUpdatedNotification $notif) {
                $channels = $notif->via($this->optedInUser);
                $mail = $notif->toMail($this->optedInUser);
                return $channels === ['database']
                    && $notif->shouldSend($this->optedInUser, 'database') === true
                    && $notif->shouldSend($this->optedInUser, 'mail') === false
                    && $mail->view === 'emails.layout'
                    && ($mail->viewData['badgeLabel'] ?? '') === 'COURSE CONTENT UPDATED';
            }
        );
    }

    public function test_promotional_award_and_referral_bonus_tickets_dispatch_inner_and_email_notifications(): void
    {
        Notification::fake();

        $auditContext = new AdminAuditContext(
            actorUserId: (string) $this->admin->id,
            capabilityUsed: AdminCapabilities::MANAGE_PLATFORM_SETTINGS,
            requestId: (string) Str::uuid(),
            ipHash: '127.0.0.1'
        );

        /** @var \App\Services\Admin\PromotionalAwardService $awardService */
        $awardService = app(\App\Services\Admin\PromotionalAwardService::class);
        $award = $awardService->grant([
            'recipient_user_id' => $this->optedInUser->id,
            'award_title' => 'مكافأة التفوق التدريبي',
            'award_details' => 'منحة تشجيعية خاصة',
            'valuation_usd_cents' => 5000,
            'reason' => 'Top student milestone',
        ], $this->admin, $auditContext);

        Notification::assertSentTo(
            $this->optedInUser,
            \App\Notifications\PromotionalAwardGrantedNotification::class,
            function (\App\Notifications\PromotionalAwardGrantedNotification $notif) use ($award) {
                $mail = $notif->toMail($this->optedInUser);
                return $notif->award->id === $award->id
                    && $notif->via($this->optedInUser) === ['database', 'mail']
                    && $mail->view === 'emails.layout';
            }
        );

        // Mint referral bonus ticket after 3 referred users complete paid course purchases
        for ($i = 1; $i <= 3; $i++) {
            $referredBuyer = User::factory()->create([
                'email' => "referred-{$i}@example.com",
                'referred_by_user_id' => $this->optedInUser->id,
                'email_verified_at' => now(),
                'status' => 'active',
            ]);

            Order::create([
                'order_number' => "KNZ-ORD-REF-{$i}",
                'user_id' => $referredBuyer->id,
                'total_amount_cents' => 1000,
                'currency' => 'USD',
                'exchange_rate' => 1,
                'paid_amount_gateway' => 1000,
                'display_price_label' => '$10',
                'promotional_tickets_granted' => 12,
                'status' => 'completed',
                'tickets_status' => 'completed',
                'idempotency_key' => "idem-ref-bonus-{$i}",
                'legal_terms_agreed' => true,
                'terms_agreed_ip' => '127.0.0.1',
                'terms_agreed_at' => now(),
            ]);
        }

        /** @var \App\Services\TicketMintingService $ticketService */
        $ticketService = app(\App\Services\TicketMintingService::class);
        $minted = $ticketService->mintReferralSignupBonusTickets($this->optedInUser);
        $this->assertSame(1, $minted);

        Notification::assertSentTo(
            $this->optedInUser,
            \App\Notifications\ReferralBonusTicketNotification::class,
            function (\App\Notifications\ReferralBonusTicketNotification $notif) {
                $mail = $notif->toMail($this->optedInUser);
                return $notif->via($this->optedInUser) === ['database', 'mail']
                    && $mail->view === 'emails.layout'
                    && ($mail->viewData['badgeLabel'] ?? '') === 'REFERRAL BONUS TICKET';
            }
        );
    }
}

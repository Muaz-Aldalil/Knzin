<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Course;
use App\Models\CoursePart;
use App\Models\Order;
use App\Models\PlatformSetting;
use App\Models\User;
use App\Notifications\AffiliateCommissionEarnedNotification;
use App\Services\AffiliateAttributionService;
use App\Services\AffiliateCommissionService;
use App\Services\EntitlementService;
use App\Support\AdminCapabilities;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class LandingCourseInfluencerAffiliateLiveDrawTest extends TestCase
{
    use RefreshDatabase;

    private function createAuthorizedAdmin(): array
    {
        $admin = User::factory()->create([
            'status' => 'active',
            'auth_provider' => 'google',
            'email_verified_at' => now(),
        ]);

        $admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'test_bootstrap');
        $admin->grantCapability(AdminCapabilities::MANAGE_ADMIN_CAPABILITIES, null, 'test_bootstrap');
        $token = $admin->createToken('admin_test_token')->plainTextToken;

        return [$admin, ['Authorization' => "Bearer {$token}"]];
    }

    public function test_free_courses_are_always_pinned_at_top_and_admin_can_reorder_courses(): void
    {
        [, $headers] = $this->createAuthorizedAdmin();

        $paidFirst = Course::create([
            'slug' => 'paid-course-1',
            'title_ar' => 'دورة مدفوعة 1',
            'title_en' => 'Paid Course 1',
            'description_ar' => 'وصف',
            'description_en' => 'Desc',
            'cover_image_url' => '/images/courses/default.webp',
            'bundle_price_cents' => 1000,
            'bundle_promotional_tickets' => 10,
            'is_active' => true,
            'sort_order' => 1,
        ]);

        $paidSecond = Course::create([
            'slug' => 'paid-course-2',
            'title_ar' => 'دورة مدفوعة 2',
            'title_en' => 'Paid Course 2',
            'description_ar' => 'وصف',
            'description_en' => 'Desc',
            'cover_image_url' => '/images/courses/default.webp',
            'bundle_price_cents' => 1500,
            'bundle_promotional_tickets' => 15,
            'is_active' => true,
            'sort_order' => 2,
        ]);

        Course::create([
            'slug' => 'free-intro-course',
            'title_ar' => 'دورة مجانية',
            'title_en' => 'Free Intro Course',
            'description_ar' => 'وصف مجاني',
            'description_en' => 'Free Desc',
            'cover_image_url' => '/images/courses/default.webp',
            'bundle_price_cents' => 0,
            'bundle_promotional_tickets' => 0,
            'is_active' => true,
            'sort_order' => 99,
        ]);

        // Catalog must return the free course first even though its sort_order is 99
        $catalogRes = $this->getJson('/api/v1/catalog/courses')->assertOk();
        $slugs = collect($catalogRes->json('data'))->pluck('slug')->values()->all();
        $this->assertSame(['free-intro-course', 'paid-course-1', 'paid-course-2'], $slugs);

        // Admin moves paid-course-2 up
        $this->withHeaders($headers)
            ->patchJson("/api/v1/admin/courses/{$paidSecond->id}/reorder", [
                'direction' => 'up',
            ])
            ->assertOk();

        // Free course STILL stays at index 0, while paid-course-2 is now before paid-course-1
        $catalogAfter = $this->getJson('/api/v1/catalog/courses')->assertOk();
        $slugsAfter = collect($catalogAfter->json('data'))->pluck('slug')->values()->all();
        $this->assertSame(['free-intro-course', 'paid-course-2', 'paid-course-1'], $slugsAfter);
    }

    public function test_course_part_has_no_duration_minutes_and_admin_or_influencer_can_explore_all_courses(): void
    {
        [$admin, $headers] = $this->createAuthorizedAdmin();

        $normalUser = User::factory()->create([
            'display_name' => 'influencer_candidate',
            'email' => 'influencer@example.com',
            'status' => 'active',
            'is_influencer' => false,
        ]);

        $course = Course::create([
            'slug' => 'barista-masterclass',
            'title_ar' => 'احتراف الباريستا',
            'title_en' => 'Barista Masterclass',
            'description_ar' => 'وصف الدورة',
            'description_en' => 'Course description',
            'cover_image_url' => '/images/courses/default.webp',
            'bundle_price_cents' => 1000,
            'bundle_promotional_tickets' => 12,
            'is_active' => true,
            'sort_order' => 1,
        ]);

        $part = CoursePart::create([
            'course_id' => $course->id,
            'part_number' => 1,
            'title_ar' => 'الجزء الأول',
            'title_en' => 'Part 1',
            'syllabus_ar' => 'وصف الجزء الأول',
            'syllabus_en' => 'Part 1 description',
            'part_price_cents' => 200,
            'part_promotional_tickets' => 1,
            'video_url' => 'https://example.com/video1.mp4',
            'audio_url' => 'https://example.com/audio1.mp3',
            'pdf_url' => 'https://example.com/manual1.pdf',
            'is_free' => false,
            'is_active' => true,
        ]);

        /** @var EntitlementService $entitlements */
        $entitlements = app(EntitlementService::class);

        // Normal user cannot access paid part without buying
        $this->assertFalse($entitlements->userHasCourseAccess($normalUser->id, $course->id));
        $this->assertFalse($entitlements->userHasPartAccess($normalUser->id, $part->id));

        // Admin can explore any course & part without buying
        $this->assertTrue($entitlements->userHasCourseAccess($admin->id, $course->id));
        $this->assertTrue($entitlements->userHasPartAccess($admin->id, $part->id));

        // Admin searches user by display_name and grants influencer status
        $searchRes = $this->withHeaders($headers)
            ->getJson('/api/v1/admin/users?search=influencer_candidate')
            ->assertOk();
        $this->assertCount(1, $searchRes->json('data.items'));

        $this->withHeaders($headers)
            ->patchJson("/api/v1/admin/users/{$normalUser->id}/influencer", [
                'is_influencer' => true,
            ])
            ->assertOk()
            ->assertJsonPath('data.is_influencer', true)
            ->assertJsonPath('data.can_explore_all_courses', true);

        $this->assertDatabaseHas('admin_activity_logs', [
            'action' => 'grant_influencer_permission',
            'target_type' => 'user',
            'target_id' => (string) $normalUser->id,
            'outcome' => 'success',
            'reason_code' => 'INFLUENCER_GRANTED',
        ]);

        // Ensure AdminUserController::toggleInfluencer wraps the mutation + audit log inside DB::transaction
        // (since RefreshDatabase already starts an outer transaction in PHPUnit, we also verify the controller source invariant)
        $controllerSource = file_get_contents(app_path('Http/Controllers/Admin/AdminUserController.php'));
        $this->assertStringContainsString('DB::transaction(function ()', (string) $controllerSource);

        $normalUser->refresh();
        $this->assertTrue($normalUser->is_influencer);
        $this->assertTrue($entitlements->userHasCourseAccess($normalUser->id, $course->id));
        $this->assertTrue($entitlements->userHasPartAccess($normalUser->id, $part->id));

        // Influencer fetching course detail gets unlocked parts with inline media and NO duration_minutes
        $userToken = $normalUser->createToken('influencer_token')->plainTextToken;
        $detailRes = $this->withHeaders(['Authorization' => "Bearer {$userToken}"])
            ->getJson('/api/v1/catalog/courses/barista-masterclass')
            ->assertOk();

        $firstPartPayload = $detailRes->json('data.parts.0');
        $this->assertArrayNotHasKey('duration_minutes', $firstPartPayload);
        $this->assertTrue($firstPartPayload['is_unlocked']);
        $this->assertSame('https://example.com/video1.mp4', $firstPartPayload['video_url']);
        $this->assertSame('https://example.com/audio1.mp3', $firstPartPayload['audio_url']);
        $this->assertSame('https://example.com/manual1.pdf', $firstPartPayload['pdf_url']);
    }

    public function test_permanent_referral_lock_guarantees_40_percent_commission_and_sends_in_app_and_email_notifications_for_every_purchase(): void
    {
        Notification::fake();

        $influencer = User::factory()->create([
            'display_name' => 'pro_influencer',
            'email' => 'pro_influencer@example.com',
            'learner_code' => 'LRN-INF40P',
            'status' => 'active',
            'is_influencer' => true,
        ]);

        $friend = User::factory()->create([
            'display_name' => 'friend_buyer',
            'email' => 'friend@example.com',
            'status' => 'active',
        ]);

        /** @var AffiliateAttributionService $attributionService */
        $attributionService = app(AffiliateAttributionService::class);
        /** @var AffiliateCommissionService $commissionService */
        $commissionService = app(AffiliateCommissionService::class);

        // Lock referral on friend at 40% (4000 bps)
        $attributionService->lockReferralOnUser($friend, $influencer, 4000);
        $friend->refresh();
        $this->assertSame($influencer->id, $friend->referred_by_user_id);
        $this->assertSame(4000, $friend->locked_commission_rate_bps);

        // Even if the platform changes the global default commission rate from 40% (4000) to 15% (1500) years later:
        PlatformSetting::updateOrCreate(
            ['key' => 'affiliate.commission_rate_bps'],
            ['value' => '1500', 'type' => 'integer', 'group' => 'affiliate']
        );

        // Purchase #1 ($10.00 = 1000 cents -> 40% = 400 cents)
        $order1 = Order::factory()->create([
            'order_number' => 'ORD-TEST-001',
            'user_id' => $friend->id,
            'total_amount_cents' => 1000,
            'status' => 'completed',
        ]);

        // Purchase #2 ($20.00 = 2000 cents -> 40% = 800 cents)
        $order2 = Order::factory()->create([
            'order_number' => 'ORD-TEST-002',
            'user_id' => $friend->id,
            'total_amount_cents' => 2000,
            'status' => 'completed',
        ]);

        $attr1 = $attributionService->recordAttribution($order1, $influencer->learner_code);
        $attr2 = $attributionService->recordAttribution($order2, $influencer->learner_code);

        $this->assertNotNull($attr1);
        $this->assertNotNull($attr2);
        $this->assertSame(4000, $attr1->commission_rate_bps);
        $this->assertSame(4000, $attr2->commission_rate_bps);

        $ledger1 = $commissionService->creditSalesCommission($order1);
        $ledger2 = $commissionService->creditSalesCommission($order2);

        $this->assertNotNull($ledger1);
        $this->assertNotNull($ledger2);

        // Verify locked 40% rate (4000 bps) was honored despite global setting changing to 1500 bps
        $this->assertSame(400, $ledger1->amount_cents);
        $this->assertSame(800, $ledger2->amount_cents);

        // Verify 2 notifications were sent to the referrer, each using BOTH 'database' (in-app) and 'mail' (email box)
        Notification::assertSentToTimes($influencer, AffiliateCommissionEarnedNotification::class, 2);
        Notification::assertSentTo(
            $influencer,
            AffiliateCommissionEarnedNotification::class,
            function (AffiliateCommissionEarnedNotification $notification, array $channels) {
                return in_array('database', $channels, true) && in_array('mail', $channels, true);
            }
        );
    }

    public function test_admin_can_broadcast_live_moving_belt_spin_and_public_users_can_poll_it(): void
    {
        [, $headers] = $this->createAuthorizedAdmin();

        // Initially idle
        $this->getJson('/api/v1/draws/live-belt')
            ->assertOk()
            ->assertJsonPath('data.live_spin.status', 'idle')
            ->assertJsonPath('data.live_spin.spin_id', null);

        // Admin broadcasts a live spin on Weekly tier
        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/draws/live-belt/broadcast', [
                'tier' => 'weekly',
                'winning_ticket_serial' => '#KNZ-26-9W8K-1A2B',
                'winner_masked_name' => 'سارة م***',
                'winner_governorate' => 'الخرطوم',
                'prize_valuation_usd' => 30000,
                'belt_spin_seconds' => 12,
                'belt_tickets' => ['#KNZ-26-1111-2222', '#KNZ-26-9W8K-1A2B'],
            ])
            ->assertOk();

        // Public normal user polling /api/v1/draws/live-belt sees the active spin payload
        $publicRes = $this->getJson('/api/v1/draws/live-belt')->assertOk();
        $this->assertSame('weekly', $publicRes->json('data.live_spin.tier'));
        $this->assertSame('#KNZ-26-9W8K-1A2B', $publicRes->json('data.live_spin.winner.winning_ticket_serial'));
        $this->assertSame(30000, $publicRes->json('data.live_spin.winner.prize_valuation_usd'));
    }
}

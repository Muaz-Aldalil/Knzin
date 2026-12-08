<?php

namespace Tests\Feature;

use App\Http\Controllers\CatalogController;
use App\Models\Course;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\User;
use App\Services\OrderService;
use App\Support\AdminCapabilities;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class CatalogFiltrationAndPurchaseCountTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        CatalogController::flushCatalogCache();
    }

    private function createBuyer(string $emailSuffix): User
    {
        return User::factory()->create([
            'email' => "buyer-{$emailSuffix}@example.com",
            'display_name' => "Buyer {$emailSuffix}",
            'status' => 'active',
            'auth_provider' => 'google',
            'email_verified_at' => now(),
        ]);
    }

    private function createCourse(array $overrides = []): Course
    {
        $slug = $overrides['slug'] ?? ('course-' . Str::lower(Str::random(6)));
        $createdAt = $overrides['created_at'] ?? now();
        unset($overrides['created_at']);

        $course = Course::create(array_merge([
            'slug' => $slug,
            'title_ar' => "دورة {$slug}",
            'title_en' => "Course {$slug}",
            'description_ar' => 'وصف الدورة التدريبية.',
            'description_en' => 'Vocational course description.',
            'cover_image_url' => 'https://example.com/cover.jpg',
            'bundle_price_cents' => 1000,
            'bundle_promotional_tickets' => 5,
            'sales_base_count' => 100,
            'sort_order' => 1,
            'display_price_label' => '13,000 IQD',
            'is_active' => true,
        ], $overrides));

        Course::whereKey($course->id)->update([
            'created_at' => Carbon::parse($createdAt),
            'updated_at' => Carbon::parse($createdAt),
        ]);

        return $course->fresh();
    }

    private function recordOrderForCourse(Course $course, User $buyer, string $status): Order
    {
        $order = Order::create([
            'order_number' => 'KNZ-TST-' . strtoupper(Str::random(8)),
            'user_id' => $buyer->id,
            'total_amount_cents' => (int) $course->bundle_price_cents,
            'currency' => 'USD',
            'exchange_rate' => 1.3000,
            'paid_amount_gateway' => 13000,
            'display_price_label' => $course->display_price_label ?: '13,000 IQD',
            'promotional_tickets_granted' => (int) $course->bundle_promotional_tickets,
            'status' => $status,
            'tickets_status' => 'pending',
            'idempotency_key' => 'idem-' . Str::uuid()->toString(),
            'legal_terms_agreed' => true,
            'terms_agreed_ip' => '127.0.0.1',
            'terms_agreed_at' => now(),
            'expires_at' => now()->addHours(24),
        ]);

        OrderItem::create([
            'order_id' => $order->id,
            'course_id' => $course->id,
            'course_part_id' => null,
            'item_type' => 'bundle',
            'price_cents' => (int) $course->bundle_price_cents,
            'promotional_tickets_granted' => (int) $course->bundle_promotional_tickets,
        ]);

        return $order;
    }

    public function test_catalog_and_admin_endpoints_combine_sales_base_with_completed_orders_only_and_preserve_raw_sales_base_count(): void
    {
        $course = $this->createCourse([
            'slug' => 'verified-purchase-accounting',
            'sales_base_count' => 100,
        ]);

        // 2 completed orders must count; pending, failed, and refunded orders must be ignored.
        $this->recordOrderForCourse($course, $this->createBuyer('c1'), 'completed');
        $this->recordOrderForCourse($course, $this->createBuyer('c2'), 'completed');
        $this->recordOrderForCourse($course, $this->createBuyer('p1'), 'pending');
        $this->recordOrderForCourse($course, $this->createBuyer('f1'), 'failed');
        $this->recordOrderForCourse($course, $this->createBuyer('r1'), 'refunded');

        CatalogController::flushCatalogCache();

        $indexPayload = $this->getJson('/api/v1/catalog/courses')
            ->assertOk()
            ->json('data.0');

        $this->assertSame(100, $indexPayload['sales_base_count']);
        $this->assertSame(2, $indexPayload['completed_purchases_count']);
        $this->assertSame(102, $indexPayload['purchase_count']);
        $this->assertSame(102, $indexPayload['sales_count']);

        $showPayload = $this->getJson('/api/v1/catalog/courses/verified-purchase-accounting')
            ->assertOk()
            ->json('data');

        $this->assertSame(100, $showPayload['sales_base_count']);
        $this->assertSame(2, $showPayload['completed_purchases_count']);
        $this->assertSame(102, $showPayload['purchase_count']);

        // Admin reading and re-saving sales_base_count must never double-count completed orders.
        $admin = User::factory()->create([
            'email' => 'catalog-admin@example.com',
            'display_name' => 'Catalog Admin',
            'status' => 'active',
            'auth_provider' => 'google',
            'email_verified_at' => now(),
        ]);
        $admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');
        Sanctum::actingAs($admin);

        $adminShow = $this->getJson("/api/v1/admin/courses/{$course->id}")
            ->assertOk()
            ->json('data');

        $this->assertSame(100, $adminShow['sales_base_count']);
        $this->assertSame(102, $adminShow['purchase_count']);

        $this->patchJson("/api/v1/admin/courses/{$course->id}", [
            'sales_base_count' => $adminShow['sales_base_count'],
        ])->assertOk();

        $afterSave = $this->getJson('/api/v1/catalog/courses/verified-purchase-accounting')
            ->assertOk()
            ->json('data');

        $this->assertSame(100, $afterSave['sales_base_count']);
        $this->assertSame(2, $afterSave['completed_purchases_count']);
        $this->assertSame(102, $afterSave['purchase_count']);
    }

    public function test_admin_can_manually_set_and_adjust_sales_base_count_and_real_purchases_increment_dynamically(): void
    {
        Queue::fake();
        \Illuminate\Support\Facades\Notification::fake();

        $admin = User::factory()->create([
            'email' => 'manual-count-admin@example.com',
            'display_name' => 'Manual Count Admin',
            'status' => 'active',
            'auth_provider' => 'google',
            'email_verified_at' => now(),
        ]);
        $admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');
        Sanctum::actingAs($admin);

        // 1. Admin creates a course with manual starting purchase count = 200.
        $createRes = $this->postJson('/api/v1/admin/courses', [
            'title_ar' => 'دورة الصيانة اليدوية',
            'title_en' => 'Manual Counter Test Course',
            'slug' => 'manual-counter-test',
            'description_ar' => 'وصف الدورة التدريبية.',
            'description_en' => 'Course description.',
            'bundle_price_cents' => 1000,
            'bundle_promotional_tickets' => 12,
            'sales_base_count' => 200,
            'is_active' => true,
        ])->assertStatus(201);

        $courseId = $createRes->json('data.id');
        $this->assertSame(200, $createRes->json('data.sales_base_count'));
        $this->assertSame(0, $createRes->json('data.completed_purchases_count'));
        $this->assertSame(200, $createRes->json('data.purchase_count'));

        // Public catalog & course detail immediately show 200.
        $publicBefore = $this->getJson('/api/v1/catalog/courses/manual-counter-test')
            ->assertOk()
            ->json('data');
        $this->assertSame(200, $publicBefore['purchase_count']);

        // 2. Three real users buy the course -> dynamic count becomes 203.
        $course = Course::findOrFail($courseId);
        foreach (['u1', 'u2', 'u3'] as $suffix) {
            $pendingOrder = $this->recordOrderForCourse($course, $this->createBuyer($suffix), 'pending');
            app(OrderService::class)->fulfillOrder($pendingOrder);
        }

        $publicAfterOrders = $this->getJson('/api/v1/catalog/courses/manual-counter-test')
            ->assertOk()
            ->json('data');
        $this->assertSame(200, $publicAfterOrders['sales_base_count']);
        $this->assertSame(3, $publicAfterOrders['completed_purchases_count']);
        $this->assertSame(203, $publicAfterOrders['purchase_count']);

        // 3. Admin adjusts manual base to 500 -> public card becomes 503 without spamming learner notifications.
        \Illuminate\Support\Facades\Notification::fake();
        $patchRes = $this->patchJson("/api/v1/admin/courses/{$courseId}", [
            'sales_base_count' => 500,
        ])->assertOk();

        $this->assertSame(500, $patchRes->json('data.sales_base_count'));
        $this->assertSame(3, $patchRes->json('data.completed_purchases_count'));
        $this->assertSame(503, $patchRes->json('data.purchase_count'));

        \Illuminate\Support\Facades\Notification::assertNothingSent();

        $publicAfterAdjust = $this->getJson('/api/v1/catalog/courses/manual-counter-test')
            ->assertOk()
            ->json('data');
        $this->assertSame(503, $publicAfterAdjust['purchase_count']);

        // 4. Admin sets manual base to 0 -> must stay 0 + 3 = 3 (never fall back to 2397).
        $zeroRes = $this->patchJson("/api/v1/admin/courses/{$courseId}", [
            'sales_base_count' => 0,
        ])->assertOk();
        $this->assertSame(0, $zeroRes->json('data.sales_base_count'));
        $this->assertSame(3, $zeroRes->json('data.purchase_count'));

        // 5. Omitting sales_base_count on another update leaves 0 intact.
        $this->patchJson("/api/v1/admin/courses/{$courseId}", [
            'description_en' => 'Updated description without touching base count.',
        ])->assertOk()
            ->assertJsonPath('data.sales_base_count', 0)
            ->assertJsonPath('data.purchase_count', 3);

        // 6. Negative or non-integer sales_base_count is rejected with 422.
        $this->patchJson("/api/v1/admin/courses/{$courseId}", [
            'sales_base_count' => -5,
        ])->assertStatus(422);
    }

    /**
     * @return array<string, array{0: string, 1: array<int, string>}>
     */
    public static function catalogSortModeProvider(): array
    {
        return [
            'featured pins free courses first then admin sort_order' => [
                'featured',
                ['free-legacy', 'vip-jackpot', 'bestseller-mid', 'newest-budget'],
            ],
            'most_purchased orders purely by effective purchase_count descending without free pinning' => [
                'most_purchased',
                ['bestseller-mid', 'vip-jackpot', 'free-legacy', 'newest-budget'],
            ],
            'bestselling alias matches most_purchased' => [
                'bestselling',
                ['bestseller-mid', 'vip-jackpot', 'free-legacy', 'newest-budget'],
            ],
            'newest orders purely by created_at descending without free pinning' => [
                'newest',
                ['newest-budget', 'vip-jackpot', 'bestseller-mid', 'free-legacy'],
            ],
            'most_tickets orders purely by bundle_promotional_tickets descending' => [
                'most_tickets',
                ['vip-jackpot', 'bestseller-mid', 'newest-budget', 'free-legacy'],
            ],
            'price_asc orders purely by bundle_price_cents ascending' => [
                'price_asc',
                ['free-legacy', 'newest-budget', 'bestseller-mid', 'vip-jackpot'],
            ],
            'price_desc orders purely by bundle_price_cents descending' => [
                'price_desc',
                ['vip-jackpot', 'bestseller-mid', 'newest-budget', 'free-legacy'],
            ],
            'unknown sort parameter safely falls back to featured with HTTP 200' => [
                'unsupported_arbitrary_sort',
                ['free-legacy', 'vip-jackpot', 'bestseller-mid', 'newest-budget'],
            ],
        ];
    }

    /**
     * @param  array<int, string>  $expectedSlugs
     */
    #[DataProvider('catalogSortModeProvider')]
    public function test_catalog_courses_endpoint_orders_deterministically_for_each_sort_mode(
        string $sortParam,
        array $expectedSlugs
    ): void {
        $this->createCourse([
            'slug' => 'free-legacy',
            'bundle_price_cents' => 0,
            'bundle_promotional_tickets' => 1,
            'sales_base_count' => 150,
            'sort_order' => 5,
            'created_at' => '2026-01-01 00:00:00',
        ]);

        $bestseller = $this->createCourse([
            'slug' => 'bestseller-mid',
            'bundle_price_cents' => 1000,
            'bundle_promotional_tickets' => 5,
            'sales_base_count' => 500,
            'sort_order' => 2,
            'created_at' => '2026-02-01 00:00:00',
        ]);
        $this->recordOrderForCourse($bestseller, $this->createBuyer('bs1'), 'completed');
        $this->recordOrderForCourse($bestseller, $this->createBuyer('bs2'), 'completed');
        $this->recordOrderForCourse($bestseller, $this->createBuyer('bs3'), 'completed');

        $this->createCourse([
            'slug' => 'newest-budget',
            'bundle_price_cents' => 500,
            'bundle_promotional_tickets' => 3,
            'sales_base_count' => 40,
            'sort_order' => 3,
            'created_at' => '2026-05-01 00:00:00',
        ]);

        $vip = $this->createCourse([
            'slug' => 'vip-jackpot',
            'bundle_price_cents' => 2500,
            'bundle_promotional_tickets' => 20,
            'sales_base_count' => 200,
            'sort_order' => 1,
            'created_at' => '2026-03-01 00:00:00',
        ]);
        $this->recordOrderForCourse($vip, $this->createBuyer('vip1'), 'completed');

        CatalogController::flushCatalogCache();

        $actualSlugs = collect(
            $this->getJson("/api/v1/catalog/courses?sort={$sortParam}")
                ->assertOk()
                ->json('data')
        )->pluck('slug')->all();

        $this->assertSame($expectedSlugs, $actualSlugs);
    }

    public function test_order_fulfillment_flushes_cached_catalog_so_next_request_reflects_incremented_purchase_count(): void
    {
        Queue::fake();

        $courseAlpha = $this->createCourse([
            'slug' => 'alpha-course',
            'sales_base_count' => 100,
            'sort_order' => 1,
        ]);
        $courseBeta = $this->createCourse([
            'slug' => 'beta-course',
            'sales_base_count' => 100,
            'sort_order' => 2,
        ]);

        // Warm the cache: tied at 100 purchases, so sort_order puts alpha-course first.
        $initialData = $this->getJson('/api/v1/catalog/courses?sort=most_purchased')
            ->assertOk()
            ->json('data');

        $this->assertSame(['alpha-course', 'beta-course'], array_column($initialData, 'slug'));
        $this->assertSame(100, $initialData[1]['purchase_count']);

        // Fulfill a real pending order for beta-course.
        $pendingOrder = $this->recordOrderForCourse($courseBeta, $this->createBuyer('live-fulfill'), 'pending');
        app(OrderService::class)->fulfillOrder($pendingOrder);

        // Next catalog fetch must immediately serve busted cache with beta-course promoted to #1 at 101 purchases.
        $refreshedData = $this->getJson('/api/v1/catalog/courses?sort=most_purchased')
            ->assertOk()
            ->json('data');

        $this->assertSame(['beta-course', 'alpha-course'], array_column($refreshedData, 'slug'));
        $this->assertSame(101, $refreshedData[0]['purchase_count']);
        $this->assertSame(1, $refreshedData[0]['completed_purchases_count']);
    }

    public function test_random_category_and_limit_query_floods_reuse_single_cached_dataset_without_hitting_database(): void
    {
        $this->createCourse([
            'slug' => 'solar-course',
            'category_en' => 'Solar Energy',
            'category_ar' => 'الطاقة الشمسية',
            'sales_base_count' => 300,
        ]);
        $this->createCourse([
            'slug' => 'mobile-course',
            'category_en' => 'Mobile Repair',
            'category_ar' => 'صيانة الهواتف',
            'sales_base_count' => 200,
        ]);

        // Warm the single versioned base active-courses cache entry.
        $this->getJson('/api/v1/catalog/courses')->assertOk();

        \Illuminate\Support\Facades\DB::flushQueryLog();
        \Illuminate\Support\Facades\DB::enableQueryLog();

        // Simulate unauthenticated bot/scraper flood across distinct ?category=, ?limit=, and ?sort= permutations.
        for ($i = 1; $i <= 10; $i++) {
            $this->getJson("/api/v1/catalog/courses?category=bot-random-{$i}&limit={$i}&sort=most_purchased")
                ->assertOk()
                ->assertJsonCount(0, 'data');
        }

        // Legitimate category + limit requests must also resolve accurately from the same cached dataset.
        $solarOnly = $this->getJson('/api/v1/catalog/courses?category=Solar+Energy&limit=1')
            ->assertOk()
            ->json('data');

        $queriesExecuted = \Illuminate\Support\Facades\DB::getQueryLog();
        \Illuminate\Support\Facades\DB::disableQueryLog();

        $this->assertCount(1, $solarOnly);
        $this->assertSame('solar-course', $solarOnly[0]['slug']);
        $this->assertCount(
            0,
            $queriesExecuted,
            'Random category/limit/sort permutations must never bypass the single versioned catalog cache or hit MySQL.'
        );
    }
}

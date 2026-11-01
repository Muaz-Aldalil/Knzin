<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Http\Controllers\Admin\AdminAnalyticsController;
use App\Http\Controllers\AnalyticsEventController;
use App\Http\Controllers\NotificationController;
use App\Models\AffiliateLedgerEntry;
use App\Models\AnalyticsPageview;
use App\Models\AnalyticsSession;
use App\Models\Course;
use App\Models\CoursePart;
use App\Models\Draw;
use App\Models\DrawWinner;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Prize;
use App\Models\Ticket;
use App\Models\UploadedMediaAsset;
use App\Models\User;
use App\Services\AffiliatePayoutService;
use App\Support\AdminCapabilities;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class PerformanceOptimizationInvariantsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        UploadedMediaAsset::resetTableCacheForTesting();
        NotificationController::resetSchemaCacheForTesting();
        AnalyticsEventController::resetTableCacheForTesting();
        AdminAnalyticsController::resetTableCacheForTesting();
    }

    public function test_all_routes_compile_cleanly_under_artisan_route_cache(): void
    {
        try {
            $exitCode = Artisan::call('route:cache');
            $this->assertSame(0, $exitCode, 'php artisan route:cache must succeed without closure serialization errors.');
        } finally {
            Artisan::call('route:clear');
        }
    }

    public function test_public_visual_storage_caches_for_24h_while_protected_media_stays_private_no_store_inline(): void
    {
        Storage::disk('public')->put('courses/perf-cover-test.webp', 'RIFFxxxxWEBP');
        Storage::disk('public')->put('course-materials/perf-protected-lesson.pdf', '%PDF-1.4 test payload');

        try {
            $publicRes = $this->get('/storage/courses/perf-cover-test.webp');
            $publicRes->assertStatus(200);
            $publicCache = (string) $publicRes->headers->get('Cache-Control');
            $this->assertStringContainsString('public', $publicCache);
            $this->assertStringContainsString('max-age=86400', $publicCache);

            $protectedStorageRes = $this->get('/storage/course-materials/perf-protected-lesson.pdf');
            $protectedStorageRes->assertStatus(200);
            $protectedStorageCache = (string) $protectedStorageRes->headers->get('Cache-Control');
            $this->assertStringContainsString('private', $protectedStorageCache);
            $this->assertStringContainsString('no-store', $protectedStorageCache);
            $this->assertStringContainsString('max-age=0', $protectedStorageCache);
            $protectedStorageDisposition = (string) $protectedStorageRes->headers->get('Content-Disposition');
            $this->assertStringStartsWith('inline', $protectedStorageDisposition);
            $this->assertStringNotContainsString('attachment', $protectedStorageDisposition);

            $protectedApiRes = $this->get('/api/v1/media/pdf/perf-protected-course/1');
            $protectedApiRes->assertStatus(200);
            $protectedApiCache = (string) $protectedApiRes->headers->get('Cache-Control');
            $this->assertStringContainsString('private', $protectedApiCache);
            $this->assertStringContainsString('no-store', $protectedApiCache);
            $this->assertStringContainsString('max-age=0', $protectedApiCache);
            $protectedApiDisposition = (string) $protectedApiRes->headers->get('Content-Disposition');
            $this->assertStringStartsWith('inline', $protectedApiDisposition);
            $this->assertStringNotContainsString('attachment', $protectedApiDisposition);
        } finally {
            Storage::disk('public')->delete([
                'courses/perf-cover-test.webp',
                'course-materials/perf-protected-lesson.pdf',
            ]);
        }
    }

    public function test_ticket_summary_mode_and_consolidated_wallet_balances_respect_strict_query_budgets_and_exact_cent_parity(): void
    {
        $learner = User::factory()->create([
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        $order = Order::create([
            'order_number' => 'KNZ-PERF-' . strtoupper(Str::random(6)),
            'user_id' => $learner->id,
            'total_amount_cents' => 1000,
            'exchange_rate' => '1.3100',
            'paid_amount_gateway' => 1000,
            'display_price_label' => '$10.00',
            'currency' => 'USD',
            'promotional_tickets_granted' => 3,
            'status' => 'completed',
            'tickets_status' => 'completed',
            'idempotency_key' => 'perf_order_' . Str::uuid(),
            'legal_terms_agreed' => true,
            'terms_agreed_ip' => '127.0.0.1',
            'terms_agreed_at' => now(),
        ]);

        for ($i = 1; $i <= 3; $i++) {
            Ticket::create([
                'user_id' => $learner->id,
                'order_id' => $order->id,
                'order_ticket_index' => $i,
                'serial_number' => sprintf('KNZ-26-PRF%d-000%d', $i, $i),
                'source_type' => 'course_bundle',
                'status' => 'active',
                'issued_at' => now(),
            ]);
        }

        AffiliateLedgerEntry::create([
            'user_id' => $learner->id,
            'order_id' => $order->id,
            'entry_type' => 'sales_commission',
            'amount_cents' => 400,
            'currency' => 'USD',
            'status' => 'available',
            'idempotency_key' => 'perf_comm_avail_' . Str::uuid(),
        ]);
        AffiliateLedgerEntry::create([
            'user_id' => $learner->id,
            'entry_type' => 'promotional_award_credit',
            'amount_cents' => 500,
            'currency' => 'USD',
            'status' => 'available',
            'idempotency_key' => 'perf_award_' . Str::uuid(),
        ]);
        AffiliateLedgerEntry::create([
            'user_id' => $learner->id,
            'entry_type' => 'sales_commission',
            'amount_cents' => 400,
            'currency' => 'USD',
            'status' => 'pending',
            'matures_at' => now()->addDays(7),
            'idempotency_key' => 'perf_comm_pend_' . Str::uuid(),
        ]);
        AffiliateLedgerEntry::create([
            'user_id' => $learner->id,
            'entry_type' => 'payout_debit',
            'amount_cents' => -200,
            'currency' => 'USD',
            'status' => 'cleared',
            'idempotency_key' => 'perf_debit_' . Str::uuid(),
        ]);

        $token = $learner->createToken('learner_session_token', ['learner:access'])->plainTextToken;

        DB::flushQueryLog();
        DB::enableQueryLog();
        $res = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/user/tickets?summary=1');
        $queries = DB::getQueryLog();
        DB::disableQueryLog();

        $res->assertStatus(200)
            ->assertJsonPath('data.total_tickets', 3)
            ->assertJsonPath('data.tickets', []);

        // Filter out Sanctum personal_access_tokens + users auth resolution queries
        $businessQueries = array_filter($queries, static function (array $q): bool {
            $sql = strtolower($q['query'] ?? '');
            return !str_contains($sql, 'personal_access_tokens')
                && !str_contains($sql, 'from `users`')
                && !str_contains($sql, 'from "users"');
        });
        $this->assertLessThanOrEqual(
            2,
            count($businessQueries),
            'Ticket summary endpoint (?summary=1) must execute at most 2 indexed business queries.'
        );

        /** @var AffiliatePayoutService $payoutService */
        $payoutService = app(AffiliatePayoutService::class);

        DB::flushQueryLog();
        DB::enableQueryLog();
        $consolidated = $payoutService->getConsolidatedWalletBalances($learner->id);
        $walletQueries = DB::getQueryLog();
        DB::disableQueryLog();

        $ledgerQueries = array_filter(
            $walletQueries,
            static fn (array $q): bool => str_contains(strtolower($q['query'] ?? ''), 'affiliate_ledger_entries')
        );
        $this->assertCount(1, $ledgerQueries, 'Consolidated wallet summary must execute exactly 1 ledger query.');

        $this->assertSame($payoutService->calculateAvailableBalance($learner->id), $consolidated['available_cents']);
        $this->assertSame($payoutService->calculatePendingBalance($learner->id), $consolidated['pending_cents']);
        $this->assertSame($payoutService->calculateLifetimeEarned($learner->id), $consolidated['lifetime_earned_cents']);
        $this->assertSame($payoutService->resolveEffectiveMinimumPayoutCents($learner->id), $consolidated['minimum_payout_cents']);
        $this->assertSame(700, $consolidated['available_cents']);
        $this->assertSame(400, $consolidated['pending_cents']);
        $this->assertSame(1300, $consolidated['lifetime_earned_cents']);
        $this->assertSame(200, $consolidated['total_withdrawn_cents']);
        $this->assertSame(100, $consolidated['minimum_payout_cents']);
    }

    public function test_notifications_populate_indexed_category_column_and_unread_count_runs_single_aggregate_query(): void
    {
        $admin = User::factory()->create([
            'status' => 'active',
            'auth_provider' => 'google',
            'email_verified_at' => now(),
        ]);
        $admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS);

        $learnerNotif = DatabaseNotification::create([
            'id' => (string) Str::uuid(),
            'type' => 'App\\Notifications\\CoursePurchaseConfirmationNotification',
            'notifiable_type' => User::class,
            'notifiable_id' => $admin->id,
            'data' => [
                'category' => 'course_purchased',
                'title_ar' => 'تم الشراء',
                'title_en' => 'Purchase Confirmed',
            ],
            'read_at' => null,
        ]);

        $adminNotif = DatabaseNotification::create([
            'id' => (string) Str::uuid(),
            'type' => 'App\\Notifications\\AdminCourseSaleNotification',
            'notifiable_type' => User::class,
            'notifiable_id' => $admin->id,
            'data' => [
                'category' => 'admin_sales',
                'title_ar' => 'عملية بيع جديدة',
                'title_en' => 'New Course Sale',
            ],
            'read_at' => null,
        ]);

        $this->assertSame('course_purchased', DB::table('notifications')->where('id', $learnerNotif->id)->value('category'));
        $this->assertSame('admin_sales', DB::table('notifications')->where('id', $adminNotif->id)->value('category'));

        // Warm static schema check once so steady-state request query count is measured accurately
        $token = $admin->createToken('admin_session_token', ['admin:access'])->plainTextToken;
        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/notifications/unread-count')
            ->assertStatus(200);

        DB::flushQueryLog();
        DB::enableQueryLog();
        $res = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/notifications/unread-count');
        $queries = DB::getQueryLog();
        DB::disableQueryLog();

        $res->assertStatus(200)
            ->assertJsonPath('data.unread_count', 2)
            ->assertJsonPath('data.learner_unread_count', 1)
            ->assertJsonPath('data.admin_unread_count', 1);

        $notifQueries = array_filter(
            $queries,
            static fn (array $q): bool => str_contains(strtolower($q['query'] ?? ''), 'notifications')
                && !str_contains(strtolower($q['query'] ?? ''), 'information_schema')
        );
        $this->assertCount(1, $notifQueries, 'unread-count must execute a single aggregate SELECT on notifications.');
    }

    public function test_uploaded_media_asset_batches_multi_chunk_inserts_and_restores_byte_identical_payload(): void
    {
        // ~2.1MB binary payload -> 9 chunks of 256KB -> must batch into <= 2 multi-row INSERT statements (8 chunks per batch)
        $binary = random_bytes((256 * 1024 * 8) + 40960);
        $expectedSha = hash('sha256', $binary);
        $relPath = 'course-materials/perf-chunk-batch.pdf';
        Storage::disk('public')->put($relPath, $binary);
        $absPath = Storage::disk('public')->path($relPath);

        try {
            // Warm static table-existence and max_allowed_packet batch checks
            UploadedMediaAsset::ensureRestoredOnPublicDisk('courses/non-existent-warmup.webp');
            $batchLimit = UploadedMediaAsset::resolveInsertBatchChunks();

            DB::flushQueryLog();
            DB::enableQueryLog();
            $asset = UploadedMediaAsset::persistFromFile($relPath, $absPath, 'application/pdf');
            $queries = DB::getQueryLog();
            DB::disableQueryLog();

            $this->assertNotNull($asset);
            $this->assertSame(9, (int) $asset->chunk_count);

            $chunkInserts = array_filter($queries, static function (array $q): bool {
                $sql = strtolower($q['query'] ?? '');
                return str_contains($sql, 'insert into') && str_contains($sql, 'uploaded_media_chunks');
            });
            $expectedMaxInserts = (int) ceil(9 / max(1, $batchLimit));
            $this->assertLessThan(9, count($chunkInserts), 'Chunks must be batched into multi-row INSERTs rather than 1 query per chunk.');
            $this->assertLessThanOrEqual(
                $expectedMaxInserts,
                count($chunkInserts),
                '9 media chunks must respect the packet-safe multi-row INSERT batch budget.'
            );

            // Simulate ephemeral container cold restart by deleting local disk file and restoring from DB chunks
            Storage::disk('public')->delete($relPath);
            $this->assertFalse(Storage::disk('public')->exists($relPath));

            $restored = UploadedMediaAsset::ensureRestoredOnPublicDisk($relPath);
            $this->assertTrue($restored);
            $this->assertTrue(Storage::disk('public')->exists($relPath));
            $this->assertSame($expectedSha, hash_file('sha256', Storage::disk('public')->path($relPath)));
        } finally {
            Storage::disk('public')->delete($relPath);
        }
    }

    public function test_admin_analytics_consolidated_queries_preserve_exact_financial_and_draw_parity(): void
    {
        $admin = User::factory()->create([
            'status' => 'active',
            'auth_provider' => 'google',
            'email_verified_at' => now(),
        ]);
        $admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS);

        $buyer = User::factory()->create([
            'status' => 'active',
            'email_verified_at' => now(),
        ]);
        $promoter = User::factory()->create([
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        $course = Course::create([
            'slug' => 'perf-analytics-course',
            'title_ar' => 'دورة الأداء',
            'title_en' => 'Performance Course',
            'description_ar' => 'وصف',
            'description_en' => 'Desc',
            'cover_image_url' => '/images/courses/default.webp',
            'bundle_price_cents' => 1000,
            'bundle_promotional_tickets' => 12,
            'display_price_label' => '$10.00',
            'is_active' => true,
        ]);
        $part = CoursePart::create([
            'course_id' => $course->id,
            'part_number' => 2,
            'title_ar' => 'الجزء 2',
            'title_en' => 'Part 2',
            'syllabus_ar' => 'منهج الجزء 2',
            'syllabus_en' => 'Part 2 syllabus',
            'part_price_cents' => 200,
            'part_promotional_tickets' => 2,
            'display_price_label' => '$2.00',
            'is_free' => false,
            'is_active' => true,
        ]);

        $bundleOrder = Order::create([
            'order_number' => 'KNZ-ANL-BND1',
            'user_id' => $buyer->id,
            'total_amount_cents' => 1000,
            'exchange_rate' => '1.3100',
            'paid_amount_gateway' => 1000,
            'display_price_label' => '$10.00',
            'currency' => 'USD',
            'promotional_tickets_granted' => 12,
            'status' => 'completed',
            'tickets_status' => 'completed',
            'idempotency_key' => 'anl_bnd_' . Str::uuid(),
            'legal_terms_agreed' => true,
            'terms_agreed_ip' => '127.0.0.1',
            'terms_agreed_at' => now(),
        ]);
        $bundleItem = OrderItem::create([
            'order_id' => $bundleOrder->id,
            'course_id' => $course->id,
            'item_type' => 'bundle',
            'price_cents' => 1000,
            'promotional_tickets_granted' => 12,
        ]);

        $partOrder = Order::create([
            'order_number' => 'KNZ-ANL-PRT1',
            'user_id' => $buyer->id,
            'total_amount_cents' => 200,
            'exchange_rate' => '1.3100',
            'paid_amount_gateway' => 200,
            'display_price_label' => '$2.00',
            'currency' => 'USD',
            'promotional_tickets_granted' => 2,
            'status' => 'completed',
            'tickets_status' => 'completed',
            'idempotency_key' => 'anl_prt_' . Str::uuid(),
            'legal_terms_agreed' => true,
            'terms_agreed_ip' => '127.0.0.1',
            'terms_agreed_at' => now(),
        ]);
        OrderItem::create([
            'order_id' => $partOrder->id,
            'course_id' => $course->id,
            'course_part_id' => $part->id,
            'item_type' => 'part',
            'price_cents' => 200,
            'promotional_tickets_granted' => 2,
        ]);

        Ticket::create([
            'user_id' => $buyer->id,
            'order_id' => $bundleOrder->id,
            'order_item_id' => $bundleItem->id,
            'order_ticket_index' => 1,
            'serial_number' => 'KNZ-26-ANL1-0001',
            'source_type' => 'course_bundle',
            'status' => 'active',
            'issued_at' => now()->subHour(),
        ]);

        AffiliateLedgerEntry::create([
            'user_id' => $promoter->id,
            'order_id' => $bundleOrder->id,
            'entry_type' => 'sales_commission',
            'amount_cents' => 400,
            'currency' => 'USD',
            'status' => 'available',
            'idempotency_key' => 'anl_comm_' . Str::uuid(),
        ]);

        $dailyDraw = Draw::create([
            'tier' => 'daily',
            'execution_type' => 'automated_electronic',
            'title_ar' => 'سحب يومي',
            'title_en' => 'Daily Draw',
            'status' => 'completed',
            'is_published' => true,
            'starts_at' => now()->subDay(),
            'ends_at' => now()->subHour(),
            'total_eligible_tickets' => 10,
        ]);
        $dailyPrize = Prize::create([
            'draw_id' => $dailyDraw->id,
            'title_ar' => '$6,000 كاش',
            'title_en' => '$6,000 Cash',
            'description_ar' => 'جائزة',
            'description_en' => 'Prize',
            'category' => 'cash',
            'valuation_usd_cents' => 600000,
            'display_iqd_label' => '$6,000 USD',
            'image_url' => '/images/prizes/iphone16.svg',
        ]);
        DrawWinner::create([
            'draw_id' => $dailyDraw->id,
            'prize_id' => $dailyPrize->id,
            'winning_ticket_serial' => 'KNZ-26-ANL1-0001',
            'selection_mode' => 'targeted',
            'winner_masked_name' => 'أحمد م***',
            'winner_governorate' => 'بغداد',
            'prize_delivered' => true,
            'drawn_at' => now()->subMinutes(30),
        ]);

        $sessionId = (string) Str::uuid();
        AnalyticsSession::create([
            'id' => $sessionId,
            'country_code' => 'IQ',
            'device_type' => 'mobile',
            'os' => 'iOS',
            'browser' => 'Safari',
            'entry_path' => '/ar',
            'locale' => 'ar',
            'pageviews_count' => 2,
            'is_bounce' => false,
            'started_at' => now()->subMinutes(3),
            'last_activity_at' => now()->subMinute(),
        ]);
        AnalyticsPageview::create([
            'id' => (string) Str::uuid(),
            'session_id' => $sessionId,
            'path' => '/ar',
            'locale' => 'ar',
            'duration_ms' => 20000,
            'created_at' => now()->subMinutes(2),
        ]);

        $adminToken = $admin->createToken('admin_session_token', ['admin:access'])->plainTextToken;
        $res = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/admin/analytics?period=30d');

        $res->assertStatus(200)
            ->assertJsonPath('data.financial.gross_revenue_cents', 1200)
            ->assertJsonPath('data.financial.completed_orders_count', 2)
            ->assertJsonPath('data.financial.bundle_revenue_cents', 1000)
            ->assertJsonPath('data.financial.bundle_orders_count', 1)
            ->assertJsonPath('data.financial.part_revenue_cents', 200)
            ->assertJsonPath('data.financial.part_orders_count', 1)
            ->assertJsonPath('data.financial.affiliate_commissions_cents', 400)
            ->assertJsonPath('data.financial.net_platform_revenue_cents', 800)
            ->assertJsonPath('data.winners_breakdown.triggered_count', 1)
            ->assertJsonPath('data.winners_breakdown.triggered_valuation_usd', 6000)
            ->assertJsonPath('data.learner_funnel.buyers_count', 1)
            ->assertJsonPath('data.learner_funnel.repeat_buyers_count', 1)
            ->assertJsonPath('data.traffic.total_sessions', 1)
            ->assertJsonPath('data.traffic.total_pageviews', 1);
    }
}

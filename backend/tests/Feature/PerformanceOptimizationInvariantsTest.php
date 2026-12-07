<?php

namespace Tests\Feature;

use App\Http\Controllers\CatalogController;
use App\Models\AffiliateLedgerEntry;
use App\Models\AffiliatePayout;
use App\Models\Course;
use App\Models\Order;
use App\Models\User;
use App\Services\Admin\AdminCourseService;
use App\Services\LandingCmsService;
use App\Services\PlatformSettingsService;
use App\Support\AdminCapabilities;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class PerformanceOptimizationInvariantsTest extends TestCase
{
    use RefreshDatabase;

    private function createAuthorizedAdmin(): array
    {
        $admin = User::factory()->create([
            'status' => 'active',
            'auth_provider' => 'google',
            'email_verified_at' => now(),
        ]);

        foreach (AdminCapabilities::ALL as $capability) {
            $admin->grantCapability($capability, null, 'test_bootstrap');
        }

        $token = $admin->createToken('admin_test_token')->plainTextToken;

        return [$admin, ['Authorization' => "Bearer {$token}"]];
    }

    public function test_cms_flush_invalidates_v2_keys_across_landing_site_wide_and_course_display_updates(): void
    {
        $landingHash = md5(implode(',', LandingCmsService::LANDING_SECTIONS));
        $siteWideHash = md5(implode(',', LandingCmsService::SITE_WIDE_SECTIONS));
        $allHash = md5(implode(',', LandingCmsService::ALL_SECTIONS));
        $singleHash = md5('courses_display');

        Cache::put('cms_sections_v2_' . $landingHash, ['test' => 1], 60);
        Cache::put('cms_sections_v2_' . $siteWideHash, ['test' => 1], 60);
        Cache::put('cms_sections_v2_' . $allHash, ['test' => 1], 60);
        Cache::put('cms_sections_v2_' . $singleHash, ['test' => 1], 60);

        $adminCourseService = app(AdminCourseService::class);
        $adminCourseService->saveCoursesDisplaySetting(['max_visible_courses' => 6]);

        $this->assertFalse(Cache::has('cms_sections_v2_' . $landingHash));
        $this->assertFalse(Cache::has('cms_sections_v2_' . $siteWideHash));
        $this->assertFalse(Cache::has('cms_sections_v2_' . $allHash));
        $this->assertFalse(Cache::has('cms_sections_v2_' . $singleHash));
    }

    public function test_platform_settings_service_caches_reads_and_invalidates_on_mutations(): void
    {
        [$admin] = $this->createAuthorizedAdmin();
        $service = app(PlatformSettingsService::class);
        Cache::forget(PlatformSettingsService::CACHE_KEY_ALL);

        $service->set('site_banner_test', 'v1', $admin);
        $this->assertFalse(Cache::has(PlatformSettingsService::CACHE_KEY_ALL));

        $this->assertSame('v1', $service->get('site_banner_test'));
        $this->assertTrue(Cache::has(PlatformSettingsService::CACHE_KEY_ALL));

        // Subsequent reads should consume cache without hitting database
        DB::enableQueryLog();
        DB::flushQueryLog();
        $this->assertSame('v1', $service->get('site_banner_test'));
        $this->assertCount(0, DB::getQueryLog());
        DB::disableQueryLog();

        $service->set('site_banner_test', 'v2', $admin);
        $this->assertSame('v2', $service->get('site_banner_test'));
    }

    public function test_catalog_show_caches_public_payload_with_vary_header_and_preserves_admin_no_store(): void
    {
        Course::factory()->create([
            'slug' => 'perf-cache-course',
            'is_active' => true,
        ]);

        CatalogController::flushCatalogCache('perf-cache-course');
        $version = (int) Cache::get(CatalogController::CACHE_VERSION_KEY, 1);
        $cacheKey = "catalog_course_v{$version}_perf-cache-course";

        $this->assertFalse(Cache::has($cacheKey));

        $publicResponse = $this->getJson('/api/v1/catalog/courses/perf-cache-course');
        $publicResponse->assertStatus(200);
        $this->assertStringContainsString('Authorization', (string) $publicResponse->headers->get('Vary'));
        $this->assertTrue(Cache::has($cacheKey));

        [, $headers] = $this->createAuthorizedAdmin();

        $adminResponse = $this->withHeaders($headers)
            ->getJson('/api/v1/catalog/courses/perf-cache-course');

        $adminResponse->assertStatus(200);
        $this->assertStringContainsString('no-store', (string) $adminResponse->headers->get('Cache-Control'));
        $this->assertStringContainsString('private', (string) $adminResponse->headers->get('Cache-Control'));
    }

    public function test_admin_affiliate_index_batches_aggregates_without_n_plus_one(): void
    {
        [, $headers] = $this->createAuthorizedAdmin();

        $affiliates = User::factory()->count(8)->create([
            'status' => 'active',
        ]);

        foreach ($affiliates as $index => $affiliate) {
            AffiliateLedgerEntry::create([
                'user_id' => $affiliate->id,
                'entry_type' => 'sales_commission',
                'amount_cents' => 1500,
                'currency' => 'USD',
                'status' => 'available',
                'funding_source' => 'course_revenue',
                'idempotency_key' => "perf-ledger-{$index}-" . uniqid(),
            ]);

            AffiliatePayout::create([
                'payout_number' => 'PAY-PERF-' . $index . '-' . strtoupper(bin2hex(random_bytes(2))),
                'user_id' => $affiliate->id,
                'amount_cents' => 500,
                'amount_iqd' => 7500,
                'threshold_cents_at_request' => 500,
                'payout_method' => 'zain_cash',
                'recipient_details' => ['phone' => '07700000000'],
                'status' => 'requested',
            ]);
        }

        DB::enableQueryLog();
        DB::flushQueryLog();

        $response = $this->withHeaders($headers)
            ->getJson('/api/v1/admin/affiliates');

        $queries = DB::getQueryLog();
        DB::disableQueryLog();

        $response->assertStatus(200);
        // Should execute <= 14 constant queries (including Sanctum auth + capabilities + 6 endpoint queries) regardless of affiliate row count (previously 6 * N + 8 = 56 queries)
        $this->assertLessThanOrEqual(14, count($queries));
    }

    public function test_affiliate_ledger_does_not_trigger_fallback_query_when_referral_attribution_is_null(): void
    {
        $affiliate = User::factory()->create([
            'status' => 'active',
        ]);
        $token = $affiliate->createToken('affiliate_test')->plainTextToken;

        $buyer = User::factory()->create();
        $order = Order::factory()->create([
            'order_number' => 'ORD-PERF-' . uniqid(),
            'user_id' => $buyer->id,
            'total_amount_cents' => 1000,
            'status' => 'completed',
        ]);

        AffiliateLedgerEntry::create([
            'user_id' => $affiliate->id,
            'order_id' => $order->id,
            'entry_type' => 'sales_commission',
            'amount_cents' => 400,
            'currency' => 'USD',
            'status' => 'available',
            'funding_source' => 'course_revenue',
            'idempotency_key' => 'ledger-n1-test-' . uniqid(),
        ]);

        DB::enableQueryLog();
        DB::flushQueryLog();

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/affiliate/ledger');

        $queries = DB::getQueryLog();
        DB::disableQueryLog();

        $response->assertStatus(200);

        $fallbackOrderQueries = collect($queries)->filter(function (array $q) {
            return str_contains($q['query'], 'referral_attributions') && str_contains($q['query'], '= ?');
        });

        // Eager loading uses `where in (...)`, never per-entry `= ?`
        $this->assertCount(0, $fallbackOrderQueries);
    }

    public function test_composite_indexes_exist_on_affiliate_and_users_tables(): void
    {
        $ledgerIndexes = collect(Schema::getIndexes('affiliate_ledger_entries'))->pluck('name')->all();
        $payoutIndexes = collect(Schema::getIndexes('affiliate_payouts'))->pluck('name')->all();
        $userIndexes = collect(Schema::getIndexes('users'))->pluck('name')->all();

        $this->assertContains('idx_ledger_user_status_type_amt', $ledgerIndexes);
        $this->assertContains('idx_payouts_user_status', $payoutIndexes);
        $this->assertContains('idx_users_referred_by_status', $userIndexes);
    }

    public function test_tickets_summary_endpoint_returns_consolidated_wallet_balance(): void
    {
        $learner = User::factory()->create(['status' => 'active']);
        $token = $learner->createToken('header_hud_test')->plainTextToken;

        AffiliateLedgerEntry::create([
            'user_id' => $learner->id,
            'entry_type' => 'sales_commission',
            'amount_cents' => 2750,
            'currency' => 'USD',
            'status' => 'available',
            'funding_source' => 'course_revenue',
            'idempotency_key' => 'wallet-summary-' . uniqid(),
        ]);

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/user/tickets?summary=1');

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.wallet.available_cents', 2750)
            ->assertJsonPath('data.wallet.available_formatted', '$27.50');
    }
}

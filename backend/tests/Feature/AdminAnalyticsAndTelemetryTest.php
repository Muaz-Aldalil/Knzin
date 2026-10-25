<?php

namespace Tests\Feature;

use App\Http\Controllers\Admin\AdminAnalyticsController;
use App\Models\AdminActivityLog;
use App\Models\Course;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\User;
use App\Support\AdminCapabilities;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminAnalyticsAndTelemetryTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;
    protected User $learner;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create([
            'email' => 'analytics-admin@example.com',
            'display_name' => 'Analytics Admin',
            'status' => 'active',
            'auth_provider' => 'google',
            'email_verified_at' => now(),
        ]);
        $this->admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');

        $this->learner = User::factory()->create([
            'email' => 'buyer@example.com',
            'display_name' => 'Course Buyer',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);
    }

    public function test_public_telemetry_endpoint_records_sessions_pageviews_and_parses_device_country(): void
    {
        $sessionId = (string) Str::uuid();

        // First pageview (single-page session starts as bounce = true)
        $res1 = $this->withHeaders([
            'User-Agent' => 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
            'CF-IPCountry' => 'SA',
        ])->postJson('/api/v1/analytics/event', [
            'session_id' => $sessionId,
            'path' => '/ar',
            'locale' => 'ar',
            'referrer' => 'https://www.google.com/search?q=knzin&token=secret',
            'utm_source' => 'instagram',
            'duration_ms' => 2500,
        ]);

        $res1->assertStatus(201)
            ->assertJsonPath('data.recorded', true);

        $this->assertDatabaseHas('analytics_sessions', [
            'id' => $sessionId,
            'country_code' => 'SA',
            'device_type' => 'mobile',
            'os' => 'iOS',
            'browser' => 'Safari',
            'referrer_domain' => 'google.com',
            'utm_source' => 'instagram',
            'pageviews_count' => 1,
            'is_bounce' => true,
        ]);

        // Second pageview in same session marks is_bounce = false and increments pageviews_count
        $res2 = $this->postJson('/api/v1/analytics/event', [
            'session_id' => $sessionId,
            'path' => '/ar/draws',
            'locale' => 'ar',
            'duration_ms' => 15000,
        ]);

        $res2->assertStatus(201);

        $this->assertDatabaseHas('analytics_sessions', [
            'id' => $sessionId,
            'pageviews_count' => 2,
            'is_bounce' => false,
        ]);

        $this->assertDatabaseCount('analytics_pageviews', 2);
    }

    public function test_admin_analytics_endpoint_requires_capability_and_returns_unified_financial_and_traffic_metrics(): void
    {
        // Non-admin receives 403
        Sanctum::actingAs($this->learner);
        $this->getJson('/api/v1/admin/analytics?period=30d')->assertStatus(403);
        $this->get('/api/v1/admin/analytics/export?period=30d')->assertStatus(403);

        // Seed a course + completed order ($10 bundle = 1000 cents, 6 tickets)
        $course = Course::create([
            'slug' => 'web-dev-mastery',
            'title_ar' => 'إتقان تطوير الويب',
            'title_en' => 'Web Development Mastery',
            'description_ar' => 'دورة شاملة',
            'description_en' => 'Comprehensive course',
            'cover_image_url' => '/images/courses/web.jpg',
            'bundle_price_cents' => 1000,
            'bundle_promotional_tickets' => 6,
            'is_active' => true,
        ]);

        $order = Order::create([
            'id' => (string) Str::uuid(),
            'order_number' => 'ORD-ANL-1001',
            'user_id' => $this->learner->id,
            'total_amount_cents' => 1000,
            'currency' => 'USD',
            'exchange_rate' => 1.0000,
            'paid_amount_gateway' => 1000,
            'display_price_label' => '$10.00 USD',
            'promotional_tickets_granted' => 6,
            'status' => 'completed',
            'tickets_status' => 'completed',
            'idempotency_key' => 'idem_anl_1001',
            'legal_terms_agreed' => true,
            'terms_agreed_ip' => '127.0.0.1',
        ]);

        OrderItem::create([
            'order_id' => $order->id,
            'course_id' => $course->id,
            'item_type' => 'bundle',
            'price_cents' => 1000,
            'promotional_tickets_granted' => 6,
        ]);

        // Seed a live session
        $sessionId = (string) Str::uuid();
        $this->withHeaders(['CF-IPCountry' => 'AE'])->postJson('/api/v1/analytics/event', [
            'session_id' => $sessionId,
            'path' => '/en',
            'locale' => 'en',
            'duration_ms' => 12000,
        ]);

        Sanctum::actingAs($this->admin);
        $response = $this->getJson('/api/v1/admin/analytics?period=30d');

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.financial.gross_revenue_cents', 1000)
            ->assertJsonPath('data.financial.completed_orders_count', 1)
            ->assertJsonPath('data.financial.bundle_orders_count', 1)
            ->assertJsonPath('data.financial.bundle_revenue_cents', 1000)
            ->assertJsonPath('data.traffic.live_active_visitors', 1)
            ->assertJsonPath('data.traffic.total_sessions', 1)
            ->assertJsonPath('data.traffic.total_pageviews', 1)
            ->assertJsonPath('data.top_courses.0.slug', 'web-dev-mastery')
            ->assertJsonPath('data.top_courses.0.revenue_cents', 1000);
    }

    public function test_admin_analytics_csv_export_emits_utf8_bom_sanitizes_formulas_and_logs_audit(): void
    {
        Sanctum::actingAs($this->admin);

        $response = $this->get('/api/v1/admin/analytics/export?period=7d');
        $response->assertStatus(200);

        $content = $response->streamedContent();
        $this->assertTrue(str_starts_with($content, "\xEF\xBB\xBF"), 'CSV must begin with 3-byte UTF-8 BOM');
        $this->assertStringContainsString('date,orders_count,gross_sales_usd', $content);

        // Verify OWASP formula sanitizer helper
        $this->assertSame("'=CMD|' /C calc'!A0", AdminAnalyticsController::sanitizeCsvCell("=CMD|' /C calc'!A0"));

        $this->assertEquals(
            1,
            AdminActivityLog::where('action', 'analytics.csv_exported')->count()
        );
    }
}

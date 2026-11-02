<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\ApiController;
use App\Http\Requests\Admin\AdminFormRequest;
use App\Models\AffiliateLedgerEntry;
use App\Models\AffiliatePayout;
use App\Models\AnalyticsPageview;
use App\Models\AnalyticsSession;
use App\Models\Course;
use App\Models\Draw;
use App\Models\DrawWinner;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Ticket;
use App\Models\User;
use App\Services\Admin\AdminAuditWriter;
use App\Support\AdminCapabilities;
use App\Support\KsaTime;
use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Dedicated Financial, Commerce, Draw & First-Party Traffic Analytics Controller
 * for `/[locale]/admin/analytics` (Feature 030).
 */
class AdminAnalyticsController extends ApiController
{
    public const CACHE_VERSION_KEY = 'knzin_admin_analytics_ver';

    private static ?bool $telemetryTablesExist = null;

    public const ALLOWED_PERIODS = [
        'today',
        '7d',
        '15d',
        '30d',
        '90d',
        'this_month',
        'last_month',
        'month',
        'all',
    ];

    public function __construct(
        private readonly AdminAuditWriter $auditWriter = new AdminAuditWriter()
    ) {
    }

    public static function resetTableCacheForTesting(): void
    {
        self::$telemetryTablesExist = null;
    }

    public static function flushAnalyticsCache(): void
    {
        try {
            $next = ((int) Cache::get(self::CACHE_VERSION_KEY, 1)) + 1;
            Cache::put(self::CACHE_VERSION_KEY, $next, 86400);
        } catch (\Throwable) {
            // Safe no-op if cache store is unavailable during CLI bootstrap
        }
    }

    private static function hasTelemetryTables(): bool
    {
        if (self::$telemetryTablesExist === true) {
            return true;
        }

        try {
            $exists = Schema::hasTable('analytics_sessions') && Schema::hasTable('analytics_pageviews');
            if ($exists) {
                self::$telemetryTablesExist = true;
            }
            return $exists;
        } catch (\Throwable) {
            return false;
        }
    }

    /**
     * Sanitize CSV cell against OWASP spreadsheet formula injection.
     */
    public static function sanitizeCsvCell(?string $value): string
    {
        $clean = (string) ($value ?? '');
        if ($clean !== '' && in_array($clean[0], ['=', '+', '-', '@', "\t", "\r"], true)) {
            return "'" . $clean;
        }

        return $clean;
    }

    /**
     * Return unified Financial, Course, Ticket, Draw, Learner Funnel, and Traffic analytics.
     */
    public function index(Request $request): JsonResponse
    {
        $payload = $this->buildAnalyticsPayload($request);

        return $this->successResponse($payload);
    }

    /**
     * Stream a UTF-8 BOM CSV export of the selected analytics period.
     */
    public function exportCsv(Request $request): StreamedResponse
    {
        $payload = $this->buildAnalyticsPayload($request);
        $period = (string) ($payload['period_meta']['period'] ?? '30d');
        $dateSlug = KsaTime::now()->format('Y-m-d');
        $filename = "knzin-analytics-{$period}-{$dateSlug}.csv";

        $auditContext = AdminFormRequest::fromRequest($request, AdminCapabilities::MANAGE_PLATFORM_SETTINGS);
        $this->auditWriter->record(
            context: $auditContext,
            action: 'analytics.csv_exported',
            targetType: 'analytics_report',
            targetId: $period,
            outcome: 'success',
            beforeState: null,
            afterState: [
                'period' => $period,
                'gross_revenue_cents' => $payload['financial']['gross_revenue_cents'] ?? 0,
                'orders_count' => $payload['financial']['completed_orders_count'] ?? 0,
            ],
            requireTransaction: false
        );

        return response()->streamDownload(function () use ($payload) {
            $handle = fopen('php://output', 'w');
            if ($handle === false) {
                return;
            }

            // 3-byte UTF-8 BOM for Excel Arabic & USD compatibility
            fwrite($handle, "\xEF\xBB\xBF");

            // Section 1: Daily Financial & Traffic Series
            fputcsv($handle, [
                'date',
                'orders_count',
                'gross_sales_usd',
                'promoter_commission_40_usd',
                'platform_net_profit_usd',
                'tickets_issued',
                'sessions_count',
                'pageviews_count',
            ]);

            foreach ($payload['daily_series'] as $row) {
                $grossUsd = '$' . number_format(((int) ($row['gross_sales_cents'] ?? 0)) / 100, 2, '.', '');
                $commUsd = '$' . number_format(((int) ($row['promoter_commission_40_cents'] ?? 0)) / 100, 2, '.', '');
                $netUsd = '$' . number_format(((int) ($row['platform_net_profit_cents'] ?? 0)) / 100, 2, '.', '');

                fputcsv($handle, [
                    self::sanitizeCsvCell((string) $row['date']),
                    (int) ($row['orders_count'] ?? 0),
                    $grossUsd,
                    $commUsd,
                    $netUsd,
                    (int) ($row['tickets_count'] ?? 0),
                    (int) ($row['sessions_count'] ?? 0),
                    (int) ($row['pageviews_count'] ?? 0),
                ]);
            }

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
        ]);
    }

    /**
     * Resolve start and end timestamps for a requested period.
     *
     * @return array{0: string, 1: ?Carbon, 2: ?Carbon, 3: ?Carbon, 4: ?Carbon, 5: ?string}
     */
    private function resolvePeriodBounds(Request $request): array
    {
        $period = (string) $request->query('period', '30d');
        $monthParam = $request->query('month');
        $now = KsaTime::now();

        $startDate = null;
        $endDate = null;
        $prevStart = null;
        $prevEnd = null;

        if ($monthParam && preg_match('/^\d{4}-\d{2}$/', (string) $monthParam) && in_array($period, ['month', 'custom_month'], true)) {
            $parsedMonth = Carbon::createFromFormat('Y-m-d', "{$monthParam}-01", KsaTime::TIMEZONE);
            $startDate = $parsedMonth->copy()->startOfMonth();
            $endDate = $parsedMonth->copy()->endOfMonth();
            $prevMonth = $parsedMonth->copy()->subMonthNoOverflow();
            $prevStart = $prevMonth->copy()->startOfMonth();
            $prevEnd = $prevMonth->copy()->endOfMonth();
            $period = 'month';
        } else {
            switch ($period) {
                case 'today':
                    $startDate = $now->copy()->startOfDay();
                    $endDate = $now->copy()->endOfDay();
                    $prevStart = $now->copy()->subDay()->startOfDay();
                    $prevEnd = $now->copy()->subDay()->endOfDay();
                    break;
                case '7d':
                    $startDate = $now->copy()->subDays(6)->startOfDay();
                    $endDate = $now->copy()->endOfDay();
                    $prevStart = $now->copy()->subDays(13)->startOfDay();
                    $prevEnd = $now->copy()->subDays(7)->endOfDay();
                    break;
                case '15d':
                    $startDate = $now->copy()->subDays(14)->startOfDay();
                    $endDate = $now->copy()->endOfDay();
                    $prevStart = $now->copy()->subDays(29)->startOfDay();
                    $prevEnd = $now->copy()->subDays(15)->endOfDay();
                    break;
                case '30d':
                    $startDate = $now->copy()->subDays(29)->startOfDay();
                    $endDate = $now->copy()->endOfDay();
                    $prevStart = $now->copy()->subDays(59)->startOfDay();
                    $prevEnd = $now->copy()->subDays(30)->endOfDay();
                    break;
                case '90d':
                    $startDate = $now->copy()->subDays(89)->startOfDay();
                    $endDate = $now->copy()->endOfDay();
                    $prevStart = $now->copy()->subDays(179)->startOfDay();
                    $prevEnd = $now->copy()->subDays(90)->endOfDay();
                    break;
                case 'this_month':
                    $startDate = $now->copy()->startOfMonth();
                    $endDate = $now->copy()->endOfMonth();
                    $lastMonth = $now->copy()->subMonthNoOverflow();
                    $prevStart = $lastMonth->copy()->startOfMonth();
                    $prevEnd = $lastMonth->copy()->endOfMonth();
                    break;
                case 'last_month':
                    $lastMonth = $now->copy()->subMonthNoOverflow();
                    $startDate = $lastMonth->copy()->startOfMonth();
                    $endDate = $lastMonth->copy()->endOfMonth();
                    $twoMonthsAgo = $now->copy()->subMonthsNoOverflow(2);
                    $prevStart = $twoMonthsAgo->copy()->startOfMonth();
                    $prevEnd = $twoMonthsAgo->copy()->endOfMonth();
                    break;
                case 'month':
                    if ($monthParam && preg_match('/^\d{4}-\d{2}$/', (string) $monthParam)) {
                        $parsedMonth = Carbon::createFromFormat('Y-m-d', "{$monthParam}-01", KsaTime::TIMEZONE);
                        $startDate = $parsedMonth->copy()->startOfMonth();
                        $endDate = $parsedMonth->copy()->endOfMonth();
                        $prevMonth = $parsedMonth->copy()->subMonthNoOverflow();
                        $prevStart = $prevMonth->copy()->startOfMonth();
                        $prevEnd = $prevMonth->copy()->endOfMonth();
                    } else {
                        $startDate = $now->copy()->startOfMonth();
                        $endDate = $now->copy()->endOfMonth();
                    }
                    break;
                case 'all':
                default:
                    $period = 'all';
                    break;
            }
        }

        return [$period, $startDate, $endDate, $prevStart, $prevEnd, is_string($monthParam) ? $monthParam : null];
    }

    /**
     * Build the full analytics payload combining Commerce, Draws, Funnel, and First-Party Telemetry.
     */
    public function buildAnalyticsPayload(Request $request): array
    {
        [$period, $startDate, $endDate, $prevStart, $prevEnd, $monthParam] = $this->resolvePeriodBounds($request);

        $compute = fn (): array => $this->computeAnalyticsPayload(
            $period,
            $startDate,
            $endDate,
            $prevStart,
            $prevEnd,
            $monthParam
        );

        if (app()->environment('testing')) {
            return $compute();
        }

        $ver = (int) Cache::get(self::CACHE_VERSION_KEY, 1);
        $monthKey = $monthParam ?: 'current';
        $cacheKey = "knzin_admin_analytics_v1:{$ver}:{$period}:{$monthKey}";

        return Cache::remember($cacheKey, 15, $compute);
    }

    /**
     * Compute consolidated analytics payload using single-pass SQL aggregates.
     */
    private function computeAnalyticsPayload(
        string $period,
        ?Carbon $startDate,
        ?Carbon $endDate,
        ?Carbon $prevStart,
        ?Carbon $prevEnd,
        ?string $monthParam
    ): array {
        $ksaNow = KsaTime::now();
        $nowUtc = Carbon::now('UTC');
        $startUtc = $startDate?->copy()->utc();
        $endUtc = $endDate?->copy()->utc();
        $prevStartUtc = $prevStart?->copy()->utc();
        $prevEndUtc = $prevEnd?->copy()->utc();

        $availableMonths = [];
        for ($i = 0; $i < 12; $i++) {
            $availableMonths[] = $ksaNow->copy()->subMonthsNoOverflow($i)->format('Y-m');
        }

        // 1. Authoritative Financial & Order Metrics (consolidated from 4 queries -> 1 query)
        $ordersQuery = Order::query()->whereIn('status', ['completed', 'paid']);
        if ($startUtc && $endUtc) {
            $ordersQuery->whereBetween('created_at', [$startUtc, $endUtc]);
        }

        $orderAgg = (clone $ordersQuery)
            ->selectRaw('
                COUNT(*) as orders_count,
                COALESCE(SUM(total_amount_cents), 0) as gross_cents,
                COUNT(DISTINCT user_id) as unique_buyers_count,
                COALESCE(SUM(promotional_tickets_granted), 0) as granted_tickets_sum
            ')
            ->first();

        $grossCourseSalesCents = (int) ($orderAgg->gross_cents ?? 0);
        $ordersCount = (int) ($orderAgg->orders_count ?? 0);
        $uniqueBuyersCount = (int) ($orderAgg->unique_buyers_count ?? 0);
        $aovCents = $ordersCount > 0 ? (int) round($grossCourseSalesCents / $ordersCount) : 0;
        $orderGrantedTickets = (int) ($orderAgg->granted_tickets_sum ?? 0);

        // Previous period revenue comparison
        $previousPeriodRevenueCents = 0;
        if ($prevStartUtc && $prevEndUtc) {
            $previousPeriodRevenueCents = (int) Order::query()
                ->whereIn('status', ['completed', 'paid'])
                ->whereBetween('created_at', [$prevStartUtc, $prevEndUtc])
                ->sum('total_amount_cents');
        }
        $revenueDeltaPercent = $previousPeriodRevenueCents > 0
            ? round((($grossCourseSalesCents - $previousPeriodRevenueCents) / $previousPeriodRevenueCents) * 100, 1)
            : ($grossCourseSalesCents > 0 ? 100.0 : 0.0);

        // Bundle ($10) vs Part ($2) breakdown (consolidated from 4 correlated subqueries -> 1 indexed JOIN)
        $itemsAggQuery = OrderItem::query()
            ->join('orders', 'order_items.order_id', '=', 'orders.id')
            ->whereIn('orders.status', ['completed', 'paid']);
        if ($startUtc && $endUtc) {
            $itemsAggQuery->whereBetween('orders.created_at', [$startUtc, $endUtc]);
        }
        $itemsAgg = $itemsAggQuery
            ->selectRaw("
                COALESCE(SUM(CASE WHEN order_items.item_type = 'bundle' THEN order_items.price_cents ELSE 0 END), 0) as bundle_sales_cents,
                COALESCE(SUM(CASE WHEN order_items.item_type = 'bundle' THEN 1 ELSE 0 END), 0) as bundle_orders_count,
                COALESCE(SUM(CASE WHEN order_items.item_type = 'part' THEN order_items.price_cents ELSE 0 END), 0) as part_sales_cents,
                COALESCE(SUM(CASE WHEN order_items.item_type = 'part' THEN 1 ELSE 0 END), 0) as part_orders_count
            ")
            ->first();

        $bundleSalesCents = (int) ($itemsAgg->bundle_sales_cents ?? 0);
        $bundleOrdersCount = (int) ($itemsAgg->bundle_orders_count ?? 0);
        $partSalesCents = (int) ($itemsAgg->part_sales_cents ?? 0);
        $partOrdersCount = (int) ($itemsAgg->part_orders_count ?? 0);

        // Consolidated Ticket counts (paid minted in period + active learner total + active admin reserve total -> 1 query)
        if ($startUtc && $endUtc) {
            $ticketAgg = Ticket::query()
                ->selectRaw("
                    COALESCE(SUM(CASE
                        WHEN (source_type IS NULL OR source_type != 'admin_reserve')
                            AND created_at BETWEEN ? AND ?
                        THEN 1 ELSE 0
                    END), 0) as minted_paid_in_period,
                    COALESCE(SUM(CASE
                        WHEN status = 'active' AND (source_type IS NULL OR source_type != 'admin_reserve')
                        THEN 1 ELSE 0
                    END), 0) as active_paid_total,
                    COALESCE(SUM(CASE
                        WHEN status = 'active' AND source_type = 'admin_reserve'
                        THEN 1 ELSE 0
                    END), 0) as active_reserve_total
                ", [$startUtc, $endUtc])
                ->first();
        } else {
            $ticketAgg = Ticket::query()
                ->selectRaw("
                    COALESCE(SUM(CASE
                        WHEN (source_type IS NULL OR source_type != 'admin_reserve')
                        THEN 1 ELSE 0
                    END), 0) as minted_paid_in_period,
                    COALESCE(SUM(CASE
                        WHEN status = 'active' AND (source_type IS NULL OR source_type != 'admin_reserve')
                        THEN 1 ELSE 0
                    END), 0) as active_paid_total,
                    COALESCE(SUM(CASE
                        WHEN status = 'active' AND source_type = 'admin_reserve'
                        THEN 1 ELSE 0
                    END), 0) as active_reserve_total
                ")
                ->first();
        }

        $mintedPaidTickets = (int) ($ticketAgg->minted_paid_in_period ?? 0);
        $totalCourseTicketsIssued = max($orderGrantedTickets, $mintedPaidTickets);
        $activeTicketsTotal = (int) ($ticketAgg->active_paid_total ?? 0);
        $adminReserveTotal = (int) ($ticketAgg->active_reserve_total ?? 0);

        // Referred vs Direct order revenue
        $referredOrdersQuery = (clone $ordersQuery)->where(function ($q) {
            $q->whereHas('referralAttribution')
                ->orWhereHas('affiliateLedgerEntries', function ($lq) {
                    $lq->where('entry_type', 'sales_commission')
                        ->where('status', '!=', 'cancelled');
                });
        });
        $affiliateReferredRevenueCents = (int) $referredOrdersQuery->sum('total_amount_cents');
        $directSalesRevenueCents = max(0, $grossCourseSalesCents - $affiliateReferredRevenueCents);

        // 40% Affiliate Commissions & Ledger Totals (consolidated from 4 queries -> 1 query)
        if ($startUtc && $endUtc) {
            $ledgerAgg = AffiliateLedgerEntry::query()
                ->where('status', '!=', 'cancelled')
                ->selectRaw("
                    COALESCE(SUM(CASE
                        WHEN entry_type = 'sales_commission' AND created_at BETWEEN ? AND ?
                        THEN amount_cents ELSE 0
                    END), 0) as period_commissions_cents,
                    COUNT(DISTINCT CASE
                        WHEN entry_type = 'sales_commission' AND created_at BETWEEN ? AND ?
                        THEN user_id ELSE NULL
                    END) as period_promoters_count,
                    COALESCE(SUM(CASE
                        WHEN entry_type IN ('sales_commission', 'co_prize_credit', 'reversal_credit')
                        THEN amount_cents ELSE 0
                    END), 0) as all_time_commissions_cents,
                    COALESCE(SUM(CASE
                        WHEN entry_type IN ('payout_debit', 'reversal_debit')
                        THEN amount_cents ELSE 0
                    END), 0) as all_time_debits_cents
                ", [$startUtc, $endUtc, $startUtc, $endUtc])
                ->first();
        } else {
            $ledgerAgg = AffiliateLedgerEntry::query()
                ->where('status', '!=', 'cancelled')
                ->selectRaw("
                    COALESCE(SUM(CASE
                        WHEN entry_type = 'sales_commission'
                        THEN amount_cents ELSE 0
                    END), 0) as period_commissions_cents,
                    COUNT(DISTINCT CASE
                        WHEN entry_type = 'sales_commission'
                        THEN user_id ELSE NULL
                    END) as period_promoters_count,
                    COALESCE(SUM(CASE
                        WHEN entry_type IN ('sales_commission', 'co_prize_credit', 'reversal_credit')
                        THEN amount_cents ELSE 0
                    END), 0) as all_time_commissions_cents,
                    COALESCE(SUM(CASE
                        WHEN entry_type IN ('payout_debit', 'reversal_debit')
                        THEN amount_cents ELSE 0
                    END), 0) as all_time_debits_cents
                ")
                ->first();
        }

        $promoterCommission40Cents = (int) ($ledgerAgg->period_commissions_cents ?? 0);
        $benefitedPromotersCount = (int) ($ledgerAgg->period_promoters_count ?? 0);
        $allTimeCommissionsCents = (int) ($ledgerAgg->all_time_commissions_cents ?? 0);
        $allTimeDebitsCents = (int) abs((int) ($ledgerAgg->all_time_debits_cents ?? 0));
        $promoterUnpaidCents = max(0, $allTimeCommissionsCents - $allTimeDebitsCents);

        $paidPayoutsQuery = AffiliatePayout::query()->whereIn('status', ['completed', 'paid']);
        if ($startUtc && $endUtc) {
            $paidPayoutsQuery->whereBetween('created_at', [$startUtc, $endUtc]);
        }
        $promoterPaidCents = (int) $paidPayoutsQuery->sum('amount_cents');

        $platformNetProfitCents = max(0, $grossCourseSalesCents - $promoterCommission40Cents);

        // 2. First-Party Telemetry & Traffic Metrics (Sessions, Pageviews, Countries, Devices)
        $hasTelemetryTables = self::hasTelemetryTables();
        $liveActiveVisitors = 0;
        $totalSessions = 0;
        $totalPageviews = 0;
        $bounceRatePercent = 0.0;
        $avgSessionDurationSeconds = 0;
        $topPages = [];
        $topReferrers = [];
        $countries = [];
        $devices = [];
        $sessionsByDay = collect();
        $pageviewsByDay = collect();

        if ($hasTelemetryTables) {
            $liveActiveVisitors = (int) AnalyticsSession::query()
                ->where('last_activity_at', '>=', $nowUtc->copy()->subMinutes(5))
                ->count();

            $sessionsQuery = AnalyticsSession::query();
            $pageviewsQuery = AnalyticsPageview::query();
            if ($startUtc && $endUtc) {
                $sessionsQuery->whereBetween('started_at', [$startUtc, $endUtc]);
                $pageviewsQuery->whereBetween('created_at', [$startUtc, $endUtc]);
            }

            $sessionSummary = (clone $sessionsQuery)
                ->selectRaw('COUNT(*) as total_sessions, COALESCE(SUM(CASE WHEN is_bounce = 1 THEN 1 ELSE 0 END), 0) as bounced_sessions')
                ->first();
            $pageviewSummary = (clone $pageviewsQuery)
                ->selectRaw('COUNT(*) as total_pageviews, COALESCE(AVG(CASE WHEN duration_ms > 0 THEN duration_ms ELSE NULL END), 0) as avg_duration_ms')
                ->first();

            $totalSessions = (int) ($sessionSummary->total_sessions ?? 0);
            $bouncedSessions = (int) ($sessionSummary->bounced_sessions ?? 0);
            $totalPageviews = (int) ($pageviewSummary->total_pageviews ?? 0);
            $bounceRatePercent = $totalSessions > 0
                ? round(($bouncedSessions / $totalSessions) * 100, 1)
                : 0.0;

            $avgDurationMs = (float) ($pageviewSummary->avg_duration_ms ?? 0);
            $avgSessionDurationSeconds = (int) round($avgDurationMs / 1000);

            $topPages = (clone $pageviewsQuery)
                ->selectRaw('path, COUNT(*) as views_count, COUNT(DISTINCT session_id) as unique_sessions')
                ->groupBy('path')
                ->orderByDesc('views_count')
                ->limit(8)
                ->get()
                ->map(fn ($r) => [
                    'path' => (string) $r->path,
                    'views_count' => (int) $r->views_count,
                    'unique_sessions' => (int) $r->unique_sessions,
                ])
                ->values()
                ->all();

            $topReferrers = (clone $sessionsQuery)
                ->selectRaw("COALESCE(referrer_domain, 'Direct / المباشر') as source, COUNT(*) as sessions_count")
                ->groupBy('referrer_domain')
                ->orderByDesc('sessions_count')
                ->limit(6)
                ->get()
                ->map(fn ($r) => [
                    'source' => (string) $r->source,
                    'sessions_count' => (int) $r->sessions_count,
                ])
                ->values()
                ->all();

            $countries = (clone $sessionsQuery)
                ->selectRaw('country_code, COUNT(*) as sessions_count')
                ->groupBy('country_code')
                ->orderByDesc('sessions_count')
                ->limit(8)
                ->get()
                ->map(fn ($r) => [
                    'country_code' => (string) $r->country_code,
                    'sessions_count' => (int) $r->sessions_count,
                    'share_percent' => $totalSessions > 0
                        ? round(((int) $r->sessions_count / $totalSessions) * 100, 1)
                        : 0.0,
                ])
                ->values()
                ->all();

            $devices = (clone $sessionsQuery)
                ->selectRaw('device_type, os, browser, COUNT(*) as sessions_count')
                ->groupBy('device_type', 'os', 'browser')
                ->orderByDesc('sessions_count')
                ->limit(8)
                ->get()
                ->map(fn ($r) => [
                    'device_type' => (string) $r->device_type,
                    'os' => (string) $r->os,
                    'browser' => (string) $r->browser,
                    'sessions_count' => (int) $r->sessions_count,
                    'share_percent' => $totalSessions > 0
                        ? round(((int) $r->sessions_count / $totalSessions) * 100, 1)
                        : 0.0,
                ])
                ->values()
                ->all();
        }

        // 3. Daily Time-Series in KSA (Asia/Riyadh, UTC+03:00)
        $seriesStartKsa = $startDate ? $startDate->copy()->setTimezone(KsaTime::TIMEZONE)->startOfDay() : $ksaNow->copy()->subDays(13)->startOfDay();
        $ksaEndCap = $ksaNow->copy()->endOfDay();
        $seriesEndKsa = $endDate
            ? ($endDate->copy()->setTimezone(KsaTime::TIMEZONE)->lessThan($ksaEndCap) ? $endDate->copy()->setTimezone(KsaTime::TIMEZONE) : $ksaEndCap)
            : $ksaEndCap;
        if ($seriesStartKsa->greaterThan($seriesEndKsa)) {
            $seriesEndKsa = $seriesStartKsa->copy()->endOfDay();
        }
        $seriesStartUtc = $seriesStartKsa->copy()->utc();
        $seriesEndUtc = $seriesEndKsa->copy()->utc();
        $createdDaySql = KsaTime::sqlDateExpression('created_at');
        $startedDaySql = KsaTime::sqlDateExpression('started_at');

        $ordersByDay = Order::query()
            ->whereIn('status', ['completed', 'paid'])
            ->whereBetween('created_at', [$seriesStartUtc, $seriesEndUtc])
            ->selectRaw("{$createdDaySql} as day_date, COUNT(*) as orders_count, COALESCE(SUM(total_amount_cents), 0) as gross_cents, COALESCE(SUM(promotional_tickets_granted), 0) as tickets_count")
            ->groupBy(DB::raw($createdDaySql))
            ->get()
            ->keyBy('day_date');

        $commissionsByDay = AffiliateLedgerEntry::query()
            ->where('entry_type', 'sales_commission')
            ->where('status', '!=', 'cancelled')
            ->whereBetween('created_at', [$seriesStartUtc, $seriesEndUtc])
            ->selectRaw("{$createdDaySql} as day_date, COALESCE(SUM(amount_cents), 0) as commission_cents")
            ->groupBy(DB::raw($createdDaySql))
            ->get()
            ->keyBy('day_date');

        if ($hasTelemetryTables) {
            $sessionsByDay = AnalyticsSession::query()
                ->whereBetween('started_at', [$seriesStartUtc, $seriesEndUtc])
                ->selectRaw("{$startedDaySql} as day_date, COUNT(*) as sessions_count")
                ->groupBy(DB::raw($startedDaySql))
                ->get()
                ->keyBy('day_date');

            $pageviewsByDay = AnalyticsPageview::query()
                ->whereBetween('created_at', [$seriesStartUtc, $seriesEndUtc])
                ->selectRaw("{$createdDaySql} as day_date, COUNT(*) as pageviews_count")
                ->groupBy(DB::raw($createdDaySql))
                ->get()
                ->keyBy('day_date');
        }

        $dailySeries = [];
        $carbonPeriod = CarbonPeriod::create($seriesStartKsa->copy()->startOfDay(), '1 day', $seriesEndKsa->copy()->startOfDay());
        foreach ($carbonPeriod as $day) {
            $dateStr = $day->format('Y-m-d');
            $dayOrderRow = $ordersByDay->get($dateStr);
            $dayCommRow = $commissionsByDay->get($dateStr);
            $daySessionRow = $sessionsByDay->get($dateStr);
            $dayPageviewRow = $pageviewsByDay->get($dateStr);

            $dayOrdersCount = (int) ($dayOrderRow->orders_count ?? 0);
            $dayGrossCents = (int) ($dayOrderRow->gross_cents ?? 0);
            $dayCommCents = (int) ($dayCommRow->commission_cents ?? 0);
            $dayNetCents = max(0, $dayGrossCents - $dayCommCents);
            $dayTicketsCount = (int) ($dayOrderRow->tickets_count ?? 0);
            $daySessionsCount = (int) ($daySessionRow->sessions_count ?? 0);
            $dayPageviewsCount = (int) ($dayPageviewRow->pageviews_count ?? 0);

            $dailySeries[] = [
                'date' => $dateStr,
                'orders_count' => $dayOrdersCount,
                'gross_sales_cents' => $dayGrossCents,
                'promoter_commission_40_cents' => $dayCommCents,
                'platform_net_profit_cents' => $dayNetCents,
                'net_platform_profit_cents' => $dayNetCents,
                'tickets_count' => $dayTicketsCount,
                'sessions_count' => $daySessionsCount,
                'pageviews_count' => $dayPageviewsCount,
            ];
        }
        $dailySeries = array_reverse($dailySeries);

        // 4. Top Performing Courses Breakdown (indexed JOIN instead of correlated EXISTS)
        $topCoursesQuery = OrderItem::query()
            ->join('orders', 'order_items.order_id', '=', 'orders.id')
            ->whereIn('orders.status', ['completed', 'paid']);
        if ($startUtc && $endUtc) {
            $topCoursesQuery->whereBetween('orders.created_at', [$startUtc, $endUtc]);
        }
        $topCoursesRaw = $topCoursesQuery
            ->selectRaw("
                order_items.course_id,
                COUNT(*) as items_sold_count,
                SUM(CASE WHEN order_items.item_type = 'bundle' THEN 1 ELSE 0 END) as bundles_sold_count,
                SUM(CASE WHEN order_items.item_type = 'part' THEN 1 ELSE 0 END) as parts_sold_count,
                COALESCE(SUM(order_items.price_cents), 0) as revenue_cents
            ")
            ->whereNotNull('order_items.course_id')
            ->groupBy('order_items.course_id')
            ->orderByDesc('revenue_cents')
            ->limit(10)
            ->get();

        $topCourseIds = $topCoursesRaw->pluck('course_id')->filter()->all();
        $coursesById = !empty($topCourseIds)
            ? Course::query()->whereIn('id', $topCourseIds)->get()->keyBy('id')
            : collect();

        $topCourses = $topCoursesRaw->map(function ($row) use ($coursesById) {
            /** @var Course|null $course */
            $course = $coursesById->get($row->course_id);
            return [
                'course_id' => (string) $row->course_id,
                'slug' => (string) ($course?->slug ?? ''),
                'title_ar' => (string) ($course?->title_ar ?? 'دورة تدريبية'),
                'title_en' => (string) ($course?->title_en ?? 'Training Course'),
                'bundles_sold_count' => (int) $row->bundles_sold_count,
                'parts_sold_count' => (int) $row->parts_sold_count,
                'items_sold_count' => (int) $row->items_sold_count,
                'revenue_cents' => (int) $row->revenue_cents,
            ];
        })->values()->all();

        // 5. Draw Track Performance & Last 10 Winners (15 queries consolidated into 2 grouped queries)
        $drawStatusGroups = Draw::query()
            ->selectRaw('tier, status, COUNT(*) as cnt')
            ->groupBy('tier', 'status')
            ->get();

        $activeStatuses = ['upcoming', 'active', 'locked'];
        $activeDrawsCount = (int) $drawStatusGroups
            ->filter(fn ($r) => in_array((string) $r->status, $activeStatuses, true))
            ->sum('cnt');
        $concludedDrawsCount = (int) $drawStatusGroups
            ->filter(fn ($r) => (string) $r->status === 'completed')
            ->sum('cnt');

        $winnerGroups = DrawWinner::query()
            ->leftJoin('draws', 'draw_winners.draw_id', '=', 'draws.id')
            ->leftJoin('prizes', 'draw_winners.prize_id', '=', 'prizes.id')
            ->where('draws.status', 'completed')
            ->selectRaw('draws.tier as draw_tier, draw_winners.selection_mode, COUNT(*) as winners_cnt, COALESCE(SUM(prizes.valuation_usd_cents), 0) as valuation_cents')
            ->groupBy('draws.tier', 'draw_winners.selection_mode')
            ->get();

        $drawTracks = collect(['daily', 'weekly', 'monthly'])->map(function (string $tier) use ($drawStatusGroups, $winnerGroups, $activeStatuses) {
            $activeInTier = (int) $drawStatusGroups
                ->filter(fn ($r) => (string) $r->tier === $tier && in_array((string) $r->status, $activeStatuses, true))
                ->sum('cnt');
            $completedInTier = (int) $drawStatusGroups
                ->filter(fn ($r) => (string) $r->tier === $tier && (string) $r->status === 'completed')
                ->sum('cnt');
            $winnersInTier = (int) $winnerGroups
                ->filter(fn ($r) => (string) $r->draw_tier === $tier)
                ->sum('winners_cnt');

            return [
                'tier' => $tier,
                'active_draws_count' => $activeInTier,
                'completed_draws_count' => $completedInTier,
                'winners_count' => $winnersInTier,
            ];
        })->values()->all();

        $targetedRows = $winnerGroups->filter(fn ($r) => (string) $r->selection_mode === 'targeted');
        $triggeredCount = (int) $targetedRows->sum('winners_cnt');
        $triggeredValuationCents = (int) $targetedRows->sum('valuation_cents');
        $triggeredValuationUsd = round($triggeredValuationCents / 100, 2);

        $randomRows = $winnerGroups->filter(fn ($r) => (string) $r->selection_mode === 'random_real');
        $autoRandomCount = (int) $randomRows->sum('winners_cnt');
        $autoRandomValuationCents = (int) $randomRows->sum('valuation_cents');
        $autoRandomValuationUsd = round($autoRandomValuationCents / 100, 2);

        $recentWinners = DrawWinner::with(['draw', 'prize'])
            ->whereHas('draw', fn ($q) => $q->where('status', 'completed'))
            ->orderBy('drawn_at', 'desc')
            ->orderBy('id', 'desc')
            ->limit(10)
            ->get();

        $serials = $recentWinners->pluck('winning_ticket_serial')->filter()->unique()->values()->all();
        $ticketsBySerial = !empty($serials)
            ? Ticket::with('order')->whereIn('serial_number', $serials)->get()->keyBy('serial_number')
            : collect();

        $last10Winners = $recentWinners->map(function (DrawWinner $w) use ($ticketsBySerial) {
            /** @var Ticket|null $ticket */
            $ticket = $ticketsBySerial->get($w->winning_ticket_serial);
            $sourceType = $ticket?->source_type
                ?: (str_contains((string) $w->winning_ticket_serial, 'ADM') ? 'admin_reserve' : 'course_bundle');
            $orderRevenueCents = $sourceType === 'admin_reserve'
                ? 0
                : (int) ($ticket?->order?->total_amount_cents ?? 0);

            return [
                'id' => (string) $w->id,
                'draw_id' => (string) $w->draw_id,
                'draw_title_ar' => (string) ($w->draw?->title_ar ?? ''),
                'draw_title_en' => (string) ($w->draw?->title_en ?? ''),
                'tier' => (string) ($w->draw?->tier ?? 'daily'),
                'prize_valuation_usd' => (float) ($w->prize?->valuation_usd ?? 0),
                'winning_ticket_serial' => (string) $w->winning_ticket_serial,
                'selection_mode' => (string) ($w->selection_mode ?: 'targeted'),
                'source_type' => (string) $sourceType,
                'winner_masked_name' => (string) $w->winner_masked_name,
                'order_revenue_cents' => $orderRevenueCents,
                'drawn_at' => $w->drawn_at?->toIso8601String(),
            ];
        })->values()->all();

        $sampleReserveSerials = $adminReserveTotal > 0
            ? Ticket::where('source_type', 'admin_reserve')
                ->where('status', 'active')
                ->orderBy('id', 'asc')
                ->limit(10)
                ->pluck('serial_number')
                ->values()
                ->all()
            : [];

        // 6. Learner Conversion Funnel (4 queries consolidated into 2 queries)
        $learnersQuery = User::query()
            ->whereDoesntHave('adminCapabilities', function (Builder $q) {
                $q->where('status', 'active');
            });
        $learnerCounts = (clone $learnersQuery)
            ->selectRaw('COUNT(*) as registered_cnt, COALESCE(SUM(CASE WHEN email_verified_at IS NOT NULL THEN 1 ELSE 0 END), 0) as verified_cnt')
            ->first();
        $registeredLearners = (int) ($learnerCounts->registered_cnt ?? 0);
        $verifiedLearners = (int) ($learnerCounts->verified_cnt ?? 0);

        $buyerSub = Order::query()
            ->selectRaw('orders.user_id, COUNT(*) as orders_cnt')
            ->whereIn('orders.status', ['completed', 'paid'])
            ->whereIn('orders.user_id', (clone $learnersQuery)->select('users.id'))
            ->groupBy('orders.user_id');
        $buyerStats = DB::query()
            ->fromSub($buyerSub, 'learner_buyers')
            ->selectRaw('COUNT(*) as buyers_cnt, COALESCE(SUM(CASE WHEN orders_cnt >= 2 THEN 1 ELSE 0 END), 0) as repeat_cnt')
            ->first();

        $allTimeBuyersCount = (int) ($buyerStats->buyers_cnt ?? 0);
        $repeatBuyersCount = (int) ($buyerStats->repeat_cnt ?? 0);

        $visitorToSignupRate = $totalSessions > 0
            ? min(100.0, round(($registeredLearners / $totalSessions) * 100, 1))
            : 0.0;
        $signupToBuyerRate = $registeredLearners > 0
            ? min(100.0, round(($allTimeBuyersCount / $registeredLearners) * 100, 1))
            : 0.0;

        return [
            'period_meta' => [
                'period' => $period,
                'month' => $monthParam ?: $ksaNow->format('Y-m'),
                'start_date' => $startDate?->copy()->setTimezone(KsaTime::TIMEZONE)->toDateString(),
                'end_date' => $endDate?->copy()->setTimezone(KsaTime::TIMEZONE)->toDateString(),
                'available_months' => $availableMonths,
            ],
            'financial' => [
                'gross_revenue_cents' => $grossCourseSalesCents,
                'completed_orders_count' => $ordersCount,
                'average_order_value_cents' => $aovCents,
                'unique_buyers_count' => $uniqueBuyersCount,
                'bundle_orders_count' => $bundleOrdersCount,
                'bundle_revenue_cents' => $bundleSalesCents,
                'part_orders_count' => $partOrdersCount,
                'part_revenue_cents' => $partSalesCents,
                'affiliate_commissions_cents' => $promoterCommission40Cents,
                'net_platform_revenue_cents' => $platformNetProfitCents,
                'previous_period_revenue_cents' => $previousPeriodRevenueCents,
                'revenue_delta_percent' => $revenueDeltaPercent,
            ],
            'tickets_and_draws' => [
                'tickets_issued_in_period' => $totalCourseTicketsIssued,
                'active_tickets_total' => $activeTicketsTotal,
                'active_draws_count' => $activeDrawsCount,
                'concluded_draws_count' => $concludedDrawsCount,
                'draw_tracks' => $drawTracks,
            ],
            'learner_funnel' => [
                'registered_learners' => $registeredLearners,
                'verified_learners' => $verifiedLearners,
                'buyers_count' => $allTimeBuyersCount,
                'repeat_buyers_count' => $repeatBuyersCount,
                'visitor_to_signup_rate' => $visitorToSignupRate,
                'signup_to_buyer_rate' => $signupToBuyerRate,
            ],
            'traffic' => [
                'live_active_visitors' => $liveActiveVisitors,
                'total_sessions' => $totalSessions,
                'total_pageviews' => $totalPageviews,
                'bounce_rate_percent' => $bounceRatePercent,
                'avg_session_duration_seconds' => $avgSessionDurationSeconds,
                'top_pages' => $topPages,
                'top_referrers' => $topReferrers,
                'countries' => $countries,
                'devices' => $devices,
            ],
            'top_courses' => $topCourses,
            // Legacy/Direct keys preserved for 100% compatibility with existing FinancialAnalytics consumers
            'orders_count' => $ordersCount,
            'gross_course_sales_cents' => $grossCourseSalesCents,
            'gross_course_revenue_cents' => $grossCourseSalesCents,
            'bundle_sales_cents' => $bundleSalesCents,
            'full_bundle_revenue_cents' => $bundleSalesCents,
            'bundle_orders_count' => $bundleOrdersCount,
            'full_bundle_sales_count' => $bundleOrdersCount,
            'part_sales_cents' => $partSalesCents,
            'part_orders_count' => $partOrdersCount,
            'single_part_sales_count' => $partOrdersCount,
            'total_course_tickets_issued' => $totalCourseTicketsIssued,
            'affiliate_referred_revenue_cents' => $affiliateReferredRevenueCents,
            'direct_sales_revenue_cents' => $directSalesRevenueCents,
            'promoter_commission_40_cents' => $promoterCommission40Cents,
            'benefited_promoters_count' => $benefitedPromotersCount,
            'promoter_paid_cents' => $promoterPaidCents,
            'promoter_unpaid_cents' => $promoterUnpaidCents,
            'platform_net_profit_cents' => $platformNetProfitCents,
            'net_platform_profit_cents' => $platformNetProfitCents,
            'daily_series' => $dailySeries,
            'winners_breakdown' => [
                'triggered_count' => $triggeredCount,
                'triggered_valuation_usd' => $triggeredValuationUsd,
                'auto_random_count' => $autoRandomCount,
                'auto_random_valuation_usd' => $autoRandomValuationUsd,
                'total_winners_count' => $triggeredCount + $autoRandomCount,
                'total_valuation_usd' => round($triggeredValuationUsd + $autoRandomValuationUsd, 2),
            ],
            'last_10_winners' => $last10Winners,
            'admin_reserve_tickets' => [
                'active_count' => $adminReserveTotal,
                'sample_serials' => $sampleReserveSerials,
            ],
        ];
    }
}

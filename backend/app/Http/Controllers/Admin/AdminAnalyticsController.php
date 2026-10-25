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
use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Dedicated Financial, Commerce, Draw & First-Party Traffic Analytics Controller
 * for `/[locale]/admin/analytics` (Feature 030).
 */
class AdminAnalyticsController extends ApiController
{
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
        $dateSlug = now()->format('Y-m-d');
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
        $now = Carbon::now();

        $startDate = null;
        $endDate = null;
        $prevStart = null;
        $prevEnd = null;

        if ($monthParam && preg_match('/^\d{4}-\d{2}$/', (string) $monthParam) && in_array($period, ['month', 'custom_month'], true)) {
            $parsedMonth = Carbon::createFromFormat('Y-m-d', "{$monthParam}-01");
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
                        $parsedMonth = Carbon::createFromFormat('Y-m-d', "{$monthParam}-01");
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
        $now = Carbon::now();

        $availableMonths = [];
        for ($i = 0; $i < 12; $i++) {
            $availableMonths[] = $now->copy()->subMonthsNoOverflow($i)->format('Y-m');
        }

        // 1. Authoritative Financial & Order Metrics
        $ordersQuery = Order::query()->whereIn('status', ['completed', 'paid']);
        if ($startDate && $endDate) {
            $ordersQuery->whereBetween('created_at', [$startDate, $endDate]);
        }

        $grossCourseSalesCents = (int) (clone $ordersQuery)->sum('total_amount_cents');
        $ordersCount = (int) (clone $ordersQuery)->count();
        $uniqueBuyersCount = (int) (clone $ordersQuery)->distinct('user_id')->count('user_id');
        $aovCents = $ordersCount > 0 ? (int) round($grossCourseSalesCents / $ordersCount) : 0;
        $orderGrantedTickets = (int) (clone $ordersQuery)->sum('promotional_tickets_granted');

        // Previous period revenue comparison
        $previousPeriodRevenueCents = 0;
        if ($prevStart && $prevEnd) {
            $previousPeriodRevenueCents = (int) Order::query()
                ->whereIn('status', ['completed', 'paid'])
                ->whereBetween('created_at', [$prevStart, $prevEnd])
                ->sum('total_amount_cents');
        }
        $revenueDeltaPercent = $previousPeriodRevenueCents > 0
            ? round((($grossCourseSalesCents - $previousPeriodRevenueCents) / $previousPeriodRevenueCents) * 100, 1)
            : ($grossCourseSalesCents > 0 ? 100.0 : 0.0);

        // Bundle ($10) vs Part ($2) breakdown
        $itemsQuery = OrderItem::query()
            ->whereHas('order', function ($q) use ($startDate, $endDate) {
                $q->whereIn('status', ['completed', 'paid']);
                if ($startDate && $endDate) {
                    $q->whereBetween('created_at', [$startDate, $endDate]);
                }
            });

        $bundleSalesCents = (int) (clone $itemsQuery)->where('item_type', 'bundle')->sum('price_cents');
        $bundleOrdersCount = (int) (clone $itemsQuery)->where('item_type', 'bundle')->count();
        $partSalesCents = (int) (clone $itemsQuery)->where('item_type', 'part')->sum('price_cents');
        $partOrdersCount = (int) (clone $itemsQuery)->where('item_type', 'part')->count();

        // Paid learner tickets (excluding admin_reserve)
        $paidTicketsQuery = Ticket::query()
            ->where(function ($q) {
                $q->whereNull('source_type')
                    ->orWhere('source_type', '!=', 'admin_reserve');
            });
        if ($startDate && $endDate) {
            $paidTicketsQuery->whereBetween('created_at', [$startDate, $endDate]);
        }
        $mintedPaidTickets = (int) (clone $paidTicketsQuery)->count();
        $totalCourseTicketsIssued = max($orderGrantedTickets, $mintedPaidTickets);

        $activeTicketsTotal = (int) Ticket::query()
            ->where('status', 'active')
            ->where(function ($q) {
                $q->whereNull('source_type')
                    ->orWhere('source_type', '!=', 'admin_reserve');
            })
            ->count();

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

        // 40% Affiliate Commissions & Payouts
        $commissionsQuery = AffiliateLedgerEntry::query()
            ->where('entry_type', 'sales_commission')
            ->where('status', '!=', 'cancelled');
        if ($startDate && $endDate) {
            $commissionsQuery->whereBetween('created_at', [$startDate, $endDate]);
        }

        $promoterCommission40Cents = (int) (clone $commissionsQuery)->sum('amount_cents');
        $benefitedPromotersCount = (int) (clone $commissionsQuery)->distinct('user_id')->count('user_id');

        $paidPayoutsQuery = AffiliatePayout::query()->whereIn('status', ['completed', 'paid']);
        if ($startDate && $endDate) {
            $paidPayoutsQuery->whereBetween('created_at', [$startDate, $endDate]);
        }
        $promoterPaidCents = (int) $paidPayoutsQuery->sum('amount_cents');

        $allTimeCommissionsCents = (int) AffiliateLedgerEntry::query()
            ->whereIn('entry_type', ['sales_commission', 'co_prize_credit', 'reversal_credit'])
            ->where('status', '!=', 'cancelled')
            ->sum('amount_cents');
        $allTimeDebitsCents = (int) abs((int) AffiliateLedgerEntry::query()
            ->whereIn('entry_type', ['payout_debit', 'reversal_debit'])
            ->where('status', '!=', 'cancelled')
            ->sum('amount_cents'));
        $promoterUnpaidCents = max(0, $allTimeCommissionsCents - $allTimeDebitsCents);

        $platformNetProfitCents = max(0, $grossCourseSalesCents - $promoterCommission40Cents);

        // 2. First-Party Telemetry & Traffic Metrics (Sessions, Pageviews, Countries, Devices)
        $hasTelemetryTables = Schema::hasTable('analytics_sessions') && Schema::hasTable('analytics_pageviews');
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
                ->where('last_activity_at', '>=', $now->copy()->subMinutes(5))
                ->count();

            $sessionsQuery = AnalyticsSession::query();
            $pageviewsQuery = AnalyticsPageview::query();
            if ($startDate && $endDate) {
                $sessionsQuery->whereBetween('started_at', [$startDate, $endDate]);
                $pageviewsQuery->whereBetween('created_at', [$startDate, $endDate]);
            }

            $totalSessions = (int) (clone $sessionsQuery)->count();
            $totalPageviews = (int) (clone $pageviewsQuery)->count();
            $bouncedSessions = (int) (clone $sessionsQuery)->where('is_bounce', true)->count();
            $bounceRatePercent = $totalSessions > 0
                ? round(($bouncedSessions / $totalSessions) * 100, 1)
                : 0.0;

            $avgDurationMs = (float) ((clone $pageviewsQuery)->where('duration_ms', '>', 0)->avg('duration_ms') ?? 0);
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

        // 3. Daily Time-Series (Orders, Revenue, Commissions, Tickets, Sessions, Pageviews)
        $seriesStart = $startDate ? $startDate->copy() : $now->copy()->subDays(13)->startOfDay();
        $seriesEnd = $endDate ? min($endDate->copy(), $now->copy()->endOfDay()) : $now->copy()->endOfDay();
        if ($seriesStart->greaterThan($seriesEnd)) {
            $seriesEnd = $seriesStart->copy()->endOfDay();
        }

        $ordersByDay = Order::query()
            ->whereIn('status', ['completed', 'paid'])
            ->whereBetween('created_at', [$seriesStart, $seriesEnd])
            ->selectRaw('DATE(created_at) as day_date, COUNT(*) as orders_count, COALESCE(SUM(total_amount_cents), 0) as gross_cents, COALESCE(SUM(promotional_tickets_granted), 0) as tickets_count')
            ->groupBy(DB::raw('DATE(created_at)'))
            ->get()
            ->keyBy('day_date');

        $commissionsByDay = AffiliateLedgerEntry::query()
            ->where('entry_type', 'sales_commission')
            ->where('status', '!=', 'cancelled')
            ->whereBetween('created_at', [$seriesStart, $seriesEnd])
            ->selectRaw('DATE(created_at) as day_date, COALESCE(SUM(amount_cents), 0) as commission_cents')
            ->groupBy(DB::raw('DATE(created_at)'))
            ->get()
            ->keyBy('day_date');

        if ($hasTelemetryTables) {
            $sessionsByDay = AnalyticsSession::query()
                ->whereBetween('started_at', [$seriesStart, $seriesEnd])
                ->selectRaw('DATE(started_at) as day_date, COUNT(*) as sessions_count')
                ->groupBy(DB::raw('DATE(started_at)'))
                ->get()
                ->keyBy('day_date');

            $pageviewsByDay = AnalyticsPageview::query()
                ->whereBetween('created_at', [$seriesStart, $seriesEnd])
                ->selectRaw('DATE(created_at) as day_date, COUNT(*) as pageviews_count')
                ->groupBy(DB::raw('DATE(created_at)'))
                ->get()
                ->keyBy('day_date');
        }

        $dailySeries = [];
        $carbonPeriod = CarbonPeriod::create($seriesStart->copy()->startOfDay(), '1 day', $seriesEnd->copy()->startOfDay());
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

        // 4. Top Performing Courses Breakdown
        $topCoursesRaw = OrderItem::query()
            ->whereHas('order', function ($q) use ($startDate, $endDate) {
                $q->whereIn('status', ['completed', 'paid']);
                if ($startDate && $endDate) {
                    $q->whereBetween('created_at', [$startDate, $endDate]);
                }
            })
            ->selectRaw("
                course_id,
                COUNT(*) as items_sold_count,
                SUM(CASE WHEN item_type = 'bundle' THEN 1 ELSE 0 END) as bundles_sold_count,
                SUM(CASE WHEN item_type = 'part' THEN 1 ELSE 0 END) as parts_sold_count,
                COALESCE(SUM(price_cents), 0) as revenue_cents
            ")
            ->whereNotNull('course_id')
            ->groupBy('course_id')
            ->orderByDesc('revenue_cents')
            ->limit(10)
            ->get();

        $coursesById = Course::query()
            ->whereIn('id', $topCoursesRaw->pluck('course_id')->filter()->all())
            ->get()
            ->keyBy('id');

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

        // 5. Draw Track Performance & Last 10 Winners
        $activeDrawsCount = (int) Draw::query()->whereIn('status', ['upcoming', 'active', 'locked'])->count();
        $concludedDrawsCount = (int) Draw::query()->where('status', 'completed')->count();

        $drawTracks = collect(['daily', 'weekly', 'monthly'])->map(function (string $tier) {
            $activeInTier = (int) Draw::query()->where('tier', $tier)->whereIn('status', ['upcoming', 'active', 'locked'])->count();
            $completedInTier = (int) Draw::query()->where('tier', $tier)->where('status', 'completed')->count();
            $winnersInTier = (int) DrawWinner::query()
                ->whereHas('draw', fn ($q) => $q->where('tier', $tier))
                ->count();

            return [
                'tier' => $tier,
                'active_draws_count' => $activeInTier,
                'completed_draws_count' => $completedInTier,
                'winners_count' => $winnersInTier,
            ];
        })->values()->all();

        $triggeredCount = (int) DrawWinner::where('selection_mode', 'targeted')->count();
        $triggeredValuationCents = (int) DrawWinner::where('draw_winners.selection_mode', 'targeted')
            ->leftJoin('prizes', 'draw_winners.prize_id', '=', 'prizes.id')
            ->sum('prizes.valuation_usd_cents');
        $triggeredValuationUsd = round($triggeredValuationCents / 100, 2);

        $autoRandomCount = (int) DrawWinner::where('selection_mode', 'random_real')->count();
        $autoRandomValuationCents = (int) DrawWinner::where('draw_winners.selection_mode', 'random_real')
            ->leftJoin('prizes', 'draw_winners.prize_id', '=', 'prizes.id')
            ->sum('prizes.valuation_usd_cents');
        $autoRandomValuationUsd = round($autoRandomValuationCents / 100, 2);

        $recentWinners = DrawWinner::with(['draw', 'prize'])
            ->orderBy('drawn_at', 'desc')
            ->orderBy('id', 'desc')
            ->limit(10)
            ->get();

        $serials = $recentWinners->pluck('winning_ticket_serial')->filter()->unique()->values()->all();
        $ticketsBySerial = Ticket::with('order')
            ->whereIn('serial_number', $serials)
            ->get()
            ->keyBy('serial_number');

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

        $adminReserveTotal = (int) Ticket::where('source_type', 'admin_reserve')
            ->where('status', 'active')
            ->count();
        $sampleReserveSerials = Ticket::where('source_type', 'admin_reserve')
            ->where('status', 'active')
            ->orderBy('id', 'asc')
            ->limit(10)
            ->pluck('serial_number')
            ->values()
            ->all();

        // 6. Learner Conversion Funnel
        $learnersQuery = User::query()
            ->whereDoesntHave('adminCapabilities', function (Builder $q) {
                $q->where('status', 'active');
            });
        $registeredLearners = (int) (clone $learnersQuery)->count();
        $verifiedLearners = (int) (clone $learnersQuery)->whereNotNull('email_verified_at')->count();
        $allTimeBuyersCount = (int) (clone $learnersQuery)
            ->whereHas('orders', fn ($q) => $q->whereIn('status', ['completed', 'paid']))
            ->count();
        $repeatBuyersCount = (int) (clone $learnersQuery)
            ->whereHas('orders', fn ($q) => $q->whereIn('status', ['completed', 'paid']), '>=', 2)
            ->count();

        $visitorToSignupRate = $totalSessions > 0
            ? min(100.0, round(($registeredLearners / $totalSessions) * 100, 1))
            : 0.0;
        $signupToBuyerRate = $registeredLearners > 0
            ? min(100.0, round(($allTimeBuyersCount / $registeredLearners) * 100, 1))
            : 0.0;

        return [
            'period_meta' => [
                'period' => $period,
                'month' => $monthParam ?: $now->format('Y-m'),
                'start_date' => $startDate?->toDateString(),
                'end_date' => $endDate?->toDateString(),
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

<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\ApiController;
use App\Http\Requests\Admin\UpdateSettingsRequest;
use App\Models\AffiliateLedgerEntry;
use App\Models\AffiliatePayout;
use App\Models\DrawWinner;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PlatformSetting;
use App\Models\Ticket;
use App\Services\PlatformSettingsService;
use App\Support\AdminCapabilities;
use App\Support\KsaTime;
use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminSettingsController extends ApiController
{
    public function __construct(
        protected PlatformSettingsService $settingsService
    ) {
    }

    /**
     * Get platform settings and period-filtered financial & draw analytics.
     */
    public function show(Request $request): JsonResponse
    {
        $commissionRateBps = (int) $this->settingsService->get('affiliate.commission_rate_bps', 4000);
        $payoutMinCents = (int) $this->settingsService->get('affiliate.payout_min_cents', 5000);
        $maturationHours = (int) config('knzin.affiliate.maturation_hours', 24);
        $coPrizeRateBps = (int) config('knzin.affiliate.co_prize_rate_bps', 4000);

        $keys = ['affiliate.commission_rate_bps', 'affiliate.payout_min_cents'];
        $metaSettings = PlatformSetting::whereIn('key', $keys)->get()->keyBy('key');

        $meta = [];
        foreach ($keys as $key) {
            $record = $metaSettings->get($key);
            $meta[$key] = [
                'updated_by_user_id' => $record?->updated_by_user_id,
                'updated_at' => $record?->updated_at?->toIso8601String(),
            ];
        }

        $includeAnalytics = $request->has('period')
            || $request->has('month')
            || $request->boolean('include_analytics');

        $payload = [
            'commission_rate_bps' => $commissionRateBps,
            'commission_rate_percent' => round($commissionRateBps / 100, 2),
            'payout_min_cents' => $payoutMinCents,
            'maturation_hours' => $maturationHours,
            'co_prize_rate_bps' => $coPrizeRateBps,
            'meta' => $meta,
        ];

        if ($includeAnalytics) {
            $payload['financial_analytics'] = $this->buildFinancialAnalytics($request);
        }

        return $this->successResponse($payload);
    }

    /**
     * Build period-filtered financial analytics, day-by-day series, and winners breakdown.
     */
    protected function buildFinancialAnalytics(Request $request): array
    {
        $period = (string) $request->query('period', '30d');
        $monthParam = $request->query('month');
        $now = KsaTime::now();

        $startDate = null;
        $endDate = null;

        if ($monthParam && preg_match('/^\d{4}-\d{2}$/', (string) $monthParam) && in_array($period, ['month', 'custom_month'], true)) {
            $parsedMonth = Carbon::createFromFormat('Y-m-d', "{$monthParam}-01", KsaTime::TIMEZONE);
            $startDate = $parsedMonth->copy()->startOfMonth();
            $endDate = $parsedMonth->copy()->endOfMonth();
            $period = 'month';
        } else {
            switch ($period) {
                case '7d':
                    $startDate = $now->copy()->subDays(6)->startOfDay();
                    $endDate = $now->copy()->endOfDay();
                    break;
                case '15d':
                    $startDate = $now->copy()->subDays(14)->startOfDay();
                    $endDate = $now->copy()->endOfDay();
                    break;
                case '30d':
                    $startDate = $now->copy()->subDays(29)->startOfDay();
                    $endDate = $now->copy()->endOfDay();
                    break;
                case 'this_month':
                    $startDate = $now->copy()->startOfMonth();
                    $endDate = $now->copy()->endOfMonth();
                    break;
                case 'last_month':
                    $lastMonth = $now->copy()->subMonthNoOverflow();
                    $startDate = $lastMonth->copy()->startOfMonth();
                    $endDate = $lastMonth->copy()->endOfMonth();
                    break;
                case 'month':
                    if ($monthParam && preg_match('/^\d{4}-\d{2}$/', (string) $monthParam)) {
                        $parsedMonth = Carbon::createFromFormat('Y-m-d', "{$monthParam}-01", KsaTime::TIMEZONE);
                        $startDate = $parsedMonth->copy()->startOfMonth();
                        $endDate = $parsedMonth->copy()->endOfMonth();
                    } else {
                        $startDate = $now->copy()->startOfMonth();
                        $endDate = $now->copy()->endOfMonth();
                    }
                    break;
                case 'all':
                default:
                    $period = 'all';
                    $startDate = null;
                    $endDate = null;
                    break;
            }
        }

        $startUtc = $startDate?->copy()->utc();
        $endUtc = $endDate?->copy()->utc();

        // Available months for the month picker (last 12 months in KSA time)
        $availableMonths = [];
        for ($i = 0; $i < 12; $i++) {
            $availableMonths[] = $now->copy()->subMonthsNoOverflow($i)->format('Y-m');
        }

        // Completed orders in period
        $ordersQuery = Order::query()->whereIn('status', ['completed', 'paid']);
        if ($startUtc && $endUtc) {
            $ordersQuery->whereBetween('created_at', [$startUtc, $endUtc]);
        }

        $grossCourseSalesCents = (int) (clone $ordersQuery)->sum('total_amount_cents');
        $ordersCount = (int) (clone $ordersQuery)->count();
        $orderGrantedTickets = (int) (clone $ordersQuery)->sum('promotional_tickets_granted');

        // Bundle vs Part breakdown
        $itemsQuery = OrderItem::query()
            ->whereHas('order', function ($q) use ($startUtc, $endUtc) {
                $q->whereIn('status', ['completed', 'paid']);
                if ($startUtc && $endUtc) {
                    $q->whereBetween('created_at', [$startUtc, $endUtc]);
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
        if ($startUtc && $endUtc) {
            $paidTicketsQuery->whereBetween('created_at', [$startUtc, $endUtc]);
        }
        $mintedPaidTickets = (int) $paidTicketsQuery->count();
        $totalCourseTicketsIssued = max($orderGrantedTickets, $mintedPaidTickets);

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

        // Distributed 40% promoter commissions in period
        $commissionsQuery = AffiliateLedgerEntry::query()
            ->where('entry_type', 'sales_commission')
            ->where('status', '!=', 'cancelled');
        if ($startUtc && $endUtc) {
            $commissionsQuery->whereBetween('created_at', [$startUtc, $endUtc]);
        }

        $promoterCommission40Cents = (int) (clone $commissionsQuery)->sum('amount_cents');
        $benefitedPromotersCount = (int) (clone $commissionsQuery)->distinct('user_id')->count('user_id');

        // Paid vs unpaid promoter balances
        $paidPayoutsQuery = AffiliatePayout::query()->whereIn('status', ['completed', 'paid']);
        if ($startUtc && $endUtc) {
            $paidPayoutsQuery->whereBetween('created_at', [$startUtc, $endUtc]);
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

        // Net platform profit (100% direct + 60% referred = gross - 40% promoter commission)
        $platformNetProfitCents = max(0, $grossCourseSalesCents - $promoterCommission40Cents);

        // Daily series in KSA (Asia/Riyadh, UTC+03:00)
        $seriesStartKsa = $startDate ? $startDate->copy()->setTimezone(KsaTime::TIMEZONE)->startOfDay() : $now->copy()->subDays(13)->startOfDay();
        $ksaEndCap = $now->copy()->endOfDay();
        $seriesEndKsa = $endDate
            ? ($endDate->copy()->setTimezone(KsaTime::TIMEZONE)->lessThan($ksaEndCap) ? $endDate->copy()->setTimezone(KsaTime::TIMEZONE) : $ksaEndCap)
            : $ksaEndCap;
        if ($seriesStartKsa->greaterThan($seriesEndKsa)) {
            $seriesEndKsa = $seriesStartKsa->copy()->endOfDay();
        }
        $seriesStartUtc = $seriesStartKsa->copy()->utc();
        $seriesEndUtc = $seriesEndKsa->copy()->utc();
        $createdDaySql = KsaTime::sqlDateExpression('created_at');

        $ordersByDay = Order::query()
            ->whereIn('status', ['completed', 'paid'])
            ->whereBetween('created_at', [$seriesStartUtc, $seriesEndUtc])
            ->selectRaw("{$createdDaySql} as day_date, COUNT(*) as orders_count, COALESCE(SUM(total_amount_cents), 0) as gross_cents")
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

        $dailySeries = [];
        $carbonPeriod = CarbonPeriod::create($seriesStartKsa->copy()->startOfDay(), '1 day', $seriesEndKsa->copy()->startOfDay());
        foreach ($carbonPeriod as $day) {
            $dateStr = $day->format('Y-m-d');
            $dayOrderRow = $ordersByDay->get($dateStr);
            $dayCommRow = $commissionsByDay->get($dateStr);

            $dayOrdersCount = (int) ($dayOrderRow->orders_count ?? 0);
            $dayGrossCents = (int) ($dayOrderRow->gross_cents ?? 0);
            $dayCommCents = (int) ($dayCommRow->commission_cents ?? 0);
            $dayNetCents = max(0, $dayGrossCents - $dayCommCents);

            $dailySeries[] = [
                'date' => $dateStr,
                'orders_count' => $dayOrdersCount,
                'gross_sales_cents' => $dayGrossCents,
                'promoter_commission_40_cents' => $dayCommCents,
                'platform_net_profit_cents' => $dayNetCents,
                'net_platform_profit_cents' => $dayNetCents,
            ];
        }
        $dailySeries = array_reverse($dailySeries);

        // Winners breakdown (only completed draws): Triggered ('targeted') vs Auto Random ('random_real')
        $triggeredCount = (int) DrawWinner::where('selection_mode', 'targeted')
            ->whereHas('draw', fn ($q) => $q->where('status', 'completed'))
            ->count();
        $triggeredValuationCents = (int) DrawWinner::where('draw_winners.selection_mode', 'targeted')
            ->whereHas('draw', fn ($q) => $q->where('status', 'completed'))
            ->leftJoin('prizes', 'draw_winners.prize_id', '=', 'prizes.id')
            ->sum('prizes.valuation_usd_cents');
        $triggeredValuationUsd = round($triggeredValuationCents / 100, 2);

        $autoRandomCount = (int) DrawWinner::where('selection_mode', 'random_real')
            ->whereHas('draw', fn ($q) => $q->where('status', 'completed'))
            ->count();
        $autoRandomValuationCents = (int) DrawWinner::where('draw_winners.selection_mode', 'random_real')
            ->whereHas('draw', fn ($q) => $q->where('status', 'completed'))
            ->leftJoin('prizes', 'draw_winners.prize_id', '=', 'prizes.id')
            ->sum('prizes.valuation_usd_cents');
        $autoRandomValuationUsd = round($autoRandomValuationCents / 100, 2);

        $recentWinners = DrawWinner::with(['draw', 'prize'])
            ->whereHas('draw', fn ($q) => $q->where('status', 'completed'))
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

        return [
            'period_meta' => [
                'period' => $period,
                'month' => $monthParam ?: $now->format('Y-m'),
                'start_date' => $startDate?->toDateString(),
                'end_date' => $endDate?->toDateString(),
                'available_months' => $availableMonths,
            ],
            'orders_count' => $ordersCount,
            'gross_course_sales_cents' => $grossCourseSalesCents,
            'gross_course_revenue_cents' => $grossCourseSalesCents,
            'bundle_sales_cents' => $bundleSalesCents,
            'full_bundle_revenue_cents' => $bundleSalesCents,
            'bundle_orders_count' => $bundleOrdersCount,
            'full_bundle_sales_count' => $bundleOrdersCount,
            'part_sales_cents' => $partSalesCents,
            'single_part_revenue_cents' => $partSalesCents,
            'part_orders_count' => $partOrdersCount,
            'single_part_sales_count' => $partOrdersCount,
            'total_course_tickets_issued' => $totalCourseTicketsIssued,
            'paid_learner_tickets_count' => $totalCourseTicketsIssued,
            'direct_sales_revenue_cents' => $directSalesRevenueCents,
            'affiliate_referred_revenue_cents' => $affiliateReferredRevenueCents,
            'promoter_commission_40_cents' => $promoterCommission40Cents,
            'promoter_share_40_percent_cents' => $promoterCommission40Cents,
            'promoter_paid_cents' => $promoterPaidCents,
            'promoter_unpaid_cents' => $promoterUnpaidCents,
            'benefited_promoters_count' => $benefitedPromotersCount,
            'platform_net_profit_cents' => $platformNetProfitCents,
            'net_platform_profit_cents' => $platformNetProfitCents,
            'daily_series' => $dailySeries,
            'winners_breakdown' => [
                'triggered_count' => $triggeredCount,
                'triggered_winners_count' => $triggeredCount,
                'triggered_valuation_cents' => (int) round($triggeredValuationUsd * 100),
                'triggered_winners_prize_total_usd' => $triggeredValuationUsd,
                'auto_random_count' => $autoRandomCount,
                'auto_random_winners_count' => $autoRandomCount,
                'auto_random_valuation_cents' => (int) round($autoRandomValuationUsd * 100),
                'auto_random_winners_prize_total_usd' => $autoRandomValuationUsd,
                'admin_reserve_tickets_total' => $adminReserveTotal,
                'sample_reserve_serials' => $sampleReserveSerials,
                'last_10_winners' => $last10Winners,
            ],
        ];
    }

    /**
     * Update platform settings forward-only with atomic audit.
     */
    public function update(UpdateSettingsRequest $request): JsonResponse
    {
        $settingsToUpdate = [];

        if ($request->has('commission_rate_bps')) {
            $settingsToUpdate['affiliate.commission_rate_bps'] = (int) $request->input('commission_rate_bps');
        }

        if ($request->has('payout_min_cents')) {
            $settingsToUpdate['affiliate.payout_min_cents'] = (int) $request->input('payout_min_cents');
        }

        $auditContext = $request->auditContext(AdminCapabilities::MANAGE_PLATFORM_SETTINGS);

        $this->settingsService->setMany(
            settings: $settingsToUpdate,
            actor: $request->user(),
            auditContext: $auditContext
        );

        return $this->show($request);
    }
}

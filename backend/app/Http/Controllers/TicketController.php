<?php

namespace App\Http\Controllers;

use App\Jobs\GenerateTicketsJob;
use App\Models\AffiliateLedgerEntry;
use App\Models\AffiliatePayout;
use App\Models\Draw;
use App\Models\Order;
use App\Models\PromotionalAward;
use App\Models\Ticket;
use App\Services\Admin\PromotionalAwardService;
use App\Services\AffiliateCommissionService;
use App\Services\AffiliatePayoutService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class TicketController extends ApiController
{
    /**
     * Get the authenticated learner's promotional tickets, dynamic draw eligibility,
     * and unified cash prize wallet summary.
     * Adheres to contracts/tickets.contract.md.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$user) {
            return $this->failResponse('ERR_UNAUTHORIZED', 'Unauthenticated', [], 401);
        }

        $serverTimeUtc = Carbon::now('UTC');

        // 1. Check for pending ticket orders and trigger async re-dispatch with throttle guard
        $pendingOrderIds = Order::where('user_id', $user->id)
            ->where('status', 'completed')
            ->where('tickets_status', 'pending')
            ->pluck('id');

        foreach ($pendingOrderIds as $pendingOrderId) {
            $lockKey = "ticket_dispatch_lock_{$pendingOrderId}";
            if (Cache::add($lockKey, true, now()->addMinutes(2))) {
                GenerateTicketsJob::dispatch($pendingOrderId);
            }
        }

        // Fast lightweight badge summary mode (?summary=1) for HeaderHUD (~3 indexed point queries instead of 11+)
        if ($request->boolean('summary')) {
            $totalTickets = Ticket::where('user_id', $user->id)->count();
            /** @var AffiliatePayoutService $payoutService */
            $payoutService = app(AffiliatePayoutService::class);
            $walletSummary = $payoutService->getConsolidatedWalletBalances($user->id);

            return $this->successResponse([
                'total_tickets' => (int) $totalTickets,
                'server_time_utc' => $serverTimeUtc->toISOString(),
                'active_draws' => (object) [],
                'tickets' => [],
                'wallet' => [
                    'available_cents' => $walletSummary['available_cents'],
                    'available_formatted' => sprintf('$%.2f', $walletSummary['available_cents'] / 100),
                    'pending_cents' => $walletSummary['pending_cents'],
                    'pending_formatted' => sprintf('$%.2f', $walletSummary['pending_cents'] / 100),
                    'lifetime_earned_cents' => $walletSummary['lifetime_earned_cents'],
                    'lifetime_earned_formatted' => sprintf('$%.2f', $walletSummary['lifetime_earned_cents'] / 100),
                    'total_withdrawn_cents' => $walletSummary['total_withdrawn_cents'],
                    'total_withdrawn_formatted' => sprintf('$%.2f', $walletSummary['total_withdrawn_cents'] / 100),
                    'minimum_payout_cents' => $walletSummary['minimum_payout_cents'],
                    'minimum_payout_formatted' => sprintf('$%.2f', $walletSummary['minimum_payout_cents'] / 100),
                    'promotional_awards' => [],
                    'recent_payouts' => [],
                ],
            ]);
        }

        // 0. Sync any promotional cash awards into the user's wallet ledger and sweep matured commissions
        app(PromotionalAwardService::class)->syncUserPromotionalAwardsToLedger($user->id);
        app(AffiliateCommissionService::class)->sweepMaturedCommissionsForUser($user->id);

        /** @var AffiliatePayoutService $payoutService */
        $payoutService = app(AffiliatePayoutService::class);
        $walletSummary = $payoutService->getConsolidatedWalletBalances($user->id);
        $availableCents = $walletSummary['available_cents'];
        $pendingCents = $walletSummary['pending_cents'];
        $lifetimeEarnedCents = $walletSummary['lifetime_earned_cents'];
        $minPayoutCents = $walletSummary['minimum_payout_cents'];
        $totalWithdrawnCents = $walletSummary['total_withdrawn_cents'];

        $promotionalAwards = PromotionalAward::where('recipient_user_id', $user->id)
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(20)
            ->get()
            ->map(function (PromotionalAward $award) {
                $cents = (int) ($award->valuation_usd_cents ?? 0);
                return [
                    'id' => (string) $award->id,
                    'draw_id' => $award->draw_id,
                    'award_title' => (string) $award->award_title,
                    'award_details' => $award->award_details,
                    'reason' => (string) $award->reason,
                    'valuation_usd_cents' => $cents,
                    'valuation_formatted' => sprintf('$%.2f', $cents / 100),
                    'created_at' => $award->created_at?->toISOString(),
                ];
            })
            ->values()
            ->all();

        $recentPayouts = AffiliatePayout::where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(10)
            ->get()
            ->map(function (AffiliatePayout $payout) {
                return [
                    'payout_number' => $payout->payout_number,
                    'amount_cents' => $payout->amount_cents,
                    'amount_formatted' => sprintf('$%.2f', $payout->amount_cents / 100),
                    'payout_method' => $payout->payout_method,
                    'status' => $payout->status,
                    'admin_reference_number' => $payout->admin_reference_number,
                    'admin_notes' => $payout->admin_notes,
                    'created_at' => $payout->created_at?->toISOString(),
                    'processed_at' => $payout->processed_at?->toISOString(),
                ];
            })
            ->values()
            ->all();

        // 2. Fetch active and locked promotional draws across tiers ordered by starts_at DESC (cached 15s)
        $draws = Cache::remember('active_promotional_draws', 15, function () use ($serverTimeUtc) {
            return Draw::published()
                ->whereIn('tier', ['hourly', 'daily', 'weekly', 'monthly'])
                ->where('status', '!=', 'completed')
                ->where('starts_at', '<=', $serverTimeUtc)
                ->orderBy('starts_at', 'desc')
                ->get();
        });

        $selectedDraws = [];
        $activeDraws = [];
        foreach (['hourly', 'daily', 'weekly', 'monthly'] as $tier) {
            $tierDraws = $draws->where('tier', $tier);
            // Prioritize currently open window (starts_at <= serverTimeUtc < ends_at), fallback to most recent
            $draw = $tierDraws->first(fn($d) => $d->ends_at && $serverTimeUtc->gte($d->starts_at) && $serverTimeUtc->lt($d->ends_at))
                ?? $tierDraws->first();

            if ($draw) {
                $selectedDraws[$tier] = $draw;
                $activeDraws[$tier] = [
                    'id' => $draw->id,
                    'title_ar' => $draw->title_ar,
                    'title_en' => $draw->title_en,
                    'ends_at' => $draw->ends_at?->toISOString(),
                    'status' => $draw->computeEffectiveStatus(),
                ];
            }
        }

        // 3. Fetch user's tickets ordered by issued_at DESC
        $tickets = Ticket::where('user_id', $user->id)
            ->with('order')
            ->orderByDesc('issued_at')
            ->get();

        $hourlyDraw = $selectedDraws['hourly'] ?? null;
        $dailyDraw = $selectedDraws['daily'] ?? null;
        $weeklyDraw = $selectedDraws['weekly'] ?? null;
        $monthlyDraw = $selectedDraws['monthly'] ?? null;

        $hourlyEffective = $hourlyDraw?->computeEffectiveStatus();
        $dailyEffective = $dailyDraw?->computeEffectiveStatus();
        $weeklyEffective = $weeklyDraw?->computeEffectiveStatus();
        $monthlyEffective = $monthlyDraw?->computeEffectiveStatus();

        $ticketsData = [];
        foreach ($tickets as $ticket) {
            $issuedAt = Carbon::parse($ticket->issued_at)->setTimezone('UTC');

            // Evaluate Hourly eligibility: half-open interval starts_at <= issued_at < ends_at
            if ($hourlyDraw) {
                $inHourly = $issuedAt->gte($hourlyDraw->starts_at) && $issuedAt->lt($hourlyDraw->ends_at);
                $hourlyStatus = ($hourlyEffective === 'locked') ? 'locked' : ($inHourly ? 'active' : 'concluded');
                $hourlyEligibility = [
                    'is_eligible' => $inHourly,
                    'status' => $hourlyStatus,
                ];
            } else {
                $hourlyEligibility = [
                    'is_eligible' => false,
                    'status' => 'concluded',
                ];
            }

            // Evaluate Daily eligibility: half-open interval starts_at <= issued_at < ends_at
            if ($dailyDraw) {
                $inDaily = $issuedAt->gte($dailyDraw->starts_at) && $issuedAt->lt($dailyDraw->ends_at);
                $dailyStatus = ($dailyEffective === 'locked') ? 'locked' : ($inDaily ? 'active' : 'concluded');
                $dailyEligibility = [
                    'is_eligible' => $inDaily,
                    'status' => $dailyStatus,
                ];
            } else {
                $dailyEligibility = [
                    'is_eligible' => false,
                    'status' => 'concluded',
                ];
            }

            // Evaluate Weekly eligibility: half-open interval starts_at <= issued_at < ends_at
            if ($weeklyDraw) {
                $inWeekly = $issuedAt->gte($weeklyDraw->starts_at) && $issuedAt->lt($weeklyDraw->ends_at);
                $weeklyStatus = ($weeklyEffective === 'locked') ? 'locked' : ($inWeekly ? 'active' : 'concluded');
                $weeklyEligibility = [
                    'is_eligible' => $inWeekly,
                    'status' => $weeklyStatus,
                ];
            } else {
                $weeklyEligibility = [
                    'is_eligible' => false,
                    'status' => 'concluded',
                ];
            }

            // Evaluate Monthly Grand eligibility: designated calendar month interval
            if ($monthlyDraw) {
                $inMonthly = $issuedAt->gte($monthlyDraw->starts_at) && $issuedAt->lt($monthlyDraw->ends_at);
                $monthlyStatus = ($monthlyEffective === 'locked') ? 'locked' : ($inMonthly ? 'active' : 'concluded');
                $monthlyEligibility = [
                    'is_eligible' => $inMonthly,
                    'status' => $monthlyStatus,
                ];
            } else {
                $monthlyEligibility = [
                    'is_eligible' => false,
                    'status' => 'concluded',
                ];
            }

            $ticketsData[] = [
                'id' => $ticket->id,
                'serial_number' => $ticket->serial_number,
                'source_type' => $ticket->source_type ?? 'course_purchase',
                'issued_at' => $issuedAt->toISOString(),
                'originating_order_number' => $ticket->order?->order_number ?? '',
                'eligibility' => [
                    'hourly' => $hourlyEligibility,
                    'daily' => $dailyEligibility,
                    'weekly' => $weeklyEligibility,
                    'monthly' => $monthlyEligibility,
                ],
            ];
        }

        return $this->successResponse([
            'total_tickets' => $tickets->count(),
            'server_time_utc' => $serverTimeUtc->toISOString(),
            'active_draws' => empty($activeDraws) ? (object) [] : $activeDraws,
            'tickets' => $ticketsData,
            'wallet' => [
                'available_cents' => $availableCents,
                'available_formatted' => sprintf('$%.2f', $availableCents / 100),
                'pending_cents' => $pendingCents,
                'pending_formatted' => sprintf('$%.2f', $pendingCents / 100),
                'lifetime_earned_cents' => $lifetimeEarnedCents,
                'lifetime_earned_formatted' => sprintf('$%.2f', $lifetimeEarnedCents / 100),
                'total_withdrawn_cents' => $totalWithdrawnCents,
                'total_withdrawn_formatted' => sprintf('$%.2f', $totalWithdrawnCents / 100),
                'minimum_payout_cents' => $minPayoutCents,
                'minimum_payout_formatted' => sprintf('$%.2f', $minPayoutCents / 100),
                'promotional_awards' => $promotionalAwards,
                'recent_payouts' => $recentPayouts,
            ],
        ]);
    }
}

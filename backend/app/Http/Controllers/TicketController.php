<?php

namespace App\Http\Controllers;

use App\Jobs\GenerateTicketsJob;
use App\Models\Draw;
use App\Models\Order;
use App\Models\Ticket;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class TicketController extends ApiController
{
    /**
     * Get the authenticated learner's promotional tickets and dynamic draw eligibility.
     * Adheres to contracts/tickets.contract.md.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$user) {
            return $this->failResponse('ERR_UNAUTHORIZED', 'Unauthenticated', [], 401);
        }

        // 1. Check for pending ticket orders and trigger async re-dispatch with throttle guard
        $pendingOrders = Order::where('user_id', $user->id)
            ->where('status', 'completed')
            ->where('tickets_status', 'pending')
            ->get();

        foreach ($pendingOrders as $order) {
            $lockKey = "ticket_dispatch_lock_{$order->id}";
            if (Cache::add($lockKey, true, now()->addMinutes(2))) {
                GenerateTicketsJob::dispatch($order->id);
            }
        }

        $serverTimeUtc = Carbon::now('UTC');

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

        $ticketsData = [];
        foreach ($tickets as $ticket) {
            $issuedAt = Carbon::parse($ticket->issued_at)->setTimezone('UTC');

            // Evaluate Hourly eligibility: half-open interval starts_at <= issued_at < ends_at
            if ($hourlyDraw) {
                $inHourly = $issuedAt->gte($hourlyDraw->starts_at) && $issuedAt->lt($hourlyDraw->ends_at);
                $hourlyEffective = $hourlyDraw->computeEffectiveStatus();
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
                $dailyEffective = $dailyDraw->computeEffectiveStatus();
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
                $weeklyEffective = $weeklyDraw->computeEffectiveStatus();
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
                $monthlyEffective = $monthlyDraw->computeEffectiveStatus();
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
        ]);
    }
}

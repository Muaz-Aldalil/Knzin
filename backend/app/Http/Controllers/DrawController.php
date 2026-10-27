<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Resources\DrawResource;
use App\Http\Resources\DrawWinnerResource;
use App\Models\Draw;
use App\Models\DrawWinner;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;

class DrawController extends ApiController
{
    /**
     * Get all active and rolling-window promotional draws with authoritative server UTC time.
     * Adheres to contracts/draws-active.json.
     */
    public function active(Request $request): JsonResponse
    {
        $serverTimeUtc = Carbon::now('UTC');

        $draws = Draw::with(['prize', 'winner'])
            ->published()
            ->rollingWindow()
            ->orderBy('ends_at', 'asc')
            ->get();

        return $this->successResponse([
            'server_time_utc' => $serverTimeUtc->toIso8601String(),
            'draws' => DrawResource::collection($draws),
        ]);
    }

    /**
     * Synchronize imminent draw alerts (<= 3 hours) and expired automated electronic draws (<= 0s).
     * Ensures 3-hour notifications (In-App Notification Box + Gmail) and automated electronic draw
     * execution + rollover happen reliably even when no external cron worker is running.
     */
    public function syncLifecycle(Request $request): JsonResponse
    {
        $executedAutomated = false;
        $evaluatedAlerts = false;

        $hasDueAutomated = Draw::query()
            ->where('is_published', true)
            ->where('status', '!=', 'completed')
            ->whereNull('seed_revealed_at')
            ->where('execution_type', 'automated_electronic')
            ->where('ends_at', '<=', now())
            ->exists();

        if ($hasDueAutomated && Cache::add('knzin_sync_automated_draws_lock', 1, 10)) {
            try {
                Artisan::call('draws:execute-automated');
                $executedAutomated = true;
            } finally {
                Cache::forget('knzin_sync_automated_draws_lock');
            }
        }

        $hasImminentDraw = Draw::query()
            ->where('is_published', true)
            ->whereIn('status', ['upcoming', 'active'])
            ->whereBetween('ends_at', [now(), now()->addHours(3)])
            ->exists();

        if ($hasImminentDraw && Cache::add('knzin_sync_draw_alerts_lock', 1, 15)) {
            try {
                Artisan::call('notifications:evaluate-draw-alerts');
                $evaluatedAlerts = true;
            } finally {
                Cache::forget('knzin_sync_draw_alerts_lock');
            }
        }

        return $this->successResponse([
            'executed_automated_draws' => $executedAutomated,
            'evaluated_draw_alerts' => $evaluatedAlerts,
            'server_time_utc' => Carbon::now('UTC')->toIso8601String(),
        ]);
    }

    /**
     * Get concluded draws history with public verified winner records.
     * Adheres to contracts/draws-concluded.json.
     */
    public function concluded(Request $request): JsonResponse
    {
        $draws = Draw::with(['prize', 'winner.ticket.user'])
            ->published()
            ->concluded()
            ->whereHas('winner')
            ->orderByDesc(
                DrawWinner::select('drawn_at')
                    ->whereColumn('draw_winners.draw_id', 'draws.id')
                    ->limit(1)
            )
            ->orderBy('ends_at', 'desc')
            ->limit(10)
            ->get();

        return $this->successResponse([
            'draws' => DrawWinnerResource::collection($draws),
        ]);
    }

    /**
     * Return public live Moving-Belt state so normal users on /draws can watch the Admin's
     * live draw spin (Hourly, Daily, Weekly, Monthly), ticket typing, and 3D Winner Card popup in real time,
     * as well as any imminent draw entering its final 60-second countdown window.
     */
    public function liveBeltState(Request $request): JsonResponse
    {
        $now = Carbon::now('UTC');
        $state = Cache::get('knzin_live_belt_spin');

        $imminentDraw = Draw::with(['prize', 'winner.ticket.user'])
            ->where('is_published', true)
            ->whereIn('status', ['upcoming', 'active'])
            ->whereBetween('ends_at', [$now, $now->copy()->addSeconds(60)])
            ->orderBy('ends_at', 'asc')
            ->first();

        $imminentPayload = null;
        if ($imminentDraw) {
            $remainingSeconds = max(1, (int) ceil($now->diffInSeconds($imminentDraw->ends_at, false)));
            $cycleKey = $imminentDraw->ends_at?->timestamp ?? 'active';
            $defaultUsd = \App\Services\Admin\DrawLifecycleService::defaultValuationUsdForTier((string) $imminentDraw->tier);
            $effectiveUsd = ($imminentDraw->prize && (float) $imminentDraw->prize->valuation_usd > 0)
                ? (float) $imminentDraw->prize->valuation_usd
                : $defaultUsd;

            $imminentPayload = [
                'draw_id' => (string) $imminentDraw->id,
                'tier' => (string) $imminentDraw->tier,
                'title_ar' => (string) $imminentDraw->title_ar,
                'title_en' => (string) $imminentDraw->title_en,
                'prize_title_ar' => (string) ($imminentDraw->prize?->title_ar ?: $imminentDraw->title_ar),
                'prize_title_en' => (string) ($imminentDraw->prize?->title_en ?: $imminentDraw->title_en),
                'valuation_usd' => $effectiveUsd,
                'ends_at' => $imminentDraw->ends_at?->toIso8601String(),
                'remaining_seconds' => $remainingSeconds,
            ];

            if (Cache::add("knzin_imminent_60s_eval:{$imminentDraw->id}:{$cycleKey}", 1, 90)) {
                try {
                    Artisan::call('notifications:evaluate-draw-alerts');
                } catch (\Throwable) {
                    // Best-effort imminent notification evaluation
                }
            }

            if (!$state || ($state['status'] ?? 'idle') === 'idle') {
                $pool = app(\App\Services\Admin\DrawLifecycleService::class)->buildBeltPool(
                    draw: $imminentDraw,
                    totalSlots: 84,
                    landingIndex: 64
                );
                $tickets = $pool['belt_tickets'] ?? $pool['tickets'] ?? [];
                $winnerMeta = $pool['winner'] ?? [];
                $spinSeconds = max(8, min(30, $remainingSeconds));

                $state = [
                    'status' => 'spinning',
                    'spin_id' => "imminent-{$imminentDraw->id}-{$cycleKey}",
                    'draw_id' => (string) $imminentDraw->id,
                    'tier' => (string) $imminentDraw->tier,
                    'winning_ticket_serial' => (string) ($winnerMeta['winning_ticket_serial'] ?? '#KNZ-26-7K4M-9P2X'),
                    'winner_masked_name' => (string) ($winnerMeta['masked_name'] ?? 'أحمد م***'),
                    'winner_governorate' => (string) ($winnerMeta['governorate'] ?? 'SD'),
                    'prize_title_ar' => $imminentPayload['prize_title_ar'],
                    'prize_title_en' => $imminentPayload['prize_title_en'],
                    'valuation_usd' => $effectiveUsd,
                    'prize_valuation_usd' => $effectiveUsd,
                    'belt_spin_seconds' => $spinSeconds,
                    'landing_index' => 64,
                    'tickets' => $tickets,
                    'belt_tickets' => $tickets,
                    'winner' => array_merge($winnerMeta, [
                        'belt_spin_seconds' => $spinSeconds,
                        'prize_valuation_usd' => $effectiveUsd,
                        'prize_title_ar' => $imminentPayload['prize_title_ar'],
                        'prize_title_en' => $imminentPayload['prize_title_en'],
                    ]),
                    'started_at' => $now->toIso8601String(),
                ];
            }
        }

        return $this->successResponse([
            'server_time_utc' => $now->toIso8601String(),
            'imminent_draw' => $imminentPayload,
            'live_spin' => $state ?: [
                'status' => 'idle',
                'spin_id' => null,
            ],
        ]);
    }
}

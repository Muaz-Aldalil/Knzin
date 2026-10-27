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
     * live draw spin (Hourly, Daily, Weekly, Monthly), ticket typing, and 3D Winner Card popup in real time.
     */
    public function liveBeltState(Request $request): JsonResponse
    {
        $state = Cache::get('knzin_live_belt_spin');

        return $this->successResponse([
            'server_time_utc' => Carbon::now('UTC')->toIso8601String(),
            'live_spin' => $state ?: [
                'status' => 'idle',
                'spin_id' => null,
            ],
        ]);
    }
}

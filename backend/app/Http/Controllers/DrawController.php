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
    public const CACHE_KEY_ACTIVE = 'knzin_draws_active_v1';
    public const CACHE_KEY_CONCLUDED = 'knzin_draws_concluded_v1';
    public const CACHE_KEY_IMMINENT_60S = 'knzin_draws_imminent_60s_v1';

    /**
     * Flush all short-TTL public draw caches immediately whenever any draw, prize, or winner mutates.
     */
    public static function flushPublicDrawCaches(): void
    {
        Cache::forget(self::CACHE_KEY_ACTIVE);
        Cache::forget(self::CACHE_KEY_CONCLUDED);
        Cache::forget(self::CACHE_KEY_IMMINENT_60S);
        Cache::forget('active_promotional_draws');
        \App\Services\LandingCmsService::triggerFrontendRevalidation(['draws']);
    }

    /**
     * Alias for flushPublicDrawCaches() used across draw lifecycle services.
     */
    public static function flushDrawsCache(): void
    {
        self::flushPublicDrawCaches();
    }

    /**
     * Alias for active() to support index() callers.
     */
    public function index(Request $request): JsonResponse
    {
        return $this->active($request);
    }

    /**
     * Alias for concluded() to support winners() callers.
     */
    public function winners(Request $request): JsonResponse
    {
        return $this->concluded($request);
    }

    /**
     * Get all active and rolling-window promotional draws with authoritative server UTC time.
     * Adheres to contracts/draws-active.json.
     */
    public function active(Request $request): JsonResponse
    {
        $serverTimeUtc = Carbon::now('UTC');

        $resolveActiveDraws = static function () use ($request): array {
            $draws = Draw::with(['prize', 'winner'])
                ->published()
                ->rollingWindow()
                ->orderBy('ends_at', 'asc')
                ->get();

            return DrawResource::collection($draws)->resolve($request);
        };

        $resolvedDraws = app()->environment('testing')
            ? $resolveActiveDraws()
            : Cache::flexible(self::CACHE_KEY_ACTIVE, [30, 90], $resolveActiveDraws);

        return $this->successResponse(
            [
                'server_time_utc' => $serverTimeUtc->toIso8601String(),
                'draws' => $resolvedDraws,
            ],
            200,
            ['Cache-Control' => 'public, max-age=3, stale-while-revalidate=10']
        );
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
            ->where(function ($q) {
                $q->where('execution_type', 'automated_electronic')
                  ->orWhereHas('winner');
            })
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
            ->whereNull('seed_revealed_at')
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
        $resolveConcludedDraws = static function () use ($request): array {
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

            return DrawWinnerResource::collection($draws)->resolve($request);
        };

        $resolvedDraws = app()->environment('testing')
            ? $resolveConcludedDraws()
            : Cache::flexible(self::CACHE_KEY_CONCLUDED, [30, 90], $resolveConcludedDraws);

        return $this->successResponse(
            [
                'draws' => $resolvedDraws,
            ],
            200,
            ['Cache-Control' => 'public, max-age=15, stale-while-revalidate=30']
        );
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

        // Auto-settle any stale 'spinning' broadcast whose spin duration has already elapsed
        if (is_array($state) && ($state['status'] ?? null) === 'spinning' && !empty($state['started_at'])) {
            try {
                $startedAt = Carbon::parse((string) $state['started_at'], 'UTC');
                $spinSeconds = max(3, min(120, (int) ($state['belt_spin_seconds'] ?? 12)));
                if ($startedAt->copy()->addSeconds($spinSeconds + 20)->lessThanOrEqualTo($now)) {
                    $state['status'] = 'settled';
                }
            } catch (\Throwable) {
                // Keep existing state if timestamp cannot be parsed
            }
        }

        $fetchImminentDraw = static function () use ($now): array {
            $found = Draw::with(['prize', 'winner.ticket.user'])
                ->where('is_published', true)
                ->whereIn('status', ['upcoming', 'active'])
                ->whereNull('seed_revealed_at')
                ->whereBetween('ends_at', [$now, $now->copy()->addSeconds(60)])
                ->orderBy('ends_at', 'asc')
                ->first();

            // Wrap nullable result in an array sentinel because Cache::remember() treats bare null as a cache miss.
            return ['draw' => $found];
        };

        $cachedImminent = app()->environment('testing')
            ? $fetchImminentDraw()
            : Cache::remember(self::CACHE_KEY_IMMINENT_60S, 3, $fetchImminentDraw);
        $imminentDraw = is_array($cachedImminent)
            ? ($cachedImminent['draw'] ?? null)
            : ($cachedImminent instanceof Draw ? $cachedImminent : null);
        if (
            $imminentDraw &&
            (
                $imminentDraw->seed_revealed_at !== null ||
                $imminentDraw->status === 'completed' ||
                ($imminentDraw->ends_at && $imminentDraw->ends_at->lessThanOrEqualTo($now))
            )
        ) {
            $imminentDraw = null;
        }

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

            $alreadySettledForThisDraw = is_array($state)
                && ($state['status'] ?? null) === 'settled'
                && ($state['draw_id'] ?? null) === (string) $imminentDraw->id;

            if (!$alreadySettledForThisDraw && (!$state || in_array($state['status'] ?? 'idle', ['idle', 'settled'], true))) {
                // Cache the primed imminent belt pool per draw cycle so repeated polls never pick a different random ticket
                $imminentPoolCacheKey = "knzin_imminent_belt_pool:{$imminentDraw->id}:{$cycleKey}";
                $pool = Cache::remember($imminentPoolCacheKey, 90, static function () use ($imminentDraw): array {
                    return app(\App\Services\Admin\DrawLifecycleService::class)->buildBeltPool(
                        draw: $imminentDraw,
                        totalSlots: 84,
                        landingIndex: 64
                    );
                });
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

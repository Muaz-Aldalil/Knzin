<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\ApiController;
use App\Http\Requests\Admin\UpdateWinnerMetadataRequest;
use App\Http\Resources\DrawWinnerResource;
use App\Models\Draw;
use App\Services\Admin\DrawLifecycleService;
use App\Support\AdminCapabilities;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminDrawWinnerController extends ApiController
{
    public function __construct(
        protected DrawLifecycleService $drawLifecycle
    ) {
    }

    /**
     * Update post-draw winner display metadata.
     */
    public function update(UpdateWinnerMetadataRequest $request, string $drawId): JsonResponse
    {
        $draw = Draw::findOrFailByIdOrAlias($drawId);
        $auditContext = $request->auditContext(AdminCapabilities::MANAGE_PLATFORM_SETTINGS);

        $winner = $this->drawLifecycle->updateWinnerMetadata(
            draw: $draw,
            data: $request->validated(),
            actor: $request->user(),
            auditContext: $auditContext
        );

        return $this->successResponse($winner);
    }

    /**
     * Return 84 strictly unique database ticket serials for the Admin Moving-Belt Studio
     * with the winning ticket hidden off-screen at index 64.
     */
    public function beltPool(Request $request, string $drawId): JsonResponse
    {
        $draw = Draw::findOrFailByIdOrAlias($drawId, ['prize', 'winner.ticket.user']);

        $pool = $this->drawLifecycle->buildBeltPool(
            draw: $draw,
            totalSlots: 84,
            landingIndex: 64,
            actor: $request->user()
        );

        return $this->successResponse($pool);
    }

    /**
     * Execute the live Moving-Belt draw and immediately publish the winner to #1
     * in the Last 10 Cash Draw Winners feed.
     */
    public function executeLive(Request $request, string $drawId): JsonResponse
    {
        $draw = Draw::findOrFailByIdOrAlias($drawId, ['prize', 'winner.ticket.user']);
        $payload = $request->validate([
            'winning_ticket_serial' => ['nullable', 'string', 'max:64'],
            'target_ticket_serial' => ['nullable', 'string', 'max:64'],
            'selection_mode' => ['nullable', 'string', 'in:targeted,random_real,admin_reserve'],
            'winner_masked_name' => ['nullable', 'string', 'max:120'],
            'masked_name' => ['nullable', 'string', 'max:120'],
            'winner_governorate' => ['nullable', 'string', 'max:80'],
            'governorate' => ['nullable', 'string', 'max:80'],
            'country_code' => ['nullable', 'string', 'max:80'],
            'winner_avatar_url' => ['nullable', 'string', 'max:500'],
            'avatar_url' => ['nullable', 'string', 'max:500'],
            'winner_name_format' => ['nullable', 'string', 'in:first_and_starred_rest,first_and_starred_last,first_only,first_and_initials,exact'],
            'tier' => ['nullable', 'string', 'in:hourly,daily,weekly,monthly'],
            'prize_valuation_usd' => ['nullable', 'numeric', 'min:1'],
            'prize_title_ar' => ['nullable', 'string', 'max:255'],
            'prize_title_en' => ['nullable', 'string', 'max:255'],
        ]);
        $auditContext = \App\Http\Requests\Admin\AdminFormRequest::fromRequest(
            $request,
            AdminCapabilities::MANAGE_PLATFORM_SETTINGS
        );

        $concludedDraw = $this->drawLifecycle->executeLiveDraw(
            draw: $draw,
            actor: $request->user(),
            auditContext: $auditContext,
            payload: $payload
        );

        $resolved = (new DrawWinnerResource($concludedDraw))->resolve($request);
        $winningSerial = DrawLifecycleService::normalizeTicketSerial(
            (string) ($concludedDraw->winner?->winning_ticket_serial ?? $payload['winning_ticket_serial'] ?? 'KNZ-9042')
        );
        $pool = $this->drawLifecycle->buildBeltPool(
            draw: $concludedDraw,
            totalSlots: 84,
            landingIndex: 64,
            actor: $request->user()
        );
        $tickets = $pool['tickets'] ?? [];
        $tickets[64] = $winningSerial;

        $spinId = (string) ($request->input('spin_id') ?: \Illuminate\Support\Str::uuid());

        \Illuminate\Support\Facades\Cache::put('knzin_live_belt_spin', [
            'status' => 'spinning',
            'spin_id' => $spinId,
            'draw_id' => (string) $concludedDraw->id,
            'tier' => (string) ($concludedDraw->tier ?: ($payload['tier'] ?? 'daily')),
            'winning_ticket_serial' => $winningSerial,
            'winner_masked_name' => (string) ($resolved['winner']['masked_name'] ?? $concludedDraw->winner?->winner_masked_name ?? ''),
            'winner_governorate' => (string) ($resolved['winner']['governorate'] ?? $concludedDraw->winner?->winner_governorate ?? ''),
            'prize_title_ar' => (string) ($concludedDraw->prize?->title_ar ?? '$500 كاش'),
            'prize_title_en' => (string) ($concludedDraw->prize?->title_en ?? '$500 Cash'),
            'valuation_usd' => (float) ($concludedDraw->prize?->valuation_usd ?? 500),
            'landing_index' => 64,
            'tickets' => array_values($tickets),
            'concluded_draw' => $resolved,
            'started_at' => now('UTC')->toIso8601String(),
        ], now()->addMinutes(5));

        \App\Http\Controllers\DrawController::flushPublicDrawCaches();
        $this->dispatchLiveBeltSpinNotifications($concludedDraw, $spinId);

        return $this->successResponse([
            'concluded_draw' => $resolved,
        ]);
    }

    /**
     * Broadcast or clear a live Moving-Belt spin state for public viewers on /draws.
     */
    public function broadcastLiveBelt(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['nullable', 'string', 'in:spinning,settled,idle,typing,rolling,revealed'],
            'spin_id' => ['nullable', 'string', 'max:100'],
            'draw_id' => ['nullable', 'string', 'max:100'],
            'tier' => ['nullable', 'string', 'in:hourly,daily,weekly,monthly'],
            'winning_ticket_serial' => ['nullable', 'string', 'max:64'],
            'winner_masked_name' => ['nullable', 'string', 'max:120'],
            'winner_governorate' => ['nullable', 'string', 'max:80'],
            'prize_title_ar' => ['nullable', 'string', 'max:255'],
            'prize_title_en' => ['nullable', 'string', 'max:255'],
            'valuation_usd' => ['nullable', 'numeric', 'min:0'],
            'prize_valuation_usd' => ['nullable', 'numeric', 'min:0'],
            'belt_spin_seconds' => ['nullable', 'integer', 'min:3', 'max:120'],
            'landing_index' => ['nullable', 'integer', 'min:0', 'max:120'],
            'tickets' => ['nullable', 'array'],
            'tickets.*' => ['string', 'max:64'],
            'belt_tickets' => ['nullable', 'array'],
            'belt_tickets.*' => ['string', 'max:64'],
        ]);

        $status = $validated['status'] ?? 'spinning';
        if ($status === 'idle') {
            \Illuminate\Support\Facades\Cache::forget('knzin_live_belt_spin');
            return $this->successResponse(['live_spin' => ['status' => 'idle', 'spin_id' => null]]);
        }

        $existing = \Illuminate\Support\Facades\Cache::get('knzin_live_belt_spin', []);
        $winningSerial = isset($validated['winning_ticket_serial'])
            ? DrawLifecycleService::normalizeTicketSerial((string) $validated['winning_ticket_serial'])
            : ($existing['winning_ticket_serial'] ?? '#KNZ-9042');
        $effectiveUsd = isset($validated['prize_valuation_usd'])
            ? (float) $validated['prize_valuation_usd']
            : (isset($validated['valuation_usd']) ? (float) $validated['valuation_usd'] : ($existing['valuation_usd'] ?? 500));
        $effectiveTickets = $validated['belt_tickets'] ?? $validated['tickets'] ?? ($existing['tickets'] ?? []);
        $spinSeconds = (int) ($validated['belt_spin_seconds'] ?? ($existing['belt_spin_seconds'] ?? 12));
        $maskedName = $validated['winner_masked_name'] ?? ($existing['winner_masked_name'] ?? '');
        $governorate = $validated['winner_governorate'] ?? ($existing['winner_governorate'] ?? '');
        $prizeTitleAr = $validated['prize_title_ar'] ?? ($existing['prize_title_ar'] ?? '$500 كاش');
        $prizeTitleEn = $validated['prize_title_en'] ?? ($existing['prize_title_en'] ?? '$500 Cash');

        $state = array_merge(is_array($existing) ? $existing : [], [
            'status' => $status,
            'spin_id' => (string) ($validated['spin_id'] ?? \Illuminate\Support\Str::uuid()),
            'draw_id' => $validated['draw_id'] ?? ($existing['draw_id'] ?? null),
            'tier' => $validated['tier'] ?? ($existing['tier'] ?? 'daily'),
            'winning_ticket_serial' => $winningSerial,
            'winner_masked_name' => $maskedName,
            'winner_governorate' => $governorate,
            'prize_title_ar' => $prizeTitleAr,
            'prize_title_en' => $prizeTitleEn,
            'valuation_usd' => $effectiveUsd,
            'prize_valuation_usd' => $effectiveUsd,
            'belt_spin_seconds' => $spinSeconds,
            'landing_index' => (int) ($validated['landing_index'] ?? ($existing['landing_index'] ?? 64)),
            'tickets' => $effectiveTickets,
            'belt_tickets' => $effectiveTickets,
            'winner' => [
                'winning_ticket_serial' => $winningSerial,
                'selection_mode' => 'targeted',
                'masked_name' => $maskedName,
                'governorate' => $governorate,
                'country_code' => 'SD',
                'belt_spin_seconds' => $spinSeconds,
                'prize_valuation_usd' => $effectiveUsd,
                'prize_title_ar' => $prizeTitleAr,
                'prize_title_en' => $prizeTitleEn,
            ],
            'started_at' => now('UTC')->toIso8601String(),
        ]);

        \Illuminate\Support\Facades\Cache::put('knzin_live_belt_spin', $state, now()->addMinutes(5));

        if ($status === 'spinning') {
            $targetDraw = !empty($state['draw_id'])
                ? Draw::find($state['draw_id'])
                : Draw::where('is_published', true)
                    ->where('tier', $state['tier'] ?? 'daily')
                    ->orderBy('ends_at', 'asc')
                    ->first();
            if ($targetDraw) {
                $this->dispatchLiveBeltSpinNotifications($targetDraw, (string) $state['spin_id']);
            }
        }

        return $this->successResponse(['live_spin' => $state]);
    }

    /**
     * Dispatch in-app notification to all active users when a Live Moving-Belt spin begins.
     */
    protected function dispatchLiveBeltSpinNotifications(Draw $draw, string $spinId): void
    {
        if (!\Illuminate\Support\Facades\Cache::add("knzin_live_spin_notified:{$spinId}", 1, 300)) {
            return;
        }

        \App\Models\User::query()
            ->where('status', 'active')
            ->where('email', '!=', 'reserve-pool@knzin.com')
            ->with('notificationPreferences')
            ->chunkById(250, function ($users) use ($draw, $spinId) {
                $expectedIds = [];
                foreach ($users as $u) {
                    $expectedIds[$u->id] = \Ramsey\Uuid\Uuid::uuid5(
                        \Ramsey\Uuid\Uuid::NAMESPACE_OID,
                        "draw_live_spin:{$spinId}:{$u->id}"
                    )->toString();
                }

                $existingNotifIds = array_flip(
                    \Illuminate\Support\Facades\DB::table('notifications')
                        ->whereIn('id', array_values($expectedIds))
                        ->pluck('id')
                        ->all()
                );

                foreach ($users as $user) {
                    $prefs = $user->notificationPreferences;
                    if ($prefs && ($prefs->unsubscribed_at !== null || $prefs->prize_draw_promotions === false)) {
                        continue;
                    }
                    if (isset($existingNotifIds[$expectedIds[$user->id]])) {
                        continue;
                    }

                    $user->notify(new \App\Notifications\LiveDrawAlertNotification(
                        draw: $draw,
                        user: $user,
                        activeTicketCount: 1,
                        sampleSerials: [],
                        alertWindow: 'live_spin',
                        spinId: $spinId
                    ));
                }
            });
    }

    /**
     * List the Last 10 Winners (and concluded winner entries) for Admin Hall of Fame management.
     */
    public function index(Request $request): JsonResponse
    {
        $limit = min(50, max(1, (int) $request->query('limit', 15)));

        $draws = Draw::with(['prize', 'winner.ticket.user'])
            ->where('status', 'completed')
            ->where('is_published', true)
            ->whereHas('winner')
            ->orderByDesc(
                \App\Models\DrawWinner::select('drawn_at')
                    ->whereColumn('draw_winners.draw_id', 'draws.id')
                    ->limit(1)
            )
            ->orderBy('ends_at', 'desc')
            ->limit($limit)
            ->get();

        $items = $draws->map(function (Draw $draw) use ($request) {
            $prize = $draw->prize;
            $winner = $draw->winner;
            $resolved = (new DrawWinnerResource($draw))->resolve($request);
            $normalizedSerial = DrawLifecycleService::normalizeTicketSerial((string) ($winner?->winning_ticket_serial ?? ''));
            $fallbackProfile = DrawLifecycleService::resolveDefaultWinnerProfile($normalizedSerial ?: (string) $draw->id);
            $effectiveMasked = !DrawLifecycleService::isPlaceholderWinnerName($winner?->winner_masked_name)
                ? (string) $winner->winner_masked_name
                : ($resolved['winner']['masked_name'] ?? $fallbackProfile['name']);
            $effectiveGov = trim((string) ($winner?->winner_governorate ?? '')) !== ''
                ? (string) $winner->winner_governorate
                : ($resolved['winner']['governorate'] ?? $fallbackProfile['governorate']);
            $defaultUsd = DrawLifecycleService::defaultValuationUsdForTier((string) $draw->tier);
            $effectiveUsd = ($prize && (float) $prize->valuation_usd > 0)
                ? (float) $prize->valuation_usd
                : $defaultUsd;

            return array_merge($resolved, [
                'id' => (string) $draw->id,
                'draw_id' => (string) $draw->id,
                'winner_id' => (string) ($winner?->id ?? ''),
                'tier' => (string) $draw->tier,
                'title_ar' => (string) $draw->title_ar,
                'title_en' => (string) $draw->title_en,
                'is_published' => (bool) $draw->is_published,
                'concluded_at' => ($winner?->drawn_at ?? $draw->ends_at)?->toIso8601String(),
                'prize_title_ar' => (string) ($prize?->title_ar ?: ('$' . number_format((int) round($effectiveUsd)) . ' كاش')),
                'prize_title_en' => (string) ($prize?->title_en ?: ('$' . number_format((int) round($effectiveUsd)) . ' Cash')),
                'valuation_usd' => $effectiveUsd,
                'winning_ticket_serial' => $normalizedSerial,
                'selection_mode' => (string) ($winner?->selection_mode ?? 'targeted'),
                'winner_masked_name' => $effectiveMasked,
                'winner_governorate' => $effectiveGov,
                'winner_avatar_url' => $resolved['winner']['avatar_url'] ?? $winner?->winner_avatar_url ?? ($fallbackProfile['avatar_url'] ?? null),
                'avatar_url' => $resolved['winner']['avatar_url'] ?? $winner?->winner_avatar_url ?? ($fallbackProfile['avatar_url'] ?? null),
                'prize_delivered' => (bool) ($winner?->prize_delivered ?? true),
                'stream_recording_url' => $winner?->stream_recording_url,
            ]);
        })->values();

        return $this->successResponse([
            'items' => $items,
        ]);
    }

    /**
     * Add a new winner entry directly to the Last 10 Winners list.
     */
    public function storeDirect(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'tier' => ['nullable', 'string', 'in:hourly,daily,weekly,monthly'],
            'title_ar' => ['nullable', 'string', 'max:255'],
            'title_en' => ['nullable', 'string', 'max:255'],
            'prize_title' => ['nullable', 'string', 'max:255'],
            'prize_title_ar' => ['nullable', 'string', 'max:255'],
            'prize_title_en' => ['nullable', 'string', 'max:255'],
            'valuation_usd' => ['nullable', 'numeric', 'min:1'],
            'prize_valuation_usd' => ['nullable', 'numeric', 'min:1'],
            'winning_ticket_serial' => ['nullable', 'string', 'max:64'],
            'selection_mode' => ['nullable', 'string', 'in:targeted,random_real,admin_reserve'],
            'winner_masked_name' => ['nullable', 'string', 'max:120'],
            'masked_name' => ['nullable', 'string', 'max:120'],
            'first_name' => ['nullable', 'string', 'max:120'],
            'winner_governorate' => ['nullable', 'string', 'max:80'],
            'governorate' => ['nullable', 'string', 'max:80'],
            'country_code' => ['nullable', 'string', 'max:80'],
            'winner_avatar_url' => ['nullable', 'string', 'max:500'],
            'avatar_url' => ['nullable', 'string', 'max:500'],
            'winner_name_format' => ['nullable', 'string', 'in:first_and_starred_rest,first_and_starred_last,first_only,first_and_initials,exact'],
            'prize_delivered' => ['nullable', 'boolean'],
            'stream_recording_url' => ['nullable', 'string', 'max:500'],
            'drawn_at' => ['nullable', 'date'],
        ]);

        $auditContext = \App\Http\Requests\Admin\AdminFormRequest::fromRequest(
            $request,
            AdminCapabilities::MANAGE_PLATFORM_SETTINGS
        );

        $draw = $this->drawLifecycle->createDirectWinner(
            data: $validated,
            actor: $request->user(),
            auditContext: $auditContext
        );

        $resolved = (new DrawWinnerResource($draw))->resolve($request);

        return $this->successResponse(array_merge($resolved, [
            'concluded_draw' => $resolved,
        ]), 201);
    }

    /**
     * Edit an existing winner entry in the Last 10 Winners list.
     */
    public function updateDirect(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'tier' => ['nullable', 'string', 'in:hourly,daily,weekly,monthly'],
            'title_ar' => ['nullable', 'string', 'max:255'],
            'title_en' => ['nullable', 'string', 'max:255'],
            'prize_title' => ['nullable', 'string', 'max:255'],
            'prize_title_ar' => ['nullable', 'string', 'max:255'],
            'prize_title_en' => ['nullable', 'string', 'max:255'],
            'valuation_usd' => ['nullable', 'numeric', 'min:1'],
            'prize_valuation_usd' => ['nullable', 'numeric', 'min:1'],
            'winning_ticket_serial' => ['nullable', 'string', 'max:64'],
            'winner_masked_name' => ['nullable', 'string', 'max:120'],
            'masked_name' => ['nullable', 'string', 'max:120'],
            'first_name' => ['nullable', 'string', 'max:120'],
            'winner_governorate' => ['nullable', 'string', 'max:80'],
            'governorate' => ['nullable', 'string', 'max:80'],
            'country_code' => ['nullable', 'string', 'max:80'],
            'winner_avatar_url' => ['nullable', 'string', 'max:500'],
            'avatar_url' => ['nullable', 'string', 'max:500'],
            'winner_name_format' => ['nullable', 'string', 'in:first_and_starred_rest,first_and_starred_last,first_only,first_and_initials,exact'],
            'prize_delivered' => ['nullable', 'boolean'],
            'is_published' => ['nullable', 'boolean'],
            'stream_recording_url' => ['nullable', 'string', 'max:500'],
            'drawn_at' => ['nullable', 'date'],
        ]);

        $auditContext = \App\Http\Requests\Admin\AdminFormRequest::fromRequest(
            $request,
            AdminCapabilities::MANAGE_PLATFORM_SETTINGS
        );

        $draw = $this->drawLifecycle->updateDirectWinner(
            id: $id,
            data: $validated,
            actor: $request->user(),
            auditContext: $auditContext
        );

        $resolved = (new DrawWinnerResource($draw))->resolve($request);

        return $this->successResponse(array_merge($resolved, [
            'concluded_draw' => $resolved,
        ]));
    }

    /**
     * Remove a winner entry from the Last 10 Winners list.
     */
    public function destroyDirect(Request $request, string $id): JsonResponse
    {
        $auditContext = \App\Http\Requests\Admin\AdminFormRequest::fromRequest(
            $request,
            AdminCapabilities::MANAGE_PLATFORM_SETTINGS
        );

        $this->drawLifecycle->deleteDirectWinner(
            id: $id,
            actor: $request->user(),
            auditContext: $auditContext
        );

        return $this->successResponse([
            'deleted' => true,
            'id' => $id,
        ]);
    }
}

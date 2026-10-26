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

        return $this->successResponse([
            'concluded_draw' => (new DrawWinnerResource($concludedDraw))->resolve($request),
        ]);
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

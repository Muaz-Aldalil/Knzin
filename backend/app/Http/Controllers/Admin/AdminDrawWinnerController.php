<?php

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
        $auditContext = method_exists($request, 'auditContext')
            ? $request->auditContext(AdminCapabilities::MANAGE_PLATFORM_SETTINGS)
            : null;

        $concludedDraw = $this->drawLifecycle->executeLiveDraw(
            draw: $draw,
            actor: $request->user(),
            auditContext: $auditContext
        );

        return $this->successResponse([
            'concluded_draw' => (new DrawWinnerResource($concludedDraw))->resolve($request),
        ]);
    }
}

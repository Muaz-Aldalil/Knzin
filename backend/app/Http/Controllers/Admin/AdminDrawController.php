<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\ApiController;
use App\Http\Requests\Admin\StoreDrawRequest;
use App\Http\Requests\Admin\UpdateDrawRequest;
use App\Http\Resources\Admin\AdminDrawResource;
use App\Models\Draw;
use App\Services\Admin\DrawLifecycleService;
use App\Support\AdminCapabilities;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminDrawController extends ApiController
{
    public function __construct(
        protected DrawLifecycleService $drawLifecycle
    ) {
    }

    /**
     * List all draws including private drafts with cursor pagination.
     */
    public function index(Request $request): JsonResponse
    {
        $perPage = min(100, max(1, (int) $request->query('per_page', 50)));
        $cursor = $request->query('cursor');
        $published = $request->query('published');
        $status = $request->query('status');

        $query = Draw::with(['prizes', 'winner'])
            ->orderByRaw("CASE WHEN is_published = 1 AND status != 'completed' THEN 0 WHEN status != 'completed' THEN 1 ELSE 2 END ASC")
            ->orderBy('created_at', 'desc')
            ->orderBy('id', 'desc');

        if ($published !== null) {
            $query->where('is_published', filter_var($published, FILTER_VALIDATE_BOOLEAN));
        }

        if ($status) {
            if ($status === 'active') {
                $query->where('is_published', true)->where('status', '!=', 'completed');
            } else {
                $query->where('status', $status);
            }
        }

        if ($cursor) {
            $query->where('id', '<', $cursor);
        }

        $draws = $query->limit($perPage + 1)->get();

        $hasNextPage = $draws->count() > $perPage;
        if ($hasNextPage) {
            $draws = $draws->slice(0, $perPage);
        }

        $nextCursor = $hasNextPage ? (string) $draws->last()?->id : null;

        return $this->successResponse([
            'items' => AdminDrawResource::collection($draws),
            'next_cursor' => $nextCursor,
        ]);
    }

    /**
     * Create a new draw in private draft state.
     */
    public function store(StoreDrawRequest $request): JsonResponse
    {
        $auditContext = $request->auditContext(AdminCapabilities::MANAGE_PLATFORM_SETTINGS);

        $draw = $this->drawLifecycle->createDraft(
            data: $request->validated(),
            actor: $request->user(),
            auditContext: $auditContext
        );

        return $this->successResponse(new AdminDrawResource($draw->load(['prizes', 'winner'])), 201);
    }

    /**
     * Get single draw details with prizes, winner, and seed commitment.
     */
    public function show(string $id): JsonResponse
    {
        $draw = Draw::findOrFailByIdOrAlias($id, ['prizes', 'winner']);

        return $this->successResponse(new AdminDrawResource($draw));
    }

    /**
     * Operational update of draw obeying D1-D9 boundaries.
     */
    public function update(UpdateDrawRequest $request, string $id): JsonResponse
    {
        $draw = Draw::findOrFailByIdOrAlias($id);
        $auditContext = $request->auditContext(AdminCapabilities::MANAGE_PLATFORM_SETTINGS);

        $updated = $this->drawLifecycle->update(
            draw: $draw,
            data: $request->validated(),
            actor: $request->user(),
            auditContext: $auditContext
        );

        return $this->successResponse(new AdminDrawResource($updated->load(['prizes', 'winner'])));
    }

    /**
     * Atomically publish draw with cryptographic seed commitment.
     */
    public function publish(Request $request, string $id): JsonResponse
    {
        $draw = Draw::findOrFailByIdOrAlias($id);
        $auditContext = \App\Http\Requests\Admin\AdminFormRequest::fromRequest(
            $request,
            AdminCapabilities::MANAGE_PLATFORM_SETTINGS
        );

        $published = $this->drawLifecycle->publish(
            draw: $draw,
            actor: $request->user(),
            auditContext: $auditContext
        );

        return $this->successResponse(new AdminDrawResource($published->load(['prizes', 'winner'])));
    }

    /**
     * Complete draw and reveal cryptographic seed for existing canonical winner.
     */
    public function complete(Request $request, string $id): JsonResponse
    {
        $draw = Draw::findOrFailByIdOrAlias($id);
        $auditContext = \App\Http\Requests\Admin\AdminFormRequest::fromRequest(
            $request,
            AdminCapabilities::MANAGE_PLATFORM_SETTINGS
        );

        $completed = $this->drawLifecycle->complete(
            draw: $draw,
            actor: $request->user(),
            auditContext: $auditContext
        );

        return $this->successResponse(new AdminDrawResource($completed->load(['prizes', 'winner'])));
    }

    /**
     * Enable or disable a draw from the active live countdown and public draws arena.
     */
    public function toggleActive(Request $request, string $id): JsonResponse
    {
        $draw = Draw::findOrFailByIdOrAlias($id);
        $auditContext = \App\Http\Requests\Admin\AdminFormRequest::fromRequest(
            $request,
            AdminCapabilities::MANAGE_PLATFORM_SETTINGS
        );

        $forceActive = $request->has('active')
            ? filter_var($request->input('active'), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE)
            : null;

        $toggled = $this->drawLifecycle->toggleActive(
            draw: $draw,
            forceActive: $forceActive,
            actor: $request->user(),
            auditContext: $auditContext
        );

        return $this->successResponse(new AdminDrawResource($toggled));
    }

    /**
     * Alternate / switch an active draw into the live countdown slot.
     */
    public function alternate(Request $request, string $id): JsonResponse
    {
        $draw = Draw::findOrFailByIdOrAlias($id);
        $auditContext = \App\Http\Requests\Admin\AdminFormRequest::fromRequest(
            $request,
            AdminCapabilities::MANAGE_PLATFORM_SETTINGS
        );

        $replaceDrawId = $request->input('replace_draw_id');

        $alternated = $this->drawLifecycle->alternateDraw(
            draw: $draw,
            replaceDrawId: is_string($replaceDrawId) && $replaceDrawId !== '' ? $replaceDrawId : null,
            actor: $request->user(),
            auditContext: $auditContext
        );

        return $this->successResponse(new AdminDrawResource($alternated));
    }

    /**
     * Delete/remove a draw record.
     */
    public function destroy(Request $request, string $id): JsonResponse
    {
        $draw = Draw::findOrFailByIdOrAlias($id);
        $auditContext = \App\Http\Requests\Admin\AdminFormRequest::fromRequest(
            $request,
            AdminCapabilities::MANAGE_PLATFORM_SETTINGS
        );

        $this->drawLifecycle->deleteDraw(
            draw: $draw,
            actor: $request->user(),
            auditContext: $auditContext
        );

        return $this->successResponse(['deleted' => true, 'id' => $draw->id]);
    }
}

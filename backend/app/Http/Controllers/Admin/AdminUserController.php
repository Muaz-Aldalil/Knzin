<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\ApiController;
use App\Http\Requests\Admin\AdminFormRequest;
use App\Http\Requests\Admin\ListUsersRequest;
use App\Http\Resources\Admin\AdminUserResource;
use App\Models\User;
use App\Services\Admin\AdminAuditWriter;
use App\Support\AdminCapabilities;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminUserController extends ApiController
{
    public function __construct(
        protected AdminAuditWriter $auditWriter
    ) {
    }

    /**
     * Search global user directory for administrative operations.
     */
    public function index(ListUsersRequest $request): JsonResponse
    {
        $perPage = min(25, max(1, (int) $request->query('per_page', 15)));
        $page = max(1, (int) $request->query('page', 1));
        $search = trim((string) $request->query('search', ''));

        $query = User::with(['adminCapabilities'])
            ->withCount(['orders', 'adminSecurityQuestions'])
            ->whereNotIn('email', ['admin@knzin.com', 'reserve-pool@knzin.com'])
            ->whereNotIn('learner_code', ['LRN-ADMPOOL', 'LRN-5QQD1G'])
            ->orderBy('created_at', 'desc');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('email', 'like', "%{$search}%")
                  ->orWhere('display_name', 'like', "%{$search}%")
                  ->orWhere('id', 'like', "{$search}%")
                  ->orWhere('learner_code', 'like', "%{$search}%");
            });
        }

        $paginator = $query->paginate($perPage, ['*'], 'page', $page);

        return $this->successResponse([
            'items' => AdminUserResource::collection($paginator->items()),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    /**
     * Grant or revoke Influencer course-exploration permission for a user.
     */
    public function toggleInfluencer(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'is_influencer' => ['nullable', 'boolean'],
            'custom_commission_rate_bps' => ['nullable', 'integer', 'min:0', 'max:10000'],
        ]);

        $auditContext = AdminFormRequest::fromRequest($request, AdminCapabilities::MANAGE_ADMIN_CAPABILITIES);

        $targetUser = DB::transaction(function () use ($id, $validated, $auditContext) {
            $lockedUser = User::where('id', $id)->lockForUpdate()->firstOrFail();

            $beforeState = [
                'is_influencer' => (bool) $lockedUser->is_influencer,
                'custom_commission_rate_bps' => $lockedUser->custom_commission_rate_bps,
            ];

            $newIsInfluencer = array_key_exists('is_influencer', $validated) && $validated['is_influencer'] !== null
                ? (bool) $validated['is_influencer']
                : !((bool) $lockedUser->is_influencer);

            $lockedUser->is_influencer = $newIsInfluencer;
            if (array_key_exists('custom_commission_rate_bps', $validated) && $validated['custom_commission_rate_bps'] !== null) {
                $lockedUser->custom_commission_rate_bps = (int) $validated['custom_commission_rate_bps'];
            } elseif ($newIsInfluencer && $lockedUser->custom_commission_rate_bps === null) {
                $lockedUser->custom_commission_rate_bps = 4000;
            }
            $lockedUser->save();

            $this->auditWriter->record(
                context: $auditContext,
                action: $newIsInfluencer ? 'grant_influencer_permission' : 'revoke_influencer_permission',
                targetType: 'user',
                targetId: (string) $lockedUser->id,
                beforeState: $beforeState,
                afterState: [
                    'is_influencer' => (bool) $lockedUser->is_influencer,
                    'custom_commission_rate_bps' => $lockedUser->custom_commission_rate_bps,
                ],
                outcome: 'success',
                reasonCode: $newIsInfluencer ? 'INFLUENCER_GRANTED' : 'INFLUENCER_REVOKED'
            );

            return $lockedUser;
        });

        $fresh = $targetUser->fresh()->load(['adminCapabilities'])->loadCount(['orders', 'adminSecurityQuestions']);
        $resolved = (new AdminUserResource($fresh))->resolve($request);

        return $this->successResponse(array_merge($resolved, [
            'user' => $resolved,
        ]));
    }
}

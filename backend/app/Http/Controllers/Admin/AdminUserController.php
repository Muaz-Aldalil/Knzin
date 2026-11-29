<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\ApiController;
use App\Http\Middleware\SetApiLocale;
use App\Http\Requests\Admin\AdminFormRequest;
use App\Http\Requests\Admin\ListUsersRequest;
use App\Http\Resources\Admin\AdminUserResource;
use App\Models\User;
use App\Services\Admin\AdminAuditWriter;
use App\Services\Admin\AdminCapabilityService;
use App\Support\AdminCapabilities;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminUserController extends ApiController
{
    public function __construct(
        protected AdminAuditWriter $auditWriter,
        protected AdminCapabilityService $capabilityService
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

        $actor = $request->user();
        $targetPreview = User::findOrFail($id);
        $isAr = SetApiLocale::isArabic($request);

        if ($targetPreview->isProtectedOwner()) {
            return $this->failResponse(
                'ERR_PROTECTED_OWNER',
                $isAr
                    ? 'لا يمكن تعديل حساب المالك الأساسي المحمي.'
                    : 'Protected system owner account cannot be modified.',
                [],
                403
            );
        }

        if ($targetPreview->isPermanentAdmin() && (!$actor || !$actor->isProtectedOwner())) {
            return $this->failResponse(
                'ERR_PERMANENT_ADMIN_PROTECTED',
                $isAr
                    ? 'لا يمكن تعديل حساب المشرف الدائم المحمي إلا بواسطة مالك المنصة الأساسي.'
                    : 'Protected permanent administrator accounts can only be modified by the protected platform owner.',
                [],
                403
            );
        }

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

    /**
     * Promote or demote a user as a Protected-Owner-granted Permanent Admin (Protected Owner ONLY).
     */
    public function updatePermanentAdmin(Request $request, string $id): JsonResponse
    {
        $isAr = SetApiLocale::isArabic($request);
        $actor = $request->user();

        if (!$actor || !$actor->isProtectedOwner()) {
            return $this->failResponse(
                'ERR_PROTECTED_OWNER_ONLY',
                $isAr
                    ? 'منح أو إلغاء صفة المشرف الدائم حصري لمالك المنصة الأساسي فقط.'
                    : 'Only the protected platform owner may promote or revoke Permanent Admin status.',
                [],
                403
            );
        }

        $validated = $request->validate([
            'is_permanent_admin' => ['required', 'boolean'],
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        $targetUser = User::findOrFail($id);

        if ($targetUser->id === $actor->id || $targetUser->isProtectedOwner()) {
            return $this->failResponse(
                'ERR_PROTECTED_OWNER',
                $isAr
                    ? 'حساب مالك المنصة الأساسي يمتلك صلاحية دائمة محمية تلقائياً ولا يمكن تغييره.'
                    : 'The founding protected owner account cannot have its permanent status modified.',
                [],
                403
            );
        }

        $promote = (bool) $validated['is_permanent_admin'];
        $reason = trim((string) ($validated['reason'] ?? ''));

        if (!$promote && $reason === '') {
            return $this->failResponse(
                'ERR_VALIDATION',
                $isAr
                    ? 'يرجى كتابة سبب إلغاء صفة المشرف الدائم لتوثيقه في سجل التدقيق.'
                    : 'Please provide an audit reason when revoking Permanent Admin status.',
                ['reason' => [$isAr ? 'سبب الإلغاء مطلوب.' : 'Revocation reason is required.']],
                422
            );
        }

        $auditContext = AdminFormRequest::fromRequest($request, AdminCapabilities::MANAGE_ADMIN_CAPABILITIES);

        $updatedUser = $promote
            ? $this->capabilityService->promotePermanentAdmin($targetUser, $actor, $auditContext)
            : $this->capabilityService->demotePermanentAdmin($targetUser, $actor, $reason, $auditContext);

        $fresh = $updatedUser->fresh()->load(['adminCapabilities'])->loadCount(['orders', 'adminSecurityQuestions']);
        $resolved = (new AdminUserResource($fresh))->resolve($request);

        return $this->successResponse(array_merge($resolved, [
            'user' => $resolved,
        ]));
    }
}

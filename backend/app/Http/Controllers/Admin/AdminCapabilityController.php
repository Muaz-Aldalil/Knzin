<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\ApiController;
use App\Http\Middleware\SetApiLocale;
use App\Http\Requests\Admin\GrantCapabilityRequest;
use App\Http\Requests\Admin\RevokeCapabilityRequest;
use App\Models\User;
use App\Services\Admin\AdminCapabilityService;
use App\Support\AdminCapabilities;
use Illuminate\Http\JsonResponse;

class AdminCapabilityController extends ApiController
{
    public function __construct(
        protected AdminCapabilityService $capabilityService
    ) {
    }

    /**
     * Grant an administrative capability to a target user.
     */
    public function store(GrantCapabilityRequest $request, string $userId): JsonResponse
    {
        $isAr = SetApiLocale::isArabic($request);
        $actor = $request->user();
        $targetUser = User::findOrFail($userId);
        $capability = (string) $request->input('capability');

        if ($targetUser->id === $actor->id) {
            return $this->failResponse(
                'ERR_SELF_GRANT_FORBIDDEN',
                $isAr
                    ? 'لا يمكن للمشرفين منح صلاحيات إدارية لأنفسهم.'
                    : 'Administrators cannot grant capabilities to themselves.',
                [],
                403
            );
        }

        if (AdminCapabilities::isOwnerOnlyCapability($capability) && !$actor->isProtectedOwner()) {
            return $this->failResponse(
                'ERR_PROTECTED_OWNER_ONLY',
                $isAr
                    ? 'صلاحية إعداد بوابة الدفع حصرية لمالك المنصة الأساسي فقط لمنحها للآخرين.'
                    : 'Only the protected platform owner may grant Payment Gateway setup permission.',
                [],
                403
            );
        }

        if ($targetUser->isPermanentAdmin() && !$actor->isProtectedOwner()) {
            return $this->failResponse(
                'ERR_PERMANENT_ADMIN_PROTECTED',
                $isAr
                    ? 'لا يمكن تعديل صلاحيات المشرف الدائم المحمي إلا بواسطة مالك المنصة الأساسي.'
                    : 'Protected permanent administrator accounts can only be modified by the protected platform owner.',
                [],
                403
            );
        }

        $auditContext = $request->auditContext(AdminCapabilities::MANAGE_ADMIN_CAPABILITIES);

        $this->capabilityService->grant(
            target: $targetUser,
            capability: $capability,
            actor: $actor,
            auditContext: $auditContext
        );

        return $this->successResponse([
            'granted' => true,
            'capability' => $capability,
            'user_id' => $targetUser->id,
        ]);
    }

    /**
     * Revoke an administrative capability from a target user.
     */
    public function destroy(RevokeCapabilityRequest $request, string $userId, string $capability): JsonResponse
    {
        $isAr = SetApiLocale::isArabic($request);
        $actor = $request->user();
        $targetUser = User::findOrFail($userId);

        if ($targetUser->isProtectedOwner()) {
            return $this->failResponse(
                'ERR_PROTECTED_OWNER',
                'The primary system owner account (muazaldalil@gmail.com) is permanently protected and its administrative capabilities cannot be revoked.',
                [],
                403
            );
        }

        if ($targetUser->isPermanentAdmin()) {
            return $this->failResponse(
                'ERR_PERMANENT_ADMIN_PROTECTED',
                $isAr
                    ? 'هذا الحساب مشرف دائم محمي ولا يمكن سحب صلاحياته. يمكن لمالك المنصة الأساسي فقط إلغاء صفة المشرف الدائم أولاً.'
                    : 'This account is a protected permanent administrator. Only the protected platform owner may revoke permanent admin status first.',
                [],
                403
            );
        }

        if (AdminCapabilities::isOwnerOnlyCapability($capability) && !$actor->isProtectedOwner()) {
            return $this->failResponse(
                'ERR_PROTECTED_OWNER_ONLY',
                $isAr
                    ? 'صلاحية إعداد بوابة الدفع حصرية لمالك المنصة الأساسي فقط لسحبها.'
                    : 'Only the protected platform owner may revoke Payment Gateway setup permission.',
                [],
                403
            );
        }

        $auditContext = $request->auditContext(AdminCapabilities::MANAGE_ADMIN_CAPABILITIES);

        $this->capabilityService->revoke(
            target: $targetUser,
            capability: $capability,
            actor: $actor,
            reason: (string) $request->input('reason'),
            auditContext: $auditContext
        );

        return $this->successResponse([
            'revoked' => true,
            'capability' => $capability,
            'user_id' => $targetUser->id,
        ]);
    }
}

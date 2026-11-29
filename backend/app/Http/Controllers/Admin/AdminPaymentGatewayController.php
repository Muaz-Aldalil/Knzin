<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\ApiController;
use App\Http\Middleware\SetApiLocale;
use App\Http\Requests\Admin\ToggleStripePauseRequest;
use App\Http\Requests\Admin\UpdateStripeKeyRequest;
use App\Services\Payments\StripeKeyVaultService;
use App\Support\AdminCapabilities;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Purpose: Authorized API endpoints for inspecting masked Stripe key status,
 *          rotating the encrypted Stripe API key, and pausing/resuming checkout
 *          behind Security Question verification (Protected Owner, Permanent Admins,
 *          or admins explicitly granted `manage_payment_gateway` by the Protected Owner).
 * Reused In: routes/api.php (/api/v1/admin/settings/payment-gateway).
 */
class AdminPaymentGatewayController extends ApiController
{
    public function __construct(
        private readonly StripeKeyVaultService $keyVault
    ) {
    }

    /**
     * Return masked Stripe vault status and 1 active Security Question for the authorized admin.
     */
    public function show(Request $request): JsonResponse
    {
        if ($denied = $this->denyUnlessPaymentGatewayAuthorized($request)) {
            return $denied;
        }

        return $this->successResponse(
            $this->keyVault->getStatusMetadata($request->user())
        );
    }

    /**
     * Verify Security Question + live Stripe API key and save encrypted at rest.
     */
    public function update(UpdateStripeKeyRequest $request): JsonResponse
    {
        if ($denied = $this->denyUnlessPaymentGatewayAuthorized($request)) {
            return $denied;
        }

        $isAr = SetApiLocale::isArabic($request);
        $auditContext = $request->auditContext(AdminCapabilities::MANAGE_PAYMENT_GATEWAY);

        $status = $this->keyVault->rotateStripeKey(
            owner: $request->user(),
            questionIndex: (int) $request->input('question_index'),
            securityAnswer: (string) $request->input('security_answer'),
            rawApiKey: (string) $request->input('stripe_api_key'),
            auditContext: $auditContext,
            isAr: $isAr,
            actorIp: $request->ip()
        );

        return $this->successResponse($status);
    }

    /**
     * Pause or resume new Stripe checkout initiations behind authorized admin + Security Question verification.
     */
    public function togglePause(ToggleStripePauseRequest $request): JsonResponse
    {
        if ($denied = $this->denyUnlessPaymentGatewayAuthorized($request)) {
            return $denied;
        }

        $isAr = SetApiLocale::isArabic($request);
        $auditContext = $request->auditContext(AdminCapabilities::MANAGE_PAYMENT_GATEWAY);

        $status = $this->keyVault->setStripePaused(
            owner: $request->user(),
            paused: (bool) $request->boolean('paused'),
            questionIndex: (int) $request->input('question_index'),
            securityAnswer: (string) $request->input('security_answer'),
            auditContext: $auditContext,
            isAr: $isAr,
            actorIp: $request->ip()
        );

        return $this->successResponse($status);
    }

    protected function denyUnlessPaymentGatewayAuthorized(Request $request): ?JsonResponse
    {
        $user = $request->user();
        if ($user && $user->canManagePaymentGateway()) {
            return null;
        }

        $isAr = SetApiLocale::isArabic($request);

        return $this->failResponse(
            'ERR_FORBIDDEN',
            $isAr
                ? 'إدارة إعدادات بوابة الدفع Stripe تتطلب صلاحية إعداد بوابة الدفع الممنوحة من مالك المنصة الأساسي.'
                : 'Stripe payment gateway credentials can only be managed by the protected owner or administrators granted Payment Gateway permission by the owner.',
            [],
            Response::HTTP_FORBIDDEN
        );
    }
}

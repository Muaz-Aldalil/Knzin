<?php

namespace App\Http\Controllers;

use App\Exceptions\InsufficientAvailableBalanceException;
use App\Exceptions\PayoutThresholdUnmetException;
use App\Models\AffiliatePayout;
use App\Services\AffiliatePayoutService;
use App\Services\PlatformSettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;

class AffiliatePayoutController extends Controller
{
    public function __construct(
        protected AffiliatePayoutService $payoutService,
        protected PlatformSettingsService $settingsService
    ) {}

    /**
     * Submit a cash withdrawal request.
     */
    public function requestPayout(Request $request): JsonResponse
    {
        $rawRecipientDetails = $request->input('recipient_details');
        if (is_string($rawRecipientDetails)) {
            $decoded = json_decode($rawRecipientDetails, true);
            if (is_array($decoded)) {
                $request->merge(['recipient_details' => $decoded]);
            }
        }

        $validator = Validator::make($request->all(), [
            'amount_cents' => 'required|integer|min:1',
            'payout_method' => 'required|string|in:stripe,mastercard,western_union,manual_contact,usdt,zain_cash,asia_hawala',
            'recipient_details' => 'required|array',
            'id_document' => $request->boolean('require_id_document')
                ? 'required|file|mimes:jpg,jpeg,png,webp,pdf|max:5120'
                : 'nullable|file|mimes:jpg,jpeg,png,webp,pdf|max:5120',
        ]);

        if ($validator->fails()) {
            $isAr = \App\Http\Middleware\SetApiLocale::isArabic($request);

            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_VALIDATION',
                'message' => $isAr
                    ? 'بيانات طلب السحب غير مكتملة أو غير صالحة.'
                    : 'Withdrawal request details are incomplete or invalid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user = $request->user();
        $token = $user?->currentAccessToken();
        if (
            !$user
            || ($token instanceof \Laravel\Sanctum\PersonalAccessToken && $token->name === 'guest_session_token')
            || ($user->auth_provider === 'guest' && $user->email_verified_at === null)
        ) {
            $isAr = \App\Http\Middleware\SetApiLocale::isArabic($request);

            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_FORBIDDEN',
                'message' => $isAr
                    ? 'يلزم تسجيل الدخول بحساب موثق لتقديم طلب سحب الأرباح.'
                    : 'Verified account required to request affiliate payouts.',
            ], 403);
        }

        $recipientDetails = (array) $request->input('recipient_details');
        if ($request->hasFile('id_document')) {
            $file = $request->file('id_document');
            $storedPath = Storage::disk('public')->putFile('payout-id-documents', $file);
            if ($storedPath) {
                $recipientDetails['id_document_url'] = '/storage/' . ltrim($storedPath, '/');
                $recipientDetails['id_document_name'] = $file->getClientOriginalName();
            }
        }

        try {
            $payout = $this->payoutService->requestPayout(
                user: $user,
                amountCents: (int) $request->input('amount_cents'),
                payoutMethod: (string) $request->input('payout_method'),
                recipientDetails: $recipientDetails
            );

            return response()->json([
                'status' => 'success',
                'data' => [
                    'payout_number' => $payout->payout_number,
                    'amount_cents' => $payout->amount_cents,
                    'amount_formatted' => '$' . number_format($payout->amount_cents / 100, 2),
                    'amount_iqd' => $payout->amount_iqd,
                    'threshold_cents_at_request' => $payout->threshold_cents_at_request,
                    'payout_method' => $payout->payout_method,
                    'status' => $payout->status,
                    'status_label_ar' => 'قيد المراجعة والتحويل',
                    'status_label_en' => 'Pending Review & Transfer',
                    'recipient_details' => $payout->recipient_details,
                    'remaining_available_cents' => $this->payoutService->calculateAvailableBalance($user->id),
                    'created_at' => $payout->created_at->toISOString(),
                ],
            ], 201);
        } catch (PayoutThresholdUnmetException $e) {
            $isAr = \App\Http\Middleware\SetApiLocale::isArabic($request);
            $minFormatted = '$' . number_format($e->minimumThresholdCents / 100, 2);

            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_PAYOUT_THRESHOLD_UNMET',
                'message' => $isAr
                    ? "المبلغ المطلوب أقل من الحد الأدنى للسحب ({$minFormatted})."
                    : "The requested withdrawal amount is below the minimum payout threshold ({$minFormatted}).",
                'data' => [
                    'requested_amount_cents' => $e->requestedAmountCents,
                    'minimum_threshold_cents' => $e->minimumThresholdCents,
                    'minimum_threshold_formatted' => $minFormatted,
                    'minimum_threshold_iqd' => intdiv($e->minimumThresholdCents * (int) $this->settingsService->get('platform.iqd_exchange_rate', 1310), 100),
                ],
            ], 422);
        } catch (InsufficientAvailableBalanceException $e) {
            $isAr = \App\Http\Middleware\SetApiLocale::isArabic($request);

            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_INSUFFICIENT_AVAILABLE_BALANCE',
                'message' => $isAr
                    ? 'الرصيد المتاح للسحب غير كافٍ حالياً. قد تكون بعض العمولات قيد فترة التثبيت (24 ساعة).'
                    : 'Your available withdrawal balance is currently insufficient. Some commissions may still be in the 24-hour maturation window.',
                'data' => [
                    'requested_amount_cents' => $e->requestedAmountCents,
                    'available_balance_cents' => $e->availableBalanceCents,
                    'pending_balance_cents' => $e->pendingBalanceCents,
                ],
            ], 422);
        }
    }

    /**
     * Get withdrawal request history for authenticated user.
     */
    public function history(Request $request): JsonResponse
    {
        $user = $request->user();
        $token = $user?->currentAccessToken();
        if (
            !$user
            || ($token instanceof \Laravel\Sanctum\PersonalAccessToken && $token->name === 'guest_session_token')
            || ($user->auth_provider === 'guest' && $user->email_verified_at === null)
        ) {
            $isAr = \App\Http\Middleware\SetApiLocale::isArabic($request);

            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_FORBIDDEN',
                'message' => $isAr
                    ? 'يلزم تسجيل الدخول بحساب موثق لتقديم طلب سحب الأرباح.'
                    : 'Verified account required to request affiliate payouts.',
            ], 403);
        }

        $payouts = AffiliatePayout::where('user_id', $user->id)
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function (AffiliatePayout $payout) {
                return [
                    'payout_number' => $payout->payout_number,
                    'amount_cents' => $payout->amount_cents,
                    'amount_formatted' => '$' . number_format($payout->amount_cents / 100, 2),
                    'amount_iqd' => $payout->amount_iqd,
                    'threshold_cents_at_request' => $payout->threshold_cents_at_request,
                    'payout_method' => $payout->payout_method,
                    'status' => $payout->status,
                    'admin_reference_number' => $payout->admin_reference_number,
                    'created_at' => $payout->created_at->toISOString(),
                    'processed_at' => $payout->processed_at?->toISOString(),
                ];
            });

        return response()->json([
            'status' => 'success',
            'data' => [
                'payouts' => $payouts,
            ],
        ]);
    }
}

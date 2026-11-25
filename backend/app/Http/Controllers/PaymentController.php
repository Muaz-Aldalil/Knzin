<?php

namespace App\Http\Controllers;

use App\Models\CourseEntitlement;
use App\Models\Order;
use App\Models\PaymentTransaction;
use App\Services\Payments\PaymentGatewayManager;
use App\Services\Payments\StripeKeyVaultService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Symfony\Component\HttpFoundation\Response;

class PaymentController extends ApiController
{
    public function __construct(
        protected PaymentGatewayManager $paymentManager,
        protected \App\Services\OrderService $orderService,
        protected ?StripeKeyVaultService $keyVault = null
    ) {}

    protected function vault(): StripeKeyVaultService
    {
        return $this->keyVault ?? app(StripeKeyVaultService::class);
    }

    /**
     * Lightweight public payment pause indicator (zero key/configuration disclosure).
     */
    public function availability(): JsonResponse
    {
        $paused = $this->vault()->isStripePaused(fresh: false);

        return $this->successResponse([
            'payments_paused' => $paused,
        ])->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    }

    /**
     * Initiate a payment session with a supported gateway.
     */
    public function pay(Request $request, string $orderNumber): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'gateway' => 'required|string|in:stripe,simulator',
            'locale' => 'nullable|string|in:ar,en',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'status' => 'fail',
                'error' => [
                    'code' => 'ERR_INVALID_GATEWAY',
                    'message' => 'بوابة الدفع المحددة غير مدعومة',
                    'message_en' => 'The selected payment gateway is not supported',
                ],
                'errors' => $validator->errors(),
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $gateway = $request->input('gateway');
        $locale = $request->input('locale', 'ar');

        if ($gateway === 'stripe' && $this->vault()->isStripePaused(fresh: true)) {
            $msgAr = 'بوابة الدفع متوقفة مؤقتاً للصيانة. يرجى المحاولة لاحقاً.';
            $msgEn = 'Payments are temporarily paused for maintenance. Please try again later.';

            return response()->json([
                'success' => false,
                'status' => 'fail',
                'code' => 'ERR_PAYMENTS_PAUSED',
                'message' => $locale === 'en' ? $msgEn : $msgAr,
                'message_ar' => $msgAr,
                'message_en' => $msgEn,
                'error' => [
                    'code' => 'ERR_PAYMENTS_PAUSED',
                    'message' => $msgAr,
                    'message_en' => $msgEn,
                ],
            ], Response::HTTP_SERVICE_UNAVAILABLE);
        }

        if ($gateway === 'simulator' && (app()->isProduction() || !app()->environment('local', 'testing') || !config('payments.simulator_enabled', false))) {
            return response()->json([
                'success' => false,
                'status' => 'fail',
                'error' => [
                    'code' => 'ERR_SIMULATOR_DISABLED',
                    'message' => 'بوابة الدفع التجريبية غير متاحة في بيئة الإنتاج',
                    'message_en' => 'Payment simulator is disabled in production environment',
                ],
            ], Response::HTTP_FORBIDDEN);
        }

        // Phase A: Short ACID transaction (< 5ms) to lock order, enforce invariants, and reserve PaymentTransaction
        // without holding MySQL row locks or connections across external gateway HTTP requests.
        $reservation = DB::transaction(function () use ($request, $orderNumber, $gateway) {
            /** @var Order|null $order */
            $order = Order::with(['user', 'items'])->where('order_number', $orderNumber)->lockForUpdate()->first();

            if (!$order) {
                return [
                    'early_response' => response()->json([
                        'success' => false,
                        'status' => 'fail',
                        'error' => [
                            'code' => 'ERR_ORDER_NOT_FOUND',
                            'message' => 'الطلب غير موجود',
                            'message_en' => 'Order not found',
                        ],
                    ], Response::HTTP_NOT_FOUND),
                ];
            }

            if ($authError = $this->authorizeOrderAccess($request, $order)) {
                return ['early_response' => $authError];
            }

            if ($order->status === 'completed') {
                return [
                    'early_response' => response()->json([
                        'success' => false,
                        'status' => 'fail',
                        'error' => [
                            'code' => 'ERR_ORDER_ALREADY_COMPLETED',
                            'message' => 'تم إتمام هذا الطلب مسبقاً بنجاح',
                            'message_en' => 'This order has already been completed',
                        ],
                    ], Response::HTTP_CONFLICT),
                ];
            }

            if ($order->isExpired() || ($order->expires_at && $order->expires_at->isPast())) {
                return [
                    'early_response' => response()->json([
                        'success' => false,
                        'status' => 'fail',
                        'error' => [
                            'code' => 'ERR_ORDER_EXPIRED',
                            'message' => 'انتهت صلاحية هذا الطلب',
                            'message_en' => 'This order has expired',
                        ],
                    ], Response::HTTP_CONFLICT),
                ];
            }

            // Pre-payment Entitlement Guard: prevent charging if user already became entitled via another order
            foreach ($order->items as $item) {
                $partId = $item->item_type === 'part' ? $item->course_part_id : null;
                if (CourseEntitlement::effective($order->user_id, $item->course_id, $partId)->exists()) {
                    $msgAr = 'أنت تمتلك هذه الدورة أو هذا الجزء بالفعل ولا داعي لإعادة الدفع.';
                    $msgEn = 'You already own this course or lesson part.';

                    return [
                        'early_response' => response()->json([
                            'success' => false,
                            'status' => 'fail',
                            'code' => 'ERR_ALREADY_ENTITLED',
                            'message' => $msgAr,
                            'message_en' => $msgEn,
                            'error' => [
                                'code' => 'ERR_ALREADY_ENTITLED',
                                'message' => $msgAr,
                                'message_en' => $msgEn,
                            ],
                        ], Response::HTTP_CONFLICT),
                    ];
                }
            }

            // Idempotency Guard: reuse active unexpired initiated transaction for same (order_id, gateway)
            $existingTransaction = PaymentTransaction::where('order_id', $order->id)
                ->where('gateway', $gateway)
                ->where('status', 'initiated')
                ->whereNotNull('checkout_url')
                ->where('checkout_url', '!=', '')
                ->where(function ($q) {
                    $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
                })
                ->lockForUpdate()
                ->latest()
                ->first();

            if ($existingTransaction) {
                return [
                    'early_response' => response()->json([
                        'success' => true,
                        'status' => 'success',
                        'data' => [
                            'transaction_id' => $existingTransaction->id,
                            'gateway' => $existingTransaction->gateway,
                            'gateway_transaction_id' => $existingTransaction->gateway_transaction_id,
                            'checkout_url' => $existingTransaction->checkout_url,
                            'amount_iqd' => (int) $existingTransaction->amount_iqd,
                            'amount_cents' => $existingTransaction->amount_cents ? (int) $existingTransaction->amount_cents : null,
                            'currency' => $existingTransaction->currency,
                            'expires_at' => $existingTransaction->expires_at?->toIso8601String(),
                            'is_duplicate' => true,
                        ],
                    ], Response::HTTP_OK),
                ];
            }

            // Concurrency Guard: if an in-flight initiated transaction was reserved within the last 30s, reuse it
            $inFlightTransaction = PaymentTransaction::where('order_id', $order->id)
                ->where('gateway', $gateway)
                ->where('status', 'initiated')
                ->whereNull('checkout_url')
                ->where('created_at', '>=', now()->subSeconds(30))
                ->lockForUpdate()
                ->latest()
                ->first();

            if ($inFlightTransaction) {
                return [
                    'order' => $order,
                    'transaction' => $inFlightTransaction,
                    'is_reused_inflight' => true,
                ];
            }

            $lastAttempt = PaymentTransaction::where('order_id', $order->id)->max('attempt_number') ?? 0;
            $attemptNumber = $lastAttempt + 1;

            $isStripe = ($gateway === 'stripe');
            $currency = $isStripe ? 'USD' : 'IQD';
            $amountCents = $order->total_amount_cents ?: ($isStripe ? 200 : null);

            $transaction = PaymentTransaction::create([
                'order_id' => $order->id,
                'gateway' => $gateway,
                'amount_iqd' => $order->paid_amount_gateway,
                'amount_cents' => $amountCents,
                'currency' => $currency,
                'status' => 'initiated',
                'attempt_number' => $attemptNumber,
                'expires_at' => now()->addMinutes(config('payments.session_ttl_minutes', 30)),
            ]);

            return [
                'order' => $order,
                'transaction' => $transaction,
                'is_reused_inflight' => false,
            ];
        });

        if (isset($reservation['early_response'])) {
            return $reservation['early_response'];
        }

        /** @var Order $order */
        $order = $reservation['order'];
        /** @var PaymentTransaction $transaction */
        $transaction = $reservation['transaction'];
        $isReusedInFlight = (bool) ($reservation['is_reused_inflight'] ?? false);

        // Phase B: Outbound gateway HTTP call executes outside DB transaction so MySQL locks/connections are never held during network I/O
        try {
            $driver = $this->paymentManager->driver($gateway);
            $initResult = $driver->initiatePayment($order, $transaction, $locale);

            // Phase C: Persist gateway session identifiers
            $transaction->update([
                'gateway_transaction_id' => $initResult['gateway_transaction_id'] ?? null,
                'checkout_url' => $initResult['checkout_url'] ?? null,
                'gateway_response' => $initResult,
            ]);

            return response()->json([
                'success' => true,
                'status' => 'success',
                'data' => [
                    'transaction_id' => $transaction->id,
                    'gateway' => $transaction->gateway,
                    'gateway_transaction_id' => $transaction->gateway_transaction_id,
                    'checkout_url' => $transaction->checkout_url,
                    'amount_iqd' => (int) $transaction->amount_iqd,
                    'amount_cents' => $transaction->amount_cents ? (int) $transaction->amount_cents : null,
                    'currency' => $transaction->currency,
                    'expires_at' => $transaction->expires_at->toIso8601String(),
                    'is_duplicate' => $isReusedInFlight,
                ],
            ], Response::HTTP_OK);
        } catch (\Throwable $e) {
            Log::error("Payment initiation failed for order {$orderNumber} on {$gateway}: " . $e->getMessage(), [
                'exception' => $e,
            ]);

            $transaction->update([
                'status' => 'failed',
                'gateway_response' => ['error' => $e->getMessage()],
            ]);

            return response()->json([
                'success' => false,
                'status' => 'error',
                'error' => [
                    'code' => 'ERR_GATEWAY_UNAVAILABLE',
                    'message' => 'خدمة الدفع غير متوفرة حالياً، يرجى المحاولة بعد قليل',
                    'message_en' => 'Payment gateway is temporarily unavailable. Please try again shortly.',
                ],
            ], Response::HTTP_SERVICE_UNAVAILABLE);
        }
    }

    /**
     * Polling endpoint to check real-time order and latest payment status.
     */
    public function paymentStatus(Request $request, string $orderNumber): JsonResponse
    {
        $order = Order::with('user')->where('order_number', $orderNumber)->first();

        if (!$order) {
            return response()->json([
                'success' => false,
                'status' => 'fail',
                'error' => [
                    'code' => 'ERR_ORDER_NOT_FOUND',
                    'message' => 'الطلب غير موجود',
                    'message_en' => 'Order not found',
                ],
            ], Response::HTTP_NOT_FOUND);
        }

        if ($authError = $this->authorizeOrderAccess($request, $order)) {
            return $authError;
        }

        /** @var PaymentTransaction|null $latestTxn */
        $latestTxn = $order->paymentTransactions()->latest('created_at')->first();

        // Active Reconciliation / Auto-check with gateway if order is pending and has an initiated transaction
        if ($order->status === 'pending' && $latestTxn && $latestTxn->status === 'initiated' && $latestTxn->gateway_transaction_id) {
            $providedSessionId = trim((string) $request->query('session_id', ''));
            $isDirectSessionReturn = $providedSessionId !== '' && hash_equals((string) $latestTxn->gateway_transaction_id, $providedSessionId);
            $canPollGatewayNow = $isDirectSessionReturn
                || app()->environment('testing')
                || Cache::add("payment_status_poll_lock:{$latestTxn->id}", 1, 5);

            if ($canPollGatewayNow) {
                try {
                    $driver = $this->paymentManager->driver($latestTxn->gateway);
                    $remoteStatus = $driver->checkStatus($latestTxn);

                    if ($remoteStatus === 'success') {
                        DB::transaction(function () use ($order, $latestTxn) {
                            /** @var Order $lockedOrder */
                            $lockedOrder = Order::where('id', $order->id)->lockForUpdate()->firstOrFail();
                            /** @var PaymentTransaction $lockedTxn */
                            $lockedTxn = PaymentTransaction::where('id', $latestTxn->id)->lockForUpdate()->firstOrFail();

                            if ($lockedOrder->status === 'completed') {
                                if ($lockedTxn->status !== 'success') {
                                    $lockedTxn->update([
                                        'status' => 'duplicate_charge_flagged',
                                        'paid_at' => now(),
                                    ]);
                                }
                                return;
                            }

                            $lockedTxn->update([
                                'status' => 'success',
                                'paid_at' => now(),
                            ]);

                            $this->orderService->fulfillOrder($lockedOrder);
                        });

                        $order->refresh();
                        $latestTxn->refresh();
                    } elseif (in_array($remoteStatus, ['failed', 'canceled', 'cancelled'], true)) {
                        $latestTxn->update(['status' => 'failed']);
                        $latestTxn->refresh();
                    } elseif ($remoteStatus === 'expired') {
                        $latestTxn->update(['status' => 'expired']);
                        $latestTxn->refresh();
                    }
                } catch (\Throwable $e) {
                    Log::warning("paymentStatus active check failed for order {$orderNumber}: " . $e->getMessage());
                }
            }
        }

        return response()->json([
            'success' => true,
            'status' => 'success',
            'data' => [
                'order_number' => $order->order_number,
                'status' => $order->status,
                'tickets_status' => $order->status === 'completed' ? 'minted' : 'pending',
                'promotional_tickets_granted' => (int) $order->promotional_tickets_granted,
                'total_amount_cents' => (int) $order->total_amount_cents,
                'paid_amount_gateway' => (int) $order->paid_amount_gateway,
                'currency' => $order->currency ?: 'USD',
                'latest_transaction' => $latestTxn ? [
                    'id' => $latestTxn->id,
                    'gateway' => $latestTxn->gateway,
                    'gateway_transaction_id' => $latestTxn->gateway_transaction_id,
                    'status' => $latestTxn->status,
                    'paid_at' => $latestTxn->paid_at?->toIso8601String(),
                    'error_message' => $latestTxn->gateway_response['error_message'] ?? null,
                ] : null,
            ],
        ], Response::HTTP_OK);
    }

    /**
     * Verify whether the current request is authorized to interact with the given order.
     * Invariants:
     * 1. If user is authenticated, they may only access their own orders (by user_id or matching email).
     * 2. If user is unauthenticated (guest), they may only access orders belonging to guest accounts.
     *    Orders created by authenticated accounts require authentication to prevent hijacking/IDOR.
     */
    protected function authorizeOrderAccess(Request $request, Order $order): ?JsonResponse
    {
        /** @var \App\Models\User|null $authUser */
        $authUser = auth('sanctum')->user() ?? $request->user('sanctum') ?? $request->user();

        if ($authUser) {
            if ($authUser->isAdmin()) {
                return null;
            }

            $isOwner = ($order->user_id === $authUser->id) ||
                ($order->user && strtolower(trim($order->user->email)) === strtolower(trim($authUser->email)));

            if (!$isOwner) {
                return response()->json([
                    'success' => false,
                    'status' => 'fail',
                    'error' => [
                        'code' => 'ERR_FORBIDDEN',
                        'message' => 'غير مصرح لك بالوصول إلى هذا الطلب أو إتمام دفعه',
                        'message_en' => 'You are not authorized to pay for or access this order',
                    ],
                ], Response::HTTP_FORBIDDEN);
            }
        } else {
            // Anonymous guest: if order has no associated user record or belongs to a registered/verified user (non-guest), reject anonymous access
            if (!$order->user || $order->user->auth_provider !== 'guest') {
                return response()->json([
                    'success' => false,
                    'status' => 'fail',
                    'error' => [
                        'code' => 'ERR_UNAUTHORIZED',
                        'message' => 'يرجى تسجيل الدخول للوصول إلى هذا الطلب',
                        'message_en' => 'Please sign in to access this order',
                    ],
                ], Response::HTTP_UNAUTHORIZED);
            }

            // For unauthenticated access to guest order, require matching customer email (fail-closed if missing or mismatch)
            $providedEmail = strtolower(trim((string) (
                $request->input('guest_email') 
                ?? $request->input('email') 
                ?? $request->query('guest_email') 
                ?? $request->query('email', '')
            )));
            $orderEmail = strtolower(trim($order->user->email ?? ''));
            if ($orderEmail === '' || $providedEmail === '' || !hash_equals($orderEmail, $providedEmail)) {
                return response()->json([
                    'success' => false,
                    'status' => 'fail',
                    'error' => [
                        'code' => 'ERR_FORBIDDEN',
                        'message' => 'البريد الإلكتروني المدخل لا يتطابق مع هذا الطلب أو غير مصرح لك بالوصول إليه',
                        'message_en' => 'Authentication or matching order email required to access this order',
                    ],
                ], Response::HTTP_FORBIDDEN);
            }
        }

        return null;
    }
}

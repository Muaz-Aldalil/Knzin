<?php

declare(strict_types=1);

namespace App\Services\Payments\Drivers;

use App\Contracts\PaymentGatewayInterface;
use App\Models\Order;
use App\Models\PaymentTransaction;
use App\Services\Payments\StripeKeyVaultService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class StripeDriver implements PaymentGatewayInterface
{
    public function __construct(
        private readonly ?StripeKeyVaultService $keyVault = null
    ) {
    }

    private function vault(): StripeKeyVaultService
    {
        return $this->keyVault ?? app(StripeKeyVaultService::class);
    }

    /**
     * Initialize a payment session with Stripe Checkout Sessions API.
     */
    public function initiatePayment(Order $order, PaymentTransaction $transaction, string $locale = 'ar'): array
    {
        $config = config('payments.gateways.stripe');
        $secret = $this->vault()->resolveSecretKey();
        $checkoutSessionUrl = $config['checkout_session_url'] ?? 'https://api.stripe.com/v1/checkout/sessions';

        if (empty($secret)) {
            throw new \RuntimeException('Stripe secret key is not configured.');
        }

        $frontendUrl = rtrim((string) config('app.frontend_url', 'http://localhost:3000'), '/');
        $successUrl = "{$frontendUrl}/{$locale}/order-summary/{$order->order_number}?session_id={CHECKOUT_SESSION_ID}";
        $cancelUrl = "{$frontendUrl}/{$locale}/order-summary/{$order->order_number}?canceled=true";

        // Amount in USD cents: integer 200 ($2.00) or 1000 ($10.00)
        $unitAmount = (int) ($order->total_amount_cents ?: ($transaction->amount_cents ?: 200));

        // Course or part title
        $item = $order->relationLoaded('items') ? $order->items->first() : $order->items()->first();
        $title = $item?->item_title ?? ($order->display_price_label ?: 'KNZiN Educational Course');

        $params = [
            'mode' => 'payment',
            'payment_method_types' => ['card'],
            'client_reference_id' => $order->order_number,
            'success_url' => $successUrl,
            'cancel_url' => $cancelUrl,
            'line_items' => [
                [
                    'price_data' => [
                        'currency' => 'usd',
                        'unit_amount' => $unitAmount,
                        'product_data' => [
                            'name' => 'KNZiN - ' . $title,
                            'description' => 'KNZiN Educational Content & Verified Access',
                        ],
                    ],
                    'quantity' => 1,
                ],
            ],
            'metadata' => [
                'order_number' => $order->order_number,
                'transaction_id' => $transaction->id,
                'attempt_number' => (string) $transaction->attempt_number,
                'locale' => $locale,
            ],
        ];

        if ($order->user && !empty($order->user->email)) {
            $params['customer_email'] = strtolower(trim($order->user->email));
        }

        $idempotencyKey = sprintf('knzin_pay_%s_stripe_%d', $order->id, (int) $transaction->attempt_number);

        $httpRequest = Http::withToken($secret)
            ->withHeaders([
                'Idempotency-Key' => $idempotencyKey,
            ])
            ->timeout((int) config('payments.http_timeout_seconds', 10))
            ->retry((int) config('payments.http_retries', 2), 100);

        if (!config('payments.ssl_verify', true) || app()->environment('local', 'testing')) {
            $httpRequest->withoutVerifying();
        }

        $response = $httpRequest->asForm()->post($checkoutSessionUrl, $params);

        if (!$response->successful()) {
            $errorMessage = $response->json('error.message') ?? $response->body();
            Log::error("Stripe Checkout Session creation failed: HTTP {$response->status()}", [
                'order_number' => $order->order_number,
                'response' => $response->json(),
            ]);

            throw new \RuntimeException(sprintf(
                'Stripe initiation request failed with HTTP %d: %s',
                $response->status(),
                $errorMessage
            ));
        }

        $data = $response->json();
        $sessionId = $data['id'] ?? null;
        $checkoutUrl = $data['url'] ?? null;

        if (!$sessionId || !$checkoutUrl) {
            throw new \RuntimeException('Stripe API returned incomplete checkout session data.');
        }

        return [
            'gateway_transaction_id' => $sessionId,
            'checkout_url' => $checkoutUrl,
            'raw_response' => $data,
        ];
    }

    /**
     * Authoritatively verify an incoming Stripe server-to-server webhook request.
     */
    public function verifyWebhook(Request $request): array
    {
        $rawPayload = $request->getContent();
        $signatureHeader = (string) $request->header('Stripe-Signature', '');
        $webhookSecret = $this->vault()->resolveWebhookSecret();

        if (!is_string($webhookSecret) || trim($webhookSecret) === '') {
            return [
                'verified' => false,
                'status' => 'failed',
                'error' => 'MISSING_WEBHOOK_SECRET',
            ];
        }

        if (empty($signatureHeader) || empty($rawPayload)) {
            return [
                'verified' => false,
                'status' => 'failed',
                'error' => 'MISSING_SIGNATURE_OR_PAYLOAD',
            ];
        }

        // Parse Stripe-Signature header: t=1492774577,v1=5257a869e7...
        $timestamp = null;
        $signatures = [];

        foreach (explode(',', $signatureHeader) as $item) {
            $parts = explode('=', trim($item), 2);
            if (count($parts) === 2) {
                if ($parts[0] === 't') {
                    $timestamp = (int) $parts[1];
                } elseif ($parts[0] === 'v1') {
                    $signatures[] = $parts[1];
                }
            }
        }

        if ($timestamp === null || empty($signatures)) {
            return [
                'verified' => false,
                'status' => 'failed',
                'error' => 'INVALID_SIGNATURE_HEADER_FORMAT',
            ];
        }

        // Enforce 5-minute (300 seconds) timestamp tolerance to prevent replay attacks
        $tolerance = 300;
        if (abs(time() - $timestamp) > $tolerance) {
            return [
                'verified' => false,
                'status' => 'failed',
                'error' => 'SIGNATURE_TIMESTAMP_EXPIRED',
            ];
        }

        // Compute HMAC-SHA256 signature
        $signedPayload = "{$timestamp}.{$rawPayload}";
        $expectedSignature = hash_hmac('sha256', $signedPayload, (string) $webhookSecret);

        $validSignature = false;
        foreach ($signatures as $signature) {
            if (hash_equals($expectedSignature, $signature)) {
                $validSignature = true;
                break;
            }
        }

        if (!$validSignature) {
            return [
                'verified' => false,
                'status' => 'failed',
                'error' => 'SIGNATURE_MISMATCH',
            ];
        }

        $event = json_decode($rawPayload, true);
        if (!is_array($event)) {
            return [
                'verified' => false,
                'status' => 'failed',
                'error' => 'INVALID_JSON_PAYLOAD',
            ];
        }

        $eventType = (string) ($event['type'] ?? '');
        $session = $event['data']['object'] ?? [];
        $paymentStatus = (string) ($session['payment_status'] ?? '');
        $sessionStatus = (string) ($session['status'] ?? '');

        $isCheckoutCompleted = ($eventType === 'checkout.session.completed');
        $isPaid = ($paymentStatus === 'paid');

        if (($isCheckoutCompleted && $isPaid) || $eventType === 'checkout.session.async_payment_succeeded') {
            $status = 'success';
        } elseif ($eventType === 'checkout.session.expired' || $sessionStatus === 'expired') {
            $status = 'expired';
        } elseif (
            in_array($eventType, ['checkout.session.async_payment_failed', 'payment_intent.payment_failed'], true)
            || ($isCheckoutCompleted && $paymentStatus === 'failed')
        ) {
            $status = 'failed';
        } elseif ($isCheckoutCompleted && $paymentStatus === 'unpaid') {
            $status = 'pending';
        } else {
            $status = 'failed';
        }
        $transactionId = $session['metadata']['transaction_id'] ?? null;
        $orderNumber = $session['metadata']['order_number'] ?? $session['client_reference_id'] ?? null;
        $amountCents = (int) ($session['amount_total'] ?? 0);
        $currency = strtoupper((string) ($session['currency'] ?? 'USD'));

        return [
            'verified' => true,
            'status' => $status,
            'event_type' => $eventType,
            'transaction_id' => $transactionId,
            'gateway_transaction_id' => $session['id'] ?? null,
            'order_number' => $orderNumber,
            'amount_cents' => $amountCents,
            'currency' => $currency,
            'raw_data' => $event,
        ];
    }

    /**
     * Actively query Stripe Checkout Session status for auto-reconciliation.
     */
    public function checkStatus(PaymentTransaction $transaction): string
    {
        $config = config('payments.gateways.stripe');
        $secret = $this->vault()->resolveSecretKey();

        if (empty($secret) || empty($transaction->gateway_transaction_id)) {
            return 'failed';
        }

        $apiBase = rtrim((string) ($config['api_base'] ?? 'https://api.stripe.com'), '/');

        try {
            $httpRequest = Http::withToken($secret)
                ->timeout((int) config('payments.http_timeout_seconds', 10));

            if (!config('payments.ssl_verify', true) || app()->environment('local', 'testing')) {
                $httpRequest->withoutVerifying();
            }

            $response = $httpRequest->get("{$apiBase}/v1/checkout/sessions/{$transaction->gateway_transaction_id}");

            if (!$response->successful()) {
                return 'pending';
            }

            $session = $response->json();
            $paymentStatus = $session['payment_status'] ?? 'unpaid';
            $sessionStatus = $session['status'] ?? 'open';

            if ($paymentStatus === 'paid') {
                return 'success';
            }

            if ($sessionStatus === 'expired') {
                return 'expired';
            }

            if ($sessionStatus === 'open') {
                return 'pending';
            }

            return 'failed';
        } catch (\Throwable $e) {
            Log::error("Stripe checkStatus error: " . $e->getMessage());
            return 'pending';
        }
    }
}

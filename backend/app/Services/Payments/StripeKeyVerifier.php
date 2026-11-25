<?php

declare(strict_types=1);

namespace App\Services\Payments;

use App\Support\AdminCapabilities;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

/**
 * Purpose: Validates Stripe API key format/environment, performs read-only live probes against Stripe,
 *          and sends best-effort redacted security alert emails to the Protected Owner.
 * Reused In: StripeKeyVaultService.
 */
class StripeKeyVerifier
{
    private const KEY_PATTERN = '/^(rk|sk)_(live|test)_[A-Za-z0-9]{16,}$/';

    /**
     * Validate Stripe API key prefix, structure, and production live-only guard.
     *
     * @return array{key_type: string, mode: string}
     */
    public function validateFormatAndEnvironment(string $apiKey, bool $isAr): array
    {
        if (str_starts_with($apiKey, 'pk_')) {
            throw ValidationException::withMessages([
                'stripe_api_key' => [
                    $isAr
                        ? 'هذا مفتاح عام (Publishable Key). يرجى إدخال مفتاح Stripe السري أو المقيّد (rk_live_... أو sk_live_...).'
                        : 'This is a Publishable Key (pk_...). Please enter a Restricted Key (rk_live_...) or Secret Key (sk_live_...).',
                ],
            ]);
        }

        if (!preg_match(self::KEY_PATTERN, $apiKey, $matches)) {
            throw ValidationException::withMessages([
                'stripe_api_key' => [
                    $isAr
                        ? 'صيغة مفتاح Stripe غير صالحة. يجب أن يبدأ المفتاح بـ rk_live_ أو sk_live_ (أو test في بيئة التجربة).'
                        : 'Invalid Stripe API key format. Expected rk_live_... or sk_live_... (or test key outside production).',
                ],
            ]);
        }

        $keyType = $matches[1] === 'rk' ? 'restricted' : 'standard';
        $mode = $matches[2];

        if (app()->isProduction() && $mode !== 'live') {
            throw ValidationException::withMessages([
                'stripe_api_key' => [
                    $isAr
                        ? 'لا يمكن حفظ مفتاح Stripe تجريبي (test) في بيئة الإنتاج. يرجى إدخال مفتاح حي (rk_live_... أو sk_live_...).'
                        : 'Test Stripe keys cannot be saved in production. Please enter a live key (rk_live_... or sk_live_...).',
                ],
            ]);
        }

        return [
            'key_type' => $keyType,
            'mode' => $mode,
        ];
    }

    /**
     * Perform a read-only live probe against Stripe Checkout Sessions API to confirm key validity
     * and required Checkout Sessions permission before overwriting active credentials.
     */
    public function verifyLiveConnectivity(string $apiKey, bool $isAr): void
    {
        $apiBase = rtrim((string) config('payments.gateways.stripe.api_base', 'https://api.stripe.com'), '/');

        try {
            $httpRequest = Http::withToken($apiKey)
                ->timeout((int) config('payments.http_timeout_seconds', 10));

            if (!config('payments.ssl_verify', true) || app()->environment('local', 'testing')) {
                $httpRequest->withoutVerifying();
            }

            $response = $httpRequest->get("{$apiBase}/v1/checkout/sessions", ['limit' => 1]);
        } catch (ConnectionException $e) {
            Log::warning('Stripe live key validation failed due to network/TLS error.', [
                'error' => $e->getMessage(),
            ]);

            throw new HttpResponseException(response()->json([
                'status' => 'fail',
                'code' => 'ERR_STRIPE_UNREACHABLE',
                'message' => $isAr
                    ? 'تعذّر الاتصال بخوادم Stripe للتحقق من المفتاح حالياً. لم يتم تعديل الإعدادات.'
                    : 'Unable to reach Stripe servers to validate this key right now. No changes were saved.',
            ], Response::HTTP_SERVICE_UNAVAILABLE));
        }

        if ($response->status() === 401) {
            throw ValidationException::withMessages([
                'stripe_api_key' => [
                    $isAr
                        ? 'رفضت Stripe هذا المفتاح (غير صالح أو ملغى). لم يتم تعديل المفتاح الحالي.'
                        : 'Stripe rejected this API key (invalid or revoked). Your existing key was not modified.',
                ],
            ]);
        }

        if ($response->status() === 403) {
            throw ValidationException::withMessages([
                'stripe_api_key' => [
                    $isAr
                        ? 'المفتاح المقيّد يفتقد صلاحية Checkout Sessions المطلوبة في Stripe. يرجى تفعيل صلاحية Checkout Sessions (Write) والمحاولة مجدداً.'
                        : 'This Restricted Key is missing Checkout Sessions permission in Stripe. Enable Checkout Sessions (Write) and try again.',
                ],
            ]);
        }

        if (!$response->successful()) {
            Log::warning('Stripe live key validation returned unexpected HTTP status.', [
                'status' => $response->status(),
                'error_type' => $response->json('error.type'),
            ]);

            throw ValidationException::withMessages([
                'stripe_api_key' => [
                    $isAr
                        ? 'فشل التحقق من مفتاح Stripe مع بوابة الدفع. يرجى التأكد من صحة المفتاح والمحاولة مرة أخرى.'
                        : 'Could not verify this Stripe API key with Stripe. Please double-check the key and try again.',
                ],
            ]);
        }
    }

    /**
     * @return array{key_type: ?string, mode: ?string}
     */
    public function parseKeyMetadata(string $key): array
    {
        if (preg_match('/^(rk|sk)_(live|test)_/', $key, $matches)) {
            return [
                'key_type' => $matches[1] === 'rk' ? 'restricted' : 'standard',
                'mode' => $matches[2],
            ];
        }

        return ['key_type' => null, 'mode' => null];
    }

    /**
     * Send a best-effort security alert email to the Protected Owner without exposing raw secrets.
     *
     * @param list<string> $lines
     */
    public function sendOwnerAlert(string $subject, array $lines): void
    {
        try {
            $recipient = AdminCapabilities::PROTECTED_OWNER_EMAIL;
            $body = implode("\n", $lines);

            Mail::raw($body, static function ($message) use ($recipient, $subject): void {
                $message->to($recipient)->subject($subject);
            });
        } catch (\Throwable $e) {
            Log::warning('Failed to dispatch Stripe vault security alert email.', [
                'subject' => $subject,
                'error' => $e->getMessage(),
            ]);
        }
    }
}

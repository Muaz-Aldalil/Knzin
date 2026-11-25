<?php

declare(strict_types=1);

namespace App\Services\Payments;

use App\Models\AdminSecurityQuestion;
use App\Models\PaymentGatewayCredential;
use App\Models\User;
use App\Services\Admin\AdminAuditContext;
use App\Services\Admin\AdminAuditWriter;
use App\Support\AdminCapabilities;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Database\QueryException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

/**
 * Purpose: Manages encrypted-at-rest Stripe API key storage, live pre-save verification,
 *          and safe runtime credential resolution for StripeDriver with .env fallback.
 * Reused In: AdminPaymentGatewayController, StripeDriver.
 */
class StripeKeyVaultService
{
    public const GATEWAY_STRIPE = 'stripe';

    private const KEY_PATTERN = '/^(rk|sk)_(live|test)_[A-Za-z0-9]{16,}$/';

    public function __construct(
        private readonly AdminAuditWriter $auditWriter = new AdminAuditWriter()
    ) {
    }

    /**
     * Resolve active Stripe API key: encrypted DB vault first, falling back to .env config.
     */
    public function resolveSecretKey(): ?string
    {
        $record = $this->findActiveRecord();

        if ($record && !empty($record->secret_key_encrypted)) {
            try {
                $decrypted = trim(Crypt::decryptString($record->secret_key_encrypted));
                if ($decrypted !== '') {
                    return $decrypted;
                }
            } catch (DecryptException $e) {
                Log::critical('Failed to decrypt vaulted Stripe API key; falling back to environment config.', [
                    'gateway' => self::GATEWAY_STRIPE,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        $envSecret = config('payments.gateways.stripe.secret');

        return is_string($envSecret) && trim($envSecret) !== '' ? trim($envSecret) : null;
    }

    /**
     * Resolve active Stripe webhook signing secret: encrypted DB vault first, falling back to .env config.
     */
    public function resolveWebhookSecret(): ?string
    {
        $record = $this->findActiveRecord();

        if ($record && !empty($record->webhook_secret_encrypted)) {
            try {
                $decrypted = trim(Crypt::decryptString($record->webhook_secret_encrypted));
                if ($decrypted !== '') {
                    return $decrypted;
                }
            } catch (DecryptException $e) {
                Log::critical('Failed to decrypt vaulted Stripe webhook secret; falling back to environment config.', [
                    'gateway' => self::GATEWAY_STRIPE,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        $envWebhookSecret = config('payments.gateways.stripe.webhook_secret');

        return is_string($envWebhookSecret) && trim($envWebhookSecret) !== '' ? trim($envWebhookSecret) : null;
    }

    /**
     * Return strictly masked, non-secret status metadata and one security question challenge
     * for the Protected Owner dashboard card.
     *
     * @return array<string, mixed>
     */
    public function getStatusMetadata(User $owner): array
    {
        if (!$owner->isProtectedOwner()) {
            throw new AuthorizationException('Only the protected system owner may inspect payment gateway credentials.');
        }

        $record = $this->findActiveRecord();
        $envSecret = trim((string) config('payments.gateways.stripe.secret', ''));
        $envWebhookSecret = trim((string) config('payments.gateways.stripe.webhook_secret', ''));

        $source = 'none';
        $mode = null;
        $keyType = null;
        $keyLast4 = null;
        $lastVerifiedAt = null;
        $updatedAt = null;

        if ($record) {
            $source = 'vault';
            $mode = $record->mode;
            $keyType = $record->key_type;
            $keyLast4 = $record->secret_key_last4;
            $lastVerifiedAt = $record->last_verified_at?->toIso8601String();
            $updatedAt = $record->updated_at?->toIso8601String();
        } elseif ($envSecret !== '') {
            $source = 'env';
            $parsed = $this->parseKeyMetadata($envSecret);
            $mode = $parsed['mode'];
            $keyType = $parsed['key_type'];
            $keyLast4 = strlen($envSecret) >= 4 ? substr($envSecret, -4) : null;
        }

        $webhookConfigured = ($record && !empty($record->webhook_secret_encrypted)) || $envWebhookSecret !== '';

        $questions = $owner->adminSecurityQuestions()
            ->orderBy('question_index')
            ->get(['question_index', 'question_text']);

        $hasSecurityQuestions = $questions->count() >= 3;
        $challengeQuestion = null;

        if ($hasSecurityQuestions) {
            $picked = $questions->random();
            $challengeQuestion = [
                'index' => (int) $picked->question_index,
                'question_text' => (string) $picked->question_text,
            ];
        }

        $appUrl = rtrim((string) config('app.url', 'https://knzin.com'), '/');

        return [
            'gateway' => self::GATEWAY_STRIPE,
            'configured' => $source !== 'none',
            'source' => $source,
            'mode' => $mode,
            'key_type' => $keyType,
            'key_last4' => $keyLast4,
            'webhook_configured' => $webhookConfigured,
            'webhook_url' => "{$appUrl}/api/v1/payments/webhooks/stripe",
            'last_verified_at' => $lastVerifiedAt,
            'updated_at' => $updatedAt,
            'has_security_questions' => $hasSecurityQuestions,
            'security_question' => $challengeQuestion,
        ];
    }

    /**
     * Verify Protected Owner identity, security question answer, key format, and live Stripe connectivity,
     * then atomically store encrypted key + redacted audit entry.
     *
     * @return array<string, mixed>
     */
    public function rotateStripeKey(
        User $owner,
        int $questionIndex,
        string $securityAnswer,
        string $rawApiKey,
        AdminAuditContext $auditContext,
        bool $isAr = true,
        ?string $actorIp = null
    ): array {
        if (!$owner->isProtectedOwner()) {
            throw new AuthorizationException('Only the protected system owner may update payment gateway credentials.');
        }

        $questions = $owner->adminSecurityQuestions()->get();
        if ($questions->count() < 3) {
            throw new HttpResponseException(response()->json([
                'status' => 'fail',
                'code' => 'ERR_SECURITY_QUESTIONS_REQUIRED',
                'message' => $isAr
                    ? 'يلزم إعداد الأسئلة الأمنية الثلاثة للمشرف في صفحة الملف الشخصي أولاً قبل تعديل مفتاح الدفع.'
                    : 'Please configure your 3 Admin Security Questions in your Profile before updating the payment key.',
            ], Response::HTTP_CONFLICT));
        }

        /** @var AdminSecurityQuestion|null $question */
        $question = $questions->firstWhere('question_index', $questionIndex);
        if (!$question || !$question->verifyAnswer($securityAnswer)) {
            throw ValidationException::withMessages([
                'security_answer' => [
                    $isAr
                        ? 'إجابة السؤال الأمني غير صحيحة. لم يتم حفظ مفتاح Stripe.'
                        : 'Security question answer is incorrect. Stripe API key was not saved.',
                ],
            ]);
        }

        $cleanKey = trim($rawApiKey);
        $meta = $this->validateKeyFormatAndEnvironment($cleanKey, $isAr);

        // Execute live Stripe validation OUTSIDE any database transaction so DB locks are never held across network I/O
        $this->verifyLiveStripeKey($cleanKey, $isAr);

        $last4 = substr($cleanKey, -4);
        $encryptedKey = Crypt::encryptString($cleanKey);

        DB::transaction(function () use ($owner, $meta, $encryptedKey, $last4, $auditContext): void {
            $existing = PaymentGatewayCredential::where('gateway', self::GATEWAY_STRIPE)
                ->lockForUpdate()
                ->first();

            $beforeState = $existing ? [
                'source' => 'vault',
                'mode' => $existing->mode,
                'key_type' => $existing->key_type,
                'key_last4' => $existing->secret_key_last4,
            ] : [
                'source' => trim((string) config('payments.gateways.stripe.secret', '')) !== '' ? 'env' : 'none',
                'mode' => null,
                'key_type' => null,
                'key_last4' => null,
            ];

            PaymentGatewayCredential::updateOrCreate(
                ['gateway' => self::GATEWAY_STRIPE],
                [
                    'mode' => $meta['mode'],
                    'key_type' => $meta['key_type'],
                    'secret_key_encrypted' => $encryptedKey,
                    'secret_key_last4' => $last4,
                    'is_active' => true,
                    'last_verified_at' => now(),
                    'updated_by_user_id' => $owner->id,
                ]
            );

            $this->auditWriter->record(
                context: $auditContext,
                action: 'payment_gateway.stripe_key_rotated',
                targetType: 'payment_gateway',
                targetId: self::GATEWAY_STRIPE,
                beforeState: $beforeState,
                afterState: [
                    'source' => 'vault',
                    'mode' => $meta['mode'],
                    'key_type' => $meta['key_type'],
                    'key_last4' => $last4,
                    'verified_live' => true,
                ]
            );
        });

        $this->dispatchOwnerSecurityAlert($owner, $meta['mode'], $meta['key_type'], $last4, $actorIp);

        return $this->getStatusMetadata($owner);
    }

    /**
     * Validate Stripe API key prefix, structure, and production live-only guard.
     *
     * @return array{key_type: string, mode: string}
     */
    protected function validateKeyFormatAndEnvironment(string $apiKey, bool $isAr): array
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
    protected function verifyLiveStripeKey(string $apiKey, bool $isAr): void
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
     * Send a best-effort security alert email to the Protected Owner without exposing the raw key.
     */
    protected function dispatchOwnerSecurityAlert(
        User $owner,
        string $mode,
        string $keyType,
        string $last4,
        ?string $actorIp
    ): void {
        try {
            $recipient = AdminCapabilities::PROTECTED_OWNER_EMAIL;
            $timestamp = now()->toIso8601String();
            $body = implode("\n", [
                'KNZiN Security Alert: Stripe API Key Updated',
                '',
                "Actor: {$owner->email}",
                "Mode: {$mode}",
                "Key Type: {$keyType}",
                "Key Suffix: ****{$last4}",
                'IP Address: ' . ($actorIp ?: 'unknown'),
                "Time (UTC): {$timestamp}",
                '',
                'If you did not authorize this change, immediately revoke the key in Stripe Dashboard and rotate your Admin session.',
            ]);

            Mail::raw($body, static function ($message) use ($recipient): void {
                $message->to($recipient)
                    ->subject('[KNZiN Security Alert] Stripe Payment API Key Updated');
            });
        } catch (\Throwable $e) {
            Log::warning('Failed to dispatch Stripe key rotation security alert email.', [
                'error' => $e->getMessage(),
            ]);
        }
    }

    protected function findActiveRecord(): ?PaymentGatewayCredential
    {
        try {
            return PaymentGatewayCredential::where('gateway', self::GATEWAY_STRIPE)
                ->where('is_active', true)
                ->first();
        } catch (QueryException) {
            // Table may not exist yet during early bootstrap or isolated schema tests
            return null;
        }
    }

    /**
     * @return array{key_type: ?string, mode: ?string}
     */
    protected function parseKeyMetadata(string $key): array
    {
        if (preg_match('/^(rk|sk)_(live|test)_/', $key, $matches)) {
            return [
                'key_type' => $matches[1] === 'rk' ? 'restricted' : 'standard',
                'mode' => $matches[2],
            ];
        }

        return ['key_type' => null, 'mode' => null];
    }
}

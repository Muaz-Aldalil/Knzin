<?php

declare(strict_types=1);

namespace App\Services\Payments;

use App\Models\AdminSecurityQuestion;
use App\Models\PaymentGatewayCredential;
use App\Models\User;
use App\Services\Admin\AdminAuditContext;
use App\Services\Admin\AdminAuditWriter;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Database\QueryException;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

/**
 * Purpose: Manages encrypted-at-rest Stripe API key storage, Protected-Owner pause/resume controls,
 *          and safe runtime credential resolution for StripeDriver with .env fallback.
 * Reused In: AdminPaymentGatewayController, CheckoutController, PaymentController, StripeDriver.
 */
class StripeKeyVaultService
{
    public const GATEWAY_STRIPE = 'stripe';

    private const CACHE_KEY_STRIPE_PAUSED = 'payments:stripe:is_paused';

    private const PAUSE_CACHE_TTL_SECONDS = 15;

    public function __construct(
        private readonly AdminAuditWriter $auditWriter = new AdminAuditWriter(),
        private readonly StripeKeyVerifier $verifier = new StripeKeyVerifier()
    ) {
    }

    /**
     * Determine whether new Stripe checkout initiations are paused by the Protected Owner.
     * Uses a fresh DB read for authoritative checkout/pay gates and a 15-second cache for UI preview.
     */
    public function isStripePaused(bool $fresh = false): bool
    {
        if (!$fresh) {
            $cached = Cache::get(self::CACHE_KEY_STRIPE_PAUSED);
            if (is_bool($cached)) {
                return $cached;
            }
        }

        try {
            $isPaused = PaymentGatewayCredential::where('gateway', self::GATEWAY_STRIPE)
                ->where('is_paused', true)
                ->exists();
        } catch (QueryException) {
            // Never cache a DB lookup failure as unpaused
            return false;
        }

        Cache::put(self::CACHE_KEY_STRIPE_PAUSED, $isPaused, self::PAUSE_CACHE_TTL_SECONDS);

        return $isPaused;
    }

    /**
     * Invalidate the cached Stripe pause status immediately after a committed mutation.
     */
    public function flushPauseCache(): void
    {
        Cache::forget(self::CACHE_KEY_STRIPE_PAUSED);
    }

    /**
     * Resolve active Stripe API key: encrypted DB vault first, falling back to .env config.
     * Deliberately unaffected by `is_paused` so in-flight webhooks and reconciliation always finish.
     */
    public function resolveSecretKey(): ?string
    {
        $record = $this->findActiveRecord();

        if ($this->hasVaultedSecret($record) && $record) {
            try {
                $decrypted = trim(Crypt::decryptString((string) $record->secret_key_encrypted));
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
        if (!$owner->canManagePaymentGateway()) {
            throw new AuthorizationException('Only the protected system owner or an authorized payment gateway administrator may inspect payment gateway credentials.');
        }

        $record = $this->findGatewayRecord();
        $hasVaultKey = $this->hasVaultedSecret($record);
        $envSecret = trim((string) config('payments.gateways.stripe.secret', ''));
        $envWebhookSecret = trim((string) config('payments.gateways.stripe.webhook_secret', ''));

        $source = 'none';
        $mode = null;
        $keyType = null;
        $keyLast4 = null;
        $lastVerifiedAt = null;
        $updatedAt = null;

        if ($hasVaultKey && $record) {
            $source = 'vault';
            $mode = $record->mode;
            $keyType = $record->key_type;
            $keyLast4 = $record->secret_key_last4;
            $lastVerifiedAt = $record->last_verified_at?->toIso8601String();
            $updatedAt = $record->updated_at?->toIso8601String();
        } elseif ($envSecret !== '') {
            $source = 'env';
            $parsed = $this->verifier->parseKeyMetadata($envSecret);
            $mode = $parsed['mode'];
            $keyType = $parsed['key_type'];
            $keyLast4 = strlen($envSecret) >= 4 ? substr($envSecret, -4) : null;
        }

        $webhookConfigured = ($record && $record->is_active && !empty($record->webhook_secret_encrypted))
            || $envWebhookSecret !== '';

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
            'is_paused' => (bool) ($record?->is_paused ?? false),
            'paused_at' => $record?->paused_at?->toIso8601String(),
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
     * then atomically store encrypted key + redacted audit entry while preserving existing pause state.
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
        $this->assertOwnerAndVerifySecurityQuestion(
            owner: $owner,
            questionIndex: $questionIndex,
            securityAnswer: $securityAnswer,
            isAr: $isAr,
            failAr: 'إجابة السؤال الأمني غير صحيحة. لم يتم حفظ مفتاح Stripe.',
            failEn: 'Security question answer is incorrect. Stripe API key was not saved.'
        );

        $cleanKey = trim($rawApiKey);
        $meta = $this->verifier->validateFormatAndEnvironment($cleanKey, $isAr);

        // Execute live Stripe validation OUTSIDE any database transaction so DB locks are never held across network I/O
        $this->verifier->verifyLiveConnectivity($cleanKey, $isAr);

        $last4 = substr($cleanKey, -4);
        $encryptedKey = Crypt::encryptString($cleanKey);

        DB::transaction(function () use ($owner, $meta, $encryptedKey, $last4, $auditContext): void {
            $existing = PaymentGatewayCredential::where('gateway', self::GATEWAY_STRIPE)
                ->lockForUpdate()
                ->first();

            $hasExistingVaultKey = $this->hasVaultedSecret($existing);
            $preservedPaused = (bool) ($existing?->is_paused ?? false);

            $beforeState = $hasExistingVaultKey && $existing ? [
                'source' => 'vault',
                'mode' => $existing->mode,
                'key_type' => $existing->key_type,
                'key_last4' => $existing->secret_key_last4,
                'is_paused' => $preservedPaused,
            ] : [
                'source' => trim((string) config('payments.gateways.stripe.secret', '')) !== '' ? 'env' : 'none',
                'mode' => null,
                'key_type' => null,
                'key_last4' => null,
                'is_paused' => $preservedPaused,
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
                    'is_paused' => $preservedPaused,
                    'verified_live' => true,
                ]
            );
        });

        $this->flushPauseCache();

        $this->verifier->sendOwnerAlert(
            '[KNZiN Security Alert] Stripe Payment API Key Updated',
            [
                'KNZiN Security Alert: Stripe API Key Updated',
                '',
                "Actor: {$owner->email}",
                "Mode: {$meta['mode']}",
                "Key Type: {$meta['key_type']}",
                "Key Suffix: ****{$last4}",
                'IP Address: ' . ($actorIp ?: 'unknown'),
                'Time (UTC): ' . now()->toIso8601String(),
                '',
                'If you did not authorize this change, immediately revoke the key in Stripe Dashboard and rotate your Admin session.',
            ]
        );

        return $this->getStatusMetadata($owner);
    }

    /**
     * Pause or resume new Stripe checkout initiations while preserving vaulted credentials
     * and keeping in-flight webhooks/reconciliation active.
     *
     * @return array<string, mixed>
     */
    public function setStripePaused(
        User $owner,
        bool $paused,
        int $questionIndex,
        string $securityAnswer,
        AdminAuditContext $auditContext,
        bool $isAr = true,
        ?string $actorIp = null
    ): array {
        $this->assertOwnerAndVerifySecurityQuestion(
            owner: $owner,
            questionIndex: $questionIndex,
            securityAnswer: $securityAnswer,
            isAr: $isAr,
            failAr: 'إجابة السؤال الأمني غير صحيحة. لم يتم تغيير حالة بوابة الدفع.',
            failEn: 'Security question answer is incorrect. Payment gateway status was not changed.'
        );

        $stateChanged = false;

        DB::transaction(function () use ($owner, $paused, $auditContext, &$stateChanged): void {
            $existing = PaymentGatewayCredential::where('gateway', self::GATEWAY_STRIPE)
                ->lockForUpdate()
                ->first();

            $previousPaused = (bool) ($existing?->is_paused ?? false);
            if ($previousPaused === $paused) {
                return;
            }

            $stateChanged = true;
            $hasVaultKey = $this->hasVaultedSecret($existing);
            $source = $hasVaultKey
                ? 'vault'
                : (trim((string) config('payments.gateways.stripe.secret', '')) !== '' ? 'env' : 'none');

            if ($existing) {
                $existing->update([
                    'is_paused' => $paused,
                    'paused_at' => $paused ? now() : null,
                    'paused_by_user_id' => $paused ? $owner->id : null,
                ]);
            } elseif ($paused) {
                PaymentGatewayCredential::create([
                    'gateway' => self::GATEWAY_STRIPE,
                    'mode' => null,
                    'key_type' => null,
                    'secret_key_encrypted' => null,
                    'secret_key_last4' => null,
                    'is_active' => false,
                    'is_paused' => true,
                    'paused_at' => now(),
                    'paused_by_user_id' => $owner->id,
                    'updated_by_user_id' => $owner->id,
                ]);
            }

            $this->auditWriter->record(
                context: $auditContext,
                action: $paused ? 'payment_gateway.stripe_paused' : 'payment_gateway.stripe_resumed',
                targetType: 'payment_gateway',
                targetId: self::GATEWAY_STRIPE,
                beforeState: [
                    'is_paused' => $previousPaused,
                    'source' => $source,
                    'key_last4' => $hasVaultKey ? $existing?->secret_key_last4 : null,
                ],
                afterState: [
                    'is_paused' => $paused,
                    'source' => $source,
                    'key_last4' => $hasVaultKey ? $existing?->secret_key_last4 : null,
                ]
            );
        });

        $this->flushPauseCache();

        if ($stateChanged) {
            $verb = $paused ? 'PAUSED' : 'RESUMED';
            $this->verifier->sendOwnerAlert(
                "[KNZiN Security Alert] Stripe Payment Gateway {$verb}",
                [
                    "KNZiN Security Alert: Stripe Payment Gateway {$verb}",
                    '',
                    "Actor: {$owner->email}",
                    'Status: ' . ($paused ? 'Paused (new checkouts blocked; in-flight webhooks active)' : 'Active (checkouts resumed)'),
                    'IP Address: ' . ($actorIp ?: 'unknown'),
                    'Time (UTC): ' . now()->toIso8601String(),
                    '',
                    'If you did not authorize this change, immediately review your Admin session and security questions.',
                ]
            );
        }

        return $this->getStatusMetadata($owner);
    }

    protected function assertOwnerAndVerifySecurityQuestion(
        User $owner,
        int $questionIndex,
        string $securityAnswer,
        bool $isAr,
        string $failAr,
        string $failEn
    ): void {
        if (!$owner->canManagePaymentGateway()) {
            throw new AuthorizationException('Only the protected system owner or an authorized payment gateway administrator may update payment gateway credentials.');
        }

        $questions = $owner->adminSecurityQuestions()->get();
        if ($questions->count() < 3) {
            throw new HttpResponseException(response()->json([
                'status' => 'fail',
                'code' => 'ERR_SECURITY_QUESTIONS_REQUIRED',
                'message' => $isAr
                    ? 'يلزم إعداد الأسئلة الأمنية الثلاثة للمشرف في صفحة الملف الشخصي أولاً قبل تعديل إعدادات بوابة الدفع.'
                    : 'Please configure your 3 Admin Security Questions in your Profile before updating payment gateway settings.',
            ], Response::HTTP_CONFLICT));
        }

        /** @var AdminSecurityQuestion|null $question */
        $question = $questions->firstWhere('question_index', $questionIndex);
        if (!$question || !$question->verifyAnswer($securityAnswer)) {
            throw ValidationException::withMessages([
                'security_answer' => [$isAr ? $failAr : $failEn],
            ]);
        }
    }

    protected function findGatewayRecord(): ?PaymentGatewayCredential
    {
        try {
            return PaymentGatewayCredential::where('gateway', self::GATEWAY_STRIPE)->first();
        } catch (QueryException) {
            return null;
        }
    }

    protected function findActiveRecord(): ?PaymentGatewayCredential
    {
        try {
            return PaymentGatewayCredential::where('gateway', self::GATEWAY_STRIPE)
                ->where('is_active', true)
                ->first();
        } catch (QueryException) {
            return null;
        }
    }

    protected function hasVaultedSecret(?PaymentGatewayCredential $record): bool
    {
        return $record !== null
            && $record->is_active
            && is_string($record->secret_key_encrypted)
            && trim($record->secret_key_encrypted) !== '';
    }
}

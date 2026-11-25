<?php

declare(strict_types=1);

namespace App\Services;

use App\Http\Middleware\SetApiLocale;
use App\Models\User;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class GoogleAuthService
{
    public function __construct(
        protected AccountMergeService $mergeService
    ) {}

    /**
     * Check if Google OAuth mock mode is enabled for deterministic offline development.
     *
     * Mock mode accepts an arbitrary email without verification, so it is only ever
     * honoured in local/testing environments regardless of the configuration flag.
     */
    public function isMockMode(): bool
    {
        if (app()->environment('production')) {
            return false;
        }

        return (bool) config('services.google.mock', false);
    }

    /**
     * Real Google OAuth (Socialite) is not implemented. Outside mock mode this must fail
     * closed rather than authenticate a placeholder identity.
     */
    protected function failGoogleNotConfigured(): never
    {
        $isAr = \App\Http\Middleware\SetApiLocale::isArabic(request());

        throw new HttpResponseException(response()->json([
            'status' => 'fail',
            'code' => 'ERR_GOOGLE_AUTH_UNAVAILABLE',
            'message' => $isAr
                ? 'تسجيل الدخول عبر Google غير متاح حالياً. يرجى تسجيل الدخول عبر رمز التحقق بالبريد الإلكتروني.'
                : 'Google sign-in is not available. Please sign in with your email verification code.',
        ], 503));
    }

    /**
     * Generate redirect response for Google OAuth (mock or real).
     */
    public function getRedirectResponse(?string $mockEmail = null, ?string $redirect = null, ?string $referralCode = null): RedirectResponse
    {
        if ($this->isMockMode()) {
            $email = $mockEmail ?: 'mock_student_' . Str::random(5) . '@example.com';
            $name = 'طالب كنزين';
            if ($mockEmail) {
                $existingUser = User::where('email', $email)->first();
                if ($existingUser && !empty($existingUser->display_name) && $existingUser->display_name !== 'مشرف المنصة') {
                    $name = $existingUser->display_name;
                } elseif (str_contains($email, 'admin')) {
                    $name = 'معاذ الدليل';
                } elseif (str_contains($email, 'affiliate_a')) {
                    $name = 'المسوّق أ';
                } elseif (str_contains($email, 'customer_b')) {
                    $name = 'العميل ب';
                }
            }
            $params = [
                'mock_email' => $email,
                'mock_name' => $name,
                'mock_sub' => 'mock_google_sub_' . md5($email),
            ];
            if ($redirect) {
                $params['redirect'] = $redirect;
            }
            if ($referralCode) {
                $params['referral_code'] = $referralCode;
            }
            $callbackUrl = url('/api/v1/auth/google/callback') . '?' . http_build_query($params);

            return redirect()->away($callbackUrl);
        }

        $this->failGoogleNotConfigured();
    }

    /**
     * Process Google OAuth callback, authenticate or create verified user, and execute one-way merge.
     */
    public function handleCallback(Request $request): array
    {
        if ($this->isMockMode()) {
            $email = strtolower(trim((string) $request->input('mock_email', 'mock_student@example.com')));
            $name = (string) $request->input('mock_name', 'طالب كنزين');
            $providerId = (string) $request->input('mock_sub', 'mock_sub_' . md5($email));
            $avatarUrl = 'https://ui-avatars.com/api/?name=' . urlencode($name);
        } else {
            $this->failGoogleNotConfigured();
        }

        app(OtpAuthService::class)->assertNotAdminOnPublicAuth($email, true);

        // Find or create Google authenticated user
        $googleUser = User::where('email', $email)
            ->where('auth_provider', 'google')
            ->first();

        if (!$googleUser) {
            $googleUser = User::create([
                'email' => $email,
                'display_name' => $name,
                'auth_provider' => 'google',
                'provider_id' => $providerId,
                'avatar_url' => $avatarUrl,
                'status' => 'active',
                'email_verified_at' => now(),
            ]);
        } else {
            // Preserve user-customized display_name and custom uploaded avatar_url across re-logins
            $hasCustomAvatar = !empty($googleUser->avatar_url)
                && !str_contains((string) $googleUser->avatar_url, 'ui-avatars.com');

            $updateData = [
                'status' => 'active',
                'email_verified_at' => $googleUser->email_verified_at ?? now(),
                'provider_id' => $providerId,
                'avatar_url' => $hasCustomAvatar ? $googleUser->avatar_url : ($avatarUrl ?? $googleUser->avatar_url),
            ];

            $isPlaceholderName = empty($googleUser->display_name)
                || in_array($googleUser->display_name, ['ضيف', 'طالب كنزين', 'مشرف المنصة'], true);

            if (!empty($name) && $isPlaceholderName) {
                $updateData['display_name'] = $name;
            }

            $googleUser->update($updateData);
        }

        // Attach referral_code if provided and not yet attributed
        $referralCode = $request->input('referral_code') ?? $request->input('ref') ?? $request->cookie('knzin_ref') ?? $request->header('X-Referral-Code');
        if (empty($googleUser->referred_by_user_id) && !empty($referralCode)) {
            $attributionService = app(\App\Services\AffiliateAttributionService::class);
            $resolved = $attributionService->resolveReferralCode((string) $referralCode);
            if ($resolved && !$attributionService->isSelfReferral($resolved['referrer_id'], $googleUser->id, $googleUser->email)) {
                $attributionService->lockReferralOnUser($googleUser, $resolved['referrer_id'], $resolved['commission_rate_bps'] ?? null);
            }
        }

        if (!empty($googleUser->referred_by_user_id)) {
            $referrer = User::find($googleUser->referred_by_user_id);
            if ($referrer) {
                app(\App\Services\TicketMintingService::class)->mintReferralSignupBonusTickets($referrer);
            }
        }

        // Execute one-way merge: re-attribute all unverified guest orders to this verified account
        $mergeStats = $this->mergeService->mergeGuestIntoGoogle($googleUser);

        if ($googleUser->isAdmin()) {
            $challenge = app(\App\Services\Admin\AdminAuthService::class)->createChallengeForAdmin(
                $googleUser,
                $request->header('X-Device-Fingerprint'),
                $request->ip()
            );

            return array_merge($challenge, [
                'user' => $googleUser,
                'token' => null,
                'merge_stats' => $mergeStats,
            ]);
        }

        // Issue Sanctum API token for learners
        $token = $googleUser->createToken(
            'google_auth_token',
            ['learner:access']
        )->plainTextToken;

        return [
            'user' => $googleUser,
            'token' => $token,
            'merge_stats' => $mergeStats,
        ];
    }

    /**
     * Verify Google Identity Services (GSI) ID token / credential,
     * create or update user, merge guest orders, and issue Sanctum token.
     */
    public function verifyIdToken(string $idToken, ?string $referralCode = null): array
    {
        // 1. Mock fallback for local/testing environments when token is mock-prefixed or mock mode enabled
        if ($this->isMockMode() && str_starts_with($idToken, 'mock_')) {
            $email = strtolower(trim(str_replace('mock_', '', $idToken)));
            if (!str_contains($email, '@')) {
                $email = 'mock_student_' . Str::random(5) . '@example.com';
            }
            $name = 'طالب كنزين';
            $providerId = 'mock_sub_' . md5($email);
            $avatarUrl = 'https://ui-avatars.com/api/?name=' . urlencode($name);
        } else {
            $isAr = SetApiLocale::isArabic(request());
            $expectedClientId = trim((string) config('services.google.client_id', ''));

            // Fail closed whenever real Google verification is invoked without a configured Client ID
            if ($expectedClientId === '') {
                Log::error('Google Sign-In failed: GOOGLE_CLIENT_ID is empty in backend configuration.');
                $this->failGoogleNotConfigured();
            }

            // 2. Real Google token verification via Google's tokeninfo endpoint
            try {
                $response = Http::timeout(10)->get('https://oauth2.googleapis.com/tokeninfo', [
                    'id_token' => $idToken,
                ]);
            } catch (ConnectionException $e) {
                Log::error('Google tokeninfo verification network/TLS error.', [
                    'error' => $e->getMessage(),
                ]);

                throw new HttpResponseException(response()->json([
                    'status' => 'fail',
                    'code' => 'ERR_GOOGLE_AUTH_UNAVAILABLE',
                    'message' => $isAr
                        ? 'تعذّر الاتصال بخوادم Google للتحقق من حسابك حالياً. يرجى المحاولة مرة أخرى بعد لحظات.'
                        : 'Unable to reach Google servers to verify your account right now. Please try again shortly.',
                ], 503));
            }

            if ($response->failed()) {
                Log::warning('Google tokeninfo rejected ID token.', [
                    'status' => $response->status(),
                    'error' => $response->json('error'),
                    'error_description' => $response->json('error_description'),
                ]);

                throw ValidationException::withMessages([
                    'credential' => [
                        $isAr
                            ? 'رمز المصادقة من Google غير صالح أو منتهي الصلاحية.'
                            : 'Google sign-in token is invalid or expired. Please try again.',
                    ],
                ]);
            }

            $payload = $response->json();

            // Verify audience strictly matches our configured backend Client ID
            if (!is_array($payload) || ($payload['aud'] ?? '') !== $expectedClientId) {
                Log::warning('Google ID token audience mismatch.', [
                    'received_aud' => is_array($payload) ? ($payload['aud'] ?? null) : null,
                    'expected_aud' => $expectedClientId,
                ]);

                throw ValidationException::withMessages([
                    'credential' => [
                        $isAr
                            ? 'معرّف تطبيق Google غير متطابق.'
                            : 'Google application Client ID does not match server configuration.',
                    ],
                ]);
            }

            // Verify issuer
            $iss = $payload['iss'] ?? '';
            if (!in_array($iss, ['accounts.google.com', 'https://accounts.google.com'], true)) {
                throw ValidationException::withMessages([
                    'credential' => [
                        $isAr
                            ? 'جهة إصدار الرمز غير معتمدة من Google.'
                            : 'Google token issuer is not trusted.',
                    ],
                ]);
            }

            // Verify email verified
            $emailVerified = filter_var($payload['email_verified'] ?? false, FILTER_VALIDATE_BOOLEAN);
            if (!$emailVerified) {
                throw ValidationException::withMessages([
                    'credential' => [
                        $isAr
                            ? 'البريد الإلكتروني لحساب Google غير مؤكد.'
                            : 'Your Google account email address is not verified.',
                    ],
                ]);
            }

            $email = strtolower(trim((string) $payload['email']));
            $name = (string) ($payload['name'] ?? $payload['given_name'] ?? 'طالب كنزين');
            $providerId = (string) $payload['sub'];
            $avatarUrl = $payload['picture'] ?? null;
        }

        app(OtpAuthService::class)->assertNotAdminOnPublicAuth($email, true);

        // 3. Find or create user
        $user = User::where('email', $email)->first();

        if (!$user) {
            $user = User::create([
                'email' => $email,
                'display_name' => $name,
                'auth_provider' => 'google',
                'provider_id' => $providerId,
                'avatar_url' => $avatarUrl,
                'status' => 'active',
                'email_verified_at' => now(),
            ]);
        } else {
            $hasCustomAvatar = !empty($user->avatar_url)
                && !str_contains((string) $user->avatar_url, 'ui-avatars.com');

            $updateData = [
                'status' => 'active',
                'email_verified_at' => $user->email_verified_at ?? now(),
                'provider_id' => $providerId,
                'avatar_url' => $hasCustomAvatar ? $user->avatar_url : ($avatarUrl ?? $user->avatar_url),
            ];

            if ($user->auth_provider === 'guest') {
                $updateData['auth_provider'] = 'google';
            }

            $isPlaceholderName = empty($user->display_name)
                || in_array($user->display_name, ['ضيف', 'طالب كنزين', 'مشرف المنصة'], true);

            if (!empty($name) && $isPlaceholderName) {
                $updateData['display_name'] = $name;
            }

            $user->update($updateData);
        }

        if (empty($user->referred_by_user_id) && !empty($referralCode)) {
            $attributionService = app(\App\Services\AffiliateAttributionService::class);
            $resolved = $attributionService->resolveReferralCode($referralCode);
            if ($resolved && !$attributionService->isSelfReferral($resolved['referrer_id'], $user->id, $user->email)) {
                $attributionService->lockReferralOnUser($user, $resolved['referrer_id'], $resolved['commission_rate_bps'] ?? null);
            }
        }

        // 4. One-way merge: re-attribute all unverified guest orders to this verified account
        $mergeStats = $this->mergeService->mergeGuestIntoGoogle($user);

        $user->refresh();
        if (!empty($user->referred_by_user_id)) {
            $referrer = User::find($user->referred_by_user_id);
            if ($referrer) {
                app(\App\Services\TicketMintingService::class)->mintReferralSignupBonusTickets($referrer);
            }
        }

        if ($user->isAdmin()) {
            $challenge = app(\App\Services\Admin\AdminAuthService::class)->createChallengeForAdmin(
                $user,
                request()->header('X-Device-Fingerprint'),
                request()->ip()
            );

            return array_merge($challenge, [
                'user' => $user,
                'token' => null,
                'merge_stats' => $mergeStats,
            ]);
        }

        // 5. Issue Sanctum API token for learners
        $token = $user->createToken(
            'google_auth_token',
            ['learner:access']
        )->plainTextToken;

        return [
            'user' => $user,
            'token' => $token,
            'merge_stats' => $mergeStats,
        ];
    }
}


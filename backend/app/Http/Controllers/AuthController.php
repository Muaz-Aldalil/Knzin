<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\GoogleAuthService;
use App\Services\OtpAuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuthController extends ApiController
{
    public function __construct(
        protected GoogleAuthService $googleAuthService,
        protected OtpAuthService $otpAuthService
    ) {}

    /**
     * Authenticate returning learner with email and password.
     * If the account has no password yet (legacy OTP/guest user), sends a 6-digit OTP to set the password.
     */
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email', 'max:255'],
            'password' => ['required', 'string', 'min:6', 'max:128'],
            'remember_me' => ['nullable', 'boolean'],
            'referral_code' => ['nullable', 'string', 'max:64'],
        ]);

        $referralCode = $validated['referral_code'] ?? $request->input('ref') ?? $request->cookie('knzin_ref') ?? $request->header('X-Referral-Code');
        $rememberMe = (bool) ($validated['remember_me'] ?? false);

        $result = $this->otpAuthService->loginWithPassword(
            $validated['email'],
            $validated['password'],
            $request->ip(),
            is_string($referralCode) ? $referralCode : null,
            $rememberMe
        );

        if (!empty($result['requires_admin_questions'])) {
            return $this->successResponse([
                'requires_admin_questions' => true,
                'requires_otp' => false,
                'step' => $result['step'],
                'challenge_token' => $result['challenge_token'],
                'email' => $result['email'],
                'is_new_device' => $result['is_new_device'] ?? true,
                'expires_in_seconds' => $result['expires_in_seconds'],
                'dev_code' => $result['dev_code'] ?? null,
                'questions' => $result['questions'] ?? [],
                'default_questions' => $result['default_questions'] ?? [],
            ]);
        }

        if (!empty($result['requires_otp'])) {
            return $this->successResponse([
                'requires_otp' => true,
                'reason' => $result['reason'],
                'message' => $result['message'],
                'email' => $result['email'],
                'expires_in_seconds' => $result['expires_in_seconds'],
                'dev_code' => $result['dev_code'],
            ]);
        }

        return $this->successResponse([
            'requires_otp' => false,
            'token' => $result['token'],
            'remember_token' => $result['remember_token'] ?? null,
            'user' => self::formatUserPayload($result['user']),
            'merge_stats' => $result['merge_stats'],
        ]);
    }

    /**
     * Authenticate returning learner in 1 click using a valid 30-day device remember token.
     */
    public function loginRemembered(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'remember_token' => ['required', 'string', 'max:255'],
            'referral_code' => ['nullable', 'string', 'max:64'],
        ]);

        $referralCode = $validated['referral_code'] ?? $request->input('ref') ?? $request->cookie('knzin_ref') ?? $request->header('X-Referral-Code');

        $result = $this->otpAuthService->loginWithRememberToken(
            $validated['remember_token'],
            is_string($referralCode) ? $referralCode : null
        );

        if (!empty($result['requires_admin_questions'])) {
            return $this->successResponse([
                'requires_admin_questions' => true,
                'step' => $result['step'],
                'challenge_token' => $result['challenge_token'],
                'email' => $result['email'],
                'is_new_device' => $result['is_new_device'] ?? true,
                'expires_in_seconds' => $result['expires_in_seconds'],
                'dev_code' => $result['dev_code'] ?? null,
                'questions' => $result['questions'] ?? [],
                'default_questions' => $result['default_questions'] ?? [],
            ]);
        }

        return $this->successResponse([
            'token' => $result['token'],
            'user' => self::formatUserPayload($result['user']),
            'merge_stats' => $result['merge_stats'],
        ]);
    }

    /**
     * Revoke a saved device remember token when the user removes a remembered account from the login screen.
     */
    public function revokeRemembered(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'remember_token' => ['required', 'string', 'max:255'],
        ]);

        $revoked = $this->otpAuthService->revokeRememberToken($validated['remember_token']);

        return $this->successResponse([
            'revoked' => $revoked,
        ]);
    }

    /**
     * Register a new learner account with email and password, sending a 6-digit verification OTP.
     */
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email', 'max:255'],
            'display_name' => ['nullable', 'string', 'max:120'],
            'password' => ['required', 'string', 'min:8', 'max:128', 'confirmed'],
            'referral_code' => ['nullable', 'string', 'max:64'],
        ]);

        $referralCode = $validated['referral_code'] ?? $request->input('ref') ?? $request->cookie('knzin_ref') ?? $request->header('X-Referral-Code');

        $result = $this->otpAuthService->initiateRegistration(
            $validated['email'],
            $validated['password'],
            $validated['display_name'] ?? null,
            $request->ip(),
            is_string($referralCode) ? $referralCode : null
        );

        return $this->successResponse([
            'requires_otp' => true,
            'reason' => $result['reason'],
            'message' => $result['message'],
            'email' => $result['email'],
            'expires_in_seconds' => $result['expires_in_seconds'],
            'dev_code' => $result['dev_code'],
        ]);
    }

    /**
     * Request a 6-digit OTP to restore/reset a forgotten learner password.
     */
    public function forgotPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email', 'max:255'],
        ]);

        $result = $this->otpAuthService->sendPasswordResetOtp(
            $validated['email'],
            $request->ip()
        );

        return $this->successResponse([
            'message' => 'تم إرسال رمز استعادة كلمة المرور المكون من 6 أرقام إلى بريدك الإلكتروني.',
            'email' => $result['email'],
            'expires_in_seconds' => $result['expires_in_seconds'],
            'dev_code' => $result['dev_code'],
        ]);
    }

    /**
     * Verify 6-digit OTP and set a new password for the learner account.
     */
    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email', 'max:255'],
            'code' => ['required', 'string', 'min:6', 'max:6'],
            'password' => ['required', 'string', 'min:8', 'max:128', 'confirmed'],
            'referral_code' => ['nullable', 'string', 'max:64'],
            'device_fingerprint' => ['nullable', 'string', 'max:128'],
        ]);

        $referralCode = $validated['referral_code'] ?? $request->input('ref') ?? $request->cookie('knzin_ref') ?? $request->header('X-Referral-Code');
        $deviceFp = $validated['device_fingerprint'] ?? $request->header('X-Device-Fingerprint');

        $result = $this->otpAuthService->resetPasswordWithOtp(
            $validated['email'],
            $validated['code'],
            $validated['password'],
            is_string($referralCode) ? $referralCode : null,
            is_string($deviceFp) ? $deviceFp : null
        );

        return $this->successResponse([
            'message' => 'تم تحديث كلمة المرور بنجاح وتسجيل دخولك.',
            'token' => $result['token'],
            'user' => self::formatUserPayload($result['user']),
            'merge_stats' => $result['merge_stats'],
        ]);
    }

    /**
     * Authenticate or register guest buyer and issue Sanctum token.
     */
    public function guest(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email', 'max:255'],
            'referral_code' => ['nullable', 'string', 'max:64'],
        ]);

        $email = strtolower(trim($validated['email']));

        $user = User::where('email', $email)
            ->where('status', 'active')
            ->first();

        if ($user) {
            $code = ($user->auth_provider === 'google') ? 'AUTH_GOOGLE_ACCOUNT_EXISTS' : 'AUTH_ACCOUNT_EXISTS';
            return $this->failResponse(
                $code,
                'هذا البريد الإلكتروني مسجل بحساب مسبقاً. يرجى تسجيل الدخول للوصول إلى حسابك.',
                [],
                Response::HTTP_CONFLICT
            );
        } else {
            // Unverified guest preview sessions do NOT lock permanent referral attribution;
            // attribution is locked only upon paid order fulfillment or verified OTP registration.
            $user = User::create([
                'email' => $email,
                'display_name' => 'ضيف',
                'auth_provider' => 'guest',
                'status' => 'active',
                'referred_by_user_id' => null,
            ]);
        }

        $user->tokens()->where('name', 'guest_session_token')->delete();
        $token = $user->createToken('guest_session_token', ['guest:preview'], now()->addHours(24))->plainTextToken;

        return $this->successResponse([
            'token' => $token,
            'user' => self::formatUserPayload($user),
        ]);
    }

    /**
     * Format authoritative user profile payload consistently across auth and profile endpoints.
     *
     * @return array<string, mixed>
     */
    public static function formatUserPayload(User $user): array
    {
        $isAdmin = $user->isAdmin();
        $questionsCount = $isAdmin ? $user->adminSecurityQuestions()->count() : 0;

        return [
            'id' => $user->id,
            'email' => $user->email,
            'display_name' => $user->display_name,
            'displayName' => $user->display_name,
            'avatar_url' => $user->avatar_url,
            'avatarUrl' => $user->avatar_url,
            'learner_code' => $user->learner_code,
            'learnerCode' => $user->learner_code,
            'auth_provider' => $user->auth_provider,
            'authProvider' => $user->auth_provider,
            'is_verified' => $user->isVerified(),
            'isVerified' => $user->isVerified(),
            'has_password' => $user->hasPassword(),
            'hasPassword' => $user->hasPassword(),
            'is_admin' => $isAdmin,
            'isAdmin' => $isAdmin,
            'is_influencer' => $user->isInfluencer(),
            'isInfluencer' => $user->isInfluencer(),
            'can_explore_all_courses' => $user->canExploreAllCourses(),
            'canExploreAllCourses' => $user->canExploreAllCourses(),
            'is_protected_owner' => $user->isProtectedOwner(),
            'is_permanent_admin' => $user->isPermanentAdmin(),
            'isPermanentAdmin' => $user->isPermanentAdmin(),
            'can_manage_payment_gateway' => $user->canManagePaymentGateway(),
            'security_questions_count' => $questionsCount,
            'has_security_questions' => $isAdmin && $questionsCount >= 3,
            'country_code' => $user->country_code,
            'preferred_locale' => $user->preferred_locale ?? 'ar',
            'preferredLocale' => $user->preferred_locale ?? 'ar',
            'preferred_theme' => $user->preferred_theme ?? 'dark',
            'preferredTheme' => $user->preferred_theme ?? 'dark',
            'has_completed_interest_quiz' => $user->interest_quiz_completed_at !== null,
        ];
    }

    /**
     * Request a one-time password code sent to user email.
     */
    public function sendOtp(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email', 'max:255'],
            'password' => ['nullable', 'string', 'min:8', 'max:128'],
            'display_name' => ['nullable', 'string', 'max:120'],
            'referral_code' => ['nullable', 'string', 'max:64'],
        ]);

        $referralCode = $validated['referral_code'] ?? $request->input('ref') ?? $request->cookie('knzin_ref') ?? $request->header('X-Referral-Code');

        $result = $this->otpAuthService->sendOtp(
            $validated['email'],
            $request->ip(),
            $validated['password'] ?? null,
            $validated['display_name'] ?? null,
            false,
            is_string($referralCode) ? $referralCode : null
        );

        return $this->successResponse([
            'message' => 'تم إرسال رمز التحقق إلى بريدك الإلكتروني بنجاح.',
            'email' => $result['email'],
            'expires_in_seconds' => $result['expires_in_seconds'],
            'dev_code' => $result['dev_code'],
        ]);
    }

    /**
     * Validate one-time password code and issue authenticated web session token.
     */
    public function verifyOtp(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email', 'max:255'],
            'code' => ['required', 'string', 'min:6', 'max:6'],
            'password' => ['nullable', 'string', 'min:8', 'max:128'],
            'remember_me' => ['nullable', 'boolean'],
            'referral_code' => ['nullable', 'string', 'max:64'],
            'device_fingerprint' => ['nullable', 'string', 'max:128'],
        ]);

        $referralCode = $validated['referral_code'] ?? $request->input('ref') ?? $request->cookie('knzin_ref') ?? $request->header('X-Referral-Code');
        $deviceFp = $validated['device_fingerprint'] ?? $request->header('X-Device-Fingerprint');
        $rememberMe = (bool) ($validated['remember_me'] ?? false);

        $result = $this->otpAuthService->verifyOtp(
            $validated['email'],
            $validated['code'],
            is_string($referralCode) ? $referralCode : null,
            is_string($deviceFp) ? $deviceFp : null,
            $validated['password'] ?? null,
            false,
            $rememberMe
        );

        $user = $result['user'];

        return $this->successResponse([
            'token' => $result['token'],
            'remember_token' => $result['remember_token'] ?? null,
            'user' => self::formatUserPayload($user),
            'merge_stats' => $result['merge_stats'],
        ]);
    }

    /**
     * Get current authenticated user profile.
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        if (!$user) {
            return $this->failResponse('ERR_UNAUTHORIZED', 'Unauthenticated', [], Response::HTTP_UNAUTHORIZED);
        }

        return $this->successResponse([
            'user' => self::formatUserPayload($user),
        ]);
    }

    /**
     * Invalidate current authenticated session token.
     */
    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user) {
            $user->currentAccessToken()?->delete();
        }

        return $this->successResponse([
            'message' => 'تم تسجيل الخروج بنجاح.',
        ]);
    }

    /**
     * Expose public Google Identity Services client configuration so the frontend
     * always matches backend GOOGLE_CLIENT_ID without hardcoded build-time fallbacks.
     */
    public function googleConfig(): JsonResponse
    {
        $clientId = trim((string) config('services.google.client_id', ''));

        $isEnabled = $clientId !== '';

        return $this->successResponse([
            'enabled' => $isEnabled,
            'client_id' => $isEnabled ? $clientId : null,
        ], Response::HTTP_OK, [
            'Cache-Control' => $isEnabled
                ? 'public, max-age=30, stale-while-revalidate=60'
                : 'no-store, no-cache, must-revalidate, max-age=0',
        ]);
    }

    /**
     * Redirect to Google OAuth consent screen or local mock callback.
     */
    public function googleRedirect(Request $request): RedirectResponse
    {
        return $this->googleAuthService->getRedirectResponse(
            $request->input('mock_email'),
            $request->input('redirect'),
            $request->input('referral_code') ?? $request->input('ref') ?? $request->cookie('knzin_ref') ?? $request->header('X-Referral-Code')
        );
    }

    /**
     * Handle Google OAuth callback, issue token, and redirect to frontend.
     */
    public function googleCallback(Request $request): RedirectResponse
    {
        $result = $this->googleAuthService->handleCallback($request);
        $frontendUrl = config('app.frontend_url', 'http://localhost:3000');

        if (!empty($result['requires_admin_questions'])) {
            $challengeParams = [
                'admin_challenge' => $result['challenge_token'],
                'step' => $result['step'],
                'email' => $result['email'],
                'questions_b64' => base64_encode((string) json_encode(
                    ($result['step'] === 'setup_security_questions')
                        ? ($result['default_questions'] ?? [])
                        : ($result['questions'] ?? [])
                )),
            ];
            if (!empty($result['dev_code'])) {
                $challengeParams['dev_code'] = $result['dev_code'];
            }
            if ($request->filled('redirect')) {
                $challengeParams['redirect'] = $request->input('redirect');
            }

            $loginChallengeUrl = rtrim($frontendUrl, '/') . '/ar/admin/login?' . http_build_query($challengeParams);
            return redirect()->away($loginChallengeUrl);
        }

        $params = [
            'token' => $result['token'],
            'email' => $result['user']->email,
            'name' => $result['user']->display_name,
            'merged_orders' => $result['merge_stats']['merged_orders_count'] ?? 0,
        ];

        if ($request->filled('redirect')) {
            $params['redirect'] = $request->input('redirect');
        }

        $redirectUrl = rtrim($frontendUrl, '/') . '/ar/auth/callback?' . http_build_query($params);

        return redirect()->away($redirectUrl);
    }

    /**
     * Verify Google Identity Services ID token (credential), authenticate or create user,
     * merge guest orders, and return Sanctum token (or Admin Security Questions challenge for admins).
     */
    public function googleVerifyToken(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'credential' => ['nullable', 'string'],
            'id_token' => ['nullable', 'string'],
            'referral_code' => ['nullable', 'string', 'max:64'],
        ]);

        $token = $validated['credential'] ?? $validated['id_token'] ?? null;

        if (!$token) {
            $isAr = \App\Http\Middleware\SetApiLocale::isArabic($request);

            return $this->failResponse(
                'VALIDATION_ERROR',
                $isAr ? 'رمز التحقق من Google مطلوب.' : 'Google verification credential is required.',
                ['credential' => [$isAr ? 'حقل رمز التحقق من Google مطلوب.' : 'The credential field is required.']],
                Response::HTTP_UNPROCESSABLE_ENTITY
            );
        }

        $referralCode = $validated['referral_code'] ?? $request->input('ref') ?? $request->cookie('knzin_ref') ?? $request->header('X-Referral-Code');

        $result = $this->googleAuthService->verifyIdToken(
            $token,
            is_string($referralCode) ? $referralCode : null
        );
        $user = $result['user'];

        if (!empty($result['requires_admin_questions'])) {
            return $this->successResponse([
                'requires_admin_questions' => true,
                'step' => $result['step'],
                'challenge_token' => $result['challenge_token'],
                'email' => $result['email'],
                'is_new_device' => $result['is_new_device'] ?? true,
                'ip_address' => $result['ip_address'] ?? $request->ip(),
                'device_fingerprint' => $result['device_fingerprint'] ?? null,
                'expires_in_seconds' => $result['expires_in_seconds'],
                'dev_code' => $result['dev_code'] ?? null,
                'questions' => $result['questions'] ?? [],
                'default_questions' => $result['default_questions'] ?? [],
                'user' => self::formatUserPayload($user),
                'merge_stats' => $result['merge_stats'],
            ]);
        }

        return $this->successResponse([
            'token' => $result['token'],
            'user' => self::formatUserPayload($user),
            'merge_stats' => $result['merge_stats'],
        ]);
    }
}

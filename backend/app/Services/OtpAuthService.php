<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Order;
use App\Models\User;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\PersonalAccessToken;

class OtpAuthService
{
    public const CODE_TTL_SECONDS = 600; // 10 minutes
    public const MAX_VERIFY_ATTEMPTS = 5;
    public const MAX_SEND_RATE = 5; // 5 send requests per 10 minutes
    public const MAX_PASSWORD_ATTEMPTS = 5;
    public const PASSWORD_LOCKOUT_SECONDS = 600; // 10 minutes
    public const REMEMBER_TOKEN_TTL_DAYS = 30;
    public const DEMO_STUDENT_EMAIL = 'mock_student@example.com';
    public const DEMO_STUDENT_PASSWORD = 'Student@123456';

    public function __construct(
        protected AccountMergeService $mergeService
    ) {}

    /**
     * Assert that administrative accounts (`admin@knzin.com` or any user with `$user->isAdmin()`)
     * authenticate exclusively through the dedicated Admin login portal (`/admin/login`).
     */
    public function assertNotAdminOnPublicAuth(string $email, bool $allowGoogleAdmins = false): void
    {
        $normalizedEmail = strtolower(trim($email));

        if ($normalizedEmail === 'admin@knzin.com') {
            $this->throwAdminPortalRequired();
        }

        if ($allowGoogleAdmins) {
            return;
        }

        $user = User::where('email', $normalizedEmail)
            ->where('auth_provider', '!=', 'guest')
            ->where('status', 'active')
            ->first();

        if ($user && $user->isAdmin()) {
            $this->throwAdminPortalRequired();
        }
    }

    protected function throwAdminPortalRequired(): never
    {
        throw new HttpResponseException(response()->json([
            'status' => 'fail',
            'code' => 'AUTH_ADMIN_PORTAL_REQUIRED',
            'redirect_to' => '/admin/login',
            'message' => 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
            'error' => [
                'code' => 'AUTH_ADMIN_PORTAL_REQUIRED',
                'redirect_to' => '/admin/login',
                'message' => 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
            ],
        ], 403));
    }

    /**
     * Determine whether demo student helpers are enabled in the current environment.
     */
    public function isDemoStudentAllowed(string $normalizedEmail): bool
    {
        if (app()->isProduction() || $normalizedEmail !== self::DEMO_STUDENT_EMAIL) {
            return false;
        }

        return app()->environment('testing');
    }

    /**
     * Ensure the demo student account exists with its default password in local/testing environments.
     */
    public function ensureDemoStudentAccount(): User
    {
        $email = self::DEMO_STUDENT_EMAIL;
        $user = User::where('email', $email)
            ->where('auth_provider', '!=', 'guest')
            ->first();

        if (!$user) {
            $user = User::create([
                'email' => $email,
                'password' => Hash::make(self::DEMO_STUDENT_PASSWORD),
                'password_set_at' => now(),
                'display_name' => 'طالب كنزين',
                'auth_provider' => 'google',
                'provider_id' => 'email_otp_' . md5($email),
                'status' => 'active',
                'email_verified_at' => now(),
            ]);
        } elseif (!$user->hasPassword()) {
            $user->update([
                'password' => Hash::make(self::DEMO_STUDENT_PASSWORD),
                'password_set_at' => now(),
                'status' => 'active',
                'email_verified_at' => $user->email_verified_at ?? now(),
            ]);
        }

        $this->ensureMockStudentData($user);

        return $user;
    }

    /**
     * Authenticate a returning learner with email and password, or initiate one-time OTP password setup
     * if the account exists from before passwords were introduced (or as a guest buyer).
     */
    public function loginWithPassword(
        string $email,
        string $password,
        ?string $clientIp = null,
        ?string $referralCode = null,
        bool $rememberMe = false
    ): array {
        $normalizedEmail = strtolower(trim($email));
        $this->assertNotAdminOnPublicAuth($normalizedEmail);

        if (app()->isProduction() && in_array($normalizedEmail, [self::DEMO_STUDENT_EMAIL, 'demo@knzin.com'], true)) {
            app(\App\Services\Admin\AdminAuthService::class)->purgeDemoPrivilegesInProduction();
            throw ValidationException::withMessages([
                'email' => ['البريد الإلكتروني أو كلمة المرور غير صحيحة.'],
            ]);
        }

        $lockKey = 'learner_pwd_attempts:' . sha1($normalizedEmail);
        $failedAttempts = (int) Cache::get($lockKey, 0);
        if ($failedAttempts >= self::MAX_PASSWORD_ATTEMPTS) {
            throw ValidationException::withMessages([
                'email' => ['تم تجاوز عدد محاولات تسجيل الدخول المسموح بها. يرجى المحاولة بعد 10 دقائق أو استعادة كلمة المرور.'],
            ]);
        }

        if ($this->isDemoStudentAllowed($normalizedEmail)) {
            $this->ensureDemoStudentAccount();
        }

        $user = User::where('email', $normalizedEmail)
            ->where('auth_provider', '!=', 'guest')
            ->where('status', 'active')
            ->first();

        $guestUser = User::where('email', $normalizedEmail)
            ->where('auth_provider', 'guest')
            ->where('status', 'active')
            ->first();

        if (!$user && !$guestUser) {
            Cache::put($lockKey, $failedAttempts + 1, self::PASSWORD_LOCKOUT_SECONDS);
            throw ValidationException::withMessages([
                'email' => ['البريد الإلكتروني أو كلمة المرور غير صحيحة. إذا لم يكن لديك حساب، يرجى إنشاء حساب جديد.'],
            ]);
        }

        // Legacy passwordless user or guest buyer: send 6-digit OTP to verify email ownership and set this password
        if (!$user || !$user->hasPassword()) {
            if (mb_strlen($password) < 8) {
                throw ValidationException::withMessages([
                    'password' => ['يجب أن تتكون كلمة المرور الجديدة من 8 أحرف على الأقل.'],
                ]);
            }

            if ($user && $user->isAdmin()) {
                return app(\App\Services\Admin\AdminAuthService::class)->createChallengeForAdmin(
                    $user,
                    request()->header('X-Device-Fingerprint'),
                    $clientIp,
                    Hash::make($password)
                );
            }

            $otpResult = $this->sendOtp($normalizedEmail, $clientIp, $password, null, false, $referralCode);

            return [
                'requires_otp' => true,
                'reason' => 'password_setup_required',
                'message' => 'لتأمين حسابك بكلمة المرور هذه، تم إرسال رمز تحقق من 6 أرقام إلى بريدك الإلكتروني.',
                'email' => $normalizedEmail,
                'expires_in_seconds' => $otpResult['expires_in_seconds'],
                'dev_code' => $otpResult['dev_code'],
            ];
        }

        if (!Hash::check($password, (string) $user->password)) {
            Cache::put($lockKey, $failedAttempts + 1, self::PASSWORD_LOCKOUT_SECONDS);
            throw ValidationException::withMessages([
                'password' => ['البريد الإلكتروني أو كلمة المرور غير صحيحة.'],
            ]);
        }

        Cache::forget($lockKey);

        if (!$user->email_verified_at) {
            $user->update(['email_verified_at' => now()]);
        }

        if (empty($user->referred_by_user_id) && !empty($referralCode)) {
            $this->applyReferralCode($user, $referralCode);
        }

        $mergeStats = $this->mergeService->mergeGuestIntoGoogle($user);

        if ($user->isAdmin()) {
            $challenge = app(\App\Services\Admin\AdminAuthService::class)->createChallengeForAdmin(
                $user,
                request()->header('X-Device-Fingerprint'),
                $clientIp
            );

            return array_merge($challenge, [
                'requires_otp' => false,
                'user' => $user,
                'token' => null,
                'remember_token' => null,
                'merge_stats' => $mergeStats,
            ]);
        }

        $token = $user->createToken('learner_session_token', ['learner:access'])->plainTextToken;
        $rememberToken = null;

        if ($rememberMe) {
            $user->tokens()
                ->where('name', 'learner_remember_token')
                ->where('expires_at', '<', now())
                ->delete();

            $rememberToken = $user->createToken(
                'learner_remember_token',
                ['learner:remember'],
                now()->addDays(self::REMEMBER_TOKEN_TTL_DAYS)
            )->plainTextToken;
        }

        return [
            'requires_otp' => false,
            'user' => $user,
            'token' => $token,
            'remember_token' => $rememberToken,
            'merge_stats' => $mergeStats,
        ];
    }

    /**
     * Authenticate a returning learner in one click using a valid 30-day device remember token.
     */
    public function loginWithRememberToken(
        string $rawRememberToken,
        ?string $referralCode = null
    ): array {
        $accessToken = PersonalAccessToken::findToken(trim($rawRememberToken));

        if (
            !$accessToken ||
            $accessToken->name !== 'learner_remember_token' ||
            !$accessToken->can('learner:remember')
        ) {
            throw new HttpResponseException(response()->json([
                'status' => 'fail',
                'code' => 'AUTH_REMEMBER_TOKEN_INVALID',
                'message' => 'انتهت صلاحية الدخول السريع لهذا الحساب. يرجى إدخال كلمة المرور للمتابعة.',
                'error' => [
                    'code' => 'AUTH_REMEMBER_TOKEN_INVALID',
                    'message' => 'انتهت صلاحية الدخول السريع لهذا الحساب. يرجى إدخال كلمة المرور للمتابعة.',
                ],
            ], 401));
        }

        if ($accessToken->expires_at && $accessToken->expires_at->isPast()) {
            $accessToken->delete();
            throw new HttpResponseException(response()->json([
                'status' => 'fail',
                'code' => 'AUTH_REMEMBER_TOKEN_EXPIRED',
                'message' => 'انتهت صلاحية تذكر الحساب (30 يوماً). يرجى تسجيل الدخول بكلمة المرور.',
                'error' => [
                    'code' => 'AUTH_REMEMBER_TOKEN_EXPIRED',
                    'message' => 'انتهت صلاحية تذكر الحساب (30 يوماً). يرجى تسجيل الدخول بكلمة المرور.',
                ],
            ], 401));
        }

        $user = $accessToken->tokenable;
        if (!($user instanceof User) || $user->status !== 'active') {
            $accessToken->delete();
            throw new HttpResponseException(response()->json([
                'status' => 'fail',
                'code' => 'AUTH_REMEMBER_TOKEN_INVALID',
                'message' => 'الحساب غير نشط أو غير متاح.',
                'error' => [
                    'code' => 'AUTH_REMEMBER_TOKEN_INVALID',
                    'message' => 'الحساب غير نشط أو غير متاح.',
                ],
            ], 401));
        }

        $this->assertNotAdminOnPublicAuth($user->email);

        if (
            $user->password_set_at &&
            $accessToken->created_at &&
            $user->password_set_at->gt($accessToken->created_at->copy()->addSeconds(2))
        ) {
            $accessToken->delete();
            throw new HttpResponseException(response()->json([
                'status' => 'fail',
                'code' => 'AUTH_REMEMBER_TOKEN_EXPIRED',
                'message' => 'تم تغيير كلمة المرور مؤخراً. يرجى تسجيل الدخول بكلمة المرور الجديدة.',
                'error' => [
                    'code' => 'AUTH_REMEMBER_TOKEN_EXPIRED',
                    'message' => 'تم تغيير كلمة المرور مؤخراً. يرجى تسجيل الدخول بكلمة المرور الجديدة.',
                ],
            ], 401));
        }

        $accessToken->forceFill([
            'last_used_at' => now(),
            'expires_at' => now()->addDays(self::REMEMBER_TOKEN_TTL_DAYS),
        ])->save();

        if (empty($user->referred_by_user_id) && !empty($referralCode)) {
            $this->applyReferralCode($user, $referralCode);
        }

        $mergeStats = $this->mergeService->mergeGuestIntoGoogle($user);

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

        $sessionToken = $user->createToken('learner_session_token', ['learner:access'])->plainTextToken;

        return [
            'user' => $user,
            'token' => $sessionToken,
            'merge_stats' => $mergeStats,
        ];
    }

    /**
     * Revoke a saved device remember token when the user removes their remembered account card.
     */
    public function revokeRememberToken(string $rawRememberToken): bool
    {
        $accessToken = PersonalAccessToken::findToken(trim($rawRememberToken));
        if ($accessToken && $accessToken->name === 'learner_remember_token') {
            $accessToken->delete();
            return true;
        }

        return false;
    }

    /**
     * Initiate new learner account registration with email + password and send 6-digit verification OTP.
     */
    public function initiateRegistration(
        string $email,
        string $password,
        ?string $displayName = null,
        ?string $clientIp = null,
        ?string $referralCode = null
    ): array {
        $normalizedEmail = strtolower(trim($email));
        $this->assertNotAdminOnPublicAuth($normalizedEmail);

        if (app()->isProduction() && in_array($normalizedEmail, [self::DEMO_STUDENT_EMAIL, 'demo@knzin.com'], true)) {
            app(\App\Services\Admin\AdminAuthService::class)->purgeDemoPrivilegesInProduction();
            throw ValidationException::withMessages([
                'email' => ['البريد الإلكتروني أو كلمة المرور غير صحيحة.'],
            ]);
        }

        $existingUser = User::where('email', $normalizedEmail)
            ->where('auth_provider', '!=', 'guest')
            ->where('status', 'active')
            ->first();

        if ($existingUser && $existingUser->hasPassword()) {
            throw new HttpResponseException(response()->json([
                'status' => 'fail',
                'code' => 'AUTH_ACCOUNT_EXISTS',
                'message' => 'هذا البريد الإلكتروني مسجل بحساب مسبقاً. يرجى تسجيل الدخول بكلمة المرور الخاصة بك.',
                'error' => [
                    'code' => 'AUTH_ACCOUNT_EXISTS',
                    'message' => 'هذا البريد الإلكتروني مسجل بحساب مسبقاً. يرجى تسجيل الدخول بكلمة المرور الخاصة بك.',
                ],
            ], 409));
        }

        $otpResult = $this->sendOtp($normalizedEmail, $clientIp, $password, $displayName, false, $referralCode);

        return [
            'requires_otp' => true,
            'reason' => 'registration_verification',
            'message' => 'تم إرسال رمز التحقق المكون من 6 أرقام إلى بريدك الإلكتروني لتأكيد الحساب.',
            'email' => $normalizedEmail,
            'expires_in_seconds' => $otpResult['expires_in_seconds'],
            'dev_code' => $otpResult['dev_code'],
        ];
    }

    /**
     * Initiate password recovery by sending a 6-digit OTP to an existing learner's email.
     */
    public function sendPasswordResetOtp(string $email, ?string $clientIp = null): array
    {
        $normalizedEmail = strtolower(trim($email));
        $this->assertNotAdminOnPublicAuth($normalizedEmail);

        if (app()->isProduction() && in_array($normalizedEmail, [self::DEMO_STUDENT_EMAIL, 'demo@knzin.com'], true)) {
            app(\App\Services\Admin\AdminAuthService::class)->purgeDemoPrivilegesInProduction();
            throw ValidationException::withMessages([
                'email' => ['البريد الإلكتروني أو كلمة المرور غير صحيحة.'],
            ]);
        }

        $userExists = User::where('email', $normalizedEmail)
            ->where('status', 'active')
            ->exists();

        if (!$userExists && !$this->isDemoStudentAllowed($normalizedEmail)) {
            throw ValidationException::withMessages([
                'email' => ['لا يوجد حساب نشط مسجل بهذا البريد الإلكتروني.'],
            ]);
        }

        return $this->sendOtp($normalizedEmail, $clientIp);
    }

    /**
     * Verify 6-digit OTP and reset the learner's password, revoking old tokens and issuing a fresh session.
     */
    public function resetPasswordWithOtp(
        string $email,
        string $code,
        string $newPassword,
        ?string $referralCode = null,
        ?string $deviceFingerprint = null
    ): array {
        $normalizedEmail = strtolower(trim($email));
        $this->assertNotAdminOnPublicAuth($normalizedEmail);

        if (app()->isProduction() && in_array($normalizedEmail, [self::DEMO_STUDENT_EMAIL, 'demo@knzin.com'], true)) {
            app(\App\Services\Admin\AdminAuthService::class)->purgeDemoPrivilegesInProduction();
            throw ValidationException::withMessages([
                'email' => ['البريد الإلكتروني أو كلمة المرور غير صحيحة.'],
            ]);
        }

        $result = $this->verifyOtp(
            $normalizedEmail,
            $code,
            $referralCode,
            $deviceFingerprint,
            $newPassword,
            true
        );

        return $result;
    }

    /**
     * Generate, cache, and transmit a 6-digit OTP code to the requested email.
     */
    public function sendOtp(
        string $email,
        ?string $clientIp = null,
        ?string $pendingPlainPassword = null,
        ?string $pendingDisplayName = null,
        bool $allowAdminInternal = false,
        ?string $pendingReferralCode = null
    ): array {
        $normalizedEmail = strtolower(trim($email));

        if (!$allowAdminInternal) {
            $this->assertNotAdminOnPublicAuth($normalizedEmail);
        }

        // 1. Rate-limiting check per email
        $rateKey = 'otp_rate:' . sha1($normalizedEmail);
        $attempts = (int) Cache::get($rateKey, 0);

        if ($attempts >= self::MAX_SEND_RATE) {
            throw ValidationException::withMessages([
                'email' => ['تم تجاوز الحد الأقصى لإرسال الرموز. يرجى المحاولة بعد بضع دقائق.'],
            ]);
        }

        Cache::put($rateKey, $attempts + 1, self::CODE_TTL_SECONDS);

        // 2. Cryptographically secure 6-digit integer
        $code = (string) random_int(100000, 999999);
        $codeHash = hash('sha256', $code);

        $cacheKey = 'otp_auth:' . sha1($normalizedEmail);
        $existingCached = Cache::get($cacheKey);
        $pendingPasswordHash = $pendingPlainPassword !== null
            ? Hash::make($pendingPlainPassword)
            : (is_array($existingCached) ? ($existingCached['password_hash'] ?? null) : null);
        $resolvedDisplayName = $pendingDisplayName !== null
            ? trim($pendingDisplayName)
            : (is_array($existingCached) ? ($existingCached['display_name'] ?? null) : null);
        $resolvedReferralCode = ($pendingReferralCode !== null && trim($pendingReferralCode) !== '')
            ? trim($pendingReferralCode)
            : (is_array($existingCached) ? ($existingCached['referral_code'] ?? null) : null);

        // 3. Cache the OTP with preserved attempt counter (capped at MAX_VERIFY_ATTEMPTS - 1 so a legitimate resend gets 1 valid try)
        $preservedAttempts = is_array($existingCached)
            ? min((int) ($existingCached['attempts'] ?? 0), self::MAX_VERIFY_ATTEMPTS - 1)
            : 0;
        Cache::put($cacheKey, [
            'hash' => $codeHash,
            'attempts' => $preservedAttempts,
            'password_hash' => $pendingPasswordHash,
            'display_name' => $resolvedDisplayName,
            'referral_code' => $resolvedReferralCode,
            'created_at' => now()->timestamp,
        ], self::CODE_TTL_SECONDS);

        // 4. Send OTP email via configured Laravel Mailer (Google SMTP / Failover)
        try {
            Mail::to($normalizedEmail)->send(new \App\Mail\OtpVerificationMail($code, $normalizedEmail, 10));
            logger()->info("OTP email dispatched via mailer [" . config('mail.default') . "] to {$normalizedEmail}");
        } catch (\Throwable $e) {
            logger()->warning('OTP email transmission failed: ' . $e->getMessage(), [
                'email' => $normalizedEmail,
            ]);
        }

        // Expose dev_code only in non-production environments when running automated tests or when KNZIN_EXPOSE_DEV_OTP is enabled
        $exposeDevCode = !app()->isProduction() && (
            app()->environment('testing') ||
            (bool) config('knzin.auth.expose_dev_otp', false)
        );

        return [
            'email' => $normalizedEmail,
            'expires_in_seconds' => self::CODE_TTL_SECONDS,
            'dev_code' => $exposeDevCode ? $code : null,
            'dev_otp' => $exposeDevCode ? $code : null,
        ];
    }

    /**
     * Validate a 6-digit OTP code without creating a learner session (used internally by AdminAuthService).
     * When `$consume` is false, verifies the code in constant time without evicting it from cache yet.
     */
    public function consumeAndValidateOtpCode(string $email, string $code, bool $consume = true): void
    {
        $normalizedEmail = strtolower(trim($email));
        $cacheKey = 'otp_auth:' . sha1($normalizedEmail);
        $cachedData = Cache::get($cacheKey);

        if (!$cachedData || !is_array($cachedData)) {
            throw ValidationException::withMessages([
                'code' => ['رمز التحقق غير صالح أو انتهت صلاحيته. يرجى طلب رمز جديد.'],
            ]);
        }

        $attempts = (int) ($cachedData['attempts'] ?? 0) + 1;
        $cachedData['attempts'] = $attempts;

        if ($attempts > self::MAX_VERIFY_ATTEMPTS) {
            Cache::forget($cacheKey);
            throw ValidationException::withMessages([
                'code' => ['تم تجاوز عدد المحاولات المسموح بها لهذا الرمز. يرجى طلب رمز جديد.'],
            ]);
        }

        $providedHash = hash('sha256', trim($code));
        if (!hash_equals((string) ($cachedData['hash'] ?? ''), $providedHash)) {
            Cache::put($cacheKey, $cachedData, self::CODE_TTL_SECONDS);
            throw ValidationException::withMessages([
                'code' => ['رمز التحقق غير صحيح. يرجى التأكد وإعادة المحاولة.'],
            ]);
        }

        if ($consume) {
            Cache::forget($cacheKey);
        }
    }

    /**
     * Validate supplied OTP code, verify user, persist password if provided, merge guest assets, and issue Sanctum token.
     */
    public function verifyOtp(
        string $email,
        string $code,
        ?string $referralCode = null,
        ?string $deviceFingerprint = null,
        ?string $plainPasswordOverride = null,
        bool $revokeExistingTokens = false,
        bool $rememberMe = false
    ): array {
        $normalizedEmail = strtolower(trim($email));
        $this->assertNotAdminOnPublicAuth($normalizedEmail);

        if (app()->isProduction() && in_array($normalizedEmail, [self::DEMO_STUDENT_EMAIL, 'demo@knzin.com'], true)) {
            app(\App\Services\Admin\AdminAuthService::class)->purgeDemoPrivilegesInProduction();
            throw ValidationException::withMessages([
                'email' => ['البريد الإلكتروني أو كلمة المرور غير صحيحة.'],
            ]);
        }

        $cacheKey = 'otp_auth:' . sha1($normalizedEmail);
        $cachedData = Cache::get($cacheKey);

        if (!$cachedData || !is_array($cachedData)) {
            throw ValidationException::withMessages([
                'code' => ['رمز التحقق غير صالح أو انتهت صلاحيته. يرجى طلب رمز جديد.'],
            ]);
        }

        // Increment failed attempt counter to protect against brute force
        $attempts = (int) ($cachedData['attempts'] ?? 0) + 1;
        $cachedData['attempts'] = $attempts;

        if ($attempts > self::MAX_VERIFY_ATTEMPTS) {
            Cache::forget($cacheKey);
            throw ValidationException::withMessages([
                'code' => ['تم تجاوز عدد المحاولات المسموح بها لهذا الرمز. يرجى طلب رمز جديد.'],
            ]);
        }

        $providedHash = hash('sha256', trim($code));
        if (!hash_equals((string) ($cachedData['hash'] ?? ''), $providedHash)) {
            Cache::put($cacheKey, $cachedData, self::CODE_TTL_SECONDS);
            throw ValidationException::withMessages([
                'code' => ['رمز التحقق غير صحيح. يرجى التأكد وإعادة المحاولة.'],
            ]);
        }

        $pendingPasswordHash = $plainPasswordOverride !== null
            ? Hash::make($plainPasswordOverride)
            : ($cachedData['password_hash'] ?? null);
        $pendingDisplayName = $cachedData['display_name'] ?? null;
        $cachedReferralCode = is_string($cachedData['referral_code'] ?? null) ? trim($cachedData['referral_code']) : null;
        $effectiveReferralCode = ($referralCode !== null && trim($referralCode) !== '')
            ? trim($referralCode)
            : $cachedReferralCode;

        // Immediately invalidate code to prevent replay
        Cache::forget($cacheKey);

        // Check if there is an unverified guest record with this email to preserve referred_by_user_id
        $guestUser = User::where('email', $normalizedEmail)
            ->where('auth_provider', 'guest')
            ->where('status', 'active')
            ->first();

        // Find or create verified user record
        $user = User::where('email', $normalizedEmail)
            ->where('auth_provider', 'google')
            ->first();

        if (!$user) {
            // Anti-Sybil guard: enforce max 1 account per device fingerprint on new registration
            $cleanFp = $deviceFingerprint ? trim($deviceFingerprint) : null;
            if (!empty($cleanFp)) {
                $existingOnDevice = User::where('registration_device_fingerprint', $cleanFp)
                    ->where('email', '!=', $normalizedEmail)
                    ->exists();
                if ($existingOnDevice) {
                    throw ValidationException::withMessages([
                        'device_fingerprint' => ['لا يمكن إنشاء أكثر من حساب واحد من نفس الجهاز (Anti-Sybil Protection).'],
                    ]);
                }
            }

            $displayName = !empty($pendingDisplayName)
                ? $pendingDisplayName
                : ($guestUser?->display_name && $guestUser->display_name !== 'ضيف'
                    ? $guestUser->display_name
                    : ($normalizedEmail === self::DEMO_STUDENT_EMAIL ? 'طالب كنزين' : explode('@', $normalizedEmail)[0]));

            $guestHasPaidOrder = $guestUser
                ? Order::where('user_id', $guestUser->id)->whereIn('status', ['completed', 'paid'])->exists()
                : false;

            $createPayload = [
                'email' => $normalizedEmail,
                'display_name' => $displayName,
                'avatar_url' => $guestUser?->avatar_url,
                'auth_provider' => 'google',
                'provider_id' => 'email_otp_' . md5($normalizedEmail),
                'status' => 'active',
                'email_verified_at' => now(),
                'referred_by_user_id' => $guestHasPaidOrder ? $guestUser?->referred_by_user_id : null,
                'locked_commission_rate_bps' => $guestHasPaidOrder ? $guestUser?->locked_commission_rate_bps : null,
                'registration_device_fingerprint' => $cleanFp,
            ];

            if (!empty($pendingPasswordHash)) {
                $createPayload['password'] = $pendingPasswordHash;
                $createPayload['password_set_at'] = now();
            }

            $user = User::create($createPayload);
        } else {
            $guestHasPaidOrder = $guestUser
                ? Order::where('user_id', $guestUser->id)->whereIn('status', ['completed', 'paid'])->exists()
                : false;
            $hadExistingPassword = $user->hasPassword();
            $updatePayload = [
                'status' => 'active',
                'email_verified_at' => $user->email_verified_at ?? now(),
                'avatar_url' => $user->avatar_url ?? $guestUser?->avatar_url,
                'referred_by_user_id' => $user->referred_by_user_id ?? ($guestHasPaidOrder ? $guestUser?->referred_by_user_id : null),
                'locked_commission_rate_bps' => $user->locked_commission_rate_bps ?? ($guestHasPaidOrder ? $guestUser?->locked_commission_rate_bps : null),
            ];

            if (!empty($pendingDisplayName) && (empty($user->display_name) || $user->display_name === 'ضيف')) {
                $updatePayload['display_name'] = $pendingDisplayName;
            }

            if (!empty($pendingPasswordHash)) {
                $updatePayload['password'] = $pendingPasswordHash;
                $updatePayload['password_set_at'] = now();
                if ($hadExistingPassword) {
                    $revokeExistingTokens = true;
                }
            }

            $user->update($updatePayload);
        }

        // Attach referral_code (or direct referrer UUID) if provided and not yet attributed
        if (empty($user->referred_by_user_id) && !empty($effectiveReferralCode)) {
            $this->applyReferralCode($user, $effectiveReferralCode);
        }

        // Auto-provision sample enrolled course & tickets for demo student if enabled
        if ($this->isDemoStudentAllowed($normalizedEmail)) {
            $this->ensureMockStudentData($user);
        }

        // Execute one-way account merge for any guest assets
        $mergeStats = $this->mergeService->mergeGuestIntoGoogle($user);

        // Trigger idempotent 1-ticket-per-3-course-buyers bonus evaluation for referrer
        $user->refresh();
        if (!empty($user->referred_by_user_id)) {
            $referrer = User::find($user->referred_by_user_id);
            if ($referrer) {
                app(\App\Services\TicketMintingService::class)->mintReferralSignupBonusTickets($referrer);
            }
        }

        if ($revokeExistingTokens) {
            $user->tokens()->delete();
        }

        // Issue learner-scoped Sanctum session token
        $token = $user->createToken('learner_session_token', ['learner:access'])->plainTextToken;
        $rememberToken = null;

        if ($rememberMe) {
            $rememberToken = $user->createToken(
                'learner_remember_token',
                ['learner:remember'],
                now()->addDays(self::REMEMBER_TOKEN_TTL_DAYS)
            )->plainTextToken;
        }

        return [
            'user' => $user,
            'token' => $token,
            'remember_token' => $rememberToken,
            'merge_stats' => $mergeStats,
        ];
    }

    protected function applyReferralCode(User $user, string $referralCode): void
    {
        $attributionService = app(\App\Services\AffiliateAttributionService::class);
        $directReferrer = User::where('id', $referralCode)->orWhere('learner_code', $referralCode)->first();
        if ($directReferrer && $directReferrer->id !== $user->id) {
            $attributionService->lockReferralOnUser($user, $directReferrer);
        } else {
            $resolved = $attributionService->resolveReferralCode($referralCode);
            if ($resolved && !$attributionService->isSelfReferral($resolved['referrer_id'], $user->id, $user->email)) {
                $attributionService->lockReferralOnUser($user, $resolved['referrer_id'], $resolved['commission_rate_bps'] ?? null);
            }
        }
    }

    /**
     * Auto-provision sample active course enrollment and promotional tickets for mock student testing.
     */
    protected function ensureMockStudentData(User $user): void
    {
        try {
            if ($user->orders()->count() === 0) {
                $course = \App\Models\Course::where('is_active', true)->first();
                if ($course) {
                    \Illuminate\Support\Facades\DB::transaction(function () use ($user, $course) {
                        $amountCents = (int) ($course->bundle_price_cents ?? 1000);
                        $ticketsGranted = (int) ($course->bundle_promotional_tickets ?? 12);
                        $order = Order::create([
                            'user_id' => $user->id,
                            'order_number' => 'ORD-DEMO-' . strtoupper(\Illuminate\Support\Str::random(6)),
                            'status' => 'completed',
                            'total_amount_cents' => $amountCents,
                            'currency' => 'USD',
                            'exchange_rate' => 1310,
                            'paid_amount_gateway' => intdiv($amountCents * 1310, 100),
                            'display_price_label' => '$' . number_format($amountCents / 100, 2),
                            'promotional_tickets_granted' => $ticketsGranted,
                            'tickets_status' => 'pending',
                            'legal_terms_agreed' => true,
                            'terms_agreed_ip' => '127.0.0.1',
                            'terms_agreed_at' => now(),
                            'expires_at' => now()->addDay(),
                            'idempotency_key' => 'idem_demo_' . \Illuminate\Support\Str::uuid(),
                        ]);

                        \App\Models\OrderItem::create([
                            'order_id' => $order->id,
                            'course_id' => $course->id,
                            'item_type' => 'bundle',
                            'price_cents' => $course->bundle_price_cents ?? 1000,
                            'promotional_tickets_granted' => $course->bundle_promotional_tickets ?? 12,
                        ]);

                        app(\App\Services\EntitlementService::class)->grantAfterFulfillment($order);
                        app(\App\Services\TicketMintingService::class)->mintForOrder($order);
                    });
                }
            }
        } catch (\Throwable $e) {
            logger()->warning('Failed to auto-provision mock student data: ' . $e->getMessage());
        }
    }
}

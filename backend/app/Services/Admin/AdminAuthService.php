<?php

declare(strict_types=1);

namespace App\Services\Admin;

use App\Http\Controllers\AuthController;
use App\Models\AdminSecurityQuestion;
use App\Models\AdminTrustedDevice;
use App\Models\User;
use App\Services\OtpAuthService;
use App\Support\AdminCapabilities;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AdminAuthService
{
    public const CHALLENGE_TTL_SECONDS = 600; // 10 minutes
    public const MAX_FAILED_ATTEMPTS = 5;
    public const LOCKOUT_SECONDS = 900; // 15 minutes

    public const DEMO_ADMIN_EMAIL = 'admin@knzin.com';
    public const DEMO_ADMIN_PASSWORD = 'Admin@123456';
    public const DEMO_EMAILS = [
        'admin@knzin.com',
        'demo@knzin.com',
        'mock_student@example.com',
    ];

    public const DEFAULT_DEMO_QUESTIONS = [
        1 => [
            'question_text' => 'ما هو الاسم الرمزي لمشروع كنزين؟ (What is the KNZiN project codename?)',
            'answer' => 'knzin-vault',
        ],
        2 => [
            'question_text' => 'ما هي مدينة التأسيس الإدارية؟ (What is the administrative founding city?)',
            'answer' => 'baghdad',
        ],
        3 => [
            'question_text' => 'ما هو رقم المفتاح الأمني للمشرف؟ (What is the admin security pin?)',
            'answer' => '778899',
        ],
    ];

    public function __construct(
        protected OtpAuthService $otpAuthService
    ) {}

    /**
     * Determine whether demo admin auto-provisioning is permitted in the current environment.
     */
    public function isDemoAdminAllowed(string $normalizedEmail): bool
    {
        if (app()->isProduction() || $normalizedEmail !== self::DEMO_ADMIN_EMAIL) {
            return false;
        }

        return app()->environment('testing')
            || (bool) config('knzin.auth.allow_demo_admin', false);
    }

    /**
     * Idempotently revoke any demonstration administrative capabilities, sessions,
     * security questions, and exposed default credentials in production.
     */
    public function purgeDemoPrivilegesInProduction(): void
    {
        if (!app()->isProduction()) {
            return;
        }

        Cache::remember('knzin_prod_demo_privileges_purged_v1', 3600, function (): bool {
            // 1. Revoke any capability row provisioned via demo_auto_provision
            $demoCaps = \App\Models\AdminCapability::where('provisioning_source', 'demo_auto_provision')
                ->where('status', 'active')
                ->get();

            foreach ($demoCaps as $cap) {
                if (!$cap->belongsToProtectedOwner()) {
                    $cap->revoke(null, 'production_demo_privilege_purge');
                }
            }

            // 2. Purge privileges, active Sanctum tokens, trusted devices, and known passwords on demo accounts
            $demoUsers = User::whereIn('email', self::DEMO_EMAILS)->get();
            foreach ($demoUsers as $demoUser) {
                if ($demoUser->isProtectedOwner()) {
                    continue;
                }

                foreach ($demoUser->adminCapabilities()->active()->get() as $cap) {
                    $cap->revoke(null, 'production_demo_privilege_purge');
                }

                $demoUser->tokens()->delete();
                $demoUser->adminTrustedDevices()->delete();
                $demoUser->adminSecurityQuestions()->delete();

                if (
                    $demoUser->hasPassword() && (
                        $demoUser->password === self::DEMO_ADMIN_PASSWORD ||
                        $demoUser->password === OtpAuthService::DEMO_STUDENT_PASSWORD ||
                        password_verify(self::DEMO_ADMIN_PASSWORD, (string) $demoUser->password) ||
                        password_verify(OtpAuthService::DEMO_STUDENT_PASSWORD, (string) $demoUser->password)
                    )
                ) {
                    $demoUser->update([
                        'password' => Hash::make(Str::random(64)),
                        'password_set_at' => now(),
                    ]);
                }
            }

            return true;
        });
    }

    /**
     * Ensure the demo admin account (`admin@knzin.com`) is provisioned with password, capabilities,
     * and 3 hashed security questions in local/testing environments.
     */
    public function ensureDemoAdminAccount(): User
    {
        $email = self::DEMO_ADMIN_EMAIL;
        $user = User::where('email', $email)
            ->where('auth_provider', '!=', 'guest')
            ->first();

        if (!$user) {
            $user = User::create([
                'email' => $email,
                'password' => Hash::make(self::DEMO_ADMIN_PASSWORD),
                'password_set_at' => now(),
                'display_name' => 'مشرف المنصة',
                'auth_provider' => 'google',
                'provider_id' => 'admin_portal_' . md5($email),
                'status' => 'active',
                'email_verified_at' => now(),
            ]);
        } else {
            $updates = [
                'status' => 'active',
                'email_verified_at' => $user->email_verified_at ?? now(),
            ];
            if (!$user->hasPassword()) {
                $updates['password'] = Hash::make(self::DEMO_ADMIN_PASSWORD);
                $updates['password_set_at'] = now();
            }
            $user->update($updates);
        }

        foreach (AdminCapabilities::DELEGABLE as $capability) {
            if (!$user->hasCapability($capability)) {
                $user->grantCapability($capability, null, 'demo_auto_provision');
            }
        }

        if ($user->adminSecurityQuestions()->count() < 3) {
            foreach (self::DEFAULT_DEMO_QUESTIONS as $idx => $qData) {
                AdminSecurityQuestion::updateOrCreate(
                    [
                        'user_id' => $user->id,
                        'question_index' => $idx,
                    ],
                    [
                        'question_text' => $qData['question_text'],
                        'answer_hash' => AdminSecurityQuestion::hashAnswer($qData['answer']),
                    ]
                );
            }
        }

        return $user->fresh();
    }

    /**
     * Provision the Protected Owner (muazaldalil@gmail.com) with full capabilities
     * and the 3 default security questions in non-production / seeded environments
     * when security questions have not yet been initialized.
     */
    public function ensureProtectedOwnerAccount(): User
    {
        $email = AdminCapabilities::PROTECTED_OWNER_EMAIL;
        $user = User::where('email', $email)
            ->where('auth_provider', '!=', 'guest')
            ->first();

        if (!$user) {
            $user = User::create([
                'email' => $email,
                'password' => Hash::make(self::DEMO_ADMIN_PASSWORD),
                'password_set_at' => now(),
                'display_name' => 'Muaz Aldalil',
                'auth_provider' => 'google',
                'provider_id' => 'protected_owner_' . md5($email),
                'status' => 'active',
                'email_verified_at' => now(),
            ]);
        } else {
            $updates = [
                'status' => 'active',
                'email_verified_at' => $user->email_verified_at ?? now(),
            ];
            if (!$user->hasPassword()) {
                $updates['password'] = Hash::make(self::DEMO_ADMIN_PASSWORD);
                $updates['password_set_at'] = now();
            }
            $user->update($updates);
        }

        foreach (AdminCapabilities::ALL as $capability) {
            if (!$user->hasCapability($capability)) {
                $user->grantCapability($capability, null, 'protected_owner_auto_provision');
            }
        }

        if ($user->adminSecurityQuestions()->count() < 3) {
            foreach (self::DEFAULT_DEMO_QUESTIONS as $idx => $qData) {
                AdminSecurityQuestion::updateOrCreate(
                    [
                        'user_id' => $user->id,
                        'question_index' => $idx,
                    ],
                    [
                        'question_text' => $qData['question_text'],
                        'answer_hash' => AdminSecurityQuestion::hashAnswer($qData['answer']),
                    ]
                );
            }
        }

        return $user->fresh();
    }

    /**
     * Assert that the admin email is not currently locked out due to repeated failed attempts.
     */
    public function assertNotLockedOut(string $normalizedEmail): void
    {
        $lockKey = 'admin_lockout:' . sha1($normalizedEmail);
        $state = Cache::get($lockKey);

        if (is_array($state) && !empty($state['locked_until'])) {
            $remaining = (int) ($state['locked_until'] - now()->timestamp);
            if ($remaining > 0) {
                throw new HttpResponseException(response()->json([
                    'status' => 'fail',
                    'code' => 'ERR_ADMIN_LOCKED_OUT',
                    'message' => "تم قفل تسجيل الدخول الإداري مؤقتاً بسبب تجاوز المحاولات المسموحة. يرجى الانتظار {$remaining} ثانية.",
                    'retry_after_seconds' => $remaining,
                    'error' => [
                        'code' => 'ERR_ADMIN_LOCKED_OUT',
                        'message' => "تم قفل تسجيل الدخول الإداري مؤقتاً بسبب تجاوز المحاولات المسموحة. يرجى الانتظار {$remaining} ثانية.",
                        'retry_after_seconds' => $remaining,
                    ],
                ], 429));
            }
        }
    }

    /**
     * Record a failed admin authentication attempt and return remaining attempts before lockout.
     */
    public function recordFailedAttempt(string $normalizedEmail): int
    {
        $lockKey = 'admin_lockout:' . sha1($normalizedEmail);
        $state = Cache::get($lockKey);
        $attempts = is_array($state) ? ((int) ($state['attempts'] ?? 0) + 1) : 1;

        if ($attempts >= self::MAX_FAILED_ATTEMPTS) {
            $lockedUntil = now()->timestamp + self::LOCKOUT_SECONDS;
            Cache::put($lockKey, [
                'attempts' => $attempts,
                'locked_until' => $lockedUntil,
            ], self::LOCKOUT_SECONDS);

            throw new HttpResponseException(response()->json([
                'status' => 'fail',
                'code' => 'ERR_ADMIN_LOCKED_OUT',
                'message' => 'تم قفل تسجيل الدخول الإداري لمدة 15 دقيقة بسبب 5 محاولات خاطئة متتالية.',
                'retry_after_seconds' => self::LOCKOUT_SECONDS,
                'error' => [
                    'code' => 'ERR_ADMIN_LOCKED_OUT',
                    'message' => 'تم قفل تسجيل الدخول الإداري لمدة 15 دقيقة بسبب 5 محاولات خاطئة متتالية.',
                    'retry_after_seconds' => self::LOCKOUT_SECONDS,
                ],
            ], 429));
        }

        Cache::put($lockKey, [
            'attempts' => $attempts,
            'locked_until' => null,
        ], self::LOCKOUT_SECONDS);

        return max(0, self::MAX_FAILED_ATTEMPTS - $attempts);
    }

    public function clearFailedAttempts(string $normalizedEmail): void
    {
        Cache::forget('admin_lockout:' . sha1($normalizedEmail));
    }

    /**
     * Step 1 of Admin Login: verify email + password and active admin capabilities,
     * then issue a short-lived challenge token requiring the 3 Security Questions.
     */
    public function initiateLogin(
        string $email,
        string $password,
        ?string $deviceFingerprint = null,
        ?string $ipAddress = null
    ): array {
        $normalizedEmail = strtolower(trim($email));
        $this->assertNotLockedOut($normalizedEmail);

        if (app()->isProduction()) {
            $this->purgeDemoPrivilegesInProduction();
            if (in_array($normalizedEmail, self::DEMO_EMAILS, true)) {
                $remaining = $this->recordFailedAttempt($normalizedEmail);
                $this->throwInvalidCredentials($remaining);
            }
        }

        if ($this->isDemoAdminAllowed($normalizedEmail)) {
            $this->ensureDemoAdminAccount();
        }

        $user = User::where('email', $normalizedEmail)
            ->where('auth_provider', '!=', 'guest')
            ->where('status', 'active')
            ->whereNull('merged_into_user_id')
            ->first();

        if (!$user || !$user->isVerified() || !$user->isAdmin()) {
            $remaining = $this->recordFailedAttempt($normalizedEmail);
            $this->throwInvalidCredentials($remaining);
        }

        $pendingPasswordHash = null;
        if ($user->hasPassword()) {
            if (!Hash::check($password, (string) $user->password)) {
                $remaining = $this->recordFailedAttempt($normalizedEmail);
                $this->throwInvalidCredentials($remaining);
            }
        } else {
            // First-time password setup for a newly promoted admin without a password yet
            if (mb_strlen($password) < 8) {
                throw ValidationException::withMessages([
                    'password' => ['يجب أن تتكون كلمة المرور الإدارية من 8 أحرف على الأقل.'],
                ]);
            }
            $pendingPasswordHash = Hash::make($password);
        }

        return $this->createChallengeForAdmin($user, $deviceFingerprint, $ipAddress, $pendingPasswordHash);
    }

    /**
     * Build the default/current 3 security question prompts for setup or remake forms.
     *
     * @return array<int, array{index: int, question_text: string}>
     */
    public function formatDefaultQuestions(User $user): array
    {
        $existing = $user->adminSecurityQuestions()
            ->orderBy('question_index')
            ->get()
            ->keyBy('question_index');

        $list = [];
        for ($idx = 1; $idx <= 3; $idx++) {
            $existingText = $existing->get($idx)?->question_text;
            $list[] = [
                'index' => $idx,
                'question_order' => $idx,
                'question_text' => !empty($existingText)
                    ? $existingText
                    : self::DEFAULT_DEMO_QUESTIONS[$idx]['question_text'],
            ];
        }

        return $list;
    }

    /**
     * Create a short-lived Admin Security Questions challenge for any authenticated admin entrypoint
     * (Admin login, Public Email+Password login, Remembered Account, or Google Sign-In).
     */
    public function createChallengeForAdmin(
        User $user,
        ?string $deviceFingerprint = null,
        ?string $ipAddress = null,
        ?string $pendingPasswordHash = null
    ): array {
        $normalizedEmail = strtolower(trim((string) $user->email));
        $questions = $user->adminSecurityQuestions()->orderBy('question_index')->get();
        $challengeToken = Str::random(64);
        $challengeCacheKey = 'admin_challenge:' . hash('sha256', $challengeToken);

        $fpHash = $deviceFingerprint ? hash('sha256', trim($deviceFingerprint)) : null;
        $isRecognizedDevice = false;
        if ($fpHash) {
            $isRecognizedDevice = AdminTrustedDevice::where('user_id', $user->id)
                ->where('device_fingerprint_hash', $fpHash)
                ->where('expires_at', '>', now())
                ->exists();
        }

        $defaultQuestions = $this->formatDefaultQuestions($user);

        if ($questions->count() < 3 || $pendingPasswordHash !== null) {
            $otpResult = $this->otpAuthService->sendOtp(
                $normalizedEmail,
                $ipAddress,
                null,
                null,
                true
            );

            Cache::put($challengeCacheKey, [
                'user_id' => $user->id,
                'email' => $normalizedEmail,
                'mode' => 'setup_security_questions',
                'pending_password_hash' => $pendingPasswordHash,
                'device_fingerprint_hash' => $fpHash,
                'created_at' => now()->timestamp,
            ], self::CHALLENGE_TTL_SECONDS);

            return [
                'requires_admin_questions' => true,
                'step' => 'setup_security_questions',
                'challenge_token' => $challengeToken,
                'email' => $normalizedEmail,
                'is_new_device' => !$isRecognizedDevice,
                'ip_address' => $ipAddress,
                'device_fingerprint' => $deviceFingerprint,
                'expires_in_seconds' => self::CHALLENGE_TTL_SECONDS,
                'dev_code' => $otpResult['dev_code'],
                'default_questions' => $defaultQuestions,
            ];
        }

        Cache::put($challengeCacheKey, [
            'user_id' => $user->id,
            'email' => $normalizedEmail,
            'mode' => 'security_questions',
            'device_fingerprint_hash' => $fpHash,
            'created_at' => now()->timestamp,
        ], self::CHALLENGE_TTL_SECONDS);

        return [
            'requires_admin_questions' => true,
            'step' => 'security_questions',
            'challenge_token' => $challengeToken,
            'email' => $normalizedEmail,
            'is_new_device' => !$isRecognizedDevice,
            'ip_address' => $ipAddress,
            'device_fingerprint' => $deviceFingerprint,
            'expires_in_seconds' => self::CHALLENGE_TTL_SECONDS,
            'questions' => $questions->map(fn (AdminSecurityQuestion $q) => [
                'index' => $q->question_index,
                'question_text' => $q->question_text,
            ])->values()->all(),
            'default_questions' => $defaultQuestions,
        ];
    }

    /**
     * Allow an admin on the login challenge screen who forgot their security question answers
     * (or wants to remake them) to request a 6-digit email confirmation code and switch the active
     * challenge into `setup_security_questions` mode.
     */
    public function initiateChallengeResetOtp(string $challengeToken, ?string $ipAddress = null): array
    {
        $cleanToken = trim($challengeToken);
        $challengeCacheKey = 'admin_challenge:' . hash('sha256', $cleanToken);
        $challenge = Cache::get($challengeCacheKey);

        if (!is_array($challenge) || empty($challenge['user_id']) || empty($challenge['email'])) {
            throw new HttpResponseException(response()->json([
                'status' => 'fail',
                'code' => 'ERR_ADMIN_CHALLENGE_EXPIRED',
                'message' => 'انتهت صلاحية جلسة التحقق الأمني. يرجى إعادة تسجيل الدخول.',
                'error' => [
                    'code' => 'ERR_ADMIN_CHALLENGE_EXPIRED',
                    'message' => 'انتهت صلاحية جلسة التحقق الأمني. يرجى إعادة تسجيل الدخول.',
                ],
            ], 401));
        }

        $normalizedEmail = (string) $challenge['email'];
        $this->assertNotLockedOut($normalizedEmail);

        /** @var User|null $user */
        $user = User::where('id', $challenge['user_id'])
            ->where('status', 'active')
            ->whereNull('merged_into_user_id')
            ->first();

        if (!$user || !$user->isVerified() || !$user->isAdmin()) {
            Cache::forget($challengeCacheKey);
            $this->throwInvalidCredentials(0);
        }

        $otpResult = $this->otpAuthService->sendOtp(
            $normalizedEmail,
            $ipAddress,
            null,
            null,
            true
        );

        $challenge['mode'] = 'setup_security_questions';
        Cache::put($challengeCacheKey, $challenge, self::CHALLENGE_TTL_SECONDS);

        return [
            'requires_admin_questions' => true,
            'step' => 'setup_security_questions',
            'challenge_token' => $cleanToken,
            'email' => $normalizedEmail,
            'message' => 'تم إرسال رمز التأكيد المكون من 6 أرقام إلى بريدك الإلكتروني لإعادة تعيين الأسئلة الأمنية.',
            'expires_in_seconds' => self::CHALLENGE_TTL_SECONDS,
            'dev_code' => $otpResult['dev_code'],
            'default_questions' => $this->formatDefaultQuestions($user),
        ];
    }

    /**
     * Step 2 of Admin Login: verify the 3 security answers (or complete initial setup with OTP)
     * and issue an 8-hour `admin_session_token`.
     */
    public function verifyQuestionsAndIssueSession(
        string $challengeToken,
        array $answers,
        ?array $customQuestions = null,
        ?string $otpCode = null,
        ?string $deviceFingerprint = null,
        ?string $ipAddress = null,
        ?string $userAgent = null
    ): array {
        $challengeCacheKey = 'admin_challenge:' . hash('sha256', trim($challengeToken));
        $challenge = Cache::get($challengeCacheKey);

        if (!is_array($challenge) || empty($challenge['user_id']) || empty($challenge['email'])) {
            throw new HttpResponseException(response()->json([
                'status' => 'fail',
                'code' => 'ERR_ADMIN_CHALLENGE_EXPIRED',
                'message' => 'انتهت صلاحية جلسة التحقق الأمني. يرجى إدخال البريد الإلكتروني وكلمة المرور مجدداً.',
                'error' => [
                    'code' => 'ERR_ADMIN_CHALLENGE_EXPIRED',
                    'message' => 'انتهت صلاحية جلسة التحقق الأمني. يرجى إدخال البريد الإلكتروني وكلمة المرور مجدداً.',
                ],
            ], 401));
        }

        $normalizedEmail = (string) $challenge['email'];
        $this->assertNotLockedOut($normalizedEmail);

        if (app()->isProduction()) {
            $this->purgeDemoPrivilegesInProduction();
            if (in_array($normalizedEmail, self::DEMO_EMAILS, true)) {
                Cache::forget($challengeCacheKey);
                $this->throwInvalidCredentials(0);
            }
        }

        /** @var User|null $user */
        $user = User::where('id', $challenge['user_id'])
            ->where('status', 'active')
            ->whereNull('merged_into_user_id')
            ->first();

        if (!$user || !$user->isVerified() || !$user->isAdmin()) {
            Cache::forget($challengeCacheKey);
            $this->throwInvalidCredentials(0);
        }

        $mode = $challenge['mode'] ?? 'security_questions';

        if ($mode === 'setup_security_questions') {
            if (empty($otpCode) || strlen(trim($otpCode)) !== 6) {
                throw ValidationException::withMessages([
                    'otp_code' => ['رمز التحقق المرسل للبريد الإلكتروني (6 أرقام) مطلوب لإعداد الأسئلة الأمنية.'],
                ]);
            }

            $this->otpAuthService->consumeAndValidateOtpCode($normalizedEmail, $otpCode);

            DB::transaction(function () use ($user, $challenge, $answers, $customQuestions) {
                if (!empty($challenge['pending_password_hash'])) {
                    $user->update([
                        'password' => $challenge['pending_password_hash'],
                        'password_set_at' => now(),
                    ]);
                }

                $answerMap = $this->extractIndexedAnswers($answers);
                $questionMap = $this->extractIndexedQuestions($customQuestions, $answers);

                for ($idx = 1; $idx <= 3; $idx++) {
                    $ansText = trim((string) ($answerMap[$idx] ?? ''));
                    $qText = trim((string) (
                        $questionMap[$idx]
                        ?? self::DEFAULT_DEMO_QUESTIONS[$idx]['question_text']
                    ));

                    if ($ansText === '' || $qText === '') {
                        $fieldKey = $qText === '' ? "question_{$idx}" : "answer_{$idx}";
                        throw ValidationException::withMessages([
                            $fieldKey => ["يرجى إدخال السؤال والإجابة رقم {$idx} بشكل كامل."],
                        ]);
                    }

                    AdminSecurityQuestion::updateOrCreate(
                        [
                            'user_id' => $user->id,
                            'question_index' => $idx,
                        ],
                        [
                            'question_text' => $qText,
                            'answer_hash' => AdminSecurityQuestion::hashAnswer($ansText),
                        ]
                    );
                }
            });
        } else {
            $storedQuestions = $user->adminSecurityQuestions()->orderBy('question_index')->get();
            if ($storedQuestions->count() < 3) {
                Cache::forget($challengeCacheKey);
                throw ValidationException::withMessages([
                    'answers' => ['لم يتم استكمال إعداد الأسئلة الأمنية لهذا الحساب. يرجى إعادة تسجيل الدخول.'],
                ]);
            }

            $normalizedMap = $this->extractIndexedAnswers($answers);
            $failedIndices = [];

            foreach ($storedQuestions as $question) {
                $qIdx = (int) $question->question_index;
                $candidate = (string) ($normalizedMap[$qIdx] ?? '');
                if ($candidate === '' || !$question->verifyAnswer($candidate)) {
                    $failedIndices[] = $qIdx;
                }
            }

            if (!empty($failedIndices)) {
                $remaining = $this->recordFailedAttempt($normalizedEmail);
                $this->throwFailedSecurityQuestions($remaining, $failedIndices);
            }
        }

        // Challenge succeeded: consume challenge token & clear lockout
        Cache::forget($challengeCacheKey);
        $this->clearFailedAttempts($normalizedEmail);

        return $this->issueAdminSession($user, $deviceFingerprint ?? ($challenge['device_fingerprint_hash'] ?? null), $ipAddress, $userAgent);
    }

    /**
     * Initiate Admin Password Restore: requires an active admin with configured security questions,
     * sends a 6-digit Email OTP, and returns the 3 security question prompts.
     */
    public function initiatePasswordReset(string $email, ?string $ipAddress = null): array
    {
        $normalizedEmail = strtolower(trim($email));
        $this->assertNotLockedOut($normalizedEmail);

        if (app()->isProduction()) {
            $this->purgeDemoPrivilegesInProduction();
            if (in_array($normalizedEmail, self::DEMO_EMAILS, true)) {
                $remaining = $this->recordFailedAttempt($normalizedEmail);
                $this->throwInvalidCredentials($remaining);
            }
        }

        if ($this->isDemoAdminAllowed($normalizedEmail)) {
            $this->ensureDemoAdminAccount();
        }

        $user = User::where('email', $normalizedEmail)
            ->where('auth_provider', '!=', 'guest')
            ->where('status', 'active')
            ->whereNull('merged_into_user_id')
            ->first();

        if (!$user || !$user->isAdmin()) {
            $remaining = $this->recordFailedAttempt($normalizedEmail);
            $this->throwInvalidCredentials($remaining);
        }

        $questions = $user->adminSecurityQuestions()->orderBy('question_index')->get();
        $requiresQuestionsSetup = $questions->count() < 3;
        $defaultQuestions = $this->formatDefaultQuestions($user);

        $otpResult = $this->otpAuthService->sendOtp(
            $normalizedEmail,
            $ipAddress,
            null,
            null,
            true
        );

        return [
            'email' => $normalizedEmail,
            'requires_questions_setup' => $requiresQuestionsSetup,
            'message' => $requiresQuestionsSetup
                ? 'تم إرسال رمز التحقق (6 أرقام) إلى بريد المشرف. يرجى إدخال الرمز وإعداد الأسئلة الأمنية الثلاثة وكلمة المرور الجديدة.'
                : 'تم إرسال رمز التحقق (6 أرقام) إلى بريد المشرف. يرجى إدخال الرمز والإجابة على الأسئلة الأمنية الثلاثة لتعيين كلمة مرور جديدة.',
            'expires_in_seconds' => $otpResult['expires_in_seconds'],
            'dev_code' => $otpResult['dev_code'],
            'questions' => $requiresQuestionsSetup
                ? $defaultQuestions
                : $questions->map(fn (AdminSecurityQuestion $q) => [
                    'index' => $q->question_index,
                    'question_text' => $q->question_text,
                ])->values()->all(),
            'default_questions' => $defaultQuestions,
        ];
    }

    /**
     * Complete Admin Password Restore: verifies BOTH the 6-digit Email OTP AND all 3 Security Questions
     * (or sets up the 3 Security Questions if none exist yet) before updating the admin password,
     * revoking old sessions, and issuing a new 8-hour admin session.
     */
    public function completePasswordReset(
        string $email,
        string $otpCode,
        array $answers,
        string $newPassword,
        ?string $deviceFingerprint = null,
        ?string $ipAddress = null,
        ?string $userAgent = null,
        ?array $customQuestions = null
    ): array {
        $normalizedEmail = strtolower(trim($email));
        $this->assertNotLockedOut($normalizedEmail);

        if (app()->isProduction()) {
            $this->purgeDemoPrivilegesInProduction();
            if (in_array($normalizedEmail, self::DEMO_EMAILS, true)) {
                $remaining = $this->recordFailedAttempt($normalizedEmail);
                $this->throwInvalidCredentials($remaining);
            }
        }

        $user = User::where('email', $normalizedEmail)
            ->where('auth_provider', '!=', 'guest')
            ->where('status', 'active')
            ->whereNull('merged_into_user_id')
            ->first();

        if (!$user || !$user->isAdmin()) {
            $remaining = $this->recordFailedAttempt($normalizedEmail);
            $this->throwInvalidCredentials($remaining);
        }

        $storedQuestions = $user->adminSecurityQuestions()->orderBy('question_index')->get();

        if ($storedQuestions->count() < 3) {
            // Admin has < 3 questions: verify 6-digit Email OTP first, then persist the 3 questions & answers
            $this->otpAuthService->consumeAndValidateOtpCode($normalizedEmail, $otpCode);

            DB::transaction(function () use ($user, $answers, $customQuestions, $newPassword) {
                $answerMap = $this->extractIndexedAnswers($answers);
                $questionMap = $this->extractIndexedQuestions($customQuestions, $answers);

                for ($idx = 1; $idx <= 3; $idx++) {
                    $ansText = trim((string) ($answerMap[$idx] ?? ''));
                    $qText = trim((string) (
                        $questionMap[$idx]
                        ?? self::DEFAULT_DEMO_QUESTIONS[$idx]['question_text']
                    ));

                    if ($ansText === '' || $qText === '') {
                        $fieldKey = $qText === '' ? "question_{$idx}" : "answer_{$idx}";
                        throw ValidationException::withMessages([
                            $fieldKey => ["يرجى إدخال السؤال والإجابة رقم {$idx} بشكل كامل."],
                        ]);
                    }

                    AdminSecurityQuestion::updateOrCreate(
                        [
                            'user_id' => $user->id,
                            'question_index' => $idx,
                        ],
                        [
                            'question_text' => $qText,
                            'answer_hash' => AdminSecurityQuestion::hashAnswer($ansText),
                        ]
                    );
                }

                $user->update([
                    'password' => Hash::make($newPassword),
                    'password_set_at' => now(),
                ]);
            });
        } else {
            // Verify the 6-digit Email OTP in constant time first (without consuming it yet)
            // so unauthenticated callers without a valid email OTP cannot probe per-question answers.
            $this->otpAuthService->consumeAndValidateOtpCode($normalizedEmail, $otpCode, false);

            $normalizedMap = $this->extractIndexedAnswers($answers);
            $failedIndices = [];

            foreach ($storedQuestions as $question) {
                $qIdx = (int) $question->question_index;
                $candidate = (string) ($normalizedMap[$qIdx] ?? '');
                if ($candidate === '' || !$question->verifyAnswer($candidate)) {
                    $failedIndices[] = $qIdx;
                }
            }

            if (!empty($failedIndices)) {
                $remaining = $this->recordFailedAttempt($normalizedEmail);
                $this->throwFailedSecurityQuestions($remaining, $failedIndices);
            }

            // Consume the 6-digit Email OTP after all security questions pass
            $this->otpAuthService->consumeAndValidateOtpCode($normalizedEmail, $otpCode, true);

            $user->update([
                'password' => Hash::make($newPassword),
                'password_set_at' => now(),
            ]);
        }

        // Revoke all previous tokens on password change
        $user->tokens()->delete();
        $this->clearFailedAttempts($normalizedEmail);

        return $this->issueAdminSession($user->fresh(), $deviceFingerprint, $ipAddress, $userAgent);
    }

    /**
     * Issue an 8-hour `admin_session_token`, record the trusted device, and return session telemetry.
     */
    protected function issueAdminSession(
        User $user,
        ?string $deviceFingerprint = null,
        ?string $ipAddress = null,
        ?string $userAgent = null
    ): array {
        $maxAgeMinutes = (int) config('knzin.admin.session_max_age_minutes', 480);
        $now = now();
        $expiresAt = $now->copy()->addMinutes($maxAgeMinutes);

        if (!empty($deviceFingerprint)) {
            $fpHash = strlen($deviceFingerprint) === 64 && ctype_xdigit($deviceFingerprint)
                ? $deviceFingerprint
                : hash('sha256', trim($deviceFingerprint));

            AdminTrustedDevice::updateOrCreate(
                [
                    'user_id' => $user->id,
                    'device_fingerprint_hash' => $fpHash,
                ],
                [
                    'ip_address' => $ipAddress ? substr($ipAddress, 0, 64) : null,
                    'user_agent' => $userAgent ? substr($userAgent, 0, 512) : null,
                    'last_verified_at' => $now,
                    'expires_at' => $expiresAt,
                ]
            );
        }

        // Revoke previous admin_session_token tokens so each login starts a clean 8-hour window
        $user->tokens()->where('name', 'admin_session_token')->delete();

        $token = $user->createToken('admin_session_token', ['admin:access', 'learner:access'])->plainTextToken;

        $activeCapabilities = [];
        foreach (AdminCapabilities::ALL as $capability) {
            if ($user->hasCapability($capability)) {
                $activeCapabilities[] = $capability;
            }
        }

        return [
            'token' => $token,
            'user' => AuthController::formatUserPayload($user),
            'capabilities' => $activeCapabilities,
            'session' => [
                'created_at' => $now->toIso8601String(),
                'expires_at' => $expiresAt->toIso8601String(),
                'remaining_seconds' => $maxAgeMinutes * 60,
                'max_age_minutes' => $maxAgeMinutes,
                'ip_address' => $ipAddress,
                'device_fingerprint' => $deviceFingerprint,
            ],
        ];
    }

    /**
     * Extract indexed answers `[1 => '...', 2 => '...', 3 => '...']` from either associative or list payload.
     *
     * @param array<int|string, mixed> $answers
     * @return array<int, string>
     */
    protected function extractIndexedAnswers(array $answers): array
    {
        $map = [];
        foreach ($answers as $key => $value) {
            if (is_array($value) && (isset($value['index']) || isset($value['question_order']))) {
                $idx = (int) ($value['index'] ?? $value['question_order']);
                $map[$idx] = is_scalar($value['answer'] ?? null) ? (string) $value['answer'] : '';
            } elseif (is_numeric($key)) {
                $numKey = (int) $key;
                // Support 1-indexed associative `[1 => 'ans1', 2 => 'ans2', 3 => 'ans3']` or 0-indexed list `['ans1', 'ans2', 'ans3']`
                if (isset($answers[1]) && isset($answers[2]) && isset($answers[3]) && !isset($answers[0])) {
                    $map[$numKey] = is_scalar($value) ? (string) $value : '';
                } else {
                    $map[$numKey + 1] = is_scalar($value) ? (string) $value : '';
                }
            }
        }
        return $map;
    }

    /**
     * Extract indexed question texts `[1 => '...', 2 => '...', 3 => '...']` from either `$questions` or `$answers`.
     *
     * @param array<int|string, mixed>|null $questions
     * @param array<int|string, mixed> $answers
     * @return array<int, string>
     */
    protected function extractIndexedQuestions(?array $questions, array $answers): array
    {
        $map = [];

        if (is_array($questions)) {
            foreach ($questions as $key => $value) {
                if (is_array($value) && (isset($value['index']) || isset($value['question_order']))) {
                    $idx = (int) ($value['index'] ?? $value['question_order']);
                    $qText = is_scalar($value['question_text'] ?? null) ? trim((string) $value['question_text']) : '';
                    if ($qText !== '') {
                        $map[$idx] = $qText;
                    }
                } elseif (is_numeric($key)) {
                    $numKey = (int) $key;
                    $idx = (isset($questions[1]) && isset($questions[2]) && isset($questions[3]) && !isset($questions[0]))
                        ? $numKey
                        : $numKey + 1;
                    $qText = is_scalar($value)
                        ? trim((string) $value)
                        : (is_array($value) && is_scalar($value['question_text'] ?? null) ? trim((string) $value['question_text']) : '');
                    if ($qText !== '') {
                        $map[$idx] = $qText;
                    }
                }
            }
        }

        // Also allow `question_text` embedded inside `$answers` items
        foreach ($answers as $key => $value) {
            if (is_array($value) && is_scalar($value['question_text'] ?? null)) {
                $idx = (int) ($value['index'] ?? $value['question_order'] ?? ((is_numeric($key) ? (int) $key : 0) + 1));
                $qText = trim((string) $value['question_text']);
                if ($qText !== '' && empty($map[$idx])) {
                    $map[$idx] = $qText;
                }
            }
        }

        return $map;
    }

    /**
     * Throw a structured 401 response identifying the exact security question index(es) that failed,
     * with localized Arabic and English messages containing the remaining attempts count.
     *
     * @param array<int, int> $failedIndices
     */
    protected function throwFailedSecurityQuestions(int $remaining, array $failedIndices): never
    {
        $cleanIndices = array_values(array_unique(array_filter(
            array_map('intval', $failedIndices),
            static fn (int $idx): bool => $idx >= 1
        )));
        sort($cleanIndices);
        if (empty($cleanIndices)) {
            $cleanIndices = [1];
        }

        $messageAr = "الإجابة غير صحيحة. المحاولات المتبقية: {$remaining}.";
        $timesWord = $remaining === 1 ? 'time' : 'times';
        $messageEn = "The wrong answer. You have {$remaining} {$timesWord} left.";

        $reqLocale = strtolower(trim((string) request()->header('X-Locale', 'ar')));
        $isEn = str_starts_with($reqLocale, 'en');
        $localizedMessage = $isEn ? $messageEn : $messageAr;

        $fieldErrors = [];
        foreach ($cleanIndices as $idx) {
            $fieldErrors["answer_{$idx}"] = [$localizedMessage];
        }

        throw new HttpResponseException(response()->json([
            'status' => 'fail',
            'code' => 'ERR_ADMIN_QUESTIONS_FAILED',
            'message' => $localizedMessage,
            'message_ar' => $messageAr,
            'message_en' => $messageEn,
            'remaining_attempts' => $remaining,
            'failed_question_indices' => $cleanIndices,
            'errors' => $fieldErrors,
            'data' => [
                'failed_question_indices' => $cleanIndices,
                'remaining_attempts' => $remaining,
                'message_ar' => $messageAr,
                'message_en' => $messageEn,
            ],
            'error' => [
                'code' => 'ERR_ADMIN_QUESTIONS_FAILED',
                'message' => $localizedMessage,
                'message_ar' => $messageAr,
                'message_en' => $messageEn,
                'remaining_attempts' => $remaining,
                'failed_question_indices' => $cleanIndices,
            ],
        ], 401));
    }

    protected function throwInvalidCredentials(int $remainingAttempts): never
    {
        throw new HttpResponseException(response()->json([
            'status' => 'fail',
            'code' => 'ERR_ADMIN_INVALID_CREDENTIALS',
            'message' => 'بيانات الدخول الإدارية غير صحيحة أو الحساب لا يمتلك صلاحيات إدارية.',
            'remaining_attempts' => $remainingAttempts,
            'error' => [
                'code' => 'ERR_ADMIN_INVALID_CREDENTIALS',
                'message' => 'بيانات الدخول الإدارية غير صحيحة أو الحساب لا يمتلك صلاحيات إدارية.',
                'remaining_attempts' => $remainingAttempts,
            ],
        ], 401));
    }
}

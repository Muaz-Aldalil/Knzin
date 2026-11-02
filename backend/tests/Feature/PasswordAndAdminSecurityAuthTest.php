<?php

namespace Tests\Feature;

use App\Models\AdminSecurityQuestion;
use App\Models\User;
use App\Support\AdminCapabilities;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class PasswordAndAdminSecurityAuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(\Database\Seeders\CourseCatalogSeeder::class);
    }

    public function test_learner_can_register_with_password_verify_otp_and_login_with_password(): void
    {
        // 1. Register new learner with password
        $regResponse = $this->postJson('/api/v1/auth/register', [
            'email' => 'learner_pwd@example.com',
            'display_name' => 'أحمد المتدرب',
            'password' => 'SecurePass#2026',
            'password_confirmation' => 'SecurePass#2026',
        ]);

        $regResponse->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.requires_otp', true);

        $code = $regResponse->json('data.dev_code');
        $this->assertNotNull($code);

        // 2. Verify 6-digit OTP to activate account & persist password
        $verifyResponse = $this->postJson('/api/v1/auth/otp/verify', [
            'email' => 'learner_pwd@example.com',
            'code' => $code,
        ]);

        $verifyResponse->assertStatus(200)
            ->assertJsonPath('data.user.email', 'learner_pwd@example.com')
            ->assertJsonPath('data.user.has_password', true);

        // 3. Wrong password must fail on subsequent login
        $wrongLogin = $this->postJson('/api/v1/auth/login', [
            'email' => 'learner_pwd@example.com',
            'password' => 'WrongPass#000',
        ]);
        $wrongLogin->assertStatus(422);

        // 4. Correct password logs in directly without needing OTP
        $goodLogin = $this->postJson('/api/v1/auth/login', [
            'email' => 'learner_pwd@example.com',
            'password' => 'SecurePass#2026',
        ]);

        $goodLogin->assertStatus(200)
            ->assertJsonPath('data.requires_otp', false)
            ->assertJsonPath('data.user.email', 'learner_pwd@example.com');
        $this->assertNotEmpty($goodLogin->json('data.token'));
    }

    public function test_legacy_passwordless_learner_is_prompted_for_otp_to_set_password(): void
    {
        $legacyUser = User::factory()->create([
            'email' => 'legacy_student@example.com',
            'password' => null,
            'auth_provider' => 'google',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        $loginResponse = $this->postJson('/api/v1/auth/login', [
            'email' => 'legacy_student@example.com',
            'password' => 'MyFirstPass#2026',
        ]);

        $loginResponse->assertStatus(200)
            ->assertJsonPath('data.requires_otp', true)
            ->assertJsonPath('data.reason', 'password_setup_required');

        $otpCode = $loginResponse->json('data.dev_code');

        $verifyResponse = $this->postJson('/api/v1/auth/otp/verify', [
            'email' => 'legacy_student@example.com',
            'code' => $otpCode,
        ]);

        $verifyResponse->assertStatus(200)
            ->assertJsonPath('data.user.has_password', true);

        $this->assertTrue(Hash::check('MyFirstPass#2026', (string) $legacyUser->fresh()->password));
    }

    public function test_learner_can_restore_forgotten_password_via_otp_and_old_tokens_are_revoked(): void
    {
        $user = User::factory()->create([
            'email' => 'restore_me@example.com',
            'password' => Hash::make('OldPassword#111'),
            'password_set_at' => now(),
            'auth_provider' => 'google',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        $oldToken = $user->createToken('learner_session_token')->plainTextToken;
        $this->assertEquals(1, $user->tokens()->count());

        $forgotResponse = $this->postJson('/api/v1/auth/password/forgot', [
            'email' => 'restore_me@example.com',
        ]);
        $forgotResponse->assertStatus(200);
        $otpCode = $forgotResponse->json('data.dev_code');

        $resetResponse = $this->postJson('/api/v1/auth/password/reset', [
            'email' => 'restore_me@example.com',
            'code' => $otpCode,
            'password' => 'BrandNewPass#999',
            'password_confirmation' => 'BrandNewPass#999',
        ]);

        $resetResponse->assertStatus(200)
            ->assertJsonPath('data.user.email', 'restore_me@example.com');

        $this->assertTrue(Hash::check('BrandNewPass#999', (string) $user->fresh()->password));
        // Old token was revoked and replaced with 1 fresh token
        $this->assertEquals(1, $user->fresh()->tokens()->count());
        $this->assertNotEquals($oldToken, $resetResponse->json('data.token'));
    }

    public function test_admin_accounts_are_blocked_from_public_learner_auth_and_learner_tokens_cannot_access_admin(): void
    {
        // 1. Public login with admin@knzin.com is blocked with 403 AUTH_ADMIN_PORTAL_REQUIRED
        $publicAdminAttempt = $this->postJson('/api/v1/auth/login', [
            'email' => 'admin@knzin.com',
            'password' => 'Admin@123456',
        ]);
        $publicAdminAttempt->assertStatus(403)
            ->assertJsonPath('code', 'AUTH_ADMIN_PORTAL_REQUIRED')
            ->assertJsonPath('message', 'البريد الإلكتروني أو كلمة المرور غير صحيحة.');
        $this->assertStringNotContainsString('/admin/login', (string) $publicAdminAttempt->json('message'));

        // 2. Public OTP request with admin@knzin.com is also blocked with 403
        $publicOtpAttempt = $this->postJson('/api/v1/auth/otp/send', [
            'email' => 'admin@knzin.com',
        ]);
        $publicOtpAttempt->assertStatus(403)
            ->assertJsonPath('code', 'AUTH_ADMIN_PORTAL_REQUIRED');

        // 3. Even if an account holds admin capabilities, a learner_session_token is rejected by EnsureAdminPrincipal
        $adminUser = User::factory()->create([
            'email' => 'custom_admin@example.com',
            'status' => 'active',
            'auth_provider' => 'google',
            'email_verified_at' => now(),
        ]);
        $adminUser->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');

        $learnerToken = $adminUser->createToken('learner_session_token', ['learner:access'])->plainTextToken;

        $adminMeResponse = $this->withHeader('Authorization', 'Bearer ' . $learnerToken)
            ->getJson('/api/v1/admin/me');
        $adminMeResponse->assertStatus(403)
            ->assertJsonPath('code', 'ERR_FORBIDDEN');
    }

    public function test_admin_portal_requires_email_password_and_three_security_questions_and_enforces_8_hour_expiry(): void
    {
        // Step 1: Admin enters email + password on /api/v1/admin/auth/login
        $step1Response = $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'admin@knzin.com',
            'password' => 'Admin@123456',
            'device_fingerprint' => 'device_laptop_01',
        ]);

        $step1Response->assertStatus(200)
            ->assertJsonPath('data.step', 'security_questions')
            ->assertJsonPath('data.is_new_device', true)
            ->assertJsonCount(3, 'data.questions');

        $challengeToken = $step1Response->json('data.challenge_token');
        $this->assertNotEmpty($challengeToken);

        // Step 2a: Q1 correct, Q2 wrong, Q3 correct -> must fail with 401 and target ONLY answer_2 (4 attempts left)
        $wrongQ2Only = $this->postJson('/api/v1/admin/auth/verify-questions', [
            'challenge_token' => $challengeToken,
            'device_fingerprint' => 'device_laptop_01',
            'answers' => [
                ['index' => 1, 'answer' => 'knzin-vault'],
                ['index' => 2, 'answer' => 'wrong-2'],
                ['index' => 3, 'answer' => '778899'],
            ],
        ]);
        $wrongQ2Only->assertStatus(401)
            ->assertJsonPath('code', 'ERR_ADMIN_QUESTIONS_FAILED')
            ->assertJsonPath('remaining_attempts', 4)
            ->assertJsonPath('failed_question_indices', [2])
            ->assertJsonPath('errors.answer_2.0', 'الإجابة غير صحيحة. المحاولات المتبقية: 4.');
        $this->assertNull($wrongQ2Only->json('errors.answer_1'));
        $this->assertNull($wrongQ2Only->json('errors.answer_3'));

        // Step 2b: Q1 correct, Q2 & Q3 wrong with English locale -> targets answer_2 & answer_3 (3 attempts left)
        $wrongQ2AndQ3En = $this->withHeader('X-Locale', 'en')->postJson('/api/v1/admin/auth/verify-questions', [
            'challenge_token' => $challengeToken,
            'device_fingerprint' => 'device_laptop_01',
            'answers' => [
                ['index' => 1, 'answer' => 'knzin-vault'],
                ['index' => 2, 'answer' => 'wrong-2'],
                ['index' => 3, 'answer' => 'wrong-3'],
            ],
        ]);
        $wrongQ2AndQ3En->assertStatus(401)
            ->assertJsonPath('code', 'ERR_ADMIN_QUESTIONS_FAILED')
            ->assertJsonPath('remaining_attempts', 3)
            ->assertJsonPath('failed_question_indices', [2, 3])
            ->assertJsonPath('errors.answer_2.0', 'The wrong answer. You have 3 times left.')
            ->assertJsonPath('errors.answer_3.0', 'The wrong answer. You have 3 times left.');
        $this->assertNull($wrongQ2AndQ3En->json('errors.answer_1'));

        // Step 2 with correct answers issues 8-hour admin_session_token
        $goodStep2 = $this->postJson('/api/v1/admin/auth/verify-questions', [
            'challenge_token' => $challengeToken,
            'device_fingerprint' => 'device_laptop_01',
            'answers' => [
                ['index' => 1, 'answer' => '  KNZIN-VAULT '],
                ['index' => 2, 'answer' => 'Baghdad'],
                ['index' => 3, 'answer' => '778899'],
            ],
        ]);

        $goodStep2->assertStatus(200)
            ->assertJsonPath('data.user.email', 'admin@knzin.com')
            ->assertJsonPath('data.session.max_age_minutes', 480);

        $adminToken = $goodStep2->json('data.token');
        $this->assertNotEmpty($adminToken);

        // Verify /api/v1/admin/me succeeds with the issued admin_session_token
        $meResponse = $this->withHeader('Authorization', 'Bearer ' . $adminToken)
            ->getJson('/api/v1/admin/me');
        $meResponse->assertStatus(200)
            ->assertJsonPath('data.user.email', 'admin@knzin.com');

        // Simulate 8-hour (480+ minute) session expiration
        $tokenId = explode('|', $adminToken)[0];
        DB::table('personal_access_tokens')
            ->where('id', $tokenId)
            ->update(['created_at' => Carbon::now()->subMinutes(481)]);

        $this->app['auth']->forgetGuards();

        $expiredResponse = $this->withHeader('Authorization', 'Bearer ' . $adminToken)
            ->getJson('/api/v1/admin/me');
        $expiredResponse->assertStatus(401)
            ->assertJsonPath('code', 'ERR_ADMIN_SESSION_EXPIRED');
    }

    public function test_admin_password_restore_requires_both_otp_and_three_security_questions(): void
    {
        // Provision demo admin and request password restore
        $forgotResponse = $this->postJson('/api/v1/admin/auth/password/forgot', [
            'email' => 'admin@knzin.com',
        ]);

        $forgotResponse->assertStatus(200)
            ->assertJsonCount(3, 'data.questions');

        $otpCode = $forgotResponse->json('data.dev_code');
        $this->assertNotNull($otpCode);

        // 1. Valid OTP but wrong security question answers must fail without consuming OTP
        $badAnswersReset = $this->postJson('/api/v1/admin/auth/password/reset', [
            'email' => 'admin@knzin.com',
            'code' => $otpCode,
            'answers' => [
                ['index' => 1, 'answer' => 'knzin-vault'],
                ['index' => 2, 'answer' => 'wrong-city'],
                ['index' => 3, 'answer' => '778899'],
            ],
            'password' => 'NewAdminPass#2026',
            'password_confirmation' => 'NewAdminPass#2026',
        ]);
        $badAnswersReset->assertStatus(401)
            ->assertJsonPath('code', 'ERR_ADMIN_QUESTIONS_FAILED')
            ->assertJsonPath('failed_question_indices', [2]);
        $this->assertNotEmpty($badAnswersReset->json('errors.answer_2.0'));
        $this->assertNull($badAnswersReset->json('errors.answer_1'));
        $this->assertNull($badAnswersReset->json('errors.answer_3'));

        // 2. Correct security answers + valid OTP resets password and issues new admin session
        $goodReset = $this->postJson('/api/v1/admin/auth/password/reset', [
            'email' => 'admin@knzin.com',
            'code' => $otpCode,
            'answers' => [
                ['index' => 1, 'answer' => 'knzin-vault'],
                ['index' => 2, 'answer' => 'baghdad'],
                ['index' => 3, 'answer' => '778899'],
            ],
            'password' => 'NewAdminPass#2026',
            'password_confirmation' => 'NewAdminPass#2026',
        ]);

        $goodReset->assertStatus(200)
            ->assertJsonPath('data.user.email', 'admin@knzin.com');

        $admin = User::where('email', 'admin@knzin.com')->firstOrFail();
        $this->assertTrue(Hash::check('NewAdminPass#2026', (string) $admin->password));
    }

    public function test_admin_login_locks_out_for_15_minutes_after_5_failed_attempts(): void
    {
        for ($i = 1; $i <= 4; $i++) {
            $res = $this->postJson('/api/v1/admin/auth/login', [
                'email' => 'admin@knzin.com',
                'password' => 'WrongPassword#' . $i,
            ]);
            $res->assertStatus(401)
                ->assertJsonPath('code', 'ERR_ADMIN_INVALID_CREDENTIALS');
        }

        // 5th failed attempt triggers 15-minute (900s) lockout
        $fifthRes = $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'admin@knzin.com',
            'password' => 'WrongPassword#5',
        ]);
        $fifthRes->assertStatus(429)
            ->assertJsonPath('code', 'ERR_ADMIN_LOCKED_OUT');

        // Even correct password is rejected while locked out
        $lockedRes = $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'admin@knzin.com',
            'password' => 'Admin@123456',
        ]);
        $lockedRes->assertStatus(429)
            ->assertJsonPath('code', 'ERR_ADMIN_LOCKED_OUT');
    }

    public function test_learner_remember_me_allows_one_click_login_after_logout_and_revokes_properly(): void
    {
        $user = User::factory()->create([
            'email' => 'remembered_learner@example.com',
            'display_name' => 'متدرب محفوظ',
            'password' => Hash::make('RememberPass#2026'),
            'password_set_at' => now()->subMinute(),
            'auth_provider' => 'google',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        // 1. Login with remember_me = true issues both session token and 30-day remember_token
        $loginRes = $this->postJson('/api/v1/auth/login', [
            'email' => 'remembered_learner@example.com',
            'password' => 'RememberPass#2026',
            'remember_me' => true,
        ]);

        $loginRes->assertStatus(200)
            ->assertJsonPath('data.requires_otp', false)
            ->assertJsonPath('data.user.email', 'remembered_learner@example.com');

        $sessionToken = $loginRes->json('data.token');
        $rememberToken = $loginRes->json('data.remember_token');
        $this->assertNotEmpty($sessionToken);
        $this->assertNotEmpty($rememberToken);

        // 2. Learner logs out — active session token is revoked, but remember_token remains valid
        $logoutRes = $this->withHeader('Authorization', 'Bearer ' . $sessionToken)
            ->postJson('/api/v1/auth/logout');
        $logoutRes->assertStatus(200);

        $this->app['auth']->forgetGuards();

        // 3. Learner clicks their Remembered Account Card -> 1-click sign-in via /api/v1/auth/login/remembered
        $oneClickRes = $this->postJson('/api/v1/auth/login/remembered', [
            'remember_token' => $rememberToken,
        ]);

        $oneClickRes->assertStatus(200)
            ->assertJsonPath('data.user.email', 'remembered_learner@example.com');
        $this->assertNotEmpty($oneClickRes->json('data.token'));
        $this->assertNotEquals($sessionToken, $oneClickRes->json('data.token'));

        // 4. Removing the remembered account revokes the remember_token on the server
        $revokeRes = $this->postJson('/api/v1/auth/remembered/revoke', [
            'remember_token' => $rememberToken,
        ]);
        $revokeRes->assertStatus(200)
            ->assertJsonPath('data.revoked', true);

        $expiredOneClick = $this->postJson('/api/v1/auth/login/remembered', [
            'remember_token' => $rememberToken,
        ]);
        $expiredOneClick->assertStatus(401)
            ->assertJsonPath('code', 'AUTH_REMEMBER_TOKEN_INVALID');
    }

    public function test_admin_login_via_public_login_and_forgotten_questions_email_remake_flow(): void
    {
        $owner = User::factory()->create([
            'email' => 'muazaldalil@gmail.com',
            'display_name' => 'Muaz Aldalil',
            'password' => Hash::make('OwnerPass#2026'),
            'password_set_at' => now(),
            'auth_provider' => 'google',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);
        $owner->grantCapability(AdminCapabilities::MANAGE_ADMIN_CAPABILITIES, null, 'bootstrap');

        // 1. Public learner login with an Admin account is blocked with 403 AUTH_ADMIN_PORTAL_REQUIRED -> redirect_to /admin/login
        $publicBlockedRes = $this->postJson('/api/v1/auth/login', [
            'email' => 'muazaldalil@gmail.com',
            'password' => 'OwnerPass#2026',
        ]);
        $publicBlockedRes->assertStatus(403)
            ->assertJsonPath('code', 'AUTH_ADMIN_PORTAL_REQUIRED')
            ->assertJsonPath('redirect_to', '/admin/login');

        // 2. Owner signs in via /api/v1/admin/auth/login with 0 security questions -> receives setup_security_questions challenge + device/IP telemetry
        $loginRes = $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'muazaldalil@gmail.com',
            'password' => 'OwnerPass#2026',
            'device_fingerprint' => 'adm_dev_owner_workstation',
        ]);

        $loginRes->assertStatus(200)
            ->assertJsonPath('data.step', 'setup_security_questions')
            ->assertJsonPath('data.device_fingerprint', 'adm_dev_owner_workstation');

        $challengeToken = $loginRes->json('data.challenge_token');
        $devOtp = $loginRes->json('data.dev_code');
        $this->assertNotEmpty($challengeToken);
        $this->assertNotEmpty($devOtp);
        $this->assertNotEmpty($loginRes->json('data.ip_address'));

        // 3. Owner sets up 3 custom security questions + answers with the 6-digit email OTP
        $setupRes = $this->postJson('/api/v1/admin/auth/verify-questions', [
            'challenge_token' => $challengeToken,
            'otp_code' => $devOtp,
            'device_fingerprint' => 'adm_dev_owner_workstation',
            'questions' => [
                ['index' => 1, 'question_text' => 'What is my favorite architecture pattern?'],
                ['index' => 2, 'question_text' => 'What was my first mentor name?'],
                ['index' => 3, 'question_text' => 'What year did I launch KNZiN?'],
            ],
            'answers' => [
                ['index' => 1, 'answer' => 'Clean Hexagonal'],
                ['index' => 2, 'answer' => 'Uncle Bob'],
                ['index' => 3, 'answer' => '2026'],
            ],
        ]);

        $setupRes->assertStatus(200)
            ->assertJsonPath('data.user.email', 'muazaldalil@gmail.com')
            ->assertJsonPath('data.session.device_fingerprint', 'adm_dev_owner_workstation');
        $this->assertNotEmpty($setupRes->json('data.token'));
        $this->assertNotEmpty($setupRes->json('data.session.ip_address'));

        // 4. On next login on /api/v1/admin/auth/login, Owner is prompted for the 3 security questions, forgets answers, and requests email remake OTP
        $nextLoginRes = $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'muazaldalil@gmail.com',
            'password' => 'OwnerPass#2026',
            'device_fingerprint' => 'adm_dev_owner_workstation',
        ]);

        $nextLoginRes->assertStatus(200)
            ->assertJsonPath('data.step', 'security_questions');

        $nextChallengeToken = $nextLoginRes->json('data.challenge_token');

        $resetOtpRes = $this->postJson('/api/v1/admin/auth/questions/send-reset-otp', [
            'challenge_token' => $nextChallengeToken,
        ]);

        $resetOtpRes->assertStatus(200)
            ->assertJsonPath('data.step', 'setup_security_questions');

        $remakeOtp = $resetOtpRes->json('data.dev_code');
        $this->assertNotEmpty($remakeOtp);

        // 4. Owner remakes the 3 security questions using the email confirmation OTP and receives admin_session_token
        $remakeVerifyRes = $this->postJson('/api/v1/admin/auth/verify-questions', [
            'challenge_token' => $nextChallengeToken,
            'otp_code' => $remakeOtp,
            'questions' => [
                ['index' => 1, 'question_text' => 'Remade Question One?'],
                ['index' => 2, 'question_text' => 'Remade Question Two?'],
                ['index' => 3, 'question_text' => 'Remade Question Three?'],
            ],
            'answers' => [
                ['index' => 1, 'answer' => 'NewAnswerOne'],
                ['index' => 2, 'answer' => 'NewAnswerTwo'],
                ['index' => 3, 'answer' => 'NewAnswerThree'],
            ],
        ]);

        $remakeVerifyRes->assertStatus(200)
            ->assertJsonPath('data.user.email', 'muazaldalil@gmail.com');
        $this->assertNotEmpty($remakeVerifyRes->json('data.token'));
    }

    public function test_admin_profile_security_questions_management_and_remake_with_email_otp(): void
    {
        $owner = User::factory()->create([
            'email' => 'muazaldalil@gmail.com',
            'display_name' => 'Muaz Aldalil',
            'auth_provider' => 'google',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);
        $owner->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');

        $adminToken = $owner->createToken('admin_session_token', ['admin:access', 'learner:access'])->plainTextToken;

        // 1. GET /api/v1/user/security-questions returns initial status (0/3 configured) + remake permission
        $statusRes = $this->withHeader('Authorization', 'Bearer ' . $adminToken)
            ->getJson('/api/v1/user/security-questions');

        $statusRes->assertStatus(200)
            ->assertJsonPath('data.is_admin', true)
            ->assertJsonPath('data.can_remake_questions', true)
            ->assertJsonPath('data.google_auth_enabled', true)
            ->assertJsonPath('data.configured_count', 0)
            ->assertJsonPath('data.is_configured', false)
            ->assertJsonCount(3, 'data.default_questions');

        // 2a. POST /api/v1/user/security-questions/send-otp is rejected (422) if the 3 security questions & answers are not filled first
        $incompleteSendOtpRes = $this->withHeader('Authorization', 'Bearer ' . $adminToken)
            ->postJson('/api/v1/user/security-questions/send-otp', [
                'questions' => [
                    ['question_order' => 1, 'question_text' => 'What was my first startup project?', 'answer' => ''],
                    ['question_order' => 2, 'question_text' => 'Which book shaped my engineering mindset?', 'answer' => ''],
                    ['question_order' => 3, 'question_text' => 'Which city do I call home?', 'answer' => 'Khartoum'],
                ],
            ]);

        $incompleteSendOtpRes->assertStatus(422)
            ->assertJsonValidationErrors(['answers']);

        // 2b. POST /api/v1/user/security-questions/send-otp succeeds once all 3 security questions & answers are filled
        $sendOtpRes = $this->withHeader('Authorization', 'Bearer ' . $adminToken)
            ->postJson('/api/v1/user/security-questions/send-otp', [
                'questions' => [
                    ['question_order' => 1, 'question_text' => 'What was my first startup project?', 'answer' => 'KNZiN Academy'],
                    ['question_order' => 2, 'question_text' => 'Which book shaped my engineering mindset?', 'answer' => 'Clean Architecture'],
                    ['question_order' => 3, 'question_text' => 'Which city do I call home?', 'answer' => 'Khartoum'],
                ],
                'answers' => [
                    ['question_order' => 1, 'answer' => 'KNZiN Academy'],
                    ['question_order' => 2, 'answer' => 'Clean Architecture'],
                    ['question_order' => 3, 'answer' => 'Khartoum'],
                ],
                'password' => 'MuazAdmin#2026',
                'password_confirmation' => 'MuazAdmin#2026',
            ]);

        $sendOtpRes->assertStatus(200)
            ->assertJsonPath('data.email', 'muazaldalil@gmail.com');

        $otpCode = $sendOtpRes->json('data.dev_code');
        $this->assertNotEmpty($otpCode);

        // 3. PUT /api/v1/user/security-questions with invalid OTP is rejected
        $badOtpRes = $this->withHeader('Authorization', 'Bearer ' . $adminToken)
            ->putJson('/api/v1/user/security-questions', [
                'otp_code' => '000000',
                'questions' => [
                    ['question_order' => 1, 'question_text' => 'Custom Q1 text here?'],
                    ['question_order' => 2, 'question_text' => 'Custom Q2 text here?'],
                    ['question_order' => 3, 'question_text' => 'Custom Q3 text here?'],
                ],
                'answers' => [
                    ['question_order' => 1, 'answer' => 'SecretOne'],
                    ['question_order' => 2, 'answer' => 'SecretTwo'],
                    ['question_order' => 3, 'answer' => 'SecretThree'],
                ],
            ]);

        $badOtpRes->assertStatus(422)
            ->assertJsonValidationErrors(['code']);

        // 4. PUT /api/v1/user/security-questions with valid OTP saves custom questions, hashes answers, and sets password
        $updateRes = $this->withHeader('Authorization', 'Bearer ' . $adminToken)
            ->putJson('/api/v1/user/security-questions', [
                'otp_code' => $otpCode,
                'questions' => [
                    ['question_order' => 1, 'question_text' => 'What was my first startup project?'],
                    ['question_order' => 2, 'question_text' => 'Which book shaped my engineering mindset?'],
                    ['question_order' => 3, 'question_text' => 'Which city do I call home?'],
                ],
                'answers' => [
                    ['question_order' => 1, 'answer' => 'KNZiN Academy'],
                    ['question_order' => 2, 'answer' => 'Clean Architecture'],
                    ['question_order' => 3, 'answer' => 'Khartoum'],
                ],
                'password' => 'MuazAdmin#2026',
                'password_confirmation' => 'MuazAdmin#2026',
            ]);

        $updateRes->assertStatus(200)
            ->assertJsonPath('data.configured_count', 3)
            ->assertJsonPath('data.is_configured', true)
            ->assertJsonPath('data.has_password', true)
            ->assertJsonPath('data.questions.0.question_text', 'What was my first startup project?');

        $owner->refresh();
        $this->assertEquals(3, $owner->adminSecurityQuestions()->count());
        $this->assertTrue(Hash::check('MuazAdmin#2026', (string) $owner->password));

        // 5. Non-admin learner is forbidden from accessing /api/v1/user/security-questions
        $learner = User::factory()->create([
            'email' => 'regular_learner@example.com',
            'status' => 'active',
        ]);
        $learnerToken = $learner->createToken('learner_session_token', ['learner:access'])->plainTextToken;

        $this->app['auth']->forgetGuards();

        $forbiddenRes = $this->withHeader('Authorization', 'Bearer ' . $learnerToken)
            ->getJson('/api/v1/user/security-questions');

        $forbiddenRes->assertStatus(403);
    }
}

<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class GoogleIdentityAuthTest extends TestCase
{
    use RefreshDatabase;

    protected string $clientId = '118096304294-3vikmbr2diolhadj2q6lbo4647umueav.apps.googleusercontent.com';

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'services.google.client_id' => $this->clientId,
            'services.google.mock' => false,
        ]);
    }

    public function test_google_verify_requires_credential_or_id_token(): void
    {
        $response = $this->postJson('/api/v1/auth/google/verify', []);

        $response->assertStatus(422)
            ->assertJsonPath('status', 'fail')
            ->assertJsonPath('code', 'VALIDATION_ERROR');
    }

    public function test_google_verify_authenticates_valid_id_token(): void
    {
        Http::fake([
            'https://oauth2.googleapis.com/tokeninfo*' => Http::response([
                'iss' => 'https://accounts.google.com',
                'aud' => $this->clientId,
                'sub' => 'google_sub_123456789',
                'email' => 'real_user@gmail.com',
                'email_verified' => 'true',
                'name' => 'Real Google User',
                'picture' => 'https://lh3.googleusercontent.com/avatar.jpg',
            ], 200),
        ]);

        $response = $this->postJson('/api/v1/auth/google/verify', [
            'credential' => 'valid_signed_google_jwt_token',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.user.email', 'real_user@gmail.com')
            ->assertJsonPath('data.user.displayName', 'Real Google User')
            ->assertJsonPath('data.user.authProvider', 'google')
            ->assertJsonPath('data.user.isVerified', true);

        $this->assertNotEmpty($response->json('data.token'));

        $user = User::where('email', 'real_user@gmail.com')->first();
        $this->assertNotNull($user);
        $this->assertEquals('google_sub_123456789', $user->provider_id);
        $this->assertEquals('https://lh3.googleusercontent.com/avatar.jpg', $user->avatar_url);
        $this->assertNotNull($user->email_verified_at);
    }

    public function test_google_verify_rejects_mismatched_client_id_audience(): void
    {
        Http::fake([
            'https://oauth2.googleapis.com/tokeninfo*' => Http::response([
                'iss' => 'https://accounts.google.com',
                'aud' => 'different_client_id.apps.googleusercontent.com',
                'sub' => 'google_sub_123456789',
                'email' => 'attacker@gmail.com',
                'email_verified' => 'true',
            ], 200),
        ]);

        $response = $this->postJson('/api/v1/auth/google/verify', [
            'credential' => 'attacker_token_for_different_app',
        ]);

        $response->assertStatus(422);
    }

    public function test_google_verify_rejects_unverified_email(): void
    {
        Http::fake([
            'https://oauth2.googleapis.com/tokeninfo*' => Http::response([
                'iss' => 'https://accounts.google.com',
                'aud' => $this->clientId,
                'sub' => 'google_sub_123456789',
                'email' => 'unverified@gmail.com',
                'email_verified' => 'false',
            ], 200),
        ]);

        $response = $this->postJson('/api/v1/auth/google/verify', [
            'credential' => 'token_with_unverified_email',
        ]);

        $response->assertStatus(422);
    }

    public function test_google_verify_merges_guest_orders_automatically(): void
    {
        // 1. Create a guest user with orders
        $guestUser = User::create([
            'email' => 'student@knzin.com',
            'display_name' => 'ضيف',
            'auth_provider' => 'guest',
            'status' => 'active',
        ]);

        Order::factory()->create([
            'order_number' => 'ORD-GUEST-001',
            'user_id' => $guestUser->id,
            'status' => 'completed',
        ]);

        // 2. Google sign in with same email
        Http::fake([
            'https://oauth2.googleapis.com/tokeninfo*' => Http::response([
                'iss' => 'https://accounts.google.com',
                'aud' => $this->clientId,
                'sub' => 'google_sub_student_1',
                'email' => 'student@knzin.com',
                'email_verified' => 'true',
                'name' => 'Student Confirmed',
            ], 200),
        ]);

        $response = $this->postJson('/api/v1/auth/google/verify', [
            'credential' => 'token_for_student',
        ]);

        $response->assertStatus(200);

        // The user should now be verified Google user
        $updatedUser = User::where('email', 'student@knzin.com')->first();
        $this->assertEquals('google', $updatedUser->auth_provider);
        $this->assertNotNull($updatedUser->email_verified_at);

        // The order should be re-attributed to this user
        $order = Order::where('order_number', 'ORD-GUEST-001')->first();
        $this->assertEquals($updatedUser->id, $order->user_id);
    }

    public function test_google_verify_issues_admin_session_token_for_administrator_account(): void
    {
        $adminUser = User::factory()->create([
            'email' => 'muazaldalil@gmail.com',
            'display_name' => 'Muaz Aldalil',
            'auth_provider' => 'google',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);
        $adminUser->grantCapability(\App\Support\AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');

        Http::fake([
            'https://oauth2.googleapis.com/tokeninfo*' => Http::response([
                'iss' => 'https://accounts.google.com',
                'aud' => $this->clientId,
                'sub' => 'google_sub_muaz_admin',
                'email' => 'muazaldalil@gmail.com',
                'email_verified' => 'true',
                'name' => 'Muaz Aldalil',
            ], 200),
        ]);

        // 1. First Google Sign-In when admin has 0 security questions -> triggers setup_security_questions challenge
        $response = $this->postJson('/api/v1/auth/google/verify', [
            'credential' => 'valid_admin_google_token',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.requires_admin_questions', true)
            ->assertJsonPath('data.step', 'setup_security_questions');

        $challengeToken = $response->json('data.challenge_token');
        $devOtp = $response->json('data.dev_code');
        $this->assertNotEmpty($challengeToken);
        $this->assertNotEmpty($devOtp);

        // 2. Complete first-time 3 security questions setup using the email OTP
        $verifySetupRes = $this->postJson('/api/v1/admin/auth/verify-questions', [
            'challenge_token' => $challengeToken,
            'otp_code' => $devOtp,
            'questions' => [
                ['index' => 1, 'question_text' => 'What was my first production app?'],
                ['index' => 2, 'question_text' => 'What is my favorite programming language?'],
                ['index' => 3, 'question_text' => 'Which city was I born in?'],
            ],
            'answers' => [
                ['index' => 1, 'answer' => 'KNZiN Platform'],
                ['index' => 2, 'answer' => 'TypeScript'],
                ['index' => 3, 'answer' => 'Khartoum'],
            ],
        ]);

        $verifySetupRes->assertStatus(200);
        $token = $verifySetupRes->json('data.token');
        $this->assertNotEmpty($token);

        // Verify the issued token passes EnsureAdminPrincipal on /api/v1/admin/me
        $meResponse = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/v1/admin/me');

        $meResponse->assertStatus(200)
            ->assertJsonPath('data.user.email', 'muazaldalil@gmail.com')
            ->assertJsonFragment([\App\Support\AdminCapabilities::MANAGE_PLATFORM_SETTINGS]);

        // 3. Subsequent Google Sign-In prompts for the 3 configured security questions
        $secondGoogleRes = $this->postJson('/api/v1/auth/google/verify', [
            'credential' => 'valid_admin_google_token',
        ]);

        $secondGoogleRes->assertStatus(200)
            ->assertJsonPath('data.requires_admin_questions', true)
            ->assertJsonPath('data.step', 'security_questions')
            ->assertJsonCount(3, 'data.questions');
    }

    public function test_google_config_exposes_runtime_client_id_without_leaking_secret(): void
    {
        config([
            'services.google.client_id' => $this->clientId,
            'services.google.client_secret' => 'super_secret_should_never_leak',
        ]);

        $response = $this->getJson('/api/v1/auth/google/config');

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.enabled', true)
            ->assertJsonPath('data.client_id', $this->clientId)
            ->assertJsonMissing(['client_secret' => 'super_secret_should_never_leak']);

        config(['services.google.client_id' => '']);

        $disabledRes = $this->getJson('/api/v1/auth/google/config');

        $disabledRes->assertStatus(200)
            ->assertJsonPath('data.enabled', false)
            ->assertJsonPath('data.client_id', null);
        $this->assertStringContainsString(
            'no-store',
            strtolower((string) $disabledRes->headers->get('Cache-Control')),
            'Disabled Google config response must never be cached by browsers or proxies'
        );
    }

    public function test_google_verify_fails_closed_when_backend_client_id_is_empty(): void
    {
        config(['services.google.client_id' => '']);

        Http::fake([
            'https://oauth2.googleapis.com/tokeninfo*' => Http::response([
                'iss' => 'https://accounts.google.com',
                'aud' => $this->clientId,
                'sub' => 'google_sub_999',
                'email' => 'attacker@gmail.com',
                'email_verified' => 'true',
            ], 200),
        ]);

        $response = $this->withHeader('X-Locale', 'en')
            ->postJson('/api/v1/auth/google/verify', [
                'credential' => 'valid_signed_google_jwt_token',
            ]);

        $response->assertStatus(503)
            ->assertJsonPath('status', 'fail')
            ->assertJsonPath('code', 'ERR_GOOGLE_AUTH_UNAVAILABLE');

        Http::assertNothingSent();
        $this->assertNull(User::where('email', 'attacker@gmail.com')->first());
    }

    public function test_google_verify_returns_bilingual_errors_for_audience_mismatch_and_network_failure(): void
    {
        Http::fake([
            'https://oauth2.googleapis.com/tokeninfo*' => Http::response([
                'iss' => 'https://accounts.google.com',
                'aud' => 'wrong_client_id.apps.googleusercontent.com',
                'sub' => 'google_sub_123',
                'email' => 'mismatch@gmail.com',
                'email_verified' => 'true',
            ], 200),
        ]);

        $mismatchRes = $this->withHeader('X-Locale', 'en')
            ->postJson('/api/v1/auth/google/verify', [
                'credential' => 'token_from_wrong_client',
            ]);

        $mismatchRes->assertStatus(422)
            ->assertJsonPath('errors.credential.0', 'Google application Client ID does not match server configuration.');

        Http::fake(static function () {
            throw new ConnectionException('cURL error 28: Connection timed out');
        });

        $networkRes = $this->withHeader('X-Locale', 'en')
            ->postJson('/api/v1/auth/google/verify', [
                'credential' => 'token_when_google_unreachable',
            ]);

        $networkRes->assertStatus(503)
            ->assertJsonPath('status', 'fail')
            ->assertJsonPath('code', 'ERR_GOOGLE_AUTH_UNAVAILABLE');
    }
}

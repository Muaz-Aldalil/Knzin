<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

final class ProfileManagementTest extends TestCase
{
    use RefreshDatabase;

    private User $verifiedUser;
    private User $otherUser;

    protected function setUp(): void
    {
        parent::setUp();

        $this->verifiedUser = User::factory()->create([
            'email' => 'learner@knzin.com',
            'display_name' => 'Initial Learner Name',
            'auth_provider' => 'google',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        $this->otherUser = User::factory()->create([
            'email' => 'other@knzin.com',
            'display_name' => 'Other Protected User',
            'auth_provider' => 'google',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);
    }

    public function test_authenticated_verified_user_can_update_display_name_and_it_persists(): void
    {
        Sanctum::actingAs($this->verifiedUser);

        $response = $this->patchJson('/api/v1/user/profile', [
            'display_name' => '  معاذ الدليل  ',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.user.display_name', 'معاذ الدليل')
            ->assertJsonPath('data.user.displayName', 'معاذ الدليل')
            ->assertJsonPath('data.user.email', 'learner@knzin.com');

        $this->assertDatabaseHas('users', [
            'id' => $this->verifiedUser->id,
            'display_name' => 'معاذ الدليل',
            'email' => 'learner@knzin.com',
        ]);

        $meResponse = $this->getJson('/api/v1/auth/me');
        $meResponse->assertStatus(200)
            ->assertJsonPath('data.user.display_name', 'معاذ الدليل')
            ->assertJsonPath('data.user.displayName', 'معاذ الدليل');
    }

    public function test_empty_or_invalid_display_name_is_rejected_with_422(): void
    {
        Sanctum::actingAs($this->verifiedUser);

        $emptyResponse = $this->patchJson('/api/v1/user/profile', [
            'display_name' => '   ',
        ]);
        $emptyResponse->assertStatus(422)
            ->assertJsonPath('status', 'fail')
            ->assertJsonPath('code', 'ERR_VALIDATION');

        $shortResponse = $this->patchJson('/api/v1/user/profile', [
            'display_name' => 'A',
        ]);
        $shortResponse->assertStatus(422);

        $this->assertDatabaseHas('users', [
            'id' => $this->verifiedUser->id,
            'display_name' => 'Initial Learner Name',
        ]);
    }

    public function test_unauthenticated_and_guest_users_cannot_update_profile(): void
    {
        $unauthResponse = $this->patchJson('/api/v1/user/profile', [
            'display_name' => 'Attacker Name',
        ]);
        $unauthResponse->assertStatus(401);

        $guestUser = User::factory()->create([
            'email' => 'guestbuyer@knzin.com',
            'display_name' => 'ضيف',
            'auth_provider' => 'guest',
            'status' => 'active',
            'email_verified_at' => null,
        ]);
        $guestToken = $guestUser->createToken('guest_session_token')->plainTextToken;

        $guestResponse = $this->withHeader('Authorization', 'Bearer ' . $guestToken)
            ->patchJson('/api/v1/user/profile', [
                'display_name' => 'Upgraded Guest Name',
            ]);
        $guestResponse->assertStatus(403)
            ->assertJsonPath('code', 'ERR_FORBIDDEN');
    }

    public function test_user_cannot_modify_another_users_profile_or_email(): void
    {
        Sanctum::actingAs($this->verifiedUser);

        $response = $this->patchJson('/api/v1/user/profile', [
            'id' => $this->otherUser->id,
            'user_id' => $this->otherUser->id,
            'email' => 'hijacked@knzin.com',
            'display_name' => 'My Own New Name',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.user.id', $this->verifiedUser->id)
            ->assertJsonPath('data.user.email', 'learner@knzin.com')
            ->assertJsonPath('data.user.display_name', 'My Own New Name');

        $this->assertDatabaseHas('users', [
            'id' => $this->otherUser->id,
            'display_name' => 'Other Protected User',
            'email' => 'other@knzin.com',
        ]);
    }

    public function test_authenticated_user_can_upload_and_replace_profile_avatar(): void
    {
        Storage::fake('public');
        Sanctum::actingAs($this->verifiedUser);

        $firstImage = UploadedFile::fake()->create('avatar-first.png', 100, 'image/png');
        $firstResponse = $this->post('/api/v1/user/profile/avatar', [
            'avatar' => $firstImage,
        ]);

        $firstResponse->assertStatus(200)
            ->assertJsonPath('status', 'success');

        $firstFilename = $firstResponse->json('data.filename');
        $firstUrl = $firstResponse->json('data.url');
        $this->assertNotEmpty($firstFilename);
        Storage::disk('public')->assertExists("avatars/{$firstFilename}");

        $this->assertDatabaseHas('users', [
            'id' => $this->verifiedUser->id,
            'avatar_url' => $firstUrl,
        ]);

        // Replace with a second image and verify old file is cleaned up
        $secondImage = UploadedFile::fake()->create('avatar-second.jpg', 120, 'image/jpeg');
        $secondResponse = $this->post('/api/v1/user/profile/avatar', [
            'avatar' => $secondImage,
        ]);

        $secondResponse->assertStatus(200);
        $secondFilename = $secondResponse->json('data.filename');
        $secondUrl = $secondResponse->json('data.url');

        Storage::disk('public')->assertMissing("avatars/{$firstFilename}");
        Storage::disk('public')->assertExists("avatars/{$secondFilename}");

        $meResponse = $this->getJson('/api/v1/auth/me');
        $meResponse->assertStatus(200)
            ->assertJsonPath('data.user.avatar_url', $secondUrl)
            ->assertJsonPath('data.user.avatarUrl', $secondUrl);
    }

    public function test_invalid_mime_type_and_oversized_avatar_uploads_are_rejected(): void
    {
        Storage::fake('public');
        Sanctum::actingAs($this->verifiedUser);

        $invalidFile = UploadedFile::fake()->create('malicious.php', 100, 'text/x-php');
        $invalidResponse = $this->postJson('/api/v1/user/profile/avatar', [
            'avatar' => $invalidFile,
        ]);
        $invalidResponse->assertStatus(422)
            ->assertJsonPath('status', 'fail');

        $oversizedImage = UploadedFile::fake()->create('huge.png', 11000, 'image/png'); // > 10MB
        $oversizedResponse = $this->postJson('/api/v1/user/profile/avatar', [
            'avatar' => $oversizedImage,
        ]);
        $oversizedResponse->assertStatus(422)
            ->assertJsonPath('status', 'fail');
    }

    public function test_reauthenticating_preserves_custom_display_name_and_uploaded_avatar(): void
    {
        config(['services.google.mock' => true]);

        $this->verifiedUser->update([
            'display_name' => 'Custom Saved Name',
            'avatar_url' => 'http://localhost:8000/storage/avatars/custom-saved.png',
        ]);

        $reloginResponse = $this->postJson('/api/v1/auth/google/verify', [
            'credential' => 'mock_learner@knzin.com',
        ]);

        $reloginResponse->assertStatus(200)
            ->assertJsonPath('data.user.display_name', 'Custom Saved Name')
            ->assertJsonPath('data.user.displayName', 'Custom Saved Name')
            ->assertJsonPath('data.user.avatar_url', 'http://localhost:8000/storage/avatars/custom-saved.png')
            ->assertJsonPath('data.user.avatarUrl', 'http://localhost:8000/storage/avatars/custom-saved.png');
    }
}

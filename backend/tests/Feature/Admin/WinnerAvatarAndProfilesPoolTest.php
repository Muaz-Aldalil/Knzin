<?php

declare(strict_types=1);

namespace Tests\Feature\Admin;

use App\Models\User;
use App\Services\Admin\DrawLifecycleService;
use App\Support\AdminCapabilities;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class WinnerAvatarAndProfilesPoolTest extends TestCase
{
    use RefreshDatabase;

    private function createAdminHeaders(): array
    {
        $admin = User::factory()->create(['status' => 'active', 'auth_provider' => 'google']);
        $admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');
        $token = $admin->createToken('admin_token')->plainTextToken;

        return [
            'Authorization' => "Bearer {$token}",
            'Accept' => 'application/json',
        ];
    }

    public function test_admin_can_upload_clean_svg_and_raster_avatars_and_malicious_uploads_are_blocked(): void
    {
        Storage::fake('public');
        $headers = $this->createAdminHeaders();

        // 1. Clean SVG upload to avatars folder
        $cleanSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#f59e0b"/></svg>';
        $svgFile = UploadedFile::fake()->createWithContent('winner_avatar.svg', $cleanSvg);

        $svgRes = $this->withHeaders($headers)->post('/api/v1/admin/media/upload-image', [
            'image' => $svgFile,
            'folder' => 'avatars',
        ]);
        $svgRes->assertStatus(200);
        $svgFilename = $svgRes->json('data.filename');
        $this->assertStringEndsWith('.svg', (string) $svgFilename);
        Storage::disk('public')->assertExists("avatars/{$svgFilename}");

        // 2. Clean JPEG upload to avatars folder
        $jpegBytes = base64_decode('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=');
        $jpgFile = UploadedFile::fake()->createWithContent('winner_photo.jpg', $jpegBytes);

        $jpgRes = $this->withHeaders($headers)->post('/api/v1/admin/media/upload-image', [
            'image' => $jpgFile,
            'folder' => 'avatars',
        ]);
        $jpgRes->assertStatus(200);
        $jpgFilename = $jpgRes->json('data.filename');
        Storage::disk('public')->assertExists("avatars/{$jpgFilename}");

        // 3. Reject Markdown (.md) non-image files
        $mdFile = UploadedFile::fake()->createWithContent('notes.md', "# Winner Notes\nNot an image");
        $mdRes = $this->withHeaders($headers)->post('/api/v1/admin/media/upload-image', [
            'image' => $mdFile,
            'folder' => 'avatars',
        ]);
        $mdRes->assertStatus(422);

        // 4. Reject double-extension executable disguises (.php.png)
        $doubleExtFile = UploadedFile::fake()->createWithContent('exploit.php.png', $jpegBytes);
        $doubleExtRes = $this->withHeaders($headers)->post('/api/v1/admin/media/upload-image', [
            'image' => $doubleExtFile,
            'folder' => 'avatars',
        ]);
        $doubleExtRes->assertStatus(422);

        // 5. Reject SVG with embedded <script> XSS payload
        $xssSvg = '<svg xmlns="http://www.w3.org/2000/svg"><script>alert("xss")</script><circle cx="10" cy="10" r="5"/></svg>';
        $xssSvgFile = UploadedFile::fake()->createWithContent('malicious.svg', $xssSvg);
        $xssRes = $this->withHeaders($headers)->post('/api/v1/admin/media/upload-image', [
            'image' => $xssSvgFile,
            'folder' => 'avatars',
        ]);
        $xssRes->assertStatus(422);

        // 6. Reject SVG with <!ENTITY XXE payload
        $xxeSvg = '<?xml version="1.0"?><!DOCTYPE svg [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><svg xmlns="http://www.w3.org/2000/svg"><text>&xxe;</text></svg>';
        $xxeSvgFile = UploadedFile::fake()->createWithContent('xxe.svg', $xxeSvg);
        $xxeRes = $this->withHeaders($headers)->post('/api/v1/admin/media/upload-image', [
            'image' => $xxeSvgFile,
            'folder' => 'avatars',
        ]);
        $xxeRes->assertStatus(422);
    }

    public function test_admin_can_save_winner_avatar_and_name_format_in_last_10_winners_and_draw_selection(): void
    {
        $headers = $this->createAdminHeaders();

        // 1. Add a direct winner with avatar and first_and_starred_rest format
        $addRes = $this->withHeaders($headers)->postJson('/api/v1/admin/draws/winners', [
            'tier' => 'monthly',
            'prize_valuation_usd' => 100000,
            'selection_mode' => 'targeted',
            'masked_name' => 'أحمد محمد علي',
            'winner_name_format' => 'first_and_starred_rest',
            'winner_avatar_url' => '/storage/avatars/winner-1.svg',
            'winning_ticket_serial' => '#KNZ-M01-8888',
            'country_code' => 'SA',
            'prize_delivered' => true,
        ]);

        $addRes->assertStatus(201);
        $winnerDrawId = $addRes->json('data.id');
        $this->assertEquals('أحمد م*** ع***', $addRes->json('data.winner.masked_name'));
        $this->assertEquals('/storage/avatars/winner-1.svg', $addRes->json('data.winner.avatar_url'));
        $this->assertEquals('/storage/avatars/winner-1.svg', $addRes->json('data.winner.winner_avatar_url'));

        // Verify public /api/v1/draws/concluded returns avatar_url and formatted name
        $concludedRes = $this->getJson('/api/v1/draws/concluded');
        $concludedRes->assertStatus(200);
        $this->assertEquals('أحمد م*** ع***', $concludedRes->json('data.draws.0.winner.masked_name'));
        $this->assertEquals('/storage/avatars/winner-1.svg', $concludedRes->json('data.draws.0.winner.avatar_url'));

        // 2. Update the direct winner with first_and_starred_last format and updated avatar
        $updateRes = $this->withHeaders($headers)->patchJson("/api/v1/admin/draws/winners/{$winnerDrawId}", [
            'masked_name' => 'Ahmed Mohammed Ali',
            'winner_name_format' => 'first_and_starred_last',
            'winner_avatar_url' => '/storage/avatars/winner-2.png',
        ]);

        $updateRes->assertStatus(200);
        $this->assertEquals('Ahmed A***', $updateRes->json('data.winner.masked_name'));
        $this->assertEquals('/storage/avatars/winner-2.png', $updateRes->json('data.winner.avatar_url'));

        // 3. Create an active draw and configure its winner via PUT /api/v1/admin/draws/{id}/winner
        $createDrawRes = $this->withHeaders($headers)->postJson('/api/v1/admin/draws', [
            'tier' => 'weekly',
            'execution_type' => 'live_broadcast',
            'title_ar' => 'السحب الأسبوعي',
            'title_en' => 'Weekly Draw',
            'starts_at' => Carbon::now()->toIso8601String(),
            'ends_at' => Carbon::now()->addDays(3)->toIso8601String(),
            'activate_immediately' => true,
            'prize_valuation_usd' => 25000,
        ]);
        $createDrawRes->assertStatus(201);
        $activeDrawId = $createDrawRes->json('data.id');

        $winnerMetaRes = $this->withHeaders($headers)->patchJson("/api/v1/admin/draws/{$activeDrawId}/winner", [
            'selection_mode' => 'targeted',
            'winning_ticket_serial' => '#KNZ-W01-5555',
            'masked_name' => 'سارة عبدالله القحطاني',
            'winner_name_format' => 'first_only',
            'winner_avatar_url' => '/storage/avatars/sara-avatar.webp',
            'country_code' => 'AE',
            'governorate' => 'Dubai',
            'prize_delivered' => true,
        ]);

        $winnerMetaRes->assertStatus(200);
        $this->assertEquals('سارة', $winnerMetaRes->json('data.winner_masked_name'));
        $this->assertEquals('/storage/avatars/sara-avatar.webp', $winnerMetaRes->json('data.winner_avatar_url'));
    }

    public function test_virtual_winner_profiles_pool_and_all_five_name_formatting_modes(): void
    {
        $service = app(DrawLifecycleService::class);

        $this->assertEquals(
            'أحمد م*** ع***',
            $service->formatWinnerDisplayName('أحمد محمد علي', 'first_and_starred_rest')
        );
        $this->assertEquals(
            'أحمد ع***',
            $service->formatWinnerDisplayName('أحمد محمد علي', 'first_and_starred_last')
        );
        $this->assertEquals(
            'أحمد',
            $service->formatWinnerDisplayName('أحمد محمد علي', 'first_only')
        );
        $this->assertEquals(
            'أحمد م. ع.',
            $service->formatWinnerDisplayName('أحمد محمد علي', 'first_and_initials')
        );
        $this->assertEquals(
            'أحمد محمد علي',
            $service->formatWinnerDisplayName('أحمد محمد علي', 'exact')
        );
    }
}

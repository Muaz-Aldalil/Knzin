<?php

namespace Tests\Feature\Admin;

use App\Models\Draw;
use App\Models\User;
use App\Support\AdminCapabilities;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminDrawsSwitchboardAndWinnersTest extends TestCase
{
    use RefreshDatabase;

    private function createAdminHeaders(): array
    {
        $admin = User::factory()->create(['status' => 'active', 'auth_provider' => 'google']);
        $admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');
        $token = $admin->createToken('admin_token')->plainTextToken;

        return ['Authorization' => "Bearer {$token}"];
    }

    public function test_admin_can_add_disable_and_alternate_active_draws(): void
    {
        $headers = $this->createAdminHeaders();

        // 1. Add & activate a new draw immediately with inline prize
        $createRes = $this->withHeaders($headers)->postJson('/api/v1/admin/draws', [
            'tier' => 'monthly',
            'execution_type' => 'live_broadcast',
            'title_ar' => 'السحب الشهري الأول — $100,000 كاش',
            'title_en' => 'First Monthly Draw — $100,000 Cash',
            'starts_at' => Carbon::now()->toIso8601String(),
            'ends_at' => Carbon::now()->addDays(7)->toIso8601String(),
            'activate_immediately' => true,
            'prize_valuation_usd' => 100000,
        ]);

        $createRes->assertStatus(201);
        $draw1Id = $createRes->json('data.id');
        $this->assertTrue((bool) $createRes->json('data.is_published'));

        // Verify it appears in public /api/v1/draws/active
        $publicRes1 = $this->getJson('/api/v1/draws/active');
        $publicRes1->assertStatus(200);
        $this->assertCount(1, $publicRes1->json('data.draws'));
        $this->assertEquals((string) $draw1Id, $publicRes1->json('data.draws.0.id'));

        // 2. Disable the draw from live countdown
        $disableRes = $this->withHeaders($headers)
            ->postJson("/api/v1/admin/draws/{$draw1Id}/toggle-active", ['active' => false]);
        $disableRes->assertStatus(200);
        $this->assertFalse((bool) $disableRes->json('data.is_published'));

        // Verify public /api/v1/draws/active is now empty
        $publicRes2 = $this->getJson('/api/v1/draws/active');
        $publicRes2->assertStatus(200);
        $this->assertCount(0, $publicRes2->json('data.draws'));

        // Re-enable draw 1
        $enableRes = $this->withHeaders($headers)
            ->postJson("/api/v1/admin/draws/{$draw1Id}/toggle-active", ['active' => true]);
        $enableRes->assertStatus(200);
        $this->assertTrue((bool) $enableRes->json('data.is_published'));

        // 3. Create a second monthly draw (draft) and alternate to it
        $createRes2 = $this->withHeaders($headers)->postJson('/api/v1/admin/draws', [
            'tier' => 'monthly',
            'execution_type' => 'live_broadcast',
            'title_ar' => 'السحب الشهري البديل — $50,000 كاش',
            'title_en' => 'Alternate Monthly Draw — $50,000 Cash',
            'starts_at' => Carbon::now()->addHour()->toIso8601String(),
            'ends_at' => Carbon::now()->addDays(10)->toIso8601String(),
            'prize_valuation_usd' => 50000,
        ]);
        $createRes2->assertStatus(201);
        $draw2Id = $createRes2->json('data.id');

        $altRes = $this->withHeaders($headers)
            ->postJson("/api/v1/admin/draws/{$draw2Id}/alternate");
        $altRes->assertStatus(200);

        $publicRes3 = $this->getJson('/api/v1/draws/active');
        $publicRes3->assertStatus(200);
        $this->assertCount(1, $publicRes3->json('data.draws'));
        $this->assertEquals((string) $draw2Id, $publicRes3->json('data.draws.0.id'));
    }

    public function test_admin_can_add_edit_and_remove_from_last_10_winners(): void
    {
        $headers = $this->createAdminHeaders();

        // 1. Add a winner to the Last 10 Winners list
        $addRes = $this->withHeaders($headers)->postJson('/api/v1/admin/draws/winners', [
            'tier' => 'monthly',
            'prize_valuation_usd' => 100000,
            'selection_mode' => 'targeted',
            'masked_name' => 'أحمد م. س.',
            'first_name' => 'أحمد',
            'winning_ticket_serial' => '#KNZ-M01-7777',
            'country_code' => 'SA',
            'prize_delivered' => true,
        ]);

        $addRes->assertStatus(201);
        $winnerDrawId = $addRes->json('data.id');
        $this->assertEquals('أحمد م. س.', $addRes->json('data.winner.masked_name'));
        $this->assertEquals('#KNZ-M01-7777', $addRes->json('data.winner.winning_ticket_serial'));

        // Verify it appears in public /api/v1/draws/concluded
        $concludedRes1 = $this->getJson('/api/v1/draws/concluded');
        $concludedRes1->assertStatus(200);
        $this->assertCount(1, $concludedRes1->json('data.draws'));
        $this->assertEquals('#KNZ-M01-7777', $concludedRes1->json('data.draws.0.winner.winning_ticket_serial'));

        // 2. Edit the winner in the Last 10 Winners list
        $updateRes = $this->withHeaders($headers)->patchJson("/api/v1/admin/draws/winners/{$winnerDrawId}", [
            'masked_name' => 'خالد ع. ر.',
            'winning_ticket_serial' => '#KNZ-M01-8888',
            'prize_valuation_usd' => 30000,
            'tier' => 'weekly',
        ]);
        $updateRes->assertStatus(200);
        $this->assertEquals('خالد ع. ر.', $updateRes->json('data.winner.masked_name'));
        $this->assertEquals('#KNZ-M01-8888', $updateRes->json('data.winner.winning_ticket_serial'));
        $this->assertEquals(30000, $updateRes->json('data.prize.valuation_usd'));

        // 3. Remove the winner from the Last 10 Winners list
        $deleteRes = $this->withHeaders($headers)->deleteJson("/api/v1/admin/draws/winners/{$winnerDrawId}");
        $deleteRes->assertStatus(200);

        $concludedRes2 = $this->getJson('/api/v1/draws/concluded');
        $concludedRes2->assertStatus(200);
        $this->assertCount(0, $concludedRes2->json('data.draws'));
    }

    public function test_admin_can_delete_any_draw_and_normalizes_adm_serials_and_blocks_fake_image_uploads(): void
    {
        $headers = $this->createAdminHeaders();

        // 1. Create an active draw and verify it appears first in GET /api/v1/admin/draws
        $createRes = $this->withHeaders($headers)->postJson('/api/v1/admin/draws', [
            'tier' => 'daily',
            'execution_type' => 'live_broadcast',
            'title_ar' => 'سحب يومي قابل للحذف',
            'title_en' => 'Deletable Daily Draw',
            'starts_at' => Carbon::now()->toIso8601String(),
            'ends_at' => Carbon::now()->addDays(2)->toIso8601String(),
            'activate_immediately' => true,
            'prize_valuation_usd' => 6000,
        ]);
        $createRes->assertStatus(201);
        $drawId = $createRes->json('data.id');

        // Assign a legacy #KNZ-ADM-3166 serial and verify it is normalized to #KNZ-26-XXXX-YYYY (never ADM)
        $winnerRes = $this->withHeaders($headers)->patchJson("/api/v1/admin/draws/{$drawId}/winner", [
            'selection_mode' => 'targeted',
            'target_ticket_serial' => '#KNZ-ADM-3166',
        ]);
        $winnerRes->assertStatus(200);
        $normalizedSerial = $winnerRes->json('data.winning_ticket_serial');
        $this->assertStringStartsWith('#KNZ-26-', $normalizedSerial);
        $this->assertStringNotContainsString('ADM', $normalizedSerial);
        $this->assertNotEmpty($winnerRes->json('data.winner_masked_name'));
        $this->assertNotEquals('KNZiN', $winnerRes->json('data.winner_masked_name'));

        // 2. Delete the active draw with associated prize and winner via DELETE /api/v1/admin/draws/{id}
        $delRes = $this->withHeaders($headers)->deleteJson("/api/v1/admin/draws/{$drawId}");
        $delRes->assertStatus(200)->assertJsonPath('data.deleted', true);
        $this->assertDatabaseMissing('draws', ['id' => $drawId]);

        // 3. Verify image upload security rejects a non-image file disguised as .png
        $fakePdfDisguisedAsPng = \Illuminate\Http\UploadedFile::fake()->createWithContent(
            'malicious.png',
            "%PDF-1.5\n%Fake PDF disguised as PNG image"
        );
        $badUploadRes = $this->withHeaders($headers)->postJson('/api/v1/admin/media/upload-image', [
            'image' => $fakePdfDisguisedAsPng,
            'folder' => 'prizes',
        ]);
        $badUploadRes->assertStatus(422);

        // 4. Verify valid binary PNG image upload succeeds without requiring GD extension
        $validPngBytes = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==');
        $validPng = \Illuminate\Http\UploadedFile::fake()->createWithContent('prize.png', $validPngBytes);
        $goodUploadRes = $this->withHeaders($headers)->postJson('/api/v1/admin/media/upload-image', [
            'image' => $validPng,
            'folder' => 'prizes',
        ]);
        $goodUploadRes->assertStatus(200);
        $this->assertStringContainsString('/storage/prizes/', $goodUploadRes->json('data.url'));
    }
}

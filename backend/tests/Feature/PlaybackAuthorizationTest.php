<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\CourseEntitlement;
use App\Models\CoursePart;
use App\Models\Order;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PlaybackAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    protected Course $course;
    protected CoursePart $part1;
    protected CoursePart $part2;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(\Database\Seeders\CourseCatalogSeeder::class);

        $this->course = Course::with('parts')->first();
        $parts = $this->course->parts->sortBy('part_number')->values();
        $this->part1 = $parts[0];
        $this->part2 = $parts[1];
    }

    private function createEntitlement(User $user, Course $course, ?CoursePart $part = null): CourseEntitlement
    {
        $order = Order::create([
            'id' => (string) Str::uuid(),
            'order_number' => 'KNZ-ORD-' . Str::upper(Str::random(8)),
            'user_id' => $user->id,
            'total_amount_cents' => $part ? 200 : 1000,
            'currency' => 'USD',
            'exchange_rate' => 1.3100,
            'paid_amount_gateway' => $part ? 2620 : 13100,
            'display_price_label' => $part ? '2,000 IQD' : '13,000 IQD',
            'promotional_tickets_granted' => $part ? 1 : 15,
            'status' => 'completed',
            'tickets_status' => 'completed',
            'idempotency_key' => 'idem_' . Str::random(16),
            'legal_terms_agreed' => true,
            'terms_agreed_ip' => '127.0.0.1',
            'terms_agreed_at' => Carbon::now(),
            'expires_at' => Carbon::now()->addHour(),
        ]);

        return CourseEntitlement::create([
            'user_id' => $user->id,
            'course_id' => $course->id,
            'course_part_id' => $part?->id,
            'order_id' => $order->id,
            'status' => 'active',
        ]);
    }

    public function test_part_1_returns_public_stream_url_with_zero_authentication(): void
    {
        $response = $this->postJson("/api/v1/lessons/{$this->course->slug}/parts/1/playback-auth");

        $response->assertStatus(200);
        $response->assertJson([
            'status' => 'success',
            'data' => [
                'course_slug' => $this->course->slug,
                'part_number' => 1,
                'stream' => [
                    'format' => 'hls',
                    'expires_at' => null,
                    'validity_seconds' => null,
                ],
                'watermark' => null,
            ],
        ]);

        $streamUrl = $response->json('data.stream.stream_url');
        $this->assertStringContainsString("/api/v1/media/stream/{$this->course->slug}/1", $streamUrl);

        // Verify public streaming route allows access for Part 1 without signature
        $streamResponse = $this->get($streamUrl);
        $streamResponse->assertStatus(200);
    }

    public function test_part_2_plus_without_authentication_returns_http_401(): void
    {
        $response = $this->postJson("/api/v1/lessons/{$this->course->slug}/parts/2/playback-auth");

        $response->assertStatus(401);
        $response->assertJson([
            'status' => 'fail',
            'code' => 'ERR_UNAUTHORIZED',
        ]);
    }

    public function test_part_2_plus_with_unentitled_user_returns_http_403_err_part_locked(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user, ['*']);

        $response = $this->postJson("/api/v1/lessons/{$this->course->slug}/parts/2/playback-auth");

        $response->assertStatus(403);
        $response->assertJson([
            'status' => 'fail',
            'code' => 'ERR_PART_LOCKED',
            'data' => [
                'code' => 'ERR_PART_LOCKED',
                'pricing' => [
                    'part_price_cents' => (int) $this->part2->part_price_cents,
                    'bundle_price_cents' => (int) $this->course->bundle_price_cents,
                ],
            ],
        ]);
    }

    public function test_part_2_plus_with_entitled_user_returns_signed_stream_url_and_watermark(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user, ['*']);

        $this->createEntitlement($user, $this->course, $this->part2);

        $response = $this->postJson("/api/v1/lessons/{$this->course->slug}/parts/2/playback-auth");

        $response->assertStatus(200);
        $response->assertJson([
            'status' => 'success',
            'data' => [
                'course_slug' => $this->course->slug,
                'part_number' => 2,
                'stream' => [
                    'format' => 'hls',
                    'validity_seconds' => 900,
                ],
                'watermark' => [
                    'account_email' => $user->email,
                    'learner_code' => $user->learner_code,
                ],
            ],
        ]);

        $streamUrl = $response->json('data.stream.stream_url');
        $this->assertNotEmpty($streamUrl);
        $this->assertStringContainsString('signature=', $streamUrl);

        // Fetching valid signed stream URL returns HTTP 200
        $streamResponse = $this->get($streamUrl);
        $streamResponse->assertStatus(200);
    }

    public function test_url_signature_tampering_or_expired_timestamp_is_rejected_at_media_origin(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user, ['*']);

        $this->createEntitlement($user, $this->course, $this->part2);

        $authResponse = $this->postJson("/api/v1/lessons/{$this->course->slug}/parts/2/playback-auth");
        $authResponse->assertStatus(200);
        $validStreamUrl = $authResponse->json('data.stream.stream_url');

        // 1. Valid stream access passes
        $this->get($validStreamUrl)->assertStatus(200);

        // 2. Tampered signature fails with 403
        $tamperedUrl = $validStreamUrl . 'tampered';
        $this->get($tamperedUrl)->assertStatus(403);

        // 3. Expired timestamp fails with 403 (travel 16 minutes into future)
        Carbon::setTestNow(now()->addMinutes(16));
        $this->get($validStreamUrl)->assertStatus(403);
        Carbon::setTestNow(); // Reset test clock
    }

    public function test_cross_user_playback_authorization_attempt_is_denied(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        // User A purchases Part 2
        $this->createEntitlement($userA, $this->course, $this->part2);

        // User B tries to authorize playback for Part 2
        Sanctum::actingAs($userB, ['*']);

        $response = $this->postJson("/api/v1/lessons/{$this->course->slug}/parts/2/playback-auth");
        $response->assertStatus(403);
        $response->assertJson([
            'status' => 'fail',
            'code' => 'ERR_PART_LOCKED',
        ]);
    }

    public function test_disabled_modalities_strip_urls_and_block_media_proxy_with_403(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user, ['*']);
        $this->createEntitlement($user, $this->course, $this->part2);

        // Configure Part 2 with saved URLs for all 3 modalities, then disable video and audio (keep only pdf)
        $this->part2->update([
            'video_url' => 'https://cdn.example.com/secret-video.mp4',
            'audio_url' => '/storage/courses/audio/secret-audio.mp3',
            'pdf_url' => '/storage/courses/pdfs/secret-guide.pdf',
            'resource_types' => ['pdf'],
        ]);

        // Unauthenticated public catalog response must strip all raw URLs and report has_video=false, has_audio=false, has_pdf=true
        app('auth')->forgetGuards();
        $catalogResp = $this->getJson("/api/v1/catalog/courses/{$this->course->slug}");
        $catalogResp->assertStatus(200);
        $part2Json = collect($catalogResp->json('data.parts'))->firstWhere('part_number', 2);
        $this->assertFalse($part2Json['has_video']);
        $this->assertFalse($part2Json['has_audio']);
        $this->assertTrue($part2Json['has_pdf']);
        $this->assertNull($part2Json['video_url']);
        $this->assertNull($part2Json['audio_url']);
        $this->assertNull($part2Json['pdf_url']);

        // Playback-auth must return null for disabled video and audio, and signed proxy URL for enabled pdf
        Sanctum::actingAs($user, ['*']);
        $authResp = $this->postJson("/api/v1/lessons/{$this->course->slug}/parts/2/playback-auth");
        $authResp->assertStatus(200)
            ->assertJsonPath('data.has_video', false)
            ->assertJsonPath('data.has_audio', false)
            ->assertJsonPath('data.has_pdf', true)
            ->assertJsonPath('data.stream.stream_url', null)
            ->assertJsonPath('data.audio_url', null);

        $this->assertNotNull($authResp->json('data.pdf_url'));
        $this->assertStringContainsString('signature=', $authResp->json('data.pdf_url'));
    }

    public function test_admin_can_toggle_modalities_independently_while_preserving_saved_urls_in_database(): void
    {
        $admin = User::factory()->create();
        $context = new \App\Services\Admin\AdminAuditContext(
            actorUserId: (string) $admin->id,
            capabilityUsed: 'manage_platform_settings',
            requestId: (string) Str::uuid(),
        );
        $adminService = app(\App\Services\Admin\AdminCourseService::class);

        // 1. Save all 3 modalities enabled with URLs
        $updatedPart = $adminService->updatePart($this->part2, [
            'resource_types' => ['video', 'audio', 'pdf'],
            'video_url' => 'https://cdn.example.com/lesson2.mp4',
            'audio_url' => '/storage/courses/audio/lesson2.mp3',
            'audio_title_ar' => 'ملخص صوتي',
            'audio_title_en' => 'Audio Summary',
            'pdf_url' => '/storage/courses/pdfs/lesson2.pdf',
            'pdf_title_ar' => 'ملف الدرس',
            'pdf_title_en' => 'Lesson PDF',
        ], $admin, $context);

        $this->assertEquals(['video', 'audio', 'pdf'], $updatedPart->resource_types);
        $this->assertEquals('/storage/courses/audio/lesson2.mp3', $updatedPart->audio_url);

        // 2. Disable video & audio (keep only pdf) without clearing the URLs
        $updatedPart2 = $adminService->updatePart($updatedPart, [
            'resource_types' => ['pdf'],
        ], $admin, $context);

        $this->assertEquals(['pdf'], $updatedPart2->resource_types);
        // Saved URLs remain intact in database for future re-enabling
        $this->assertEquals('https://cdn.example.com/lesson2.mp4', $updatedPart2->video_url);
        $this->assertEquals('/storage/courses/audio/lesson2.mp3', $updatedPart2->audio_url);
        $this->assertEquals('/storage/courses/pdfs/lesson2.pdf', $updatedPart2->pdf_url);
    }

    public function test_parameter_tampering_mismatched_course_slug_rejected(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user, ['*']);

        // Non-existent course
        $response1 = $this->postJson('/api/v1/lessons/non-existent-course-slug/parts/1/playback-auth');
        $response1->assertStatus(404);
        $response1->assertJson(['code' => 'ERR_COURSE_NOT_FOUND']);

        // Non-existent part
        $response2 = $this->postJson("/api/v1/lessons/{$this->course->slug}/parts/999/playback-auth");
        $response2->assertStatus(404);
        $response2->assertJson(['code' => 'ERR_PART_NOT_FOUND']);
    }

    public function test_uploaded_media_asset_persists_in_database_and_restores_automatically_when_container_disk_is_wiped(): void
    {
        $disk = \Illuminate\Support\Facades\Storage::disk('public');
        $relativePath = 'course-materials/persistent-test-doc.pdf';
        $pdfContent = "%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n%%EOF\n";

        $disk->put($relativePath, $pdfContent);
        $fullPath = $disk->path($relativePath);

        $asset = \App\Models\UploadedMediaAsset::persistFromFile(
            $relativePath,
            $fullPath,
            'application/pdf',
            'persistent-test-doc.pdf'
        );

        $this->assertNotNull($asset);
        $this->assertGreaterThan(0, $asset->chunk_count);

        // Simulate container redeploy wiping local storage/app/public disk
        $disk->delete($relativePath);
        $this->assertFalse($disk->exists($relativePath));

        // Direct public /storage/course-materials/* access is strictly forbidden (anti-download boundary)
        $directResponse = $this->get('/storage/' . $relativePath);
        $directResponse->assertStatus(403);
        $this->assertFalse($disk->exists($relativePath));

        // Requesting the authorized protected media endpoint re-hydrates from DB and streams inline
        $part1 = CoursePart::where('course_id', $this->course->id)->where('part_number', 1)->firstOrFail();
        $part1->update(['pdf_url' => '/storage/' . $relativePath, 'resource_types' => ['video', 'pdf']]);

        $signedPdfUrl = \Illuminate\Support\Facades\URL::temporarySignedRoute(
            'api.media.pdf',
            now()->addMinutes(15),
            ['courseSlug' => $this->course->slug, 'partNumber' => 1]
        );

        $protectedResponse = $this->get($signedPdfUrl);
        $protectedResponse->assertStatus(200);
        $this->assertTrue($disk->exists($relativePath));
        $this->assertSame($pdfContent, $disk->get($relativePath));

        // Public visual assets under /storage/courses/* still re-hydrate from DB on demand
        $coverPath = 'courses/persistent-cover.jpg';
        $jpgBytes = "\xFF\xD8\xFF\xE0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00\xFF\xD9";
        $disk->put($coverPath, $jpgBytes);
        \App\Models\UploadedMediaAsset::persistFromFile($coverPath, $disk->path($coverPath), 'image/jpeg', 'persistent-cover.jpg');
        $disk->delete($coverPath);
        $this->assertFalse($disk->exists($coverPath));

        $coverResponse = $this->get('/storage/' . $coverPath);
        $coverResponse->assertStatus(200);
        $this->assertTrue($disk->exists($coverPath));
        $this->assertSame($jpgBytes, $disk->get($coverPath));
    }
}

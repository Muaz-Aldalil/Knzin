<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Course;
use App\Models\CoursePart;
use App\Models\User;
use App\Support\AdminCapabilities;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MediaAntiDownloadSecurityTest extends TestCase
{
    use RefreshDatabase;

    private Course $course;
    private CoursePart $part1;

    protected function setUp(): void
    {
        parent::setUp();

        $this->course = Course::create([
            'slug' => 'secure-media-course',
            'title_ar' => 'دورة محمية',
            'title_en' => 'Protected Course',
            'description_ar' => 'وصف الدورة المحمية',
            'description_en' => 'Protected course description',
            'cover_image_url' => '/storage/courses/sample-cover.jpg',
            'bundle_price_cents' => 1000,
            'bundle_promotional_tickets' => 12,
            'is_active' => true,
        ]);

        $this->part1 = CoursePart::create([
            'course_id' => $this->course->id,
            'part_number' => 1,
            'title_ar' => 'الجزء الأول',
            'title_en' => 'Part 1',
            'syllabus_ar' => 'محتوى الجزء الأول',
            'syllabus_en' => 'Part 1 syllabus',
            'part_price_cents' => 167,
            'part_promotional_tickets' => 1,
            'is_free' => true,
            'resource_types' => ['video', 'audio', 'pdf'],
            'video_url' => '/storage/course-videos/test-lesson-1.mp4',
            'audio_url' => '/storage/course-audio/test-audio-1.m4a',
            'pdf_url' => '/storage/course-materials/test-guide-1.pdf',
        ]);
    }

    public function test_catalog_course_detail_never_exposes_raw_storage_media_urls_to_public_learners(): void
    {
        $response = $this->getJson("/api/v1/catalog/courses/{$this->course->slug}");

        $response->assertStatus(200);
        $cacheControl = (string) $response->headers->get('Cache-Control');
        $this->assertStringContainsString('max-age=0', $cacheControl);
        $this->assertStringContainsString('must-revalidate', $cacheControl);

        $part1 = $response->json('data.parts.0');
        $this->assertStringContainsString('/api/v1/media/stream/', (string) $part1['video_url']);
        $this->assertStringContainsString('signature=', (string) $part1['video_url']);
        $this->assertStringNotContainsString('/storage/course-videos/', (string) $part1['video_url']);

        $this->assertStringContainsString('/api/v1/media/audio/', (string) $part1['audio_url']);
        $this->assertStringContainsString('signature=', (string) $part1['audio_url']);
        $this->assertStringNotContainsString('/storage/course-audio/', (string) $part1['audio_url']);

        $this->assertStringContainsString('/api/v1/media/pdf/', (string) $part1['pdf_url']);
        $this->assertStringContainsString('signature=', (string) $part1['pdf_url']);
        $this->assertStringNotContainsString('/storage/course-materials/', (string) $part1['pdf_url']);
    }

    public function test_admin_course_detail_preserves_raw_storage_paths_and_provides_signed_video_preview_url(): void
    {
        $admin = User::factory()->create([
            'status' => 'active',
            'auth_provider' => 'google',
            'email_verified_at' => now(),
        ]);
        $admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');
        Sanctum::actingAs($admin);

        $response = $this->getJson("/api/v1/admin/courses/{$this->course->id}");
        $response->assertStatus(200);

        $part1 = $response->json('data.parts.0');
        $this->assertSame('/storage/course-videos/test-lesson-1.mp4', $part1['video_url']);
        $this->assertStringContainsString('/api/v1/media/stream/', (string) $part1['video_preview_url']);
        $this->assertStringContainsString('signature=', (string) $part1['video_preview_url']);
    }

    public function test_direct_public_storage_requests_for_lesson_media_are_blocked_with_403(): void
    {
        $disk = Storage::disk('public');
        $disk->put('course-videos/direct-block-test.mp4', 'fake-mp4');
        $disk->put('course-audio/direct-block-test.m4a', 'fake-m4a');
        $disk->put('course-materials/direct-block-test.pdf', '%PDF-1.4');
        $disk->put('courses/public-cover-allowed.jpg', "\xFF\xD8\xFF\xD9");

        try {
            $this->get('/storage/course-videos/direct-block-test.mp4')->assertStatus(403);
            $this->get('/storage/course-audio/direct-block-test.m4a')->assertStatus(403);
            $this->get('/storage/course-materials/direct-block-test.pdf')->assertStatus(403);
            $this->get('/storage/courses/public-cover-allowed.jpg')->assertStatus(200);
        } finally {
            $disk->delete([
                'course-videos/direct-block-test.mp4',
                'course-audio/direct-block-test.m4a',
                'course-materials/direct-block-test.pdf',
                'courses/public-cover-allowed.jpg',
            ]);
        }
    }

    public function test_protected_media_blocks_direct_navigation_cross_site_hotlinks_and_cli_downloaders(): void
    {
        $signedUrl = URL::temporarySignedRoute('api.media.stream', now()->addMinutes(15), [
            'courseSlug' => $this->course->slug,
            'partNumber' => 1,
        ]);

        // 1. Browser address-bar / Save-Link-As navigation blocked
        $this->flushHeaders()->withHeaders([
            'User-Agent' => 'Mozilla/5.0 Chrome/125.0.0.0',
            'Sec-Fetch-Mode' => 'navigate',
            'Sec-Fetch-Dest' => 'document',
        ])->get($signedUrl)->assertStatus(403);

        // 2. Cross-site embed/hotlink blocked
        $this->flushHeaders()->withHeaders([
            'User-Agent' => 'Mozilla/5.0 Chrome/125.0.0.0',
            'Sec-Fetch-Site' => 'cross-site',
            'Sec-Fetch-Dest' => 'video',
        ])->get($signedUrl)->assertStatus(403);

        // 3. Detached / bookmarked request (Sec-Fetch-Site: none) blocked
        $this->flushHeaders()->withHeaders([
            'User-Agent' => 'Mozilla/5.0 Chrome/125.0.0.0',
            'Sec-Fetch-Site' => 'none',
            'Sec-Fetch-Dest' => 'video',
        ])->get($signedUrl)->assertStatus(403);

        // 4. External Referer hotlink blocked
        $this->flushHeaders()->withHeaders([
            'User-Agent' => 'Mozilla/5.0 Chrome/125.0.0.0',
            'Referer' => 'https://evil-pirate-site.example/course',
        ])->get($signedUrl)->assertStatus(403);

        // 5. Known downloader & ripper user agents blocked
        foreach (['curl/8.5.0', 'Wget/1.21.4', 'yt-dlp/2024.08', 'ffmpeg/6.1', 'IDM/6.42'] as $ua) {
            $this->flushHeaders()->withHeaders([
                'User-Agent' => $ua,
                'Sec-Fetch-Site' => 'same-site',
                'Sec-Fetch-Dest' => 'video',
            ])->get($signedUrl)->assertStatus(403);
        }

        // 6. Legitimate in-app browser playback succeeds with strict anti-cache/CORP/inline headers
        $ok = $this->flushHeaders()->withHeaders([
            'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/125.0.0.0',
            'Sec-Fetch-Site' => 'same-site',
            'Sec-Fetch-Mode' => 'no-cors',
            'Sec-Fetch-Dest' => 'video',
        ])->get($signedUrl);

        $ok->assertStatus(200);
        $ok->assertHeader('Cross-Origin-Resource-Policy', 'same-site');
        $ok->assertHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
        $ok->assertHeader('Content-Disposition', 'inline');
        $this->assertStringContainsString('no-store', (string) $ok->headers->get('Cache-Control'));
    }
}

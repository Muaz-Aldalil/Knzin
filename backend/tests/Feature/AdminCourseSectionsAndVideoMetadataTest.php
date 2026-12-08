<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Course;
use App\Models\CourseEntitlement;
use App\Models\CoursePart;
use App\Models\Order;
use App\Models\User;
use App\Support\AdminCapabilities;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Verifies Feature 044 backend contracts:
 * - HTTP 206 Partial Content + Accept-Ranges: bytes on local video & audio streams.
 * - Admin persistence & partial merge of course section_settings and part video_orientation,
 *   video_poster_url, and lesson_sections.
 * - Validation rejection (422) of invalid orientations and unsafe javascript:/data: URLs.
 * - Anti-piracy URL redaction on public catalog endpoints while preserving admin URLs.
 * - Signed inline custom attachment streaming (PDF & chart images) with entitlement & toggle enforcement.
 */
class AdminCourseSectionsAndVideoMetadataTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;

    /** @var array<int, string> */
    protected array $createdStorageFiles = [];

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create([
            'email' => 'sections-admin@example.com',
            'display_name' => 'Sections Admin',
            'status' => 'active',
            'auth_provider' => 'google',
            'email_verified_at' => now(),
        ]);
        $this->admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');
    }

    protected function tearDown(): void
    {
        $disk = Storage::disk('public');
        foreach ($this->createdStorageFiles as $relPath) {
            if ($disk->exists($relPath)) {
                $disk->delete($relPath);
            }
        }
        $this->createdStorageFiles = [];

        parent::tearDown();
    }

    private function putPublicTestFile(string $relPath, string $contents): string
    {
        Storage::disk('public')->put($relPath, $contents);
        $this->createdStorageFiles[] = $relPath;

        return '/storage/' . ltrim($relPath, '/');
    }

    private function createCourseWithParts(string $slug = 'reel-course-test'): array
    {
        $course = Course::create([
            'slug' => $slug,
            'title_ar' => 'دورة اختبار الفيديوهات والأقسام',
            'title_en' => 'Reel Video & Sections Test Course',
            'description_ar' => 'وصف الدورة التدريبية.',
            'description_en' => 'Practical course description.',
            'cover_image_url' => 'https://example.com/cover.jpg',
            'bundle_price_cents' => 1000,
            'bundle_promotional_tickets' => 5,
            'display_price_label' => '13,000 IQD',
            'is_active' => true,
        ]);

        $part1 = CoursePart::create([
            'course_id' => $course->id,
            'part_number' => 1,
            'title_ar' => 'الجزء الأول المجاني',
            'title_en' => 'Free Part One',
            'syllabus_ar' => 'مخطط الجزء الأول.',
            'syllabus_en' => 'Part one syllabus.',
            'part_price_cents' => 500,
            'part_promotional_tickets' => 2,
            'display_price_label' => '6,500 IQD',
            'resource_types' => ['video', 'pdf'],
            'is_free' => true,
            'is_active' => true,
        ]);

        $part2 = CoursePart::create([
            'course_id' => $course->id,
            'part_number' => 2,
            'title_ar' => 'الجزء الثاني المدفوع',
            'title_en' => 'Paid Part Two',
            'syllabus_ar' => 'مخطط الجزء الثاني.',
            'syllabus_en' => 'Part two syllabus.',
            'part_price_cents' => 500,
            'part_promotional_tickets' => 2,
            'display_price_label' => '6,500 IQD',
            'resource_types' => ['video', 'pdf'],
            'is_free' => false,
            'is_active' => true,
        ]);

        return [$course, $part1, $part2];
    }

    private function grantEntitlement(User $user, Course $course, ?CoursePart $part = null): CourseEntitlement
    {
        $order = Order::create([
            'id' => (string) Str::uuid(),
            'order_number' => 'KNZ-TST-' . Str::upper(Str::random(8)),
            'user_id' => $user->id,
            'total_amount_cents' => 500,
            'currency' => 'USD',
            'exchange_rate' => 1.3100,
            'paid_amount_gateway' => 6550,
            'display_price_label' => '6,500 IQD',
            'promotional_tickets_granted' => 2,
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

    public function test_local_video_and_audio_streams_support_http_206_byte_range_seeking(): void
    {
        [$course, $part1] = $this->createCourseWithParts('range-stream-course');

        $videoBytes = str_repeat('MP4CHUNKDATA0123456789', 64); // 1408 bytes
        $audioBytes = str_repeat('MP3AUDIODATA9876543210', 48); // 1056 bytes
        $videoUrl = $this->putPublicTestFile('course-videos/test-range-' . Str::random(8) . '.mp4', $videoBytes);
        $audioUrl = $this->putPublicTestFile('course-audio/test-range-' . Str::random(8) . '.mp3', $audioBytes);

        $part1->update([
            'resource_types' => ['video', 'audio'],
            'video_url' => $videoUrl,
            'audio_url' => $audioUrl,
        ]);

        // Request partial byte range for video
        $videoResp = $this->withHeaders(['Range' => 'bytes=0-31'])
            ->get("/api/v1/media/stream/{$course->slug}/1");

        $videoResp->assertStatus(206);
        $videoResp->assertHeader('Accept-Ranges', 'bytes');
        $this->assertStringStartsWith('bytes 0-31/', (string) $videoResp->headers->get('Content-Range'));
        $this->assertSame('32', (string) $videoResp->headers->get('Content-Length'));

        // Request partial byte range for audio
        $audioAuth = $this->postJson("/api/v1/lessons/{$course->slug}/parts/1/playback-auth");
        $audioAuth->assertOk();
        $signedAudioUrl = (string) $audioAuth->json('data.audio_url');
        $this->assertNotEmpty($signedAudioUrl);

        $audioResp = $this->withHeaders(['Range' => 'bytes=10-41'])
            ->get($signedAudioUrl);

        $audioResp->assertStatus(206);
        $audioResp->assertHeader('Accept-Ranges', 'bytes');
        $this->assertStringStartsWith('bytes 10-41/', (string) $audioResp->headers->get('Content-Range'));
        $this->assertSame('32', (string) $audioResp->headers->get('Content-Length'));
    }

    public function test_admin_persists_section_settings_with_partial_merge_and_part_reel_metadata(): void
    {
        [$course, $part1] = $this->createCourseWithParts('admin-sections-merge');
        Sanctum::actingAs($this->admin);

        // 1. Save Tab 5 Lesson Sections settings
        $resp1 = $this->patchJson("/api/v1/admin/courses/{$course->id}", [
            'section_settings' => [
                'lesson_summary' => [
                    'enabled' => true,
                    'title_ar' => 'ملخص الورشة العملية',
                    'title_en' => 'Workshop Summary',
                    'key_points_ar' => ['نقطة أولى'],
                    'key_points_en' => ['First takeaway'],
                    'pro_tip' => [
                        'enabled' => true,
                        'title_ar' => 'نصيحة خبير',
                        'title_en' => 'Pro Tip',
                        'content_ar' => 'راقب درجة الحرارة بدقة.',
                        'content_en' => 'Monitor temperature precisely.',
                    ],
                ],
                'examination_list' => [
                    'enabled' => false,
                    'items' => [
                        [
                            'title_ar' => 'فحص الأمان',
                            'title_en' => 'Safety check',
                            'desc_ar' => 'تحقق من الفصل الكامل.',
                            'desc_en' => 'Verify full isolation.',
                        ],
                    ],
                ],
                'attached_files' => [
                    'enabled' => true,
                    'items' => [
                        [
                            'title_ar' => 'مخطط الأسلاك',
                            'title_en' => 'Wiring Diagram',
                            'type' => 'image',
                            'url' => '/storage/course-covers/diagram.png',
                            'size' => '1.2 MB',
                        ],
                    ],
                ],
                'tasks_notes' => [
                    'enabled' => true,
                    'quick_prompts_ar' => ['دوّن قياس الفولتية'],
                    'quick_prompts_en' => ['Record voltage reading'],
                ],
            ],
        ]);
        $resp1->assertOk();

        // 2. Save Tab 3 Outcomes settings independently — must NOT wipe Tab 5 sections
        $resp2 = $this->patchJson("/api/v1/admin/courses/{$course->id}", [
            'section_settings' => [
                'outcomes' => [
                    'enabled' => false,
                    'title_ar' => 'مهارات ستتقنها',
                    'title_en' => 'Skills You Will Master',
                    'subtitle_ar' => 'وصف مخصص',
                    'subtitle_en' => 'Custom subtitle',
                ],
            ],
        ]);
        $resp2->assertOk();

        $freshSettings = $course->fresh()->section_settings;
        $this->assertFalse($freshSettings['outcomes']['enabled']);
        $this->assertSame('Skills You Will Master', $freshSettings['outcomes']['title_en']);
        $this->assertSame('Workshop Summary', $freshSettings['lesson_summary']['title_en']);
        $this->assertFalse($freshSettings['examination_list']['enabled']);
        $this->assertCount(1, $freshSettings['attached_files']['items']);
        $this->assertNotEmpty($freshSettings['attached_files']['items'][0]['id']);

        // 3. Save Vertical Reel orientation, poster URL, and per-part lesson_sections override
        $partResp = $this->patchJson("/api/v1/admin/courses/{$course->id}/parts/{$part1->id}", [
            'video_orientation' => 'portrait',
            'video_poster_url' => '/storage/course-covers/reel-poster.jpg',
            'lesson_sections' => [
                'summary_enabled' => true,
                'summary_ar' => 'ملخص مخصص لهذا الجزء فقط.',
                'summary_en' => 'Part-specific summary override.',
                'checklist_enabled' => true,
                'checklist_items' => [
                    [
                        'title_ar' => 'فحص حرارة الزيت',
                        'title_en' => 'Check oil temperature',
                        'desc_ar' => 'تأكد من وصولها للنطاق الآمن.',
                        'desc_en' => 'Ensure safe operating range.',
                    ],
                ],
                'resources_enabled' => false,
                'notes_enabled' => true,
            ],
        ]);
        $partResp->assertOk()
            ->assertJsonPath('data.video_orientation', 'portrait')
            ->assertJsonPath('data.video_poster_url', '/storage/course-covers/reel-poster.jpg')
            ->assertJsonPath('data.lesson_sections.resources_enabled', false)
            ->assertJsonPath('data.lesson_sections.notes_enabled', true);

        // Verify playback-auth exposes video_orientation & video_poster_url
        app('auth')->forgetGuards();
        $playbackResp = $this->postJson("/api/v1/lessons/{$course->slug}/parts/1/playback-auth");
        $playbackResp->assertOk()
            ->assertJsonPath('data.video_orientation', 'portrait')
            ->assertJsonPath('data.video_poster_url', '/storage/course-covers/reel-poster.jpg');
    }

    public function test_validation_rejects_invalid_video_orientation_and_unsafe_urls(): void
    {
        [$course, $part1] = $this->createCourseWithParts('validation-guard-course');
        Sanctum::actingAs($this->admin);

        // Invalid video orientation
        $this->patchJson("/api/v1/admin/courses/{$course->id}/parts/{$part1->id}", [
            'video_orientation' => 'square',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['video_orientation']);

        // Unsafe javascript: poster URL
        $this->patchJson("/api/v1/admin/courses/{$course->id}/parts/{$part1->id}", [
            'video_poster_url' => 'javascript:alert(1)',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['video_poster_url']);

        // Unsafe javascript: URL inside course attached_files
        $this->patchJson("/api/v1/admin/courses/{$course->id}", [
            'section_settings' => [
                'attached_files' => [
                    'enabled' => true,
                    'items' => [
                        [
                            'title_ar' => 'ملف خبيث',
                            'title_en' => 'Malicious File',
                            'type' => 'pdf',
                            'url' => 'javascript:alert(document.cookie)',
                        ],
                    ],
                ],
            ],
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['section_settings.attached_files.items.0.url']);
    }

    public function test_public_catalog_redacts_raw_attachment_urls_while_admin_receives_them(): void
    {
        [$course, $part1] = $this->createCourseWithParts('redaction-test-course');
        Sanctum::actingAs($this->admin);

        $this->patchJson("/api/v1/admin/courses/{$course->id}", [
            'section_settings' => [
                'attached_files' => [
                    'enabled' => true,
                    'items' => [
                        [
                            'id' => 'course-chart-1',
                            'title_ar' => 'مخطط الدورة',
                            'title_en' => 'Course Chart',
                            'type' => 'image',
                            'url' => '/storage/course-covers/secret-chart.png',
                        ],
                    ],
                ],
            ],
        ])->assertOk();

        $this->patchJson("/api/v1/admin/courses/{$course->id}/parts/{$part1->id}", [
            'lesson_sections' => [
                'resources' => [
                    [
                        'id' => 'part-pdf-1',
                        'title_ar' => 'ملف الجزء',
                        'title_en' => 'Part PDF',
                        'type' => 'pdf',
                        'url' => '/storage/course-materials/secret-part.pdf',
                    ],
                ],
            ],
        ])->assertOk();

        // Admin API retains raw URLs for editing
        $adminResp = $this->getJson("/api/v1/admin/courses/{$course->id}");
        $adminResp->assertOk()
            ->assertJsonPath('data.section_settings.attached_files.items.0.url', '/storage/course-covers/secret-chart.png')
            ->assertJsonPath('data.parts.0.lesson_sections.resources.0.url', '/storage/course-materials/secret-part.pdf');

        // Public Catalog API strips raw attachment URLs (even on free parts!)
        app('auth')->forgetGuards();
        $publicResp = $this->getJson("/api/v1/catalog/courses/{$course->slug}");
        $publicResp->assertOk()
            ->assertJsonPath('data.section_settings.attached_files.items.0.id', 'course-chart-1')
            ->assertJsonPath('data.section_settings.attached_files.items.0.url', null)
            ->assertJsonPath('data.parts.0.lesson_sections.resources.0.id', 'part-pdf-1')
            ->assertJsonPath('data.parts.0.lesson_sections.resources.0.url', null);
    }

    public function test_custom_pdf_and_chart_image_attachments_stream_via_signed_url_with_entitlement_and_toggle_guards(): void
    {
        [$course, $part1, $part2] = $this->createCourseWithParts('custom-attachments-stream');

        $pngHeader = "\x89PNG\r\n\x1a\n" . str_repeat("\x00", 64);
        $pdfBytes = "%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n%%EOF\n";
        $chartUrl = $this->putPublicTestFile('course-covers/test-chart-' . Str::random(8) . '.png', $pngHeader);
        $pdfUrl = $this->putPublicTestFile('course-materials/test-sheet-' . Str::random(8) . '.pdf', $pdfBytes);

        // Configure course-level image chart + part-level PDF on video-only parts (pdf modality disabled!)
        $course->update([
            'section_settings' => [
                'attached_files' => [
                    'enabled' => true,
                    'items' => [
                        [
                            'id' => 'wiring-chart',
                            'title_ar' => 'مخطط كهربائي',
                            'title_en' => 'Wiring Chart',
                            'type' => 'image',
                            'url' => $chartUrl,
                        ],
                    ],
                ],
            ],
        ]);
        $part1->update(['resource_types' => ['video']]);
        $part2->update([
            'resource_types' => ['video'],
            'lesson_sections' => [
                'resources' => [
                    [
                        'id' => 'spec-sheet',
                        'title_ar' => 'دليل المواصفات',
                        'title_en' => 'Spec Sheet',
                        'type' => 'pdf',
                        'url' => $pdfUrl,
                    ],
                ],
            ],
        ]);

        // 1. Guest can view custom chart image on FREE part 1 via signed inline URL (even with video-only modality)
        $guestResp = $this->postJson("/api/v1/lessons/{$course->slug}/parts/1/downloads/wiring-chart");
        $guestResp->assertOk()
            ->assertJsonPath('data.resource_type', 'image')
            ->assertJsonPath('data.mime_type', 'image/png');

        $chartStream = $this->get($guestResp->json('data.download_url'));
        $chartStream->assertOk();
        $chartStream->assertHeader('Content-Type', 'image/png');
        $this->assertStringStartsWith('inline;', (string) $chartStream->headers->get('Content-Disposition'));

        // 2. Guest CANNOT view attachment on PAID part 2 (401)
        $this->postJson("/api/v1/lessons/{$course->slug}/parts/2/downloads/spec-sheet")
            ->assertStatus(401);

        // 3. Unentitled authenticated user CANNOT view attachment on PAID part 2 (403)
        $unentitled = User::factory()->create();
        Sanctum::actingAs($unentitled, ['*']);
        $this->postJson("/api/v1/lessons/{$course->slug}/parts/2/downloads/spec-sheet")
            ->assertStatus(403)
            ->assertJsonPath('code', 'ERR_RESOURCE_LOCKED');

        // 4. Entitled user CAN view custom PDF on PAID part 2
        $learner = User::factory()->create();
        $this->grantEntitlement($learner, $course, $part2);
        Sanctum::actingAs($learner, ['*']);

        $paidResp = $this->postJson("/api/v1/lessons/{$course->slug}/parts/2/downloads/spec-sheet");
        $paidResp->assertOk()
            ->assertJsonPath('data.resource_type', 'pdf')
            ->assertJsonPath('data.mime_type', 'application/pdf');

        $signedPdfUrl = $paidResp->json('data.download_url');
        $pdfStream = $this->get($signedPdfUrl);
        $pdfStream->assertOk();
        $pdfStream->assertHeader('Content-Type', 'application/pdf');
        $this->assertStringStartsWith('inline;', (string) $pdfStream->headers->get('Content-Disposition'));

        // 5. When admin disables attached_files section, both token issuance and existing signed URL are blocked (403)
        $part2->update([
            'lesson_sections' => array_merge($part2->lesson_sections ?? [], ['resources_enabled' => false]),
        ]);

        $this->postJson("/api/v1/lessons/{$course->slug}/parts/2/downloads/spec-sheet")
            ->assertStatus(403)
            ->assertJsonPath('code', 'ERR_RESOURCE_DISABLED');

        $this->get($signedPdfUrl)->assertStatus(403);
    }

    public function test_mp4_faststart_service_relocates_tail_moov_before_mdat_and_updates_stco_and_co64_offsets(): void
    {
        $box = static fn (string $type, string $body): string => pack('N', 8 + strlen($body)) . $type . $body;

        $ftyp = $box('ftyp', "isom\x00\x00\x02\x00isommp41");
        $free = $box('free', '');
        $mdatPayload = str_repeat('A', 64) . 'SAMPLE_MARKER_ONE' . str_repeat('B', 64) . 'SAMPLE_MARKER_TWO';
        $mdat = $box('mdat', $mdatPayload);

        $mdatStart = strlen($ftyp) + strlen($free);
        $marker1Offset = $mdatStart + 8 + 64;
        $marker2Offset = $mdatStart + 8 + 64 + strlen('SAMPLE_MARKER_ONE') + 64;

        $stco = $box('stco', pack('NN', 0, 1) . pack('N', $marker1Offset));
        $co64 = $box('co64', pack('NN', 0, 1) . pack('J', $marker2Offset));
        $stbl = $box('stbl', $stco . $co64);
        $minf = $box('minf', $stbl);
        $mdia = $box('mdia', $minf);
        $trak = $box('trak', $mdia);
        $moov = $box('moov', $trak);
        $moovSize = strlen($moov);

        $binary = $ftyp . $free . $mdat . $moov;
        $relPath = 'course-videos/faststart-test-' . Str::random(8) . '.mp4';
        $this->putPublicTestFile($relPath, $binary);
        $absPath = Storage::disk('public')->path($relPath);

        $service = app(\App\Services\Mp4FastStartService::class);
        $beforeTypes = array_column($service->inspectTopLevelAtoms($absPath), 'type');
        $this->assertSame(['ftyp', 'free', 'mdat', 'moov'], $beforeTypes);

        // Relocate tail moov -> front of mdat
        $this->assertTrue($service->relocateMoovToFront($absPath));
        $this->assertSame(strlen($binary), filesize($absPath));

        $afterTypes = array_column($service->inspectTopLevelAtoms($absPath), 'type');
        $this->assertSame(['ftyp', 'free', 'moov', 'mdat'], $afterTypes);

        // Verify stco & co64 offsets shifted by +moovSize and still point to exact marker bytes
        $rewritten = (string) file_get_contents($absPath);
        $newMarker1 = $marker1Offset + $moovSize;
        $newMarker2 = $marker2Offset + $moovSize;
        $this->assertSame('SAMPLE_MARKER_ONE', substr($rewritten, $newMarker1, strlen('SAMPLE_MARKER_ONE')));
        $this->assertSame('SAMPLE_MARKER_TWO', substr($rewritten, $newMarker2, strlen('SAMPLE_MARKER_TWO')));
        $this->assertStringContainsString(pack('N', $newMarker1), substr($rewritten, 0, $mdatStart + $moovSize));
        $this->assertStringContainsString(pack('J', $newMarker2), substr($rewritten, 0, $mdatStart + $moovSize));

        // Second run is idempotent no-op
        $this->assertFalse($service->relocateMoovToFront($absPath));
    }

    public function test_protected_media_emits_nginx_x_accel_redirect_when_configured(): void
    {
        [$course, $part1] = $this->createCourseWithParts('xaccel-course');
        $videoRel = 'course-videos/xaccel-' . Str::random(8) . '.mp4';
        $audioRel = 'course-audio/xaccel-' . Str::random(8) . '.m4a';
        $videoUrl = $this->putPublicTestFile($videoRel, str_repeat('V', 128));
        $audioUrl = $this->putPublicTestFile($audioRel, str_repeat('A', 128));

        $part1->update([
            'resource_types' => ['video', 'audio'],
            'video_url' => $videoUrl,
            'audio_url' => $audioUrl,
        ]);

        config(['filesystems.media_x_accel_prefix' => '/_protected_storage']);

        try {
            $videoResp = $this->get("/api/v1/media/stream/{$course->slug}/1");
            $videoResp->assertOk();
            $videoResp->assertHeader('X-Accel-Redirect', '/_protected_storage/' . $videoRel);
            $videoResp->assertHeader('X-Accel-Buffering', 'no');
            $videoResp->assertHeader('Accept-Ranges', 'bytes');
            $this->assertSame('', $videoResp->getContent());

            $auth = $this->postJson("/api/v1/lessons/{$course->slug}/parts/1/playback-auth")->assertOk();
            $audioResp = $this->get((string) $auth->json('data.audio_url'));
            $audioResp->assertOk();
            $audioResp->assertHeader('X-Accel-Redirect', '/_protected_storage/' . $audioRel);
            $audioResp->assertHeader('X-Accel-Buffering', 'no');
            $audioResp->assertHeader('Accept-Ranges', 'bytes');
        } finally {
            config(['filesystems.media_x_accel_prefix' => '']);
        }
    }
}

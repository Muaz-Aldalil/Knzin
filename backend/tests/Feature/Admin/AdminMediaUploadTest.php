<?php

namespace Tests\Feature\Admin;

use App\Models\User;
use App\Support\AdminCapabilities;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminMediaUploadTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_upload_valid_course_image(): void
    {
        Storage::fake('public');

        $admin = User::factory()->create(['status' => 'active', 'auth_provider' => 'google']);
        $admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');
        $token = $admin->createToken('admin_token')->plainTextToken;

        $jpegBytes = base64_decode('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=');
        $file = UploadedFile::fake()->createWithContent('course_cover.jpg', $jpegBytes);

        $response = $this->withHeaders(['Authorization' => "Bearer {$token}"])
            ->post('/api/v1/admin/media/upload-image', [
                'image' => $file,
                'folder' => 'courses',
            ]);

        $response->assertStatus(200);
        $response->assertJsonStructure([
            'status',
            'data' => [
                'url',
                'relative_url',
                'filename',
            ],
        ]);

        $filename = $response->json('data.filename');
        Storage::disk('public')->assertExists("courses/{$filename}");
    }

    public function test_upload_rejects_non_image_files(): void
    {
        Storage::fake('public');

        $admin = User::factory()->create(['status' => 'active', 'auth_provider' => 'google']);
        $admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');
        $token = $admin->createToken('admin_token')->plainTextToken;

        $badFile = UploadedFile::fake()->create('script.php', 100, 'text/x-php');

        $response = $this->withHeaders(['Authorization' => "Bearer {$token}"])
            ->postJson('/api/v1/admin/media/upload-image', [
                'image' => $badFile,
            ]);

        $response->assertStatus(422);
    }

    public function test_admin_can_upload_valid_course_pdf(): void
    {
        Storage::fake('public');

        $admin = User::factory()->create(['status' => 'active', 'auth_provider' => 'google']);
        $admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');
        $token = $admin->createToken('admin_token')->plainTextToken;

        // Create a genuine PDF file with %PDF- magic bytes header
        $pdfContent = "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF";
        $file = UploadedFile::fake()->createWithContent('lesson-guide.pdf', $pdfContent);

        $response = $this->withHeaders(['Authorization' => "Bearer {$token}", 'Accept' => 'application/json'])
            ->post('/api/v1/admin/media/upload-pdf', [
                'pdf' => $file,
            ]);

        $response->assertStatus(200);
        $response->assertJsonStructure([
            'status',
            'data' => [
                'url',
                'relative_url',
                'filename',
                'original_name',
                'size_bytes',
            ],
        ]);

        $this->assertEquals('lesson-guide.pdf', $response->json('data.original_name'));
        $filename = $response->json('data.filename');
        $this->assertStringEndsWith('.pdf', $filename);
        Storage::disk('public')->assertExists("course-materials/{$filename}");
    }

    public function test_upload_pdf_rejects_fake_or_non_pdf_files(): void
    {
        Storage::fake('public');

        $admin = User::factory()->create(['status' => 'active', 'auth_provider' => 'google']);
        $admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');
        $token = $admin->createToken('admin_token')->plainTextToken;

        // File named .pdf but containing plain text without %PDF- magic header
        $fakePdf = UploadedFile::fake()->createWithContent('malicious.pdf', 'NOT_A_REAL_PDF_HEADER');

        $response = $this->withHeaders(['Authorization' => "Bearer {$token}", 'Accept' => 'application/json'])
            ->post('/api/v1/admin/media/upload-pdf', [
                'pdf' => $fakePdf,
            ]);

        $response->assertStatus(422);
    }

    public function test_upload_pdf_rejects_oversized_files(): void
    {
        Storage::fake('public');

        $admin = User::factory()->create(['status' => 'active', 'auth_provider' => 'google']);
        $admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');
        $token = $admin->createToken('admin_token')->plainTextToken;

        // 26MB is over 25MB limit (25600 KB)
        $largeFile = UploadedFile::fake()->create('huge-book.pdf', 26000, 'application/pdf');

        $response = $this->withHeaders(['Authorization' => "Bearer {$token}", 'Accept' => 'application/json'])
            ->post('/api/v1/admin/media/upload-pdf', [
                'pdf' => $largeFile,
            ]);

        $response->assertStatus(422);
    }

    public function test_unauthorized_user_cannot_upload_pdf(): void
    {
        Storage::fake('public');

        $user = User::factory()->create(['status' => 'active', 'auth_provider' => 'google']);
        $token = $user->createToken('user_token')->plainTextToken;

        $pdfContent = "%PDF-1.4\n%%EOF";
        $file = UploadedFile::fake()->createWithContent('lesson-guide.pdf', $pdfContent);

        $response = $this->withHeaders(['Authorization' => "Bearer {$token}", 'Accept' => 'application/json'])
            ->post('/api/v1/admin/media/upload-pdf', [
                'pdf' => $file,
            ]);

        $response->assertStatus(403);
    }

    private function adminToken(): string
    {
        $admin = User::factory()->create(['status' => 'active', 'auth_provider' => 'google']);
        $admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');

        return $admin->createToken('admin_token')->plainTextToken;
    }

    public function test_admin_can_upload_valid_mp4_video(): void
    {
        Storage::fake('public');
        $token = $this->adminToken();

        // Minimal ISO-BMFF header: size + 'ftyp' + brand 'isom'
        $mp4Content = "\x00\x00\x00\x18ftypisom\x00\x00\x02\x00isomiso2" . str_repeat("\x00", 64);
        $file = UploadedFile::fake()->createWithContent('lesson.mp4', $mp4Content);

        $response = $this->withHeaders(['Authorization' => "Bearer {$token}", 'Accept' => 'application/json'])
            ->post('/api/v1/admin/media/upload-video', ['video' => $file]);

        $response->assertStatus(200);
        $response->assertJsonStructure(['status', 'data' => ['url', 'relative_url', 'filename', 'original_name', 'size_bytes']]);
        $filename = $response->json('data.filename');
        $this->assertStringStartsWith('/storage/course-videos/', $response->json('data.relative_url'));
        Storage::disk('public')->assertExists("course-videos/{$filename}");
    }

    public function test_admin_can_upload_webm_video(): void
    {
        Storage::fake('public');
        $token = $this->adminToken();

        $webmContent = "\x1A\x45\xDF\xA3" . str_repeat("\x00", 64);
        $file = UploadedFile::fake()->createWithContent('lesson.webm', $webmContent);

        $response = $this->withHeaders(['Authorization' => "Bearer {$token}", 'Accept' => 'application/json'])
            ->post('/api/v1/admin/media/upload-video', ['video' => $file]);

        $response->assertStatus(200);
    }

    public function test_upload_video_rejects_disguised_script_or_image(): void
    {
        Storage::fake('public');
        $token = $this->adminToken();

        $script = UploadedFile::fake()->createWithContent('evil.mp4', "<?php echo 'x'; ?>");
        $this->withHeaders(['Authorization' => "Bearer {$token}", 'Accept' => 'application/json'])
            ->post('/api/v1/admin/media/upload-video', ['video' => $script])
            ->assertStatus(422);

        $pdf = UploadedFile::fake()->createWithContent('doc.mp4', "%PDF-1.4\n%%EOF");
        $this->withHeaders(['Authorization' => "Bearer {$token}", 'Accept' => 'application/json'])
            ->post('/api/v1/admin/media/upload-video', ['video' => $pdf])
            ->assertStatus(422);

        $png = UploadedFile::fake()->createWithContent('pic.mp4', "\x89PNG\r\n\x1a\n" . str_repeat("\x00", 32));
        $this->withHeaders(['Authorization' => "Bearer {$token}", 'Accept' => 'application/json'])
            ->post('/api/v1/admin/media/upload-video', ['video' => $png])
            ->assertStatus(422);
    }

    public function test_upload_video_rejects_oversized_files(): void
    {
        Storage::fake('public');
        $token = $this->adminToken();

        $large = UploadedFile::fake()->create('huge.mp4', 66000, 'video/mp4');

        $this->withHeaders(['Authorization' => "Bearer {$token}", 'Accept' => 'application/json'])
            ->post('/api/v1/admin/media/upload-video', ['video' => $large])
            ->assertStatus(422);
    }

    public function test_unauthorized_user_cannot_upload_video(): void
    {
        Storage::fake('public');
        $user = User::factory()->create(['status' => 'active', 'auth_provider' => 'google']);
        $token = $user->createToken('user_token')->plainTextToken;

        $file = UploadedFile::fake()->createWithContent('lesson.mp4', "\x00\x00\x00\x18ftypisom" . str_repeat("\x00", 32));

        $this->withHeaders(['Authorization' => "Bearer {$token}", 'Accept' => 'application/json'])
            ->post('/api/v1/admin/media/upload-video', ['video' => $file])
            ->assertStatus(403);
    }
}

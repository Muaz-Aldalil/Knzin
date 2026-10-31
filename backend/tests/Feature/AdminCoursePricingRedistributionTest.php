<?php

namespace Tests\Feature;

use App\Models\AdminActivityLog;
use App\Models\Course;
use App\Models\CoursePart;
use App\Support\AdminCapabilities;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * The bundle price is the single authoritative pricing input: any admin edit
 * divides it evenly across ALL parts (active and archived) at cents
 * precision, and no other request may write part prices.
 */
class AdminCoursePricingRedistributionTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create([
            'email' => 'pricing-admin@example.com',
            'display_name' => 'Pricing Admin',
            'status' => 'active',
            'auth_provider' => 'google',
            'email_verified_at' => now(),
        ]);
        $this->admin->grantCapability(AdminCapabilities::MANAGE_PLATFORM_SETTINGS, null, 'bootstrap');

        Sanctum::actingAs($this->admin);
    }

    private function makeCourse(int $bundleCents, string $slug = 'pricing-test-course'): Course
    {
        return Course::create([
            'slug' => $slug,
            'title_ar' => 'دورة اختبار الأسعار',
            'title_en' => 'Pricing Test Course',
            'description_ar' => 'وصف الدورة.',
            'description_en' => 'Course description.',
            'cover_image_url' => 'https://example.com/cover.jpg',
            'bundle_price_cents' => $bundleCents,
            'bundle_promotional_tickets' => 12,
            'display_price_label' => '13,000 IQD',
            'is_active' => true,
        ]);
    }

    private function addPart(Course $course, int $partNumber, int $priceCents = 200, bool $isActive = true): CoursePart
    {
        return CoursePart::create([
            'course_id' => $course->id,
            'part_number' => $partNumber,
            'title_ar' => "الجزء {$partNumber}",
            'title_en' => "Part {$partNumber}",
            'syllabus_ar' => 'مخطط الجزء.',
            'syllabus_en' => 'Part syllabus.',
            'part_price_cents' => $priceCents,
            'part_promotional_tickets' => 1,
            'display_price_label' => '2,000 IQD',
            'resource_types' => ['video', 'pdf'],
            'is_active' => $isActive,
            'is_free' => false,
        ]);
    }

    private function patchBundle(Course $course, int $bundleCents): void
    {
        $this->patchJson("/api/v1/admin/courses/{$course->id}", [
            'bundle_price_cents' => $bundleCents,
        ])->assertOk();
    }

    private function assertPartPrices(Course $course, array $expectedByPartNumber): void
    {
        $actual = CoursePart::where('course_id', $course->id)
            ->orderBy('part_number')
            ->pluck('part_price_cents', 'part_number')
            ->map(fn ($cents) => (int) $cents)
            ->all();

        $this->assertSame($expectedByPartNumber, $actual, 'Part prices must match the derived distribution by part_number.');

        $this->assertSame(
            (int) $course->fresh()->bundle_price_cents,
            array_sum($expectedByPartNumber),
            'Derived part prices must sum exactly to the bundle price.'
        );
    }

    public function test_admin_bundle_edit_divides_evenly_across_all_parts(): void
    {
        $course = $this->makeCourse(1600);
        for ($number = 1; $number <= 5; $number++) {
            $this->addPart($course, $number);
        }

        $this->patchBundle($course, 1500);

        $this->assertPartPrices($course, [1 => 300, 2 => 300, 3 => 300, 4 => 300, 5 => 300]);

        $labels = CoursePart::where('course_id', $course->id)->orderBy('part_number')->pluck('display_price_label')->unique()->all();
        $this->assertSame(['3,900 IQD'], $labels, 'Derived labels must follow the canonical IQD format.');
    }

    public function test_surplus_cents_go_to_the_lowest_part_numbers(): void
    {
        $course = $this->makeCourse(900, 'surplus-course');
        $this->addPart($course, 1);
        $this->addPart($course, 2);
        $this->addPart($course, 3);

        $this->patchBundle($course, 1000);

        $this->assertPartPrices($course, [1 => 334, 2 => 333, 3 => 333]);
    }

    public function test_thirteen_dollar_bundle_across_six_parts_exposes_217_cents_part_price(): void
    {
        $course = $this->makeCourse(1000, 'thirteen-dollar-six-part-course');
        for ($number = 1; $number <= 6; $number++) {
            $this->addPart($course, $number);
        }

        $res = $this->patchJson("/api/v1/admin/courses/{$course->id}", [
            'bundle_price_cents' => 1300,
            'compare_at_price_cents' => 1700,
        ])->assertOk();

        $this->assertPartPrices($course, [
            1 => 217,
            2 => 217,
            3 => 217,
            4 => 217,
            5 => 216,
            6 => 216,
        ]);

        $this->assertSame(1300, $res->json('data.bundle_price_cents'));
        $this->assertSame(1700, $res->json('data.original_bundle_price_cents'));
        $this->assertSame(217, $res->json('data.part_price_cents'));

        $catalogDetail = $this->getJson('/api/v1/catalog/courses/thirteen-dollar-six-part-course')->assertOk();
        $this->assertSame(1300, $catalogDetail->json('data.bundle_price_cents'));
        $this->assertSame(1700, $catalogDetail->json('data.original_bundle_price_cents'));
        $this->assertSame(217, $catalogDetail->json('data.part_price_cents'));
    }

    public function test_archived_parts_stay_included_in_derivation(): void
    {
        $course = $this->makeCourse(1000, 'archived-parts-course');
        for ($number = 1; $number <= 4; $number++) {
            $this->addPart($course, $number, 200, $number !== 4);
        }

        $this->patchBundle($course, 800);

        $this->assertPartPrices($course, [1 => 200, 2 => 200, 3 => 200, 4 => 200]);

        $this->assertDatabaseHas('course_parts', [
            'course_id' => $course->id,
            'part_number' => 4,
            'is_active' => false,
        ]);
    }

    public function test_adding_a_part_rederives_every_price_from_the_bundle(): void
    {
        $course = $this->makeCourse(1200, 'add-part-course');
        for ($number = 1; $number <= 4; $number++) {
            $this->addPart($course, $number, 300);
        }

        $this->postJson("/api/v1/admin/courses/{$course->id}/parts", [
            'title_ar' => 'الجزء الخامس',
            'title_en' => 'Fifth Part',
        ])->assertStatus(201);

        $this->assertPartPrices($course, [1 => 240, 2 => 240, 3 => 240, 4 => 240, 5 => 240]);
    }

    public function test_free_bundle_derives_zero_part_prices(): void
    {
        $course = $this->makeCourse(1000, 'free-course');
        $this->addPart($course, 1);
        $this->addPart($course, 2);

        $this->patchBundle($course, 0);

        $this->assertPartPrices($course, [1 => 0, 2 => 0]);
    }

    public function test_single_part_price_writes_are_rejected(): void
    {
        $course = $this->makeCourse(1000, 'strict-parts-course');
        $part = $this->addPart($course, 1, 200);

        $response = $this->patchJson("/api/v1/admin/courses/{$course->id}/parts/{$part->id}", [
            'title_en' => 'Renamed Part',
            'part_price_cents' => 999,
        ]);

        $response->assertOk();

        $this->assertSame(200, (int) $part->fresh()->part_price_cents, 'Part prices must only change through bundle redistribution.');
        $this->assertSame('Renamed Part', $part->fresh()->title_en);
    }

    public function test_hard_deleting_a_part_rederives_the_survivors(): void
    {
        $course = $this->makeCourse(1000, 'delete-part-course');
        for ($number = 1; $number <= 5; $number++) {
            $this->addPart($course, $number);
        }

        $target = CoursePart::where('course_id', $course->id)->where('part_number', 5)->first();

        $this->deleteJson("/api/v1/admin/courses/{$course->id}/parts/{$target->id}")->assertOk();

        $this->assertDatabaseMissing('course_parts', ['id' => $target->id]);
        $this->assertPartPrices($course, [1 => 250, 2 => 250, 3 => 250, 4 => 250]);
    }

    public function test_catalog_exposes_the_real_part_price_and_no_fake_strike_price(): void
    {
        $course = $this->makeCourse(1000, 'catalog-pricing-course');
        $course->update(['compare_at_price_cents' => 1500]);
        for ($number = 1; $number <= 5; $number++) {
            $this->addPart($course, $number);
        }

        $index = $this->getJson('/api/v1/catalog/courses')->assertOk();
        $listed = collect($index->json('data'))->firstWhere('slug', 'catalog-pricing-course');

        $this->assertNotNull($listed);
        $this->assertSame(1000, $listed['bundle_price_cents']);
        $this->assertSame(200, $listed['part_price_cents']);
        $this->assertSame(1500, $listed['original_bundle_price_cents']);

        $detail = $this->getJson('/api/v1/catalog/courses/catalog-pricing-course')->assertOk();
        $payload = $detail->json('data');

        $this->assertSame(200, $payload['part_price_cents']);
        $this->assertSame(1500, $payload['original_bundle_price_cents']);

        $course->update(['compare_at_price_cents' => 0]);

        $this->getJson('/api/v1/catalog/courses/catalog-pricing-course')->assertOk()
            ->assertJsonPath('data.original_bundle_price_cents', null);
    }

    public function test_redistribution_is_audited(): void
    {
        $course = $this->makeCourse(1600, 'audited-course');
        $this->addPart($course, 1);

        $this->patchBundle($course, 1500);

        $this->assertTrue(
            AdminActivityLog::where('action', 'course_pricing_redistributed')
                ->where('target_id', (string) $course->id)
                ->exists(),
            'A financial redistribution must leave an audit record.'
        );
    }
}

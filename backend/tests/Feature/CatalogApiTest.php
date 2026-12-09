<?php

namespace Tests\Feature;

use App\Models\Course;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CatalogApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(\Database\Seeders\CourseCatalogSeeder::class);
    }

    public function test_catalog_listing_returns_active_courses_with_pricing_and_tickets(): void
    {
        $response = $this->getJson('/api/v1/catalog/courses');

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonStructure([
                'status',
                'data' => [
                    '*' => [
                        'id',
                        'slug',
                        'title_ar',
                        'title_en',
                        'description_ar',
                        'description_en',
                        'cover_image_url',
                        'bundle_price_cents',
                        'bundle_promotional_tickets',
                        'display_price_label',
                        'parts_count',
                        'category_ar',
                        'category_en',
                    ],
                ],
            ]);

        $courses = $response->json('data');
        $this->assertGreaterThanOrEqual(3, count($courses));

        // Verify bundle pricing, ticket incentive, and category metadata
        $autoDetailing = collect($courses)->firstWhere('slug', 'auto-detailing');
        $this->assertNotNull($autoDetailing);
        $this->assertEquals(1000, $autoDetailing['bundle_price_cents']);
        $this->assertEquals(12, $autoDetailing['bundle_promotional_tickets']);
        $this->assertEquals('$10.00', $autoDetailing['display_price_label']);
        $this->assertEquals(6, $autoDetailing['parts_count']);
        $this->assertEquals('الطاقة والتبريد والسيارات', $autoDetailing['category_ar']);
        $this->assertEquals('Energy, HVAC & Auto', $autoDetailing['category_en']);
        $this->assertIsArray($autoDetailing['categories']);
        $this->assertNotEmpty($autoDetailing['categories']);
    }

    public function test_catalog_listing_can_filter_courses_by_english_or_arabic_category_name_and_multiple_filters(): void
    {
        Course::factory()->create([
            'slug' => 'custom-named-category-course',
            'title_ar' => 'دورة تحت تصنيف مخصص',
            'title_en' => 'Course Under Custom Category',
            'category_ar' => 'مسار النخبة الاحترافي',
            'category_en' => 'Elite Pro Track',
            'categories' => [
                ['name_ar' => 'مسار النخبة الاحترافي', 'name_en' => 'Elite Pro Track'],
                ['name_ar' => 'الأكثر طلباً', 'name_en' => 'Most Popular'],
            ],
            'is_active' => true,
        ]);

        // Filter by first English category name
        $enResponse = $this->getJson('/api/v1/catalog/courses?category=' . urlencode('Elite Pro Track'));
        $enResponse->assertStatus(200);
        $enCourses = $enResponse->json('data');
        $this->assertCount(1, $enCourses);
        $this->assertEquals('custom-named-category-course', $enCourses[0]['slug']);

        // Filter by first Arabic category name
        $arResponse = $this->getJson('/api/v1/catalog/courses?category=' . urlencode('مسار النخبة الاحترافي'));
        $arResponse->assertStatus(200);
        $arCourses = $arResponse->json('data');
        $this->assertCount(1, $arCourses);
        $this->assertEquals('custom-named-category-course', $arCourses[0]['slug']);

        // Filter by second linked filter ("Most Popular" / "الأكثر طلباً")
        $secondFilterResponse = $this->getJson('/api/v1/catalog/courses?category=' . urlencode('Most Popular'));
        $secondFilterResponse->assertStatus(200);
        $secondCourses = $secondFilterResponse->json('data');
        $this->assertCount(1, $secondCourses);
        $this->assertEquals('custom-named-category-course', $secondCourses[0]['slug']);
    }

    public function test_catalog_course_detail_returns_all_modular_parts_in_order(): void
    {
        $response = $this->getJson('/api/v1/catalog/courses/auto-detailing');

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.slug', 'auto-detailing')
            ->assertJsonStructure([
                'status',
                'data' => [
                    'id',
                    'slug',
                    'title_ar',
                    'title_en',
                    'description_ar',
                    'description_en',
                    'cover_image_url',
                    'bundle_price_cents',
                    'bundle_promotional_tickets',
                    'display_price_label',
                    'parts' => [
                        '*' => [
                            'id',
                            'part_number',
                            'title_ar',
                            'title_en',
                            'syllabus_ar',
                            'syllabus_en',
                            'part_price_cents',
                            'part_promotional_tickets',
                            'display_price_label',
                            'resource_types',
                        ],
                    ],
                ],
            ]);

        $parts = $response->json('data.parts');
        $this->assertCount(6, $parts);

        // Verify parts are strictly in order 1..6 and sum cleanly to the $10.00 (1000 cents) bundle
        $expectedPartPrices = [167, 167, 167, 167, 166, 166];
        for ($i = 0; $i < 6; $i++) {
            $this->assertEquals($i + 1, $parts[$i]['part_number']);
            $this->assertEquals($expectedPartPrices[$i], $parts[$i]['part_price_cents']);
            $this->assertEquals(1, $parts[$i]['part_promotional_tickets']);
            $this->assertEquals('$' . number_format($expectedPartPrices[$i] / 100, 2), $parts[$i]['display_price_label']);
            $this->assertIsArray($parts[$i]['resource_types']);
        }
    }

    public function test_catalog_returns_404_for_non_existent_course(): void
    {
        $response = $this->getJson('/api/v1/catalog/courses/non-existent-course');

        $response->assertStatus(404)
            ->assertJsonPath('status', 'fail')
            ->assertJsonPath('code', 'ERR_COURSE_NOT_FOUND');
    }

    public function test_catalog_listing_returns_more_than_20_active_courses_when_available(): void
    {
        Course::factory()->count(22)->create([
            'is_active' => true,
        ]);

        $totalActive = Course::where('is_active', true)->count();
        $this->assertGreaterThan(20, $totalActive);

        $response = $this->getJson('/api/v1/catalog/courses');
        $response->assertStatus(200);
        $this->assertCount($totalActive, $response->json('data'));

        // Explicit limit query param is still respected when passed
        $limitedResponse = $this->getJson('/api/v1/catalog/courses?limit=10');
        $limitedResponse->assertStatus(200);
        $this->assertCount(10, $limitedResponse->json('data'));
    }

    public function test_catalog_listing_sets_must_revalidate_cache_control_header(): void
    {
        $response = $this->getJson('/api/v1/catalog/courses');
        $response->assertStatus(200);
        $cacheControl = (string) $response->headers->get('Cache-Control');
        $this->assertStringContainsString('max-age=0', $cacheControl);
        $this->assertStringContainsString('must-revalidate', $cacheControl);
    }
}

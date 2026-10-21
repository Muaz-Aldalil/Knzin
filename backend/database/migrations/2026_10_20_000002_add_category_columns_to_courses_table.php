<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('courses', function (Blueprint $table) {
            if (!Schema::hasColumn('courses', 'category_ar')) {
                $table->string('category_ar', 120)->nullable()->after('title_en');
            }
            if (!Schema::hasColumn('courses', 'category_en')) {
                $table->string('category_en', 120)->nullable()->after('category_ar');
            }
            if (!Schema::hasColumn('courses', 'categories')) {
                $table->json('categories')->nullable()->after('category_en');
            }
        });

        $hasCategoryIndex = false;
        try {
            foreach (Schema::getIndexes('courses') as $index) {
                if (($index['name'] ?? '') === 'idx_courses_category_en') {
                    $hasCategoryIndex = true;
                }
            }
        } catch (\Throwable) {
            $hasCategoryIndex = false;
        }

        if (!$hasCategoryIndex) {
            Schema::table('courses', function (Blueprint $table) {
                $table->index(['is_active', 'category_en'], 'idx_courses_category_en');
            });
        }

        // Backfill default categories for existing canonical courses where category is not yet set
        $categoryMappings = [
            'auto-detailing' => [
                'category_ar' => 'الطاقة والتبريد والسيارات',
                'category_en' => 'Energy, HVAC & Auto',
            ],
            'solar-installation' => [
                'category_ar' => 'الطاقة والتبريد والسيارات',
                'category_en' => 'Energy, HVAC & Auto',
            ],
            'hvac-refrigeration' => [
                'category_ar' => 'الطاقة والتبريد والسيارات',
                'category_en' => 'Energy, HVAC & Auto',
            ],
            'phone-repair' => [
                'category_ar' => 'الإلكترونيات والأنظمة الذكية',
                'category_en' => 'Electronics & Smart Systems',
            ],
            'cctv-smart-security' => [
                'category_ar' => 'الإلكترونيات والأنظمة الذكية',
                'category_en' => 'Electronics & Smart Systems',
            ],
            'freelance-design' => [
                'category_ar' => 'التصميم والعمل الحر',
                'category_en' => 'Design & Freelancing',
            ],
            'barber-styling' => [
                'category_ar' => 'المشاريع الخدمية والضيافة',
                'category_en' => 'Service & Hospitality',
            ],
            'specialty-coffee-barista' => [
                'category_ar' => 'المشاريع الخدمية والضيافة',
                'category_en' => 'Service & Hospitality',
            ],
        ];

        foreach ($categoryMappings as $slug => $labels) {
            DB::table('courses')
                ->where('slug', $slug)
                ->whereNull('category_ar')
                ->update([
                    'category_ar' => $labels['category_ar'],
                    'category_en' => $labels['category_en'],
                    'categories' => json_encode([
                        [
                            'name_ar' => $labels['category_ar'],
                            'name_en' => $labels['category_en'],
                        ],
                    ], JSON_UNESCAPED_UNICODE),
                ]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $hasCategoryIndex = false;
        try {
            foreach (Schema::getIndexes('courses') as $index) {
                if (($index['name'] ?? '') === 'idx_courses_category_en') {
                    $hasCategoryIndex = true;
                }
            }
        } catch (\Throwable) {
            $hasCategoryIndex = false;
        }

        Schema::table('courses', function (Blueprint $table) use ($hasCategoryIndex) {
            if ($hasCategoryIndex) {
                $table->dropIndex('idx_courses_category_en');
            }
            $cols = array_filter(
                ['category_ar', 'category_en', 'categories'],
                fn (string $col) => Schema::hasColumn('courses', $col)
            );
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};

<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Additive, non-destructive migration adding per-course section visibility/content settings,
     * per-part video orientation (landscape 16:9 vs portrait Reel 9:16), video cover frame poster URL,
     * and optional per-part lesson section overrides. Never modifies or deletes existing user/course rows.
     */
    public function up(): void
    {
        Schema::table('courses', function (Blueprint $table) {
            if (!Schema::hasColumn('courses', 'section_settings')) {
                $table->json('section_settings')->nullable()->after('outcomes');
            }
        });

        Schema::table('course_parts', function (Blueprint $table) {
            if (!Schema::hasColumn('course_parts', 'video_orientation')) {
                $table->string('video_orientation', 16)->default('landscape')->after('video_url');
            }
            if (!Schema::hasColumn('course_parts', 'video_poster_url')) {
                $table->string('video_poster_url', 1000)->nullable()->after('video_orientation');
            }
            if (!Schema::hasColumn('course_parts', 'lesson_sections')) {
                $table->json('lesson_sections')->nullable()->after('pdf_title_en');
            }
        });
    }

    /**
     * Reverse the additive columns safely.
     */
    public function down(): void
    {
        Schema::table('course_parts', function (Blueprint $table) {
            $dropCols = array_values(array_filter(
                ['video_orientation', 'video_poster_url', 'lesson_sections'],
                static fn (string $col): bool => Schema::hasColumn('course_parts', $col)
            ));
            if (!empty($dropCols)) {
                $table->dropColumn($dropCols);
            }
        });

        Schema::table('courses', function (Blueprint $table) {
            if (Schema::hasColumn('courses', 'section_settings')) {
                $table->dropColumn('section_settings');
            }
        });
    }
};

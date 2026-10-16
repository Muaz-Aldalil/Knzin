<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('courses', function (Blueprint $table) {
            if (!Schema::hasColumn('courses', 'sales_base_count')) {
                $table->unsignedInteger('sales_base_count')->default(2397)->after('bundle_promotional_tickets');
            }
            if (!Schema::hasColumn('courses', 'compare_at_price_cents')) {
                $table->unsignedInteger('compare_at_price_cents')->default(1200)->after('sales_base_count');
            }
            if (!Schema::hasColumn('courses', 'compare_at_tickets')) {
                $table->unsignedInteger('compare_at_tickets')->default(5)->after('compare_at_price_cents');
            }
            if (!Schema::hasColumn('courses', 'short_description_ar')) {
                $table->string('short_description_ar', 280)->nullable()->after('description_en');
            }
            if (!Schema::hasColumn('courses', 'short_description_en')) {
                $table->string('short_description_en', 280)->nullable()->after('short_description_ar');
            }
        });

        Schema::table('course_parts', function (Blueprint $table) {
            if (!Schema::hasColumn('course_parts', 'audio_url')) {
                $table->string('audio_url', 500)->nullable()->after('pdf_url');
            }
            if (!Schema::hasColumn('course_parts', 'audio_title_ar')) {
                $table->string('audio_title_ar', 255)->nullable()->after('audio_url');
            }
            if (!Schema::hasColumn('course_parts', 'audio_title_en')) {
                $table->string('audio_title_en', 255)->nullable()->after('audio_title_ar');
            }
            if (!Schema::hasColumn('course_parts', 'preview_summary_ar')) {
                $table->text('preview_summary_ar')->nullable()->after('syllabus_en');
            }
            if (!Schema::hasColumn('course_parts', 'preview_summary_en')) {
                $table->text('preview_summary_en')->nullable()->after('preview_summary_ar');
            }
        });

        // Expand draws.tier to support 'weekly' alongside 'hourly', 'daily', 'monthly'
        Schema::table('draws', function (Blueprint $table) {
            $table->string('tier', 32)->default('daily')->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('course_parts', function (Blueprint $table) {
            $cols = array_filter(
                ['audio_url', 'audio_title_ar', 'audio_title_en', 'preview_summary_ar', 'preview_summary_en'],
                fn (string $col) => Schema::hasColumn('course_parts', $col)
            );
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });

        Schema::table('courses', function (Blueprint $table) {
            $cols = array_filter(
                ['sales_base_count', 'compare_at_price_cents', 'compare_at_tickets', 'short_description_ar', 'short_description_en'],
                fn (string $col) => Schema::hasColumn('courses', $col)
            );
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};

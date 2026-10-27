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
        if (Schema::hasTable('course_parts') && Schema::hasColumn('course_parts', 'duration_minutes')) {
            Schema::table('course_parts', function (Blueprint $table) {
                $table->dropColumn('duration_minutes');
            });
        }

        if (Schema::hasTable('courses') && !Schema::hasColumn('courses', 'sort_order')) {
            Schema::table('courses', function (Blueprint $table) {
                $table->unsignedInteger('sort_order')->default(0)->after('bundle_promotional_tickets');
            });

            // Initialize deterministic sort_order for existing courses (free courses first, then by sales_base_count desc)
            $courses = DB::table('courses')
                ->orderByRaw('CASE WHEN bundle_price_cents = 0 THEN 0 ELSE 1 END ASC')
                ->orderBy('sales_base_count', 'desc')
                ->orderBy('created_at', 'asc')
                ->get(['id']);

            foreach ($courses as $idx => $course) {
                DB::table('courses')
                    ->where('id', $course->id)
                    ->update(['sort_order' => $idx + 1]);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('course_parts') && !Schema::hasColumn('course_parts', 'duration_minutes')) {
            Schema::table('course_parts', function (Blueprint $table) {
                $table->unsignedInteger('duration_minutes')->default(45);
            });
        }

        if (Schema::hasTable('courses') && Schema::hasColumn('courses', 'sort_order')) {
            Schema::table('courses', function (Blueprint $table) {
                $table->dropColumn('sort_order');
            });
        }
    }
};

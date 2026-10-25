<?php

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
        Schema::table('notification_preferences', function (Blueprint $table) {
            if (!Schema::hasColumn('notification_preferences', 'course_updates')) {
                $table->boolean('course_updates')->default(true)->after('course_announcements');
            }
            if (!Schema::hasColumn('notification_preferences', 'course_announcements_in_app')) {
                $table->boolean('course_announcements_in_app')->default(true)->after('admin_broadcasts');
                $table->boolean('course_announcements_email')->default(true)->after('course_announcements_in_app');
                $table->boolean('course_updates_in_app')->default(true)->after('course_announcements_email');
                $table->boolean('course_updates_email')->default(true)->after('course_updates_in_app');
                $table->boolean('prize_draw_promotions_in_app')->default(true)->after('course_updates_email');
                $table->boolean('prize_draw_promotions_email')->default(true)->after('prize_draw_promotions_in_app');
                $table->boolean('admin_broadcasts_in_app')->default(true)->after('prize_draw_promotions_email');
                $table->boolean('admin_broadcasts_email')->default(true)->after('admin_broadcasts_in_app');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('notification_preferences', function (Blueprint $table) {
            $columns = [
                'course_updates',
                'course_announcements_in_app',
                'course_announcements_email',
                'course_updates_in_app',
                'course_updates_email',
                'prize_draw_promotions_in_app',
                'prize_draw_promotions_email',
                'admin_broadcasts_in_app',
                'admin_broadcasts_email',
            ];
            $existing = array_filter($columns, fn (string $col) => Schema::hasColumn('notification_preferences', $col));
            if (!empty($existing)) {
                $table->dropColumn($existing);
            }
        });
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('admin_broadcasts')) {
            return;
        }

        Schema::table('admin_broadcasts', function (Blueprint $table) {
            if (!Schema::hasColumn('admin_broadcasts', 'target_segment')) {
                $table->string('target_segment', 64)->default('all_learners')->after('body_en');
                $table->index(['target_segment', 'created_at'], 'admin_broadcasts_segment_created_idx');
            }
        });
    }

    public function down(): void
    {
        if (!Schema::hasTable('admin_broadcasts')) {
            return;
        }

        Schema::table('admin_broadcasts', function (Blueprint $table) {
            if (Schema::hasColumn('admin_broadcasts', 'target_segment')) {
                $table->dropIndex('admin_broadcasts_segment_created_idx');
                $table->dropColumn('target_segment');
            }
        });
    }
};

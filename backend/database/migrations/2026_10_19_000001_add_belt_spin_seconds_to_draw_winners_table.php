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
        if (Schema::hasTable('draw_winners') && ! Schema::hasColumn('draw_winners', 'belt_spin_seconds')) {
            Schema::table('draw_winners', function (Blueprint $table): void {
                $table->unsignedSmallInteger('belt_spin_seconds')
                    ->default(12)
                    ->after('stream_recording_url');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('draw_winners') && Schema::hasColumn('draw_winners', 'belt_spin_seconds')) {
            Schema::table('draw_winners', function (Blueprint $table): void {
                $table->dropColumn('belt_spin_seconds');
            });
        }
    }
};

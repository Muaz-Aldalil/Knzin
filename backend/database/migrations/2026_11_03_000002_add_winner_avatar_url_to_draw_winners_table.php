<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('draw_winners') && !Schema::hasColumn('draw_winners', 'winner_avatar_url')) {
            Schema::table('draw_winners', function (Blueprint $table) {
                $table->string('winner_avatar_url', 500)->nullable()->after('winner_governorate');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('draw_winners') && Schema::hasColumn('draw_winners', 'winner_avatar_url')) {
            Schema::table('draw_winners', function (Blueprint $table) {
                $table->dropColumn('winner_avatar_url');
            });
        }
    }
};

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
        if (!Schema::hasTable('users')) {
            return;
        }

        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'is_influencer')) {
                $table->boolean('is_influencer')->default(false)->after('status');
            }

            if (!Schema::hasColumn('users', 'referred_by_user_id')) {
                $table->uuid('referred_by_user_id')->nullable()->after('preferred_theme');
            }

            if (!Schema::hasColumn('users', 'locked_commission_rate_bps')) {
                $table->unsignedSmallInteger('locked_commission_rate_bps')->nullable()->after('referred_by_user_id');
            }

            if (!Schema::hasColumn('users', 'custom_commission_rate_bps')) {
                $table->unsignedSmallInteger('custom_commission_rate_bps')->nullable()->after('locked_commission_rate_bps');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (!Schema::hasTable('users')) {
            return;
        }

        Schema::table('users', function (Blueprint $table) {
            $dropCols = [];
            foreach (['is_influencer', 'locked_commission_rate_bps', 'custom_commission_rate_bps'] as $col) {
                if (Schema::hasColumn('users', $col)) {
                    $dropCols[] = $col;
                }
            }
            if (!empty($dropCols)) {
                $table->dropColumn($dropCols);
            }
        });
    }
};

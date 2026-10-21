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
        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table): void {
                if (! Schema::hasColumn('users', 'preferred_locale')) {
                    $table->string('preferred_locale', 8)
                        ->nullable()
                        ->default('ar')
                        ->after('country_code');
                }

                if (! Schema::hasColumn('users', 'preferred_theme')) {
                    $table->string('preferred_theme', 16)
                        ->nullable()
                        ->default('dark')
                        ->after('preferred_locale');
                }
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table): void {
                $columnsToDrop = [];
                if (Schema::hasColumn('users', 'preferred_locale')) {
                    $columnsToDrop[] = 'preferred_locale';
                }
                if (Schema::hasColumn('users', 'preferred_theme')) {
                    $columnsToDrop[] = 'preferred_theme';
                }
                if (! empty($columnsToDrop)) {
                    $table->dropColumn($columnsToDrop);
                }
            });
        }
    }
};

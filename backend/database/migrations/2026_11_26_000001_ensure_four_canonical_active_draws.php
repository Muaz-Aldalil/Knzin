<?php

declare(strict_types=1);

use Database\Seeders\DrawShowcaseSeeder;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Idempotently ensure all 4 canonical active draws (monthly $100k, weekly $30k,
     * daily $6k, hourly $100) exist with full metadata, prizes, local WebP assets, and
     * cryptographic seed commitments on deploy while preserving existing draws and Hall of Fame.
     */
    public function up(): void
    {
        if (app()->runningUnitTests()) {
            return;
        }

        if (!Schema::hasTable('draws') || !Schema::hasTable('prizes')) {
            return;
        }

        DrawShowcaseSeeder::ensureFourCanonicalActiveDraws();
    }

    /**
     * Intentionally non-destructive: never delete live promotional draws or prizes on rollback.
     */
    public function down(): void
    {
        // Non-destructive data migration
    }
};

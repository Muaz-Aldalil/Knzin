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
        // (a) Update courses.bundle_promotional_tickets default from 15 to 12 and backfill existing rows
        Schema::table('courses', function (Blueprint $table) {
            $table->unsignedInteger('bundle_promotional_tickets')->default(12)->change();
            $table->string('display_price_label', 50)->default('$10.00')->change();
            if (Schema::hasColumn('courses', 'compare_at_tickets')) {
                $table->unsignedInteger('compare_at_tickets')->default(6)->change();
            }
        });

        Schema::table('course_parts', function (Blueprint $table) {
            $table->unsignedInteger('part_promotional_tickets')->default(1)->change();
            $table->string('display_price_label', 50)->default('$2.00')->change();
        });

        DB::table('courses')
            ->whereIn('bundle_promotional_tickets', [6, 10, 15, 25])
            ->update(array_filter([
                'bundle_promotional_tickets' => 12,
                'bundle_price_cents' => 1000,
                'display_price_label' => '$10.00',
                'compare_at_tickets' => Schema::hasColumn('courses', 'compare_at_tickets') ? 6 : null,
            ], fn ($v) => $v !== null));

        // (b, c, d) Update draw_winners for unlimited ticket re-selection, selection_mode, and nullable governorate
        $hasUniqueSerialIndex = false;
        $hasStandardSerialIndex = false;
        try {
            $indexes = Schema::getIndexes('draw_winners');
            foreach ($indexes as $index) {
                $name = $index['name'] ?? '';
                if ($name === 'uq_draw_winners_serial') {
                    $hasUniqueSerialIndex = true;
                }
                if ($name === 'idx_draw_winners_serial') {
                    $hasStandardSerialIndex = true;
                }
            }
        } catch (\Throwable) {
            $hasUniqueSerialIndex = true;
        }

        Schema::table('draw_winners', function (Blueprint $table) use ($hasUniqueSerialIndex, $hasStandardSerialIndex) {
            if ($hasUniqueSerialIndex) {
                $table->dropUnique('uq_draw_winners_serial');
            }
            if (!$hasStandardSerialIndex) {
                $table->index('winning_ticket_serial', 'idx_draw_winners_serial');
            }
            if (!Schema::hasColumn('draw_winners', 'selection_mode')) {
                $table->string('selection_mode', 32)
                    ->default('targeted')
                    ->after('winning_ticket_serial')
                    ->index('idx_draw_winners_selection_mode');
            }
            $table->string('winner_governorate', 120)->nullable()->default('')->change();
        });

        // (e) Ensure tickets.order_id is nullable and indexed on (source_type, status)
        $hasSourceStatusIndex = false;
        try {
            foreach (Schema::getIndexes('tickets') as $index) {
                if (($index['name'] ?? '') === 'idx_tickets_source_status') {
                    $hasSourceStatusIndex = true;
                }
            }
        } catch (\Throwable) {
            $hasSourceStatusIndex = false;
        }

        Schema::table('tickets', function (Blueprint $table) use ($hasSourceStatusIndex) {
            $table->uuid('order_id')->nullable()->change();
            $table->unsignedTinyInteger('order_ticket_index')->nullable()->change();

            if (!Schema::hasColumn('tickets', 'source_type')) {
                $table->string('source_type', 32)->default('course_purchase')->after('serial_number');
            }
            if (!Schema::hasColumn('tickets', 'status')) {
                $table->string('status', 24)->default('active')->after('serial_number');
            }
            if (!$hasSourceStatusIndex) {
                $table->index(['source_type', 'status'], 'idx_tickets_source_status');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $hasSourceStatusIndex = false;
        try {
            foreach (Schema::getIndexes('tickets') as $index) {
                if (($index['name'] ?? '') === 'idx_tickets_source_status') {
                    $hasSourceStatusIndex = true;
                }
            }
        } catch (\Throwable) {
            $hasSourceStatusIndex = false;
        }

        Schema::table('tickets', function (Blueprint $table) use ($hasSourceStatusIndex) {
            if ($hasSourceStatusIndex) {
                $table->dropIndex('idx_tickets_source_status');
            }
            if (Schema::hasColumn('tickets', 'status')) {
                $table->dropColumn('status');
            }
        });

        Schema::table('draw_winners', function (Blueprint $table) {
            if (Schema::hasColumn('draw_winners', 'selection_mode')) {
                $table->dropIndex('idx_draw_winners_selection_mode');
                $table->dropColumn('selection_mode');
            }
            $table->string('winner_governorate', 100)->nullable(false)->default('')->change();
        });

        Schema::table('courses', function (Blueprint $table) {
            $table->unsignedInteger('bundle_promotional_tickets')->default(15)->change();
        });
    }
};

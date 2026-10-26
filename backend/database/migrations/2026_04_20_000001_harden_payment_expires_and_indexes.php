<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Ramsey\Uuid\Uuid;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Remove implicit MySQL ON UPDATE CURRENT_TIMESTAMP() from payment_transactions.expires_at
        if (Schema::hasTable('payment_transactions') && DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE `payment_transactions` MODIFY `expires_at` TIMESTAMP NULL DEFAULT NULL');
        }

        // 2. Add composite index on orders(status, created_at) for admin analytics & time-range queries
        if (Schema::hasTable('orders')) {
            $hasIdx = false;
            if (DB::getDriverName() === 'mysql') {
                $indexes = DB::select("SHOW INDEX FROM `orders` WHERE Key_name = 'idx_orders_status_created'");
                $hasIdx = !empty($indexes);
            }
            if (!$hasIdx) {
                Schema::table('orders', function (Blueprint $table) {
                    $table->index(['status', 'created_at'], 'idx_orders_status_created');
                });
            }
        }

        // 3. Reconcile any orphaned draw_winners.winning_ticket_serial rows into tickets (reserve pool)
        if (Schema::hasTable('draw_winners') && Schema::hasTable('tickets') && Schema::hasTable('users')) {
            $orphanedWinners = DB::table('draw_winners as dw')
                ->leftJoin('tickets as t', 'dw.winning_ticket_serial', '=', 't.serial_number')
                ->whereNull('t.id')
                ->whereNotNull('dw.winning_ticket_serial')
                ->select('dw.id', 'dw.winning_ticket_serial', 'dw.drawn_at')
                ->get();

            if ($orphanedWinners->isNotEmpty()) {
                $reserveUser = DB::table('users')->where('email', 'reserve-pool@knzin.com')->first();
                if ($reserveUser) {
                    foreach ($orphanedWinners as $orphan) {
                        $exists = DB::table('tickets')
                            ->where('serial_number', $orphan->winning_ticket_serial)
                            ->exists();
                        if (!$exists) {
                            DB::table('tickets')->insert([
                                'id' => Uuid::uuid4()->toString(),
                                'serial_number' => $orphan->winning_ticket_serial,
                                'user_id' => $reserveUser->id,
                                'order_id' => null,
                                'source_type' => 'admin_reserve',
                                'status' => 'active',
                                'created_at' => $orphan->drawn_at ?? now(),
                            ]);
                        }
                    }
                }
            }
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('orders')) {
            try {
                Schema::table('orders', function (Blueprint $table) {
                    $table->dropIndex('idx_orders_status_created');
                });
            } catch (\Throwable) {
                // Index may not exist
            }
        }
    }
};

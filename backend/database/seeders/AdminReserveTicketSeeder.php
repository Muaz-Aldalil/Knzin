<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\User;
use App\Services\TicketMintingService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class AdminReserveTicketSeeder extends Seeder
{
    /**
     * Seed 5,000 Reserve Tickets (#KNZ-26-XXXX-YYYY) with source_type = 'admin_reserve'.
     */
    public function run(): void
    {
        $reserveUser = User::firstOrCreate(
            ['email' => 'reserve-pool@knzin.com'],
            [
                'learner_code' => 'LRN-ADMPOOL',
                'display_name' => 'أحمد م***',
                'auth_provider' => 'guest',
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );

        $hasStatusColumn = Schema::hasColumn('tickets', 'status');
        $hasSourceRefColumn = Schema::hasColumn('tickets', 'source_reference');
        $now = now()->toDateTimeString();

        $existingCount = DB::table('tickets')
            ->where('source_type', 'admin_reserve')
            ->count();

        if ($existingCount >= 5000) {
            return;
        }

        $totalTickets = 5000;
        $chunkSize = 200;

        for ($offset = 1; $offset <= $totalTickets; $offset += $chunkSize) {
            $rows = [];
            $limit = min($offset + $chunkSize - 1, $totalTickets);

            for ($i = $offset; $i <= $limit; $i++) {
                $serial = TicketMintingService::generateStandardSerial($i, true, 2026);
                $row = [
                    'id' => (string) Str::uuid(),
                    'user_id' => $reserveUser->id,
                    'order_id' => null,
                    'order_item_id' => null,
                    'order_ticket_index' => null,
                    'serial_number' => $serial,
                    'source_type' => 'admin_reserve',
                    'issued_at' => $now,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];

                if ($hasStatusColumn) {
                    $row['status'] = 'active';
                }
                if ($hasSourceRefColumn) {
                    $row['source_reference'] = sprintf('ADM-RESERVE-%04d', $i);
                }

                $rows[] = $row;
            }

            DB::table('tickets')->insertOrIgnore($rows);
        }
    }
}

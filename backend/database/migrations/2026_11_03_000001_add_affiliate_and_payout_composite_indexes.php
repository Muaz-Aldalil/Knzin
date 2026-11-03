<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Add composite indexes for affiliate ledger aggregations, payout status counts,
     * and referred user lookups (100% additive & idempotent).
     */
    public function up(): void
    {
        $this->ensureIndex(
            'affiliate_ledger_entries',
            ['user_id', 'status', 'entry_type', 'amount_cents'],
            'idx_ledger_user_status_type_amt'
        );

        $this->ensureIndex(
            'affiliate_payouts',
            ['user_id', 'status'],
            'idx_payouts_user_status'
        );

        $this->ensureIndex(
            'users',
            ['referred_by_user_id', 'status'],
            'idx_users_referred_by_status'
        );
    }

    /**
     * Reverse the migrations cleanly if rolled back.
     */
    public function down(): void
    {
        $this->dropIndexIfExists('users', 'idx_users_referred_by_status');
        $this->dropIndexIfExists('affiliate_payouts', 'idx_payouts_user_status');
        $this->dropIndexIfExists('affiliate_ledger_entries', 'idx_ledger_user_status_type_amt');
    }

    /**
     * @param  array<int, string>  $columns
     */
    private function ensureIndex(string $table, array $columns, string $indexName): void
    {
        if (!Schema::hasTable($table)) {
            return;
        }

        foreach ($columns as $column) {
            if (!Schema::hasColumn($table, $column)) {
                return;
            }
        }

        if (Schema::hasIndex($table, $indexName)) {
            return;
        }

        Schema::table($table, function (Blueprint $blueprint) use ($columns, $indexName): void {
            $blueprint->index($columns, $indexName);
        });
    }

    private function dropIndexIfExists(string $table, string $indexName): void
    {
        if (!Schema::hasTable($table) || !Schema::hasIndex($table, $indexName)) {
            return;
        }

        Schema::table($table, function (Blueprint $blueprint) use ($indexName): void {
            $blueprint->dropIndex($indexName);
        });
    }
};

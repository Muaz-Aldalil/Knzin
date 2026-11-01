<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Add missing composite hot-path indexes across orders, draws, tickets, courses,
     * affiliate ledger, notifications, and analytics telemetry (100% additive & idempotent).
     */
    public function up(): void
    {
        // 1. Repair chronological gap from 2026_04_20_000001_harden_payment_expires_and_indexes.php
        $this->ensureIndex('orders', ['status', 'created_at'], 'idx_orders_status_created');

        // 2. Order items revenue split & course catalog active ordering
        $this->ensureIndex('order_items', ['order_id', 'item_type', 'price_cents'], 'idx_order_items_order_type_price');
        $this->ensureIndex('courses', ['is_active', 'sort_order', 'sales_base_count', 'created_at'], 'idx_courses_active_sort_sales');
        $this->ensureIndex('course_parts', ['course_id', 'is_active', 'part_number'], 'idx_parts_course_active_num');

        // 3. Public active draws, live-belt countdowns & concluded winners Hall of Fame
        $this->ensureIndex('draws', ['is_published', 'status', 'ends_at'], 'idx_draws_pub_status_ends');
        $this->ensureIndex('draws', ['is_published', 'status', 'starts_at', 'ends_at'], 'idx_draws_pub_status_window');
        $this->ensureIndex('draw_winners', ['drawn_at'], 'idx_draw_winners_drawn_at');
        $this->ensureIndex('draw_winners', ['draw_id', 'drawn_at'], 'idx_draw_winners_draw_drawn_at');

        // 4. Ticket pool filtering (excluding admin_reserve) & user ticket counts
        $this->ensureIndex('tickets', ['status', 'source_type', 'created_at'], 'idx_tickets_status_source_created');
        $this->ensureIndex('tickets', ['user_id', 'status', 'issued_at'], 'idx_tickets_user_status_issued');

        // 5. Affiliate ledger date-windowed KPI aggregations
        $this->ensureIndex('affiliate_ledger_entries', ['entry_type', 'status', 'created_at'], 'idx_ledger_type_status_created');

        // 6. Telemetry session & pageview period scans
        $this->ensureIndex('analytics_sessions', ['started_at', 'country_code'], 'idx_analytics_sessions_started_country');
        $this->ensureIndex('analytics_sessions', ['started_at', 'device_type'], 'idx_analytics_sessions_started_device');
        $this->ensureIndex('analytics_pageviews', ['created_at', 'path'], 'idx_analytics_pageviews_created_path');

        // 7. Indexed notification category column eliminating per-poll JSON scans
        if (Schema::hasTable('notifications')) {
            if (!Schema::hasColumn('notifications', 'category')) {
                Schema::table('notifications', function (Blueprint $table) {
                    $table->string('category', 64)->nullable()->after('type');
                });
            }

            DB::table('notifications')
                ->whereNull('category')
                ->select(['id', 'data'])
                ->orderBy('id')
                ->chunk(500, function ($rows): void {
                    foreach ($rows as $row) {
                        $decoded = is_string($row->data) ? json_decode($row->data, true) : (array) $row->data;
                        $category = is_array($decoded) && isset($decoded['category']) && is_string($decoded['category'])
                            ? substr(trim($decoded['category']), 0, 64)
                            : null;

                        if ($category !== null && $category !== '') {
                            DB::table('notifications')
                                ->where('id', $row->id)
                                ->update(['category' => $category]);
                        }
                    }
                });

            $this->ensureIndex(
                'notifications',
                ['notifiable_type', 'notifiable_id', 'read_at', 'category', 'created_at'],
                'idx_notifications_user_read_cat_created'
            );
            $this->ensureIndex(
                'notifications',
                ['notifiable_type', 'notifiable_id', 'category', 'created_at'],
                'idx_notifications_user_cat_created'
            );
        }
    }

    /**
     * Reverse the migrations cleanly if rolled back.
     */
    public function down(): void
    {
        $this->dropIndexIfExists('notifications', 'idx_notifications_user_cat_created');
        $this->dropIndexIfExists('notifications', 'idx_notifications_user_read_cat_created');

        if (Schema::hasTable('notifications') && Schema::hasColumn('notifications', 'category')) {
            Schema::table('notifications', function (Blueprint $table) {
                $table->dropColumn('category');
            });
        }

        $this->dropIndexIfExists('analytics_pageviews', 'idx_analytics_pageviews_created_path');
        $this->dropIndexIfExists('analytics_sessions', 'idx_analytics_sessions_started_device');
        $this->dropIndexIfExists('analytics_sessions', 'idx_analytics_sessions_started_country');
        $this->dropIndexIfExists('affiliate_ledger_entries', 'idx_ledger_type_status_created');
        $this->dropIndexIfExists('tickets', 'idx_tickets_user_status_issued');
        $this->dropIndexIfExists('tickets', 'idx_tickets_status_source_created');
        $this->dropIndexIfExists('draw_winners', 'idx_draw_winners_draw_drawn_at');
        $this->dropIndexIfExists('draw_winners', 'idx_draw_winners_drawn_at');
        $this->dropIndexIfExists('draws', 'idx_draws_pub_status_window');
        $this->dropIndexIfExists('draws', 'idx_draws_pub_status_ends');
        $this->dropIndexIfExists('course_parts', 'idx_parts_course_active_num');
        $this->dropIndexIfExists('courses', 'idx_courses_active_sort_sales');
        $this->dropIndexIfExists('order_items', 'idx_order_items_order_type_price');
        $this->dropIndexIfExists('orders', 'idx_orders_status_created');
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

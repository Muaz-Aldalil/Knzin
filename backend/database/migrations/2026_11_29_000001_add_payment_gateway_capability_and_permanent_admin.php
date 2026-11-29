<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Expand admin_capabilities approved-set CHECK constraint with `manage_payment_gateway`
     * and add Protected-Owner-managed `is_permanent_admin` provenance columns on `users`.
     */
    public function up(): void
    {
        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                if (!Schema::hasColumn('users', 'is_permanent_admin')) {
                    $table->boolean('is_permanent_admin')->default(false)->after('is_influencer');
                    $table->index('is_permanent_admin', 'idx_users_is_permanent_admin');
                }

                if (!Schema::hasColumn('users', 'permanent_admin_granted_at')) {
                    $table->timestamp('permanent_admin_granted_at')->nullable()->after('is_permanent_admin');
                }

                if (!Schema::hasColumn('users', 'permanent_admin_granted_by_user_id')) {
                    $table->foreignUuid('permanent_admin_granted_by_user_id')
                        ->nullable()
                        ->after('permanent_admin_granted_at')
                        ->constrained('users')
                        ->nullOnDelete();
                }
            });
        }

        if (Schema::hasTable('admin_capabilities')) {
            $this->replaceApprovedCapabilitiesCheckConstraint([
                'manage_admin_capabilities',
                'manage_platform_settings',
                'manage_payment_gateway',
                'adjudicate_affiliate_coprize',
                'issue_kyc_approval',
                'issue_draw_audit_approval',
                'settle_affiliate_payout',
            ]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('admin_capabilities')) {
            DB::table('admin_capabilities')
                ->where('capability', 'manage_payment_gateway')
                ->delete();

            $this->replaceApprovedCapabilitiesCheckConstraint([
                'manage_admin_capabilities',
                'manage_platform_settings',
                'adjudicate_affiliate_coprize',
                'issue_kyc_approval',
                'issue_draw_audit_approval',
                'settle_affiliate_payout',
            ]);
        }

        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                if (Schema::hasColumn('users', 'permanent_admin_granted_by_user_id')) {
                    $table->dropForeign(['permanent_admin_granted_by_user_id']);
                    $table->dropColumn('permanent_admin_granted_by_user_id');
                }

                if (Schema::hasColumn('users', 'permanent_admin_granted_at')) {
                    $table->dropColumn('permanent_admin_granted_at');
                }

                if (Schema::hasColumn('users', 'is_permanent_admin')) {
                    $table->dropIndex('idx_users_is_permanent_admin');
                    $table->dropColumn('is_permanent_admin');
                }
            });
        }
    }

    /**
     * Safely drop and recreate the MySQL/MariaDB CHECK constraint on admin_capabilities.
     *
     * @param list<string> $capabilities
     */
    private function replaceApprovedCapabilitiesCheckConstraint(array $capabilities): void
    {
        $driver = DB::getDriverName();
        if (!in_array($driver, ['mysql', 'mariadb'], true)) {
            return;
        }

        $constraintName = 'chk_admin_capabilities_approved_set';
        $dbName = DB::getDatabaseName();

        $exists = DB::table('information_schema.TABLE_CONSTRAINTS')
            ->where('TABLE_SCHEMA', $dbName)
            ->where('TABLE_NAME', 'admin_capabilities')
            ->where('CONSTRAINT_NAME', $constraintName)
            ->exists();

        if ($exists) {
            try {
                DB::statement("ALTER TABLE admin_capabilities DROP CHECK {$constraintName}");
            } catch (\Throwable) {
                DB::statement("ALTER TABLE admin_capabilities DROP CONSTRAINT {$constraintName}");
            }
        }

        $quoted = implode(',', array_map(static fn (string $cap): string => "'{$cap}'", $capabilities));
        DB::statement("ALTER TABLE admin_capabilities ADD CONSTRAINT {$constraintName} CHECK (capability IN ({$quoted}))");
    }
};

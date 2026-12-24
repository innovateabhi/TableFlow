<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('waiter_requests', function (Blueprint $table) {
            if (!Schema::hasColumn('waiter_requests', 'outlet_id')) {
                $table->unsignedBigInteger('outlet_id')->nullable()->after('restaurant_id')->index();
            }
            if (!Schema::hasColumn('waiter_requests', 'priority')) {
                $table->string('priority', 20)->default('normal')->after('request_type')->index();
            }
            if (!Schema::hasColumn('waiter_requests', 'assigned_to')) {
                $table->unsignedBigInteger('assigned_to')->nullable()->after('notes');
            }
            if (!Schema::hasColumn('waiter_requests', 'acknowledged_at')) {
                $table->timestamp('acknowledged_at')->nullable()->after('acknowledged_by');
            }
            if (!Schema::hasColumn('waiter_requests', 'completed_at')) {
                $table->timestamp('completed_at')->nullable()->after('resolved_by');
            }
            if (!Schema::hasColumn('waiter_requests', 'idempotency_key')) {
                $table->string('idempotency_key', 80)->nullable()->after('notes')->index();
            }
        });

        DB::statement("ALTER TABLE waiter_requests MODIFY COLUMN request_type VARCHAR(40) NOT NULL");
        DB::statement("ALTER TABLE waiter_requests MODIFY COLUMN status VARCHAR(30) NOT NULL DEFAULT 'pending'");

        Schema::table('restaurants', function (Blueprint $table) {
            if (!Schema::hasColumn('restaurants', 'assistance_enabled')) {
                $table->boolean('assistance_enabled')->default(true)->after('is_order_acceptance_active');
            }
            if (!Schema::hasColumn('restaurants', 'assistance_config')) {
                $table->json('assistance_config')->nullable()->after('assistance_enabled');
            }
        });
    }

    public function down(): void
    {
        Schema::table('restaurants', function (Blueprint $table) {
            $cols = array_filter(
                ['assistance_enabled', 'assistance_config'],
                fn ($c) => Schema::hasColumn('restaurants', $c)
            );
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });

        Schema::table('waiter_requests', function (Blueprint $table) {
            $cols = array_filter(
                ['outlet_id', 'priority', 'assigned_to', 'acknowledged_at', 'completed_at', 'idempotency_key'],
                fn ($c) => Schema::hasColumn('waiter_requests', $c)
            );
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};

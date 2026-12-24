<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('restaurants', function (Blueprint $table) {
            if (!Schema::hasColumn('restaurants', 'gstin')) {
                $table->string('gstin', 32)->nullable()->after('pincode');
            }
            if (!Schema::hasColumn('restaurants', 'require_table_pin')) {
                $table->boolean('require_table_pin')->default(false)->after('is_order_acceptance_active');
            }
        });

        Schema::table('menu_items', function (Blueprint $table) {
            if (!Schema::hasColumn('menu_items', 'kitchen_station')) {
                $table->string('kitchen_station', 64)->default('Main Kitchen')->after('prep_time_minutes');
            }
        });

        Schema::table('orders', function (Blueprint $table) {
            if (!Schema::hasColumn('orders', 'discount_amount')) {
                $table->decimal('discount_amount', 10, 2)->default(0.00)->after('service_charge');
            }
            if (!Schema::hasColumn('orders', 'discount_label')) {
                $table->string('discount_label', 100)->nullable()->after('discount_amount');
            }
            if (!Schema::hasColumn('orders', 'cancellation_reason')) {
                $table->string('cancellation_reason', 255)->nullable()->after('notes');
            }
            if (!Schema::hasColumn('orders', 'receipt_token')) {
                $table->string('receipt_token', 48)->nullable()->unique()->after('idempotency_key');
            }
        });

        Schema::table('order_items', function (Blueprint $table) {
            if (!Schema::hasColumn('order_items', 'kitchen_status')) {
                $table->enum('kitchen_status', ['pending', 'preparing', 'ready', 'served'])->default('pending')->after('notes');
            }
            if (!Schema::hasColumn('order_items', 'kitchen_station')) {
                $table->string('kitchen_station', 64)->default('Main Kitchen')->after('kitchen_status');
            }
        });

        Schema::table('restaurant_payments', function (Blueprint $table) {
            if (!Schema::hasColumn('restaurant_payments', 'reversed_by')) {
                $table->foreignId('reversed_by')->nullable()->after('recorded_by')->constrained('users')->nullOnDelete();
            }
            if (!Schema::hasColumn('restaurant_payments', 'reversed_at')) {
                $table->timestamp('reversed_at')->nullable()->after('reversed_by');
            }
            if (!Schema::hasColumn('restaurant_payments', 'reversal_reason')) {
                $table->string('reversal_reason', 255)->nullable()->after('reversed_at');
            }
        });

        if (!Schema::hasTable('cashier_shifts')) {
            Schema::create('cashier_shifts', function (Blueprint $table) {
                $table->id();
                $table->foreignId('restaurant_id')->constrained('restaurants')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users');
                $table->enum('status', ['open', 'closed'])->default('open');
                $table->decimal('opening_cash', 10, 2)->default(0.00);
                $table->decimal('cash_received', 10, 2)->default(0.00);
                $table->decimal('digital_received', 10, 2)->default(0.00);
                $table->decimal('cash_refunds', 10, 2)->default(0.00);
                $table->decimal('expected_closing_cash', 10, 2)->default(0.00);
                $table->decimal('actual_closing_cash', 10, 2)->nullable();
                $table->decimal('discrepancy', 10, 2)->nullable();
                $table->text('notes')->nullable();
                $table->timestamp('opened_at');
                $table->timestamp('closed_at')->nullable();
                $table->timestamps();

                $table->index(['restaurant_id', 'status']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('cashier_shifts');
        Schema::table('restaurant_payments', function (Blueprint $table) {
            $table->dropConstrainedForeignId('reversed_by');
            $table->dropColumn(['reversed_at', 'reversal_reason']);
        });
        Schema::table('order_items', function (Blueprint $table) {
            $table->dropColumn(['kitchen_status', 'kitchen_station']);
        });
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn(['discount_amount', 'discount_label', 'cancellation_reason', 'receipt_token']);
        });
        Schema::table('menu_items', function (Blueprint $table) {
            $table->dropColumn('kitchen_station');
        });
        Schema::table('restaurants', function (Blueprint $table) {
            $table->dropColumn(['gstin', 'require_table_pin']);
        });
    }
};

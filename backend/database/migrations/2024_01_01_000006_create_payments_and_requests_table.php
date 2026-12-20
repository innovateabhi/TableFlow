<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('waiter_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('restaurant_id')->constrained('restaurants')->cascadeOnDelete();
            $table->foreignId('table_id')->constrained('restaurant_tables');
            $table->foreignId('table_session_id')->constrained('table_sessions');
            $table->enum('request_type', ['call_waiter', 'request_water', 'request_bill', 'general_assistance'])->default('call_waiter');
            $table->enum('status', ['pending', 'acknowledged', 'resolved'])->default('pending');
            $table->text('notes')->nullable();
            $table->foreignId('acknowledged_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('resolved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['restaurant_id', 'status']);
            $table->index(['table_id', 'status']);
        });

        Schema::create('restaurant_payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('restaurant_id')->constrained('restaurants')->cascadeOnDelete();
            $table->foreignId('table_session_id')->constrained('table_sessions');
            $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->decimal('amount', 10, 2);
            $table->enum('payment_method', ['cash', 'upi', 'card', 'other'])->default('cash');
            $table->enum('status', ['completed', 'reversed'])->default('completed');
            $table->string('transaction_ref', 100)->nullable();
            $table->foreignId('recorded_by')->constrained('users');
            $table->string('notes')->nullable();
            $table->timestamps();

            $table->index(['restaurant_id', 'status']);
            $table->index(['table_session_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('restaurant_payments');
        Schema::dropIfExists('waiter_requests');
    }
};

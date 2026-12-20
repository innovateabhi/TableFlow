<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('restaurant_areas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('restaurant_id')->constrained('restaurants')->cascadeOnDelete();
            $table->string('name', 100);
            $table->integer('sort_order')->default(0);
            $table->timestamps();

            $table->index(['restaurant_id', 'sort_order']);
        });

        Schema::create('restaurant_tables', function (Blueprint $table) {
            $table->id();
            $table->foreignId('restaurant_id')->constrained('restaurants')->cascadeOnDelete();
            $table->foreignId('area_id')->nullable()->constrained('restaurant_areas')->nullOnDelete();
            $table->string('table_number', 32);
            $table->integer('seating_capacity')->default(4);
            $table->enum('status', ['available', 'occupied', 'awaiting_service', 'awaiting_payment', 'cleaning'])->default('available');
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['restaurant_id', 'table_number']);
            $table->index(['restaurant_id', 'status']);
        });

        Schema::create('table_qr_tokens', function (Blueprint $table) {
            $table->id();
            $table->foreignId('restaurant_id')->constrained('restaurants')->cascadeOnDelete();
            $table->foreignId('table_id')->constrained('restaurant_tables')->cascadeOnDelete();
            $table->string('secure_token', 64)->unique();
            $table->boolean('is_active')->default(true);
            $table->timestamp('revoked_at')->nullable();
            $table->timestamps();

            $table->index(['secure_token', 'is_active']);
            $table->index(['table_id', 'is_active']);
        });

        Schema::create('table_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('restaurant_id')->constrained('restaurants')->cascadeOnDelete();
            $table->foreignId('table_id')->constrained('restaurant_tables')->cascadeOnDelete();
            $table->string('session_code', 32)->unique();
            $table->enum('status', ['active', 'closed'])->default('active');
            $table->timestamp('started_at');
            $table->timestamp('closed_at')->nullable();
            $table->integer('total_orders_count')->default(0);
            $table->decimal('total_amount', 10, 2)->default(0.00);
            $table->timestamps();

            $table->index(['table_id', 'status']);
            $table->index(['restaurant_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('table_sessions');
        Schema::dropIfExists('table_qr_tokens');
        Schema::dropIfExists('restaurant_tables');
        Schema::dropIfExists('restaurant_areas');
    }
};

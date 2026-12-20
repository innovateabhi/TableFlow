<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('restaurants', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->foreignId('owner_id')->constrained('users')->cascadeOnDelete();
            $table->string('email');
            $table->string('phone');
            $table->text('address')->nullable();
            $table->string('city', 100)->nullable();
            $table->string('state', 100)->nullable();
            $table->string('pincode', 20)->nullable();
            $table->string('logo_url')->nullable();
            $table->string('cover_url')->nullable();
            $table->string('brand_color', 16)->default('#203829');
            $table->string('currency', 8)->default('INR');
            $table->string('timezone', 64)->default('Asia/Kolkata');
            $table->json('opening_hours')->nullable();
            $table->decimal('tax_percentage', 5, 2)->default(5.00); // 5% GST for restaurants
            $table->decimal('service_charge_percentage', 5, 2)->default(0.00);
            $table->boolean('is_order_acceptance_active')->default(true);
            $table->enum('status', ['trial', 'active', 'suspended', 'expired'])->default('trial');
            $table->timestamp('trial_ends_at')->nullable();
            $table->timestamps();

            $table->index('status');
        });

        Schema::create('restaurant_users', function (Blueprint $table) {
            $table->id();
            $table->foreignId('restaurant_id')->constrained('restaurants')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->enum('role', ['owner', 'manager', 'cashier', 'waiter', 'kitchen'])->default('manager');
            $table->json('permissions')->nullable();
            $table->enum('status', ['active', 'invited', 'suspended'])->default('active');
            $table->timestamps();

            $table->unique(['restaurant_id', 'user_id']);
            $table->index(['restaurant_id', 'role']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('restaurant_users');
        Schema::dropIfExists('restaurants');
    }
};

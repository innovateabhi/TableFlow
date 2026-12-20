<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('menu_categories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('restaurant_id')->constrained('restaurants')->cascadeOnDelete();
            $table->string('name', 100);
            $table->text('description')->nullable();
            $table->string('image_url')->nullable();
            $table->integer('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['restaurant_id', 'sort_order']);
        });

        Schema::create('menu_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('restaurant_id')->constrained('restaurants')->cascadeOnDelete();
            $table->foreignId('category_id')->constrained('menu_categories')->cascadeOnDelete();
            $table->string('name');
            $table->text('description')->nullable();
            $table->decimal('base_price', 10, 2);
            $table->string('image_url')->nullable();
            $table->enum('food_type', ['veg', 'non_veg', 'egg'])->default('veg');
            $table->boolean('is_available')->default(true);
            $table->integer('prep_time_minutes')->default(15);
            $table->integer('spice_level')->default(1); // 1 = Mild, 2 = Medium, 3 = Spicy
            $table->boolean('is_featured')->default(false);
            $table->integer('sort_order')->default(0);
            $table->timestamps();

            $table->index(['restaurant_id', 'category_id', 'is_available']);
        });

        Schema::create('menu_variants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('menu_item_id')->constrained('menu_items')->cascadeOnDelete();
            $table->string('name', 100);
            $table->decimal('price_modifier', 10, 2)->default(0.00);
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('menu_addon_groups', function (Blueprint $table) {
            $table->id();
            $table->foreignId('restaurant_id')->constrained('restaurants')->cascadeOnDelete();
            $table->string('name', 100);
            $table->integer('min_selections')->default(0);
            $table->integer('max_selections')->default(5);
            $table->boolean('is_required')->default(false);
            $table->timestamps();

            $table->index(['restaurant_id']);
        });

        Schema::create('menu_addons', function (Blueprint $table) {
            $table->id();
            $table->foreignId('addon_group_id')->constrained('menu_addon_groups')->cascadeOnDelete();
            $table->string('name', 100);
            $table->decimal('price', 10, 2)->default(0.00);
            $table->boolean('is_available')->default(true);
            $table->timestamps();
        });

        Schema::create('menu_item_addon_groups', function (Blueprint $table) {
            $table->foreignId('menu_item_id')->constrained('menu_items')->cascadeOnDelete();
            $table->foreignId('addon_group_id')->constrained('menu_addon_groups')->cascadeOnDelete();
            $table->primary(['menu_item_id', 'addon_group_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('menu_item_addon_groups');
        Schema::dropIfExists('menu_addons');
        Schema::dropIfExists('menu_addon_groups');
        Schema::dropIfExists('menu_variants');
        Schema::dropIfExists('menu_items');
        Schema::dropIfExists('menu_categories');
    }
};

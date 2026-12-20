<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Soft deletes & onboarding fields on restaurants
        Schema::table('restaurants', function (Blueprint $table) {
            if (!Schema::hasColumn('restaurants', 'restaurant_type')) {
                $table->string('restaurant_type', 100)->nullable()->after('slug');
            }
            if (!Schema::hasColumn('restaurants', 'cuisine_type')) {
                $table->string('cuisine_type', 150)->nullable()->after('restaurant_type');
            }
            if (!Schema::hasColumn('restaurants', 'description')) {
                $table->text('description')->nullable()->after('cuisine_type');
            }
            if (!Schema::hasColumn('restaurants', 'onboarding_completed_at')) {
                $table->timestamp('onboarding_completed_at')->nullable()->after('trial_ends_at');
            }
            if (!Schema::hasColumn('restaurants', 'deleted_at')) {
                $table->softDeletes();
            }
        });

        // 2. Soft deletes on menu & tables
        Schema::table('menu_categories', function (Blueprint $table) {
            if (!Schema::hasColumn('menu_categories', 'deleted_at')) {
                $table->softDeletes();
            }
        });

        Schema::table('menu_items', function (Blueprint $table) {
            if (!Schema::hasColumn('menu_items', 'allergen_info')) {
                $table->string('allergen_info', 255)->nullable()->after('spice_level');
            }
            if (!Schema::hasColumn('menu_items', 'deleted_at')) {
                $table->softDeletes();
            }
        });

        Schema::table('restaurant_tables', function (Blueprint $table) {
            if (!Schema::hasColumn('restaurant_tables', 'deleted_at')) {
                $table->softDeletes();
            }
        });

        // 3. Plan entitlements & configuration columns
        Schema::table('plans', function (Blueprint $table) {
            if (!Schema::hasColumn('plans', 'max_outlets')) {
                $table->integer('max_outlets')->default(1)->after('gst_rate');
            }
            if (!Schema::hasColumn('plans', 'max_tables')) {
                $table->integer('max_tables')->nullable()->after('max_outlets');
            }
            if (!Schema::hasColumn('plans', 'max_staff')) {
                $table->integer('max_staff')->default(3)->after('max_tables');
            }
            if (!Schema::hasColumn('plans', 'is_recommended')) {
                $table->boolean('is_recommended')->default(false)->after('is_active');
            }
            if (!Schema::hasColumn('plans', 'sort_order')) {
                $table->integer('sort_order')->default(0)->after('is_recommended');
            }
        });

        // 4. Separate recurring vs setup revenue on subscription_payments
        Schema::table('subscription_payments', function (Blueprint $table) {
            if (!Schema::hasColumn('subscription_payments', 'plan_id')) {
                $table->foreignId('plan_id')->nullable()->after('restaurant_id')->constrained('plans')->nullOnDelete();
            }
            if (!Schema::hasColumn('subscription_payments', 'is_first_year')) {
                $table->boolean('is_first_year')->default(true)->after('plan_id');
            }
            if (!Schema::hasColumn('subscription_payments', 'setup_amount')) {
                $table->decimal('setup_amount', 10, 2)->default(0.00)->after('amount');
            }
            if (!Schema::hasColumn('subscription_payments', 'recurring_amount')) {
                $table->decimal('recurring_amount', 10, 2)->default(0.00)->after('setup_amount');
            }
        });

        // 5. Composite indexes for dashboard & reporting queries
        Schema::table('orders', function (Blueprint $table) {
            $table->index(['restaurant_id', 'created_at'], 'orders_restaurant_created_idx');
        });

        Schema::table('restaurant_payments', function (Blueprint $table) {
            $table->index(['restaurant_id', 'created_at'], 'payments_restaurant_created_idx');
        });

        // 6. Enforce single active session per table at DB level via virtual generated column
        if (!Schema::hasColumn('table_sessions', 'active_lock_table_id')) {
            Schema::table('table_sessions', function (Blueprint $table) {
                $table->unsignedBigInteger('active_lock_table_id')
                    ->nullable()
                    ->virtualAs("IF(status = 'active', table_id, NULL)")
                    ->after('status');
                $table->unique('active_lock_table_id', 'uq_active_table_session');
            });
        }

        // 7. Email verification codes table for onboarding Step 2
        if (!Schema::hasTable('email_verifications')) {
            Schema::create('email_verifications', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('code', 10);
                $table->timestamp('expires_at');
                $table->timestamp('verified_at')->nullable();
                $table->timestamps();

                $table->index(['user_id', 'code']);
            });
        }

        // 8. Platform settings key-value table (for Super Admin configurable UPI/trial/tax defaults)
        if (!Schema::hasTable('platform_settings')) {
            Schema::create('platform_settings', function (Blueprint $table) {
                $table->id();
                $table->string('key', 100)->unique();
                $table->text('value')->nullable();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('platform_settings');
        Schema::dropIfExists('email_verifications');

        if (Schema::hasColumn('table_sessions', 'active_lock_table_id')) {
            Schema::table('table_sessions', function (Blueprint $table) {
                $table->dropUnique('uq_active_table_session');
                $table->dropColumn('active_lock_table_id');
            });
        }

        Schema::table('restaurant_payments', function (Blueprint $table) {
            $table->dropIndex('payments_restaurant_created_idx');
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->dropIndex('orders_restaurant_created_idx');
        });

        Schema::table('subscription_payments', function (Blueprint $table) {
            $table->dropConstrainedForeignId('plan_id');
            $table->dropColumn(['is_first_year', 'setup_amount', 'recurring_amount']);
        });

        Schema::table('plans', function (Blueprint $table) {
            $table->dropColumn(['max_outlets', 'max_tables', 'max_staff', 'is_recommended', 'sort_order']);
        });

        Schema::table('restaurant_tables', function (Blueprint $table) {
            $table->dropSoftDeletes();
        });

        Schema::table('menu_items', function (Blueprint $table) {
            $table->dropColumn('allergen_info');
            $table->dropSoftDeletes();
        });

        Schema::table('menu_categories', function (Blueprint $table) {
            $table->dropSoftDeletes();
        });

        Schema::table('restaurants', function (Blueprint $table) {
            $table->dropColumn(['restaurant_type', 'cuisine_type', 'description', 'onboarding_completed_at']);
            $table->dropSoftDeletes();
        });
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('subscription_payments')) {
            Schema::table('subscription_payments', function (Blueprint $table) {
                if (!Schema::hasColumn('subscription_payments', 'order_reference')) {
                    $table->string('order_reference', 60)->nullable()->unique()->after('restaurant_id');
                }
                if (!Schema::hasColumn('subscription_payments', 'coupon_code')) {
                    $table->string('coupon_code', 40)->nullable()->after('is_first_year');
                }
                if (!Schema::hasColumn('subscription_payments', 'discount_amount')) {
                    $table->decimal('discount_amount', 10, 2)->default(0)->after('coupon_code');
                }
                if (!Schema::hasColumn('subscription_payments', 'merchant_upi_id')) {
                    $table->string('merchant_upi_id', 120)->nullable()->after('payment_method');
                }
                if (!Schema::hasColumn('subscription_payments', 'merchant_name')) {
                    $table->string('merchant_name', 150)->nullable()->after('merchant_upi_id');
                }
                if (!Schema::hasColumn('subscription_payments', 'upi_uri')) {
                    $table->text('upi_uri')->nullable()->after('merchant_name');
                }
                if (!Schema::hasColumn('subscription_payments', 'expires_at')) {
                    $table->timestamp('expires_at')->nullable()->after('upi_uri');
                }
                if (!Schema::hasColumn('subscription_payments', 'paid_at_claimed')) {
                    $table->timestamp('paid_at_claimed')->nullable()->after('transaction_reference');
                }
                if (!Schema::hasColumn('subscription_payments', 'screenshot_path')) {
                    $table->string('screenshot_path', 255)->nullable()->after('paid_at_claimed');
                }
                if (!Schema::hasColumn('subscription_payments', 'verified_amount')) {
                    $table->decimal('verified_amount', 10, 2)->nullable()->after('verified_at');
                }
                if (!Schema::hasColumn('subscription_payments', 'verified_reference')) {
                    $table->string('verified_reference', 100)->nullable()->after('verified_amount');
                }
                if (!Schema::hasColumn('subscription_payments', 'reconciliation_status')) {
                    $table->string('reconciliation_status', 40)->default('none')->after('verified_reference');
                }
                if (!Schema::hasColumn('subscription_payments', 'verification_notes')) {
                    $table->text('verification_notes')->nullable()->after('reconciliation_status');
                }
            });

            DB::statement("ALTER TABLE subscription_payments MODIFY COLUMN status VARCHAR(40) NOT NULL DEFAULT 'pending_verification'");
        }

        if (Schema::hasTable('subscription_coupons')) {
            Schema::table('subscription_coupons', function (Blueprint $table) {
                if (!Schema::hasColumn('subscription_coupons', 'campaign_name')) {
                    $table->string('campaign_name', 150)->nullable()->after('code');
                }
                if (!Schema::hasColumn('subscription_coupons', 'applicable_plans')) {
                    $table->json('applicable_plans')->nullable()->after('max_discount_amount');
                }
                if (!Schema::hasColumn('subscription_coupons', 'discount_scope')) {
                    $table->string('discount_scope', 32)->default('annual_only')->after('applicable_plans');
                }
                if (!Schema::hasColumn('subscription_coupons', 'valid_from')) {
                    $table->timestamp('valid_from')->nullable()->after('used_count');
                }
                if (!Schema::hasColumn('subscription_coupons', 'max_redemptions_per_restaurant')) {
                    $table->integer('max_redemptions_per_restaurant')->nullable()->after('usage_limit');
                }
                if (!Schema::hasColumn('subscription_coupons', 'min_subtotal')) {
                    $table->decimal('min_subtotal', 10, 2)->nullable()->after('max_redemptions_per_restaurant');
                }
                if (!Schema::hasColumn('subscription_coupons', 'first_year_eligible')) {
                    $table->boolean('first_year_eligible')->default(true)->after('min_subtotal');
                }
                if (!Schema::hasColumn('subscription_coupons', 'renewal_eligible')) {
                    $table->boolean('renewal_eligible')->default(true)->after('first_year_eligible');
                }
                if (!Schema::hasColumn('subscription_coupons', 'trial_to_paid_eligible')) {
                    $table->boolean('trial_to_paid_eligible')->default(true)->after('renewal_eligible');
                }
                if (!Schema::hasColumn('subscription_coupons', 'eligible_restaurant_ids')) {
                    $table->json('eligible_restaurant_ids')->nullable()->after('trial_to_paid_eligible');
                }
                if (!Schema::hasColumn('subscription_coupons', 'is_archived')) {
                    $table->boolean('is_archived')->default(false)->after('is_active');
                }
            });
        }

        if (!Schema::hasTable('subscription_coupon_redemptions')) {
            Schema::create('subscription_coupon_redemptions', function (Blueprint $table) {
                $table->id();
                $table->foreignId('coupon_id')->constrained('subscription_coupons')->cascadeOnDelete();
                $table->foreignId('restaurant_id')->constrained('restaurants')->cascadeOnDelete();
                $table->foreignId('subscription_payment_id')->nullable()->constrained('subscription_payments')->nullOnDelete();
                $table->decimal('discount_amount', 10, 2)->default(0);
                $table->string('status', 24)->default('redeemed');
                $table->timestamps();
                $table->index(['coupon_id', 'restaurant_id']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('subscription_coupon_redemptions');
    }
};

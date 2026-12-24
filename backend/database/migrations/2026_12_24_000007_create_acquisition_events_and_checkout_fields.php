<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('acquisition_events')) {
            Schema::create('acquisition_events', function (Blueprint $table) {
                $table->id();
                $table->string('event_type', 64)->index();
                $table->foreignId('restaurant_id')->nullable()->constrained('restaurants')->nullOnDelete();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('plan_code', 50)->nullable();
                $table->json('metadata')->nullable();
                $table->timestamps();

                $table->index(['event_type', 'created_at']);
            });
        }

        Schema::table('subscription_payments', function (Blueprint $table) {
            if (!Schema::hasColumn('subscription_payments', 'billing_address')) {
                $table->text('billing_address')->nullable()->after('notes');
            }
            if (!Schema::hasColumn('subscription_payments', 'gstin')) {
                $table->string('gstin', 32)->nullable()->after('billing_address');
            }
        });
    }

    public function down(): void
    {
        Schema::table('subscription_payments', function (Blueprint $table) {
            $cols = [];
            if (Schema::hasColumn('subscription_payments', 'billing_address')) {
                $cols[] = 'billing_address';
            }
            if (Schema::hasColumn('subscription_payments', 'gstin')) {
                $cols[] = 'gstin';
            }
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
        Schema::dropIfExists('acquisition_events');
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('users') && !Schema::hasColumn('users', 'admin_role')) {
            Schema::table('users', function (Blueprint $table) {
                $table->string('admin_role', 40)->nullable()->after('is_platform_admin');
            });
        }

        if (Schema::hasTable('restaurants')) {
            Schema::table('restaurants', function (Blueprint $table) {
                if (!Schema::hasColumn('restaurants', 'admin_notes')) {
                    $table->text('admin_notes')->nullable()->after('status');
                }
                if (!Schema::hasColumn('restaurants', 'complimentary_until')) {
                    $table->timestamp('complimentary_until')->nullable()->after('trial_ends_at');
                }
            });
        }

        if (Schema::hasTable('lead_enquiries')) {
            Schema::table('lead_enquiries', function (Blueprint $table) {
                if (!Schema::hasColumn('lead_enquiries', 'source')) {
                    $table->string('source', 60)->default('website')->after('type');
                }
                if (!Schema::hasColumn('lead_enquiries', 'assigned_to')) {
                    $table->foreignId('assigned_to')->nullable()->after('status')->constrained('users')->nullOnDelete();
                }
                if (!Schema::hasColumn('lead_enquiries', 'follow_up_at')) {
                    $table->timestamp('follow_up_at')->nullable()->after('assigned_to');
                }
                if (!Schema::hasColumn('lead_enquiries', 'quoted_plan_code')) {
                    $table->string('quoted_plan_code', 40)->nullable()->after('follow_up_at');
                }
                if (!Schema::hasColumn('lead_enquiries', 'assigned_coupon_code')) {
                    $table->string('assigned_coupon_code', 40)->nullable()->after('quoted_plan_code');
                }
                if (!Schema::hasColumn('lead_enquiries', 'quotation_amount')) {
                    $table->decimal('quotation_amount', 10, 2)->nullable()->after('assigned_coupon_code');
                }
            });
            DB::statement("ALTER TABLE lead_enquiries MODIFY COLUMN status VARCHAR(40) NOT NULL DEFAULT 'new'");
        }

        if (!Schema::hasTable('platform_announcements')) {
            Schema::create('platform_announcements', function (Blueprint $table) {
                $table->id();
                $table->string('title', 191);
                $table->text('body');
                $table->string('type', 40)->default('announcement');
                $table->string('priority', 24)->default('normal');
                $table->string('target_audience', 32)->default('all'); // all, trial, paid, plan, selected
                $table->string('target_plan_code', 40)->nullable();
                $table->json('target_restaurant_ids')->nullable();
                $table->string('status', 24)->default('draft'); // draft, scheduled, published, archived
                $table->timestamp('publish_at')->nullable();
                $table->timestamp('expires_at')->nullable();
                $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
                $table->index(['status', 'target_audience']);
            });
        }

        if (!Schema::hasTable('announcement_reads')) {
            Schema::create('announcement_reads', function (Blueprint $table) {
                $table->id();
                $table->foreignId('announcement_id')->constrained('platform_announcements')->cascadeOnDelete();
                $table->foreignId('restaurant_id')->constrained('restaurants')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->timestamp('read_at');
                $table->unique(['announcement_id', 'user_id']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('announcement_reads');
        Schema::dropIfExists('platform_announcements');
    }
};

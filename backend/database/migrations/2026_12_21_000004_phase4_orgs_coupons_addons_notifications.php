<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('organizations', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->foreignId('owner_id')->constrained('users')->cascadeOnDelete();
            $table->string('billing_email')->nullable();
            $table->string('gstin', 32)->nullable();
            $table->timestamps();
        });

        Schema::table('restaurants', function (Blueprint $table) {
            if (!Schema::hasColumn('restaurants', 'organization_id')) {
                $table->foreignId('organization_id')->nullable()->after('id')->constrained('organizations')->nullOnDelete();
            }
        });

        // Safely backfill existing restaurants into organizations without altering restaurant IDs
        $restaurants = DB::table('restaurants')->whereNull('organization_id')->get();
        foreach ($restaurants as $r) {
            $baseSlug = Str::slug($r->name ?: 'org') . '-' . $r->id;
            $orgId = DB::table('organizations')->insertGetId([
                'name' => $r->name,
                'slug' => $baseSlug,
                'owner_id' => $r->owner_id,
                'billing_email' => $r->email,
                'gstin' => $r->gstin ?? null,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            DB::table('restaurants')->where('id', $r->id)->update(['organization_id' => $orgId]);
        }

        Schema::create('subscription_coupons', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('description', 200)->nullable();
            $table->enum('discount_type', ['percentage', 'flat'])->default('percentage');
            $table->decimal('discount_value', 10, 2);
            $table->decimal('max_discount_amount', 10, 2)->nullable();
            $table->integer('usage_limit')->nullable();
            $table->integer('used_count')->default(0);
            $table->timestamp('valid_until')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('subscription_addons', function (Blueprint $table) {
            $table->id();
            $table->string('code', 64)->unique();
            $table->string('name', 150);
            $table->string('description', 255)->nullable();
            $table->decimal('price', 10, 2);
            $table->boolean('is_one_time')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // Seed configurable optional paid services
        DB::table('subscription_addons')->insert([
            ['code' => 'extra_outlet', 'name' => 'Additional Outlet', 'description' => 'Add 1 extra restaurant outlet under your organization', 'price' => 3999.00, 'is_one_time' => false, 'is_active' => true, 'created_at' => now(), 'updated_at' => now()],
            ['code' => 'extra_10_tables', 'name' => 'Additional 10 Tables', 'description' => 'Increase active table capacity by 10 tables', 'price' => 499.00, 'is_one_time' => false, 'is_active' => true, 'created_at' => now(), 'updated_at' => now()],
            ['code' => 'extra_5_staff', 'name' => 'Additional 5 Staff Accounts', 'description' => 'Add 5 more staff seats', 'price' => 499.00, 'is_one_time' => false, 'is_active' => true, 'created_at' => now(), 'updated_at' => now()],
            ['code' => 'custom_qr_design', 'name' => 'Custom QR Standee Design', 'description' => 'One-time bespoke QR card & tent design service', 'price' => 499.00, 'is_one_time' => true, 'is_active' => true, 'created_at' => now(), 'updated_at' => now()],
            ['code' => 'training_session', 'name' => 'Additional Training Session', 'description' => 'Dedicated online onboarding & staff training session', 'price' => 499.00, 'is_one_time' => true, 'is_active' => true, 'created_at' => now(), 'updated_at' => now()],
        ]);

        Schema::create('app_notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('restaurant_id')->nullable()->constrained('restaurants')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->cascadeOnDelete();
            $table->string('type', 64);
            $table->string('title', 191);
            $table->text('message');
            $table->timestamp('read_at')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['restaurant_id', 'read_at']);
            $table->index(['user_id', 'read_at']);
        });

        Schema::create('lead_enquiries', function (Blueprint $table) {
            $table->id();
            $table->enum('type', ['contact', 'demo'])->default('contact');
            $table->string('name', 150);
            $table->string('email', 150);
            $table->string('phone', 32)->nullable();
            $table->string('restaurant_name', 191)->nullable();
            $table->string('city', 100)->nullable();
            $table->text('message');
            $table->enum('status', ['new', 'contacted', 'qualified', 'closed'])->default('new');
            $table->text('admin_notes')->nullable();
            $table->timestamps();

            $table->index(['status', 'type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lead_enquiries');
        Schema::dropIfExists('app_notifications');
        Schema::dropIfExists('subscription_addons');
        Schema::dropIfExists('subscription_coupons');
        Schema::table('restaurants', function (Blueprint $table) {
            $table->dropConstrainedForeignId('organization_id');
        });
        Schema::dropIfExists('organizations');
    }
};

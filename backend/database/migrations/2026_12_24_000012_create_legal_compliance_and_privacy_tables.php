<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('legal_policies')) {
            Schema::create('legal_policies', function (Blueprint $table) {
                $table->id();
                $table->string('slug', 80);
                $table->string('title', 191);
                $table->string('version', 32)->default('1.0-draft');
                $table->string('status', 24)->default('draft'); // draft, published, archived
                $table->date('effective_date')->nullable();
                $table->timestamp('published_at')->nullable();
                $table->string('content_hash', 64);
                $table->text('summary')->nullable();
                $table->json('sections');
                $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->foreignId('published_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();

                $table->unique(['slug', 'version']);
                $table->index(['slug', 'status']);
            });
        }

        if (!Schema::hasTable('legal_acceptances')) {
            Schema::create('legal_acceptances', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->foreignId('restaurant_id')->nullable()->constrained('restaurants')->nullOnDelete();
                $table->string('policy_slug', 80);
                $table->string('policy_version', 32);
                $table->string('content_hash', 64);
                $table->string('acceptance_method', 40)->default('registration');
                $table->string('ip_address', 64)->nullable();
                $table->string('user_agent', 500)->nullable();
                $table->timestamp('accepted_at');
                $table->index(['restaurant_id', 'policy_slug']);
                $table->index(['user_id', 'policy_slug']);
            });
        }

        if (!Schema::hasTable('privacy_requests')) {
            Schema::create('privacy_requests', function (Blueprint $table) {
                $table->id();
                $table->foreignId('restaurant_id')->nullable()->constrained('restaurants')->nullOnDelete();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('request_type', 40); // data_export, account_deletion, data_correction, grievance, refund_review
                $table->string('requester_name', 191);
                $table->string('requester_email', 191);
                $table->string('status', 32)->default('submitted');
                $table->text('details')->nullable();
                $table->text('admin_notes')->nullable();
                $table->foreignId('handled_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamp('resolved_at')->nullable();
                $table->timestamps();
                $table->index(['status', 'request_type']);
            });
        }

        if (!Schema::hasTable('email_logs')) {
            Schema::create('email_logs', function (Blueprint $table) {
                $table->id();
                $table->string('recipient_email', 191);
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->foreignId('restaurant_id')->nullable()->constrained('restaurants')->nullOnDelete();
                $table->string('mailable_type', 80);
                $table->string('subject', 255);
                $table->string('idempotency_key', 120)->nullable()->unique();
                $table->string('status', 24)->default('queued'); // queued, sent, failed, skipped_unconfigured
                $table->text('error_message')->nullable();
                $table->unsignedInteger('attempts')->default(0);
                $table->timestamp('sent_at')->nullable();
                $table->timestamps();
            });
        }

        if (Schema::hasTable('support_tickets')) {
            Schema::table('support_tickets', function (Blueprint $table) {
                if (!Schema::hasColumn('support_tickets', 'category')) {
                    $table->string('category', 60)->default('general')->after('priority');
                }
                if (!Schema::hasColumn('support_tickets', 'internal_notes')) {
                    $table->text('internal_notes')->nullable()->after('status');
                }
            });
            DB::statement("ALTER TABLE support_tickets MODIFY COLUMN status VARCHAR(32) NOT NULL DEFAULT 'open'");
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('email_logs');
        Schema::dropIfExists('privacy_requests');
        Schema::dropIfExists('legal_acceptances');
        Schema::dropIfExists('legal_policies');
    }
};

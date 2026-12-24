<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('lead_enquiries', function (Blueprint $table) {
            $table->string('email', 150)->nullable()->change();
            $table->text('message')->nullable()->change();
            if (!Schema::hasColumn('lead_enquiries', 'table_count')) {
                $table->integer('table_count')->nullable()->after('city');
            }
        });

        DB::statement("ALTER TABLE lead_enquiries MODIFY COLUMN status ENUM('new', 'contacted', 'demo_scheduled', 'follow_up', 'converted', 'closed') NOT NULL DEFAULT 'new'");
    }

    public function down(): void
    {
        DB::statement("ALTER TABLE lead_enquiries MODIFY COLUMN status ENUM('new', 'contacted', 'qualified', 'closed') NOT NULL DEFAULT 'new'");
        Schema::table('lead_enquiries', function (Blueprint $table) {
            if (Schema::hasColumn('lead_enquiries', 'table_count')) {
                $table->dropColumn('table_count');
            }
        });
    }
};

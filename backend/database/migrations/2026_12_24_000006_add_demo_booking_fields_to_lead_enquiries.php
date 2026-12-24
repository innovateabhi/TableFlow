<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('lead_enquiries', function (Blueprint $table) {
            if (!Schema::hasColumn('lead_enquiries', 'restaurant_type')) {
                $table->string('restaurant_type', 80)->nullable()->after('restaurant_name');
            }
            if (!Schema::hasColumn('lead_enquiries', 'preferred_contact_time')) {
                $table->string('preferred_contact_time', 80)->nullable()->after('table_count');
            }
        });
    }

    public function down(): void
    {
        Schema::table('lead_enquiries', function (Blueprint $table) {
            $cols = [];
            if (Schema::hasColumn('lead_enquiries', 'restaurant_type')) {
                $cols[] = 'restaurant_type';
            }
            if (Schema::hasColumn('lead_enquiries', 'preferred_contact_time')) {
                $cols[] = 'preferred_contact_time';
            }
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};

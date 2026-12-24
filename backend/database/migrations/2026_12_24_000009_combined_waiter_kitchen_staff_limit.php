<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('plans', function (Blueprint $table) {
            if (!Schema::hasColumn('plans', 'max_waiter_kitchen')) {
                $table->integer('max_waiter_kitchen')->nullable()->after('max_staff');
            }
        });

        DB::table('plans')->where('code', 'starter')->update([
            'max_outlets' => 1,
            'max_tables' => 10,
            'max_staff' => null,
            'max_waiter_kitchen' => 10,
            'max_cashiers' => 2,
            'max_managers' => 1,
            'max_waiters' => null,
            'max_kitchen' => null,
            'features' => json_encode([
                '1 restaurant outlet',
                'Up to 10 active tables',
                'Up to 10 waiter & kitchen staff accounts combined',
                'Up to 2 cashier & 1 manager accounts',
                '1 owner account included',
                'Unlimited customer food orders',
                'Digital QR menu, KDS & Waiter portal',
                'Basic billing, PDF receipts & sales reports',
            ]),
        ]);

        DB::table('plans')->where('code', 'professional')->update([
            'max_outlets' => 1,
            'max_tables' => 30,
            'max_staff' => null,
            'max_waiter_kitchen' => 40,
            'max_cashiers' => 5,
            'max_managers' => 3,
            'max_waiters' => null,
            'max_kitchen' => null,
            'features' => json_encode([
                '1 restaurant outlet',
                'Up to 30 active tables',
                'Up to 40 waiter & kitchen staff accounts combined',
                'Up to 5 cashier & 3 manager accounts',
                '1 owner account included',
                'Advanced cashier POS & split billing',
                'Inventory, recipes & supplier management',
                'Discounts, offers & advanced analytics',
            ]),
        ]);

        DB::table('plans')->where('code', 'business')->update([
            'max_outlets' => 3,
            'max_tables' => null,
            'max_staff' => null,
            'max_waiter_kitchen' => null,
            'max_cashiers' => null,
            'max_managers' => null,
            'max_waiters' => null,
            'max_kitchen' => null,
            'features' => json_encode([
                'Up to 3 restaurant outlets',
                'Unlimited active tables',
                'Unlimited waiter & kitchen staff accounts',
                'Unlimited cashier & manager accounts',
                '1 owner account included',
                'Multi-outlet management & switching',
                'Centralised reporting & outlet permissions',
                'Custom branding & priority technical support',
            ]),
        ]);
    }

    public function down(): void
    {
        Schema::table('plans', function (Blueprint $table) {
            if (Schema::hasColumn('plans', 'max_waiter_kitchen')) {
                $table->dropColumn('max_waiter_kitchen');
            }
        });
    }
};

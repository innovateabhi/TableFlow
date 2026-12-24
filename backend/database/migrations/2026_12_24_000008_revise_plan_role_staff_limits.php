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
            $table->integer('max_staff')->nullable()->change();
            if (!Schema::hasColumn('plans', 'max_managers')) {
                $table->integer('max_managers')->nullable()->after('max_staff');
            }
            if (!Schema::hasColumn('plans', 'max_cashiers')) {
                $table->integer('max_cashiers')->nullable()->after('max_managers');
            }
            if (!Schema::hasColumn('plans', 'max_waiters')) {
                $table->integer('max_waiters')->nullable()->after('max_cashiers');
            }
            if (!Schema::hasColumn('plans', 'max_kitchen')) {
                $table->integer('max_kitchen')->nullable()->after('max_waiters');
            }
        });

        // Apply revised role-based staff entitlements to existing plans
        DB::table('plans')->where('code', 'starter')->update([
            'max_outlets' => 1,
            'max_tables' => 10,
            'max_staff' => null,
            'max_managers' => 1,
            'max_cashiers' => 2,
            'max_waiters' => null,
            'max_kitchen' => null,
            'features' => json_encode([
                '1 restaurant outlet',
                'Up to 10 active tables',
                'Unlimited waiter & kitchen staff accounts',
                'Up to 2 cashier & 1 manager accounts',
                'Unlimited customer food orders',
                'Digital QR menu & table ordering',
                'Kitchen Display (KDS) & Waiter portal',
                'Basic billing, PDF receipts & sales reports',
            ]),
        ]);

        DB::table('plans')->where('code', 'professional')->update([
            'max_outlets' => 1,
            'max_tables' => 30,
            'max_staff' => null,
            'max_managers' => 3,
            'max_cashiers' => 5,
            'max_waiters' => null,
            'max_kitchen' => null,
            'features' => json_encode([
                '1 restaurant outlet',
                'Up to 30 active tables',
                'Unlimited waiter & kitchen staff accounts',
                'Up to 5 cashier & 3 manager accounts',
                'Everything in Starter',
                'Advanced cashier POS & split billing',
                'Inventory, recipes & supplier management',
                'Discounts, offers & advanced analytics',
            ]),
        ]);

        DB::table('plans')->where('code', 'business')->update([
            'max_outlets' => 3,
            'max_tables' => null,
            'max_staff' => null,
            'max_managers' => null,
            'max_cashiers' => null,
            'max_waiters' => null,
            'max_kitchen' => null,
            'features' => json_encode([
                'Up to 3 restaurant outlets',
                'Unlimited active tables',
                'Unlimited waiter, kitchen, cashier & manager accounts',
                'Everything in Professional',
                'Multi-outlet management & switching',
                'Centralised reporting & outlet permissions',
                'Custom restaurant branding',
                'Priority technical support',
            ]),
        ]);
    }

    public function down(): void
    {
        Schema::table('plans', function (Blueprint $table) {
            $cols = array_filter(
                ['max_managers', 'max_cashiers', 'max_waiters', 'max_kitchen'],
                fn ($c) => Schema::hasColumn('plans', $c)
            );
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};

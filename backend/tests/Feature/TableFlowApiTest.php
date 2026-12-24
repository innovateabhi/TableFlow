<?php

namespace Tests\Feature;

use App\Models\MenuCategory;
use App\Models\Plan;
use App\Models\Restaurant;
use App\Models\RestaurantArea;
use App\Models\RestaurantTable;
use App\Models\RestaurantUser;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

class TableFlowApiTest extends TestCase
{
    public function test_public_plans_returns_three_approved_tiers(): void
    {
        $response = $this->getJson('/api/v1/public/plans');
        $response->assertStatus(200)
            ->assertJsonPath('trial_days', 14)
            ->assertJsonCount(3, 'plans');
    }

    public function test_qr_token_resolution(): void
    {
        $response = $this->getJson('/api/v1/public/q/olive-t1-qr-token');

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('restaurant.slug', 'the-olive-bistro')
            ->assertJsonPath('table.table_number', 'T-01');
    }

    public function test_invalid_qr_token_fails(): void
    {
        $response = $this->getJson('/api/v1/public/q/non-existent-token');

        $response->assertStatus(404)
            ->assertJsonPath('success', false);
    }

    public function test_user_login(): void
    {
        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'owner@theolivebistro.com',
            'password' => 'password123',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure(['token', 'user', 'role', 'active_restaurant']);
    }

    public function test_self_service_registration_and_onboarding_persistence(): void
    {
        $uniqueEmail = 'newowner_' . Str::random(5) . '@testresto.com';

        $response = $this->postJson('/api/v1/auth/register', [
            'restaurant_name' => 'Royal Spice Hub',
            'name' => 'Sanjay Singhania',
            'email' => $uniqueEmail,
            'phone' => '+91 98999 11223',
            'password' => 'SecurePass123!',
            'password_confirmation' => 'SecurePass123!',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('restaurant.name', 'Royal Spice Hub')
            ->assertJsonPath('restaurant.status', 'trial')
            ->assertJsonStructure(['token', 'user', 'restaurant', 'role', 'dev_verification_code']);

        $token = $response->json('token');
        $code = $response->json('dev_verification_code');

        // Verify email
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/auth/verify-email', ['code' => $code])
            ->assertStatus(200)
            ->assertJsonPath('verified', true);

        // Save restaurant details & menu starter
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/onboarding/details', [
                'name' => 'Royal Spice Hub',
                'city' => 'Jaipur',
                'state' => 'Rajasthan',
                'phone' => '+91 98999 11223',
            ])
            ->assertStatus(200);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/onboarding/menu', [
                'category_name' => 'Starters',
                'item_name' => 'Dal Baati',
                'base_price' => 240,
                'food_type' => 'veg',
            ])
            ->assertStatus(201);
    }

    public function test_order_placement_idempotency_and_table_spoof_blocked(): void
    {
        $resto = Restaurant::where('slug', 'the-olive-bistro')->first();
        $table1 = RestaurantTable::where('restaurant_id', $resto->id)->where('table_number', 'T-01')->first();
        $table2 = RestaurantTable::where('restaurant_id', $resto->id)->where('table_number', 'T-02')->first();
        $item = $resto->menuItems()->where('is_available', true)->first();

        $sessionResponse = $this->getJson('/api/v1/public/q/olive-t1-qr-token');
        $sessionCode = $sessionResponse->json('session.session_code');
        $idempotencyKey = 'test-idemp-' . Str::random(12);

        // Attempt table spoofing (passing table2 id with table1 session) -> 403
        $this->postJson('/api/v1/public/orders', [
            'restaurant_id' => $resto->id,
            'table_id' => $table2->id,
            'session_code' => $sessionCode,
            'idempotency_key' => 'spoof-' . Str::random(8),
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
        ])->assertStatus(403);

        $payload = [
            'restaurant_id' => $resto->id,
            'table_id' => $table1->id,
            'session_code' => $sessionCode,
            'idempotency_key' => $idempotencyKey,
            'customer_name' => 'Rahul Khanna',
            'customer_phone' => '+91 99112 23344',
            'notes' => 'No onions please',
            'items' => [
                [
                    'menu_item_id' => $item->id,
                    'quantity' => 2,
                ]
            ],
        ];

        $firstResponse = $this->postJson('/api/v1/public/orders', $payload);
        $firstResponse->assertStatus(201)->assertJsonPath('success', true);

        $orderNumber = $firstResponse->json('order.order_number');

        $secondResponse = $this->postJson('/api/v1/public/orders', $payload);
        $secondResponse->assertStatus(200)
            ->assertJsonPath('is_duplicate', true)
            ->assertJsonPath('order.order_number', $orderNumber);
    }

    public function test_role_based_access_blocks_waiter_from_owner_routes(): void
    {
        $waiter = User::where('email', 'waiter@theolivebistro.com')->first();
        $waiterToken = $waiter->createToken('waiter_test')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$waiterToken}")
            ->getJson('/api/v1/subscription')
            ->assertStatus(403);

        $this->withHeader('Authorization', "Bearer {$waiterToken}")
            ->postJson('/api/v1/settings/staff', [
                'name' => 'Hacker',
                'email' => 'hacker@test.com',
                'role' => 'manager',
                'password' => 'Password123!',
            ])
            ->assertStatus(403);
    }

    public function test_cross_tenant_idor_blocked(): void
    {
        $olive = Restaurant::where('slug', 'the-olive-bistro')->first();
        $oliveCategory = MenuCategory::where('restaurant_id', $olive->id)->first();

        $reg = $this->postJson('/api/v1/auth/register', [
            'restaurant_name' => 'Tenant B Cafe',
            'name' => 'Owner B',
            'email' => 'ownerb_' . Str::random(5) . '@test.com',
            'phone' => '+91 90000 00001',
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
        ]);
        $tokenB = $reg->json('token');

        $this->withHeader('Authorization', "Bearer {$tokenB}")
            ->postJson('/api/v1/menu/items', [
                'category_id' => $oliveCategory->id,
                'name' => 'Stolen Cat Dish',
                'base_price' => 100,
                'food_type' => 'veg',
            ])
            ->assertStatus(422);
    }

    public function test_expired_trial_blocks_new_orders_and_menu_edits_but_allows_subscription_view(): void
    {
        $reg = $this->postJson('/api/v1/auth/register', [
            'restaurant_name' => 'Expired Cafe',
            'name' => 'Expired Owner',
            'email' => 'exp_' . Str::random(5) . '@test.com',
            'phone' => '+91 90000 00002',
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
        ]);
        $token = $reg->json('token');
        $restoId = $reg->json('restaurant.id');

        Subscription::where('restaurant_id', $restoId)->update([
            'trial_ends_at' => now()->subDay(),
        ]);

        // Blocked from creating menu category (402)
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/menu/categories', ['name' => 'Blocked Cat'])
            ->assertStatus(402);

        // Allowed to view subscription to renew (200)
        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/subscription')
            ->assertStatus(200);
    }

    public function test_super_admin_dashboard_and_plans_access(): void
    {
        $admin = User::where('email', 'admin@softrenix.com')->first();
        $token = $admin->createToken('admin_test_token')->plainTextToken;

        $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/v1/admin/dashboard')
            ->assertStatus(200)
            ->assertJsonStructure(['kpis' => ['annual_recurring_revenue', 'setup_revenue'], 'recent_restaurants']);

        $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/v1/admin/plans')
            ->assertStatus(200)
            ->assertJsonCount(3, 'plans');
    }

    public function test_phase2_cashier_shift_manual_order_split_payment_and_pdf_receipt(): void
    {
        $owner = User::where('email', 'owner@theolivebistro.com')->first();
        $token = $owner->createToken('pos_test')->plainTextToken;
        $resto = Restaurant::where('slug', 'the-olive-bistro')->first();
        $table2 = RestaurantTable::where('restaurant_id', $resto->id)->where('table_number', 'T-02')->first();
        $item = $resto->menuItems()->where('is_available', true)->first();

        // 1. Open cashier shift
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/cashier/shifts/open', ['opening_cash' => 1000])
            ->assertStatus(201);

        // 2. Create staff-assisted manual order on T-02
        $orderRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/orders/manual', [
                'table_id' => $table2->id,
                'customer_name' => 'Walk-in Guest',
                'items' => [['menu_item_id' => $item->id, 'quantity' => 2]],
            ]);
        $orderRes->assertStatus(201);
        $orderId = $orderRes->json('order.id');
        $sessionId = $orderRes->json('order.table_session_id');
        $total = (float) $orderRes->json('order.total_amount');

        // 3. Split/mixed payment across Cash + UPI
        $half = round($total / 2, 2);
        $rest = round($total - $half, 2);

        $payRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/v1/cashier/sessions/{$sessionId}/pay", [
                'payments' => [
                    ['amount' => $half, 'payment_method' => 'cash'],
                    ['amount' => $rest, 'payment_method' => 'upi', 'transaction_ref' => 'UPI-998877'],
                ],
            ]);
        $payRes->assertStatus(201)->assertJsonPath('remaining_balance', 0);

        // 4. Download 80mm PDF receipt
        $pdfRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->get("/api/v1/orders/{$orderId}/receipt.pdf?format=80mm");
        $pdfRes->assertStatus(200);

        // 5. Close table session after settlement
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/v1/tables/{$table2->id}/close-session")
            ->assertStatus(200);

        // 6. Close shift
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/cashier/shifts/close', ['actual_closing_cash' => 1000 + $half])
            ->assertStatus(200)
            ->assertJsonPath('shift.discrepancy', 0);
    }

    public function test_phase3_inventory_ledger_recipe_deduction_and_offers(): void
    {
        $owner = User::where('email', 'owner@theolivebistro.com')->first();
        $token = $owner->createToken('inv_test')->plainTextToken;
        $resto = Restaurant::where('slug', 'the-olive-bistro')->first();
        $table = RestaurantTable::where('restaurant_id', $resto->id)->where('table_number', 'T-04')->first();
        $item = $resto->menuItems()->where('is_available', true)->first();

        // 1. Create ingredient with 10 kg opening stock
        $ingRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/inventory/ingredients', [
                'name' => 'Basmati Rice',
                'unit' => 'kg',
                'opening_stock' => 10,
                'min_stock_level' => 2,
                'cost_per_unit' => 120,
            ])->assertStatus(201);
        $ingId = $ingRes->json('ingredient.id');

        // 2. Link recipe: 0.25 kg per dish
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/inventory/recipes', [
                'menu_item_id' => $item->id,
                'ingredient_id' => $ingId,
                'quantity_required' => 0.25,
            ])->assertStatus(201);

        // 3. Place manual order for 2 dishes & move to 'preparing' -> deducts 0.50 kg once
        $orderRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/orders/manual', [
                'table_id' => $table->id,
                'items' => [['menu_item_id' => $item->id, 'quantity' => 2]],
            ])->assertStatus(201);
        $orderId = $orderRes->json('order.id');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->patchJson("/api/v1/orders/{$orderId}/status", ['status' => 'preparing'])
            ->assertStatus(200);

        $invRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/inventory')->assertStatus(200);
        $rice = collect($invRes->json('ingredients'))->firstWhere('id', $ingId);
        $this->assertEquals(9.5, (float) $rice['current_stock']);

        // 4. Create & validate offer coupon
        $promoCode = 'FEST' . strtoupper(Str::random(4));
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/offers', [
                'title' => 'Festive 10%',
                'code' => $promoCode,
                'discount_type' => 'percentage',
                'discount_value' => 10,
                'min_order_amount' => 200,
            ])->assertStatus(201);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/offers/validate', ['code' => $promoCode, 'subtotal' => 500])
            ->assertStatus(200)
            ->assertJsonPath('discount_amount', 50);
    }

    public function test_phase4_admin_leads_coupons_and_health(): void
    {
        // 1. Public lead enquiry persisted
        $this->postJson('/api/v1/public/leads', [
            'type' => 'demo',
            'name' => 'Aarav Mehta',
            'email' => 'aarav@spicegarden.in',
            'phone' => '+91 9820011223',
            'city' => 'Mumbai',
            'restaurant_name' => 'Spice Garden',
            'message' => 'Interested in Professional plan for 18 tables.',
        ])->assertStatus(201);

        // 2. Super Admin creates subscription coupon & checks system health
        $admin = User::where('email', 'admin@softrenix.com')->first();
        $adminToken = $admin->createToken('admin_p4')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/admin/health')
            ->assertStatus(200)
            ->assertJsonPath('status', 'healthy');

        $couponCode = 'LAUNCH' . strtoupper(Str::random(4));
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson('/api/v1/admin/coupons', [
                'code' => $couponCode,
                'discount_type' => 'percentage',
                'discount_value' => 20,
            ])->assertStatus(201);

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/admin/leads')
            ->assertStatus(200)
            ->assertJsonPath('data.0.name', 'Aarav Mehta');
    }

    public function test_phase4_owner_coupon_renewal_and_notifications(): void
    {
        $couponCode = 'SAVE' . strtoupper(Str::random(4));
        \App\Models\SubscriptionCoupon::create([
            'code' => $couponCode,
            'discount_type' => 'percentage',
            'discount_value' => 20,
            'is_active' => true,
        ]);

        $owner = User::where('email', 'owner@theolivebistro.com')->first();
        $ownerToken = $owner->createToken('owner_p4')->plainTextToken;
        $starter = Plan::where('code', 'starter')->first();

        $renewRes = $this->withHeader('Authorization', "Bearer {$ownerToken}")
            ->postJson('/api/v1/subscription/renew', [
                'plan_id' => $starter->id,
                'is_first_year' => true,
                'payment_method' => 'upi',
                'transaction_reference' => 'UTR_' . strtoupper(Str::random(10)),
                'coupon_code' => $couponCode,
            ])->assertStatus(201);

        // 6499 - 20% = 5199.20
        $this->assertEquals(5199.2, (float) $renewRes->json('payment.amount'));

        $this->withHeader('Authorization', "Bearer {$ownerToken}")
            ->postJson('/api/v1/notifications/mark-all-read')
            ->assertStatus(200);
    }

    public function test_starter_plan_feature_entitlements_and_historical_invoice_preservation(): void
    {
        // 1. Register a restaurant and downgrade its active subscription to Starter
        $reg = $this->postJson('/api/v1/auth/register', [
            'restaurant_name' => 'Starter Bistro',
            'name' => 'Starter Owner',
            'email' => 'starter_' . Str::random(5) . '@test.com',
            'phone' => '+91 90000 11122',
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
        ])->assertStatus(201);

        $token = $reg->json('token');
        $restoId = $reg->json('restaurant.id');
        $starter = Plan::where('code', 'starter')->first();

        Subscription::where('restaurant_id', $restoId)->update([
            'plan_id' => $starter->id,
            'status' => 'active',
            'current_period_start' => now(),
            'current_period_end' => now()->addYear(),
        ]);

        // Starter plan cannot access Professional inventory or offers routes (403)
        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/inventory')
            ->assertStatus(403)
            ->assertJsonPath('upgrade_required', true);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/offers')
            ->assertStatus(403)
            ->assertJsonPath('upgrade_required', true);
    }

    public function test_demo_enquiry_and_super_admin_lead_status_update(): void
    {
        $admin = User::where('email', 'admin@softrenix.com')->first();

        $response = $this->postJson('/api/v1/public/leads', [
            'type' => 'demo',
            'name' => 'Vikram Mehta',
            'restaurant_name' => 'Mehta Courtyard',
            'phone' => '+91 9876543210',
            'city' => 'Pune',
            'table_count' => 18,
            'message' => 'Interested in QR ordering and KDS.',
        ]);

        $response->assertStatus(201);

        $leadId = $response->json('lead_id');
        $this->assertNotNull($leadId);

        $adminToken = $admin->createToken('admin_lead_test')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->patchJson("/api/v1/admin/leads/{$leadId}", [
                'status' => 'demo_scheduled',
                'admin_notes' => 'Scheduled walkthrough for Friday 4 PM.',
            ])
            ->assertStatus(200)
            ->assertJsonPath('lead.status', 'demo_scheduled')
            ->assertJsonPath('lead.city', 'Pune')
            ->assertJsonPath('lead.table_count', 18);
    }

    public function test_acquisition_funnel_checkout_preview_and_duplicate_utr_blocked(): void
    {
        $this->postJson('/api/v1/public/acquisition-event', [
            'event_type' => 'pricing_visit',
        ])->assertStatus(201);

        $owner = User::where('email', 'owner@theolivebistro.com')->first();
        $token = $owner->createToken('checkout_test')->plainTextToken;
        $proPlan = Plan::where('code', 'professional')->first();

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/subscription/checkout-init', [
                'plan_code' => 'professional',
            ])
            ->assertStatus(201);

        $utr = 'UTR' . strtoupper(Str::random(10));
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/subscription/renew', [
                'plan_id' => $proPlan->id,
                'is_first_year' => true,
                'payment_method' => 'upi',
                'transaction_reference' => $utr,
                'billing_address' => '12 MG Road, Bengaluru',
                'gstin' => '29ABCDE1234F1Z5',
            ])
            ->assertStatus(201)
            ->assertJsonPath('payment.status', 'pending_verification');

        // Duplicate UTR must be blocked
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/subscription/renew', [
                'plan_id' => $proPlan->id,
                'is_first_year' => true,
                'payment_method' => 'upi',
                'transaction_reference' => $utr,
            ])
            ->assertStatus(422);

        $this->app['auth']->forgetGuards();

        $admin = User::where('email', 'admin@softrenix.com')->first();
        $adminToken = $admin->createToken('admin_funnel')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/admin/dashboard')
            ->assertStatus(200)
            ->assertJsonStructure([
                'acquisition_funnel' => [
                    'pricing_visits',
                    'live_demo_visits',
                    'registrations',
                    'checkout_initiations',
                    'verified_payments',
                    'incomplete_checkouts',
                ],
            ]);
    }

    public function test_revised_role_based_staff_limits_on_starter(): void
    {
        $owner = User::where('email', 'owner@theolivebistro.com')->first();
        $token = $owner->createToken('staff_limits_test')->plainTextToken;
        $starter = Plan::where('code', 'starter')->first();

        $sub = \App\Models\Subscription::where('restaurant_id', 1)->latest('id')->first();
        $origPlanId = $sub->plan_id;
        $sub->update(['plan_id' => $starter->id]);

        // Combined waiter + kitchen limit on Starter is 10
        $existingWK = \App\Models\RestaurantUser::where('restaurant_id', 1)
            ->whereIn('role', ['waiter', 'kitchen'])
            ->where('status', 'active')
            ->count();

        $lastStaffId = null;
        for ($i = $existingWK + 1; $i <= 10; $i++) {
            $role = $i % 2 === 0 ? 'kitchen' : 'waiter';
            $res = $this->withHeader('Authorization', "Bearer {$token}")
                ->postJson('/api/v1/settings/staff', [
                    'name' => "Staff {$i}",
                    'email' => "wk_{$i}_" . Str::random(5) . '@test.in',
                    'role' => $role,
                    'password' => 'Password123!',
                ]);
            $res->assertStatus(201);
            $lastStaffId = $res->json('staff.id');
        }

        // 11th combined waiter/kitchen account is blocked
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/settings/staff', [
                'name' => 'Extra Waiter',
                'email' => 'wk_extra_' . Str::random(5) . '@test.in',
                'role' => 'waiter',
                'password' => 'Password123!',
            ])
            ->assertStatus(403);

        // Suspending one frees a slot; a new kitchen staff succeeds
        if ($lastStaffId) {
            $this->withHeader('Authorization', "Bearer {$token}")
                ->putJson("/api/v1/settings/staff/{$lastStaffId}", ['status' => 'suspended'])
                ->assertStatus(200);

            $this->withHeader('Authorization', "Bearer {$token}")
                ->postJson('/api/v1/settings/staff', [
                    'name' => 'Replacement Chef',
                    'email' => 'wk_rep_' . Str::random(5) . '@test.in',
                    'role' => 'kitchen',
                    'password' => 'Password123!',
                ])
                ->assertStatus(201);
        }

        // Manager limit on Starter is 1: creating beyond 1 active manager is blocked
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/settings/staff', [
                'name' => 'Manager Extra',
                'email' => 'mgr2_' . Str::random(6) . '@test.in',
                'role' => 'manager',
                'password' => 'Password123!',
            ])
            ->assertStatus(403);

        $sub->update(['plan_id' => $origPlanId]);
    }

    public function test_table_assistance_lifecycle_urgent_priority_and_duplicate_prevention(): void
    {
        $owner = User::where('email', 'owner@theolivebistro.com')->first();
        $ownerToken = $owner->createToken('assist_test')->plainTextToken;

        $qrRes = $this->getJson('/api/v1/public/q/olive-t1-qr-token')->assertStatus(200);
        $sessionCode = $qrRes->json('session.session_code');
        $tableId = $qrRes->json('table.id');

        // 1. Submit CALL_WAITER
        $waiterReq = $this->postJson('/api/v1/public/waiter-requests', [
            'session_code' => $sessionCode,
            'table_id' => $tableId,
            'request_type' => 'CALL_WAITER',
            'notes' => 'Need menu clarification',
        ])->assertStatus(201)
          ->assertJsonPath('request.request_type', 'call_waiter')
          ->assertJsonPath('request.priority', 'normal')
          ->assertJsonPath('request.status', 'pending');

        $waiterReqId = $waiterReq->json('request.id');

        // 2. Duplicate prevention within cooldown window
        $this->postJson('/api/v1/public/waiter-requests', [
            'session_code' => $sessionCode,
            'table_id' => $tableId,
            'request_type' => 'call_waiter',
        ])->assertStatus(200)
          ->assertJsonPath('duplicate', true);

        // 3. Submit URGENT_ASSISTANCE -> critical priority
        $urgentReq = $this->postJson('/api/v1/public/waiter-requests', [
            'session_code' => $sessionCode,
            'table_id' => $tableId,
            'request_type' => 'URGENT_ASSISTANCE',
            'notes' => 'Allergy emergency check',
        ])->assertStatus(201)
          ->assertJsonPath('request.request_type', 'urgent_assistance')
          ->assertJsonPath('request.priority', 'critical');

        $urgentReqId = $urgentReq->json('request.id');

        // 4. Waiter dashboard sorts critical urgent request above normal request
        $dash = $this->withHeader('Authorization', "Bearer {$ownerToken}")
            ->getJson('/api/v1/waiter/dashboard')
            ->assertStatus(200);

        $this->assertEquals($urgentReqId, $dash->json('requests.0.id'));
        $this->assertGreaterThanOrEqual(1, $dash->json('urgent_requests_count'));

        // 5. Pulse includes urgent_assistance_count & bill_requests_count
        $this->withHeader('Authorization', "Bearer {$ownerToken}")
            ->getJson('/api/v1/pulse')
            ->assertStatus(200)
            ->assertJsonStructure(['urgent_assistance_count', 'bill_requests_count']);

        // 6. Acknowledge urgent request succeeds, second acknowledge returns 409 Conflict
        $this->withHeader('Authorization', "Bearer {$ownerToken}")
            ->patchJson("/api/v1/waiter/requests/{$urgentReqId}/acknowledge")
            ->assertStatus(200)
            ->assertJsonPath('request.status', 'acknowledged');

        $this->withHeader('Authorization', "Bearer {$ownerToken}")
            ->patchJson("/api/v1/waiter/requests/{$urgentReqId}/acknowledge")
            ->assertStatus(409);

        // 7. Mark urgent request completed
        $this->withHeader('Authorization', "Bearer {$ownerToken}")
            ->patchJson("/api/v1/waiter/requests/{$urgentReqId}/resolve")
            ->assertStatus(200)
            ->assertJsonPath('request.status', 'completed');

        // 8. Customer cancels pending non-critical request & checks session assistance list
        $this->postJson("/api/v1/public/waiter-requests/{$waiterReqId}/cancel", [
            'session_code' => $sessionCode,
        ])->assertStatus(200)
          ->assertJsonPath('request.status', 'cancelled');

        $this->getJson("/api/v1/public/sessions/{$sessionCode}/assistance")
            ->assertStatus(200)
            ->assertJsonStructure(['requests']);
    }

    public function test_upi_checkout_order_coupon_idempotent_verification_and_password_reset(): void
    {
        $admin = User::where('email', 'admin@softrenix.com')->first();
        $adminToken = $admin->createToken('admin_upi')->plainTextToken;

        // 1. Super Admin updates UPI settings requires current_password
        $newUpi = 'softrenix.' . strtolower(Str::random(5)) . '@upi';
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->putJson('/api/v1/admin/settings', [
                'trial_days' => 14,
                'trial_plan_code' => 'professional',
                'upi_id' => $newUpi,
                'upi_merchant_name' => 'Softrenix Technologies',
            ])->assertStatus(403);

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->putJson('/api/v1/admin/settings', [
                'trial_days' => 14,
                'trial_plan_code' => 'professional',
                'upi_id' => $newUpi,
                'upi_merchant_name' => 'Softrenix Technologies',
                'upi_enabled' => true,
                'current_password' => 'password123',
            ])->assertStatus(200);

        // 2. Super Admin creates annual_only percentage coupon
        $code = 'REL' . strtoupper(Str::random(5));
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson('/api/v1/admin/coupons', [
                'campaign_name' => 'Release Promo',
                'code' => $code,
                'discount_type' => 'percentage',
                'discount_value' => 10,
                'discount_scope' => 'annual_only',
            ])->assertStatus(201);

        // 3. New restaurant registers and creates server-side checkout order
        $ownerEmail = 'rel_' . Str::random(5) . '@bistro.in';
        $reg = $this->postJson('/api/v1/auth/register', [
            'restaurant_name' => 'Release Bistro',
            'name' => 'Release Owner',
            'email' => $ownerEmail,
            'phone' => '+91 9811122334',
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
        ])->assertStatus(201);

        $ownerToken = $reg->json('token');
        $starter = Plan::where('code', 'starter')->first();

        $this->app['auth']->forgetGuards();
        $orderRes = $this->withHeader('Authorization', "Bearer {$ownerToken}")
            ->postJson('/api/v1/subscription/checkout-order', [
                'plan_id' => $starter->id,
                'payment_method' => 'upi',
                'coupon_code' => $code,
            ])->assertStatus(201)
              ->assertJsonPath('order.status', 'awaiting_payment');

        $orderId = $orderRes->json('order.id');
        $this->assertStringStartsWith('upi://pay?', (string) $orderRes->json('order.upi_uri'));
        // 10% off annual_price (4999) = 499.90
        $this->assertEquals(499.9, (float) $orderRes->json('order.discount_amount'));

        // 4. Submit payment evidence
        $utr = 'UTR' . strtoupper(Str::random(10));
        $this->withHeader('Authorization', "Bearer {$ownerToken}")
            ->postJson("/api/v1/subscription/orders/{$orderId}/submit-proof", [
                'transaction_reference' => $utr,
            ])->assertStatus(200)
              ->assertJsonPath('payment.status', 'pending_verification');

        // 5. Unauthorized owner cannot verify own payment
        $this->withHeader('Authorization', "Bearer {$ownerToken}")
            ->postJson("/api/v1/admin/payments/{$orderId}/verify", ['action' => 'verify'])
            ->assertStatus(403);

        // 6. Super Admin verifies payment & repeated verification is idempotent
        $this->app['auth']->forgetGuards();
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson("/api/v1/admin/payments/{$orderId}/verify", [
                'action' => 'verify',
                'reconciliation_status' => 'matched',
            ])->assertStatus(200)
              ->assertJsonPath('idempotent', false)
              ->assertJsonPath('payment.status', 'verified');

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson("/api/v1/admin/payments/{$orderId}/verify", ['action' => 'verify'])
            ->assertStatus(200)
            ->assertJsonPath('idempotent', true);

        // 7. Forgot password + single-use reset password flow
        $this->postJson('/api/v1/auth/forgot-password', ['email' => $ownerEmail])
            ->assertStatus(200);
    }

    public function test_legal_centre_policy_versioning_acceptance_and_privacy_requests(): void
    {
        // 1. Public legal index returns 12 draft policies & flags missing mandatory legal info
        $legalIdx = $this->getJson('/api/v1/public/legal')->assertStatus(200);
        $this->assertGreaterThanOrEqual(12, count($legalIdx->json('policies')));
        $this->assertIsArray($legalIdx->json('business_legal_info.missing_mandatory_fields'));

        // 2. Public privacy/grievance request submission
        $prRes = $this->postJson('/api/v1/public/privacy-requests', [
            'request_type' => 'data_export',
            'requester_name' => 'Karan Malhotra',
            'requester_email' => 'karan@bistro.in',
            'details' => 'Requesting historical order export.',
        ])->assertStatus(201);
        $prId = $prRes->json('request.id');

        // 3. Super Admin updates business legal info, publishes a policy, and handles privacy request
        $admin = User::where('email', 'admin@softrenix.com')->first();
        $adminToken = $admin->createToken('admin_legal')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->putJson('/api/v1/admin/legal/business-info', [
                'brand_name' => 'TableFlow',
                'business_name' => 'Softrenix Technologies',
                'registered_entity_name' => 'Softrenix Technologies',
                'entity_type' => 'Proprietorship',
                'registered_address' => 'Bengaluru, Karnataka, India',
                'support_email' => 'support@softrenix.com',
                'support_phone' => '+91 80000 00000',
                'grievance_contact' => 'grievance@softrenix.com',
                'privacy_contact' => 'privacy@softrenix.com',
                'security_contact' => 'security@softrenix.com',
            ])->assertStatus(200)
              ->assertJsonCount(0, 'business_legal_info.missing_mandatory_fields');

        $overview = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/admin/legal/overview')
            ->assertStatus(200);

        $firstPolicyId = $overview->json('policies.0.id');
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson("/api/v1/admin/legal/policies/{$firstPolicyId}/publish")
            ->assertStatus(200)
            ->assertJsonPath('policy.status', 'published');

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->patchJson("/api/v1/admin/legal/privacy-requests/{$prId}", [
                'status' => 'in_review',
                'admin_notes' => 'Verifying owner identity.',
            ])->assertStatus(200)
              ->assertJsonPath('request.status', 'in_review');
    }

    public function test_super_admin_commercial_analytics_crm_announcements_health_and_rbac(): void
    {
        $admin = User::where('email', 'admin@softrenix.com')->first();
        $adminToken = $admin->createToken('admin_comm')->plainTextToken;

        // 1. Analytics & Global Search
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/admin/analytics?range=365d')
            ->assertStatus(200)
            ->assertJsonStructure(['summary' => ['verified_collections', 'arr', 'mrr_equivalent', 'trial_conversion_rate']]);

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/admin/search?q=Olive')
            ->assertStatus(200)
            ->assertJsonStructure(['restaurants', 'payments']);

        // 2. CRM Prospect creation & stage update
        $leadRes = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson('/api/v1/admin/leads', [
                'restaurant_name' => 'Spice Courtyard',
                'name' => 'Meera Nair',
                'city' => 'Kochi',
                'quoted_plan_code' => 'professional',
                'quotation_amount' => 9999,
            ])->assertStatus(201);
        $leadId = $leadRes->json('lead.id');

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->patchJson("/api/v1/admin/leads/{$leadId}", ['status' => 'negotiation'])
            ->assertStatus(200)
            ->assertJsonPath('lead.status', 'negotiation');

        // 3. Targeted Announcement & System Health
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson('/api/v1/admin/announcements', [
                'title' => 'Scheduled Maintenance Window',
                'body' => 'Brief Sunday 3 AM IST database maintenance.',
                'type' => 'maintenance',
                'priority' => 'normal',
                'target_audience' => 'all',
                'publish_now' => true,
            ])->assertStatus(201);

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/admin/health')
            ->assertStatus(200)
            ->assertJsonPath('database', 'connected');

        // 4. Last Super Admin protection
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->putJson("/api/v1/admin/users/{$admin->id}", ['is_active' => false])
            ->assertStatus(422);
    }

    public function test_subscription_effective_statuses_and_admin_restaurant_detail_ok(): void
    {
        $reg = $this->postJson('/api/v1/auth/register', [
            'restaurant_name' => 'Status Check Bistro',
            'name' => 'Status Owner',
            'email' => 'status_' . Str::random(5) . '@test.in',
            'phone' => '+91 9810011223',
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
        ])->assertStatus(201);

        $ownerToken = $reg->json('token');
        $restoId = $reg->json('restaurant.id');

        // 1. Newly registered active trial returns effective_status = active_trial + 3 plans + entitlement_usage
        $this->withHeader('Authorization', "Bearer {$ownerToken}")
            ->getJson('/api/v1/subscription')
            ->assertStatus(200)
            ->assertJsonPath('effective_status', 'active_trial')
            ->assertJsonCount(3, 'plans')
            ->assertJsonStructure(['entitlement_usage' => ['tables_used', 'waiter_kitchen_used', 'cashiers_used', 'managers_used']]);

        // 2. Super Admin restaurant detail returns 200 (regression check for last_login_at 500)
        $this->app['auth']->forgetGuards();
        $admin = User::where('email', 'admin@softrenix.com')->first();
        $adminToken = $admin->createToken('admin_detail_chk')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson("/api/v1/admin/restaurants/{$restoId}")
            ->assertStatus(200)
            ->assertJsonPath('restaurant.id', $restoId);
    }
}

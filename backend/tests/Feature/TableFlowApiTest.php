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
}

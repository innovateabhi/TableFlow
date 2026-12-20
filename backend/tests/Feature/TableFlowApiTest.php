<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Plan;
use App\Models\Restaurant;
use App\Models\RestaurantTable;
use App\Models\TableQrToken;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class TableFlowApiTest extends TestCase
{
    /**
     * Test QR token resolution endpoint
     */
    public function test_qr_token_resolution(): void
    {
        $response = $this->getJson('/api/v1/public/q/olive-t1-qr-token');

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('restaurant.slug', 'the-olive-bistro')
            ->assertJsonPath('table.table_number', 'T-01');
    }

    /**
     * Test invalid QR token returns 404
     */
    public function test_invalid_qr_token_fails(): void
    {
        $response = $this->getJson('/api/v1/public/q/non-existent-token');

        $response->assertStatus(404)
            ->assertJsonPath('success', false);
    }

    /**
     * Test User Login with demo credentials
     */
    public function test_user_login(): void
    {
        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'owner@theolivebistro.com',
            'password' => 'password123',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure(['token', 'user', 'role', 'active_restaurant']);
    }

    /**
     * Test Self-Service Restaurant Registration provisions 30-day trial
     */
    public function test_self_service_registration(): void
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
            ->assertJsonStructure(['token', 'user', 'restaurant', 'role']);
    }

    /**
     * Test Idempotent Order Placement via QR
     */
    public function test_order_placement_idempotency(): void
    {
        $resto = Restaurant::where('slug', 'the-olive-bistro')->first();
        $table = RestaurantTable::where('restaurant_id', $resto->id)->first();
        $item = $resto->menuItems()->where('is_available', true)->first();

        $sessionResponse = $this->getJson('/api/v1/public/q/olive-t1-qr-token');
        $sessionCode = $sessionResponse->json('session.session_code');
        $idempotencyKey = 'test-idemp-' . Str::random(12);

        $payload = [
            'restaurant_id' => $resto->id,
            'table_id' => $table->id,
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

        // 1st submission
        $firstResponse = $this->postJson('/api/v1/public/orders', $payload);
        $firstResponse->assertStatus(201)
            ->assertJsonPath('success', true);

        $orderNumber = $firstResponse->json('order.order_number');

        // 2nd submission with same idempotency key
        $secondResponse = $this->postJson('/api/v1/public/orders', $payload);
        $secondResponse->assertStatus(200)
            ->assertJsonPath('is_duplicate', true)
            ->assertJsonPath('order.order_number', $orderNumber);
    }

    /**
     * Test Super Admin login and platform overview
     */
    public function test_super_admin_dashboard_access(): void
    {
        $admin = User::where('email', 'admin@softrenix.com')->first();
        $token = $admin->createToken('admin_test_token')->plainTextToken;

        $response = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/v1/admin/dashboard');

        $response->assertStatus(200)
            ->assertJsonStructure(['kpis', 'recent_restaurants']);
    }
}

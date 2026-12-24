<?php

namespace Database\Seeders;

use App\Models\AuditLog;
use App\Models\KitchenTicket;
use App\Models\MenuAddon;
use App\Models\MenuAddonGroup;
use App\Models\MenuCategory;
use App\Models\MenuItem;
use App\Models\MenuVariant;
use App\Models\OnboardingTask;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderItemAddon;
use App\Models\OrderStatusHistory;
use App\Models\Plan;
use App\Models\Restaurant;
use App\Models\RestaurantArea;
use App\Models\RestaurantPayment;
use App\Models\RestaurantTable;
use App\Models\RestaurantUser;
use App\Models\Subscription;
use App\Models\SubscriptionInvoice;
use App\Models\SubscriptionPayment;
use App\Models\SupportTicket;
use App\Models\SupportTicketMessage;
use App\Models\TableQrToken;
use App\Models\TableSession;
use App\Models\User;
use App\Models\WaiterRequest;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Create Approved SaaS Subscription Plans (Starter, Professional, Business)
        $planStarter = Plan::create([
            'code' => 'starter',
            'name' => 'Starter',
            'description' => 'Essential QR menu, table ordering, and kitchen display for single-outlet cafés and restaurants.',
            'annual_price' => 4999.00,
            'first_year_package_price' => 6499.00,
            'onboarding_fee' => 1500.00,
            'gst_rate' => 18.00,
            'max_outlets' => 1,
            'max_tables' => 10,
            'max_staff' => 3,
            'is_recommended' => false,
            'sort_order' => 1,
            'features' => [
                '1 restaurant outlet',
                'Up to 10 active tables',
                'Up to 3 staff accounts (excluding owner)',
                'Unlimited food orders',
                'Digital QR menu & category management',
                'Customer table ordering',
                'Kitchen portal (KDS) & Waiter functionality',
                'Basic billing & reports',
                'Standard support',
            ],
            'is_active' => true,
        ]);

        $planPro = Plan::create([
            'code' => 'professional',
            'name' => 'Professional',
            'description' => 'Complete operations suite for growing dining establishments with higher table and staff capacity.',
            'annual_price' => 7999.00,
            'first_year_package_price' => 9999.00,
            'onboarding_fee' => 2000.00,
            'gst_rate' => 18.00,
            'max_outlets' => 1,
            'max_tables' => 30,
            'max_staff' => 10,
            'is_recommended' => true,
            'sort_order' => 2,
            'features' => [
                '1 restaurant outlet',
                'Up to 30 active tables',
                'Up to 10 staff accounts',
                'Unlimited food orders',
                'Everything included in Starter',
                'Advanced POS & billing (roadmap)',
                'Inventory management (roadmap)',
                'Discounts & offers (roadmap)',
                'Advanced reporting & priority support',
            ],
            'is_active' => true,
        ]);

        $planBusiness = Plan::create([
            'code' => 'business',
            'name' => 'Business',
            'description' => 'Multi-outlet hospitality command centre with unlimited tables and centralised operations.',
            'annual_price' => 11999.00,
            'first_year_package_price' => 14999.00,
            'onboarding_fee' => 3000.00,
            'gst_rate' => 18.00,
            'max_outlets' => 3,
            'max_tables' => null,
            'max_staff' => 30,
            'is_recommended' => false,
            'sort_order' => 3,
            'features' => [
                'Up to 3 restaurant outlets',
                'Unlimited active tables',
                'Up to 30 staff accounts across subscription',
                'Unlimited food orders',
                'Everything included in Professional',
                'Multi-outlet management & centralised reporting (roadmap)',
                'Custom branding & priority technical support',
            ],
            'is_active' => true,
        ]);

        // 2. Platform Super Admin
        $superAdmin = User::create([
            'name' => 'Softrenix Super Admin',
            'email' => 'admin@softrenix.com',
            'phone' => '+91 98765 43210',
            'password' => Hash::make('password123'),
            'is_platform_admin' => true,
            'is_active' => true,
            'email_verified_at' => now(),
        ]);

        // 3. Restaurant Owner & Staff for "The Olive Bistro"
        $owner = User::create([
            'name' => 'Abhinandan Sharma',
            'email' => 'owner@theolivebistro.com',
            'phone' => '+91 98111 22233',
            'password' => Hash::make('password123'),
            'is_platform_admin' => false,
            'is_active' => true,
            'email_verified_at' => now(),
        ]);

        $manager = User::create([
            'name' => 'Vikram Malhotra',
            'email' => 'manager@theolivebistro.com',
            'phone' => '+91 98222 33344',
            'password' => Hash::make('password123'),
            'is_platform_admin' => false,
            'is_active' => true,
            'email_verified_at' => now(),
        ]);

        $cashier = User::create([
            'name' => 'Pooja Verma',
            'email' => 'cashier@theolivebistro.com',
            'phone' => '+91 98333 44455',
            'password' => Hash::make('password123'),
            'is_platform_admin' => false,
            'is_active' => true,
            'email_verified_at' => now(),
        ]);

        $waiter = User::create([
            'name' => 'Ramesh Kumar',
            'email' => 'waiter@theolivebistro.com',
            'phone' => '+91 98444 55566',
            'password' => Hash::make('password123'),
            'is_platform_admin' => false,
            'is_active' => true,
            'email_verified_at' => now(),
        ]);

        $kitchen = User::create([
            'name' => 'Chef Harpreet Singh',
            'email' => 'kitchen@theolivebistro.com',
            'phone' => '+91 98555 66677',
            'password' => Hash::make('password123'),
            'is_platform_admin' => false,
            'is_active' => true,
            'email_verified_at' => now(),
        ]);

        // 4. Restaurant: The Olive Bistro
        $restaurant = Restaurant::create([
            'name' => 'The Olive Bistro',
            'slug' => 'the-olive-bistro',
            'owner_id' => $owner->id,
            'email' => 'contact@theolivebistro.com',
            'phone' => '+91 11 4567 8900',
            'address' => 'Plot 42, Sector 29, Urban Dining Arcade',
            'city' => 'Gurugram',
            'state' => 'Haryana',
            'pincode' => '122002',
            'logo_url' => 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=200&h=200&q=80',
            'cover_url' => 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&h=400&q=80',
            'brand_color' => '#34483B',
            'currency' => 'INR',
            'timezone' => 'Asia/Kolkata',
            'opening_hours' => [
                'monday' => ['open' => '11:00', 'close' => '23:30', 'is_closed' => false],
                'tuesday' => ['open' => '11:00', 'close' => '23:30', 'is_closed' => false],
                'wednesday' => ['open' => '11:00', 'close' => '23:30', 'is_closed' => false],
                'thursday' => ['open' => '11:00', 'close' => '23:30', 'is_closed' => false],
                'friday' => ['open' => '11:00', 'close' => '00:30', 'is_closed' => false],
                'saturday' => ['open' => '11:00', 'close' => '00:30', 'is_closed' => false],
                'sunday' => ['open' => '11:00', 'close' => '00:30', 'is_closed' => false],
            ],
            'tax_percentage' => 5.00, // 5% GST
            'service_charge_percentage' => 0.00,
            'is_order_acceptance_active' => true,
            'status' => 'trial',
            'trial_ends_at' => now()->addDays(12),
            'onboarding_completed_at' => now()->subDays(2),
        ]);

        // Attach Users to Restaurant with Roles
        RestaurantUser::create(['restaurant_id' => $restaurant->id, 'user_id' => $owner->id, 'role' => 'owner', 'status' => 'active']);
        RestaurantUser::create(['restaurant_id' => $restaurant->id, 'user_id' => $manager->id, 'role' => 'manager', 'status' => 'active']);
        RestaurantUser::create(['restaurant_id' => $restaurant->id, 'user_id' => $cashier->id, 'role' => 'cashier', 'status' => 'active']);
        RestaurantUser::create(['restaurant_id' => $restaurant->id, 'user_id' => $waiter->id, 'role' => 'waiter', 'status' => 'active']);
        RestaurantUser::create(['restaurant_id' => $restaurant->id, 'user_id' => $kitchen->id, 'role' => 'kitchen', 'status' => 'active']);

        // 5. Active 14-Day Trial Subscription (Professional tier) for The Olive Bistro
        $sub = Subscription::create([
            'restaurant_id' => $restaurant->id,
            'plan_id' => $planPro->id,
            'status' => 'trial',
            'trial_starts_at' => now()->subDays(2),
            'trial_ends_at' => now()->addDays(12),
            'current_period_start' => now()->subDays(2),
            'current_period_end' => now()->addDays(12),
        ]);

        // 6. Areas and Tables
        $areaMain = RestaurantArea::create(['restaurant_id' => $restaurant->id, 'name' => 'Main Dining Hall', 'sort_order' => 1]);
        $areaGarden = RestaurantArea::create(['restaurant_id' => $restaurant->id, 'name' => 'Outdoor Courtyard', 'sort_order' => 2]);
        $areaRooftop = RestaurantArea::create(['restaurant_id' => $restaurant->id, 'name' => 'Rooftop Lounge', 'sort_order' => 3]);

        $tablesData = [
            ['area_id' => $areaMain->id, 'table_number' => 'T-01', 'seating_capacity' => 4, 'status' => 'occupied', 'token' => 'olive-t1-qr-token'],
            ['area_id' => $areaMain->id, 'table_number' => 'T-02', 'seating_capacity' => 2, 'status' => 'available', 'token' => 'olive-t2-qr-token'],
            ['area_id' => $areaMain->id, 'table_number' => 'T-03', 'seating_capacity' => 6, 'status' => 'awaiting_service', 'token' => 'olive-t3-qr-token'],
            ['area_id' => $areaMain->id, 'table_number' => 'T-04', 'seating_capacity' => 4, 'status' => 'available', 'token' => 'olive-t4-qr-token'],
            ['area_id' => $areaGarden->id, 'table_number' => 'G-01', 'seating_capacity' => 4, 'status' => 'occupied', 'token' => 'olive-g1-qr-token'],
            ['area_id' => $areaGarden->id, 'table_number' => 'G-02', 'seating_capacity' => 2, 'status' => 'available', 'token' => 'olive-g2-qr-token'],
            ['area_id' => $areaRooftop->id, 'table_number' => 'R-01', 'seating_capacity' => 8, 'status' => 'occupied', 'token' => 'olive-r1-qr-token'],
            ['area_id' => $areaRooftop->id, 'table_number' => 'R-02', 'seating_capacity' => 4, 'status' => 'available', 'token' => 'olive-r2-qr-token'],
        ];

        $tables = [];
        foreach ($tablesData as $td) {
            $table = RestaurantTable::create([
                'restaurant_id' => $restaurant->id,
                'area_id' => $td['area_id'],
                'table_number' => $td['table_number'],
                'seating_capacity' => $td['seating_capacity'],
                'status' => $td['status'],
                'is_active' => true,
            ]);

            TableQrToken::create([
                'restaurant_id' => $restaurant->id,
                'table_id' => $table->id,
                'secure_token' => $td['token'],
                'is_active' => true,
            ]);

            $tables[$td['table_number']] = $table;
        }

        // 7. Menu Categories
        $catStarters = MenuCategory::create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Appetizers & Starters',
            'description' => 'Mouthwatering starters charred in the clay tandoor and spiced to perfection.',
            'sort_order' => 1,
            'is_active' => true,
        ]);

        $catMains = MenuCategory::create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Main Course Specials',
            'description' => 'Rich, slow-simmered regional gravies, creamy curries, and comforting delicacies.',
            'sort_order' => 2,
            'is_active' => true,
        ]);

        $catBiryani = MenuCategory::create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Dum Biryani & Rice',
            'description' => 'Aged long-grain Basmati rice sealed in earthen pots with fragrant whole spices.',
            'sort_order' => 3,
            'is_active' => true,
        ]);

        $catBreads = MenuCategory::create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Tandoori Breads',
            'description' => 'Freshly slapped leavened and whole wheat breads baked on hot clay walls.',
            'sort_order' => 4,
            'is_active' => true,
        ]);

        $catDrinks = MenuCategory::create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Beverages & Coolers',
            'description' => 'Chilled artisan sodas, thick traditional lassis, and handcrafted coffees.',
            'sort_order' => 5,
            'is_active' => true,
        ]);

        $catDesserts = MenuCategory::create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Indian Sweets & Desserts',
            'description' => 'Classic sweet finishes made with pure desi ghee and condensed milk.',
            'sort_order' => 6,
            'is_active' => true,
        ]);

        // 8. Addon Groups
        $groupDips = MenuAddonGroup::create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Chutneys & Extra Dips',
            'min_selections' => 0,
            'max_selections' => 3,
            'is_required' => false,
        ]);
        MenuAddon::create(['addon_group_id' => $groupDips->id, 'name' => 'Fresh Mint & Anardana Chutney', 'price' => 30.00, 'is_available' => true]);
        MenuAddon::create(['addon_group_id' => $groupDips->id, 'name' => 'Smoked Garlic Dip', 'price' => 40.00, 'is_available' => true]);
        MenuAddon::create(['addon_group_id' => $groupDips->id, 'name' => 'Extra Sirka Onions & Green Chilli', 'price' => 20.00, 'is_available' => true]);

        $groupGravy = MenuAddonGroup::create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Gravy & Butter Enhancements',
            'min_selections' => 0,
            'max_selections' => 2,
            'is_required' => false,
        ]);
        MenuAddon::create(['addon_group_id' => $groupGravy->id, 'name' => 'Extra Makhani Gravy Bowl (150ml)', 'price' => 70.00, 'is_available' => true]);
        MenuAddon::create(['addon_group_id' => $groupGravy->id, 'name' => 'Double Amul Butter Dollop', 'price' => 25.00, 'is_available' => true]);

        $groupBiryaniSides = MenuAddonGroup::create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Biryani Accompaniments',
            'min_selections' => 0,
            'max_selections' => 2,
            'is_required' => false,
        ]);
        MenuAddon::create(['addon_group_id' => $groupBiryaniSides->id, 'name' => 'Burani Garlic Raita', 'price' => 45.00, 'is_available' => true]);
        MenuAddon::create(['addon_group_id' => $groupBiryaniSides->id, 'name' => 'Hyderabadi Mirchi Ka Salan', 'price' => 50.00, 'is_available' => true]);

        // 9. Menu Items
        // Starters
        $itemPaneerTikka = MenuItem::create([
            'restaurant_id' => $restaurant->id,
            'category_id' => $catStarters->id,
            'name' => 'Paneer Tikka Char-Grilled',
            'description' => 'Succulent malai cottage cheese cubes marinated in Kashmiri red chilli and hung curd, roasted with bell peppers and onions.',
            'base_price' => 280.00,
            'image_url' => 'https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?auto=format&fit=crop&w=600&h=400&q=80',
            'food_type' => 'veg',
            'is_available' => true,
            'prep_time_minutes' => 15,
            'spice_level' => 2,
            'is_featured' => true,
            'sort_order' => 1,
        ]);
        MenuVariant::create(['menu_item_id' => $itemPaneerTikka->id, 'name' => 'Regular Portion (6 pcs)', 'price_modifier' => 0.00, 'sort_order' => 1]);
        MenuVariant::create(['menu_item_id' => $itemPaneerTikka->id, 'name' => 'Large Platter (10 pcs)', 'price_modifier' => 140.00, 'sort_order' => 2]);
        $itemPaneerTikka->addonGroups()->attach($groupDips->id);

        $itemChickenTikka = MenuItem::create([
            'restaurant_id' => $restaurant->id,
            'category_id' => $catStarters->id,
            'name' => 'Old Delhi Murgh Tikka',
            'description' => 'Tender boneless chicken thigh pieces tossed in mustard oil and yellow chillies, smoked over charcoal embers.',
            'base_price' => 340.00,
            'image_url' => 'https://images.unsplash.com/photo-1610057099431-d73a1c9d2f2f?auto=format&fit=crop&w=600&h=400&q=80',
            'food_type' => 'non_veg',
            'is_available' => true,
            'prep_time_minutes' => 18,
            'spice_level' => 2,
            'is_featured' => true,
            'sort_order' => 2,
        ]);
        MenuVariant::create(['menu_item_id' => $itemChickenTikka->id, 'name' => 'Half (4 pcs)', 'price_modifier' => 0.00, 'sort_order' => 1]);
        MenuVariant::create(['menu_item_id' => $itemChickenTikka->id, 'name' => 'Full (8 pcs)', 'price_modifier' => 180.00, 'sort_order' => 2]);
        $itemChickenTikka->addonGroups()->attach($groupDips->id);

        // Mains
        $itemButterChicken = MenuItem::create([
            'restaurant_id' => $restaurant->id,
            'category_id' => $catMains->id,
            'name' => 'Murgh Makhani (Butter Chicken)',
            'description' => 'Tandoori pulled chicken simmered in a velvet-smooth satin tomato gravy, enriched with dried kasoori methi and dairy butter.',
            'base_price' => 380.00,
            'image_url' => 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=600&h=400&q=80',
            'food_type' => 'non_veg',
            'is_available' => true,
            'prep_time_minutes' => 20,
            'spice_level' => 1,
            'is_featured' => true,
            'sort_order' => 1,
        ]);
        MenuVariant::create(['menu_item_id' => $itemButterChicken->id, 'name' => 'Boneless Half (500ml)', 'price_modifier' => 0.00, 'sort_order' => 1]);
        MenuVariant::create(['menu_item_id' => $itemButterChicken->id, 'name' => 'Boneless Full (850ml)', 'price_modifier' => 190.00, 'sort_order' => 2]);
        $itemButterChicken->addonGroups()->attach($groupGravy->id);

        $itemDalMakhani = MenuItem::create([
            'restaurant_id' => $restaurant->id,
            'category_id' => $catMains->id,
            'name' => 'Dal Makhani Bukhara Style',
            'description' => 'Black lentils cooked overnight for 18 hours over slow coal flames, finished with churned white butter and cream.',
            'base_price' => 250.00,
            'image_url' => 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&h=400&q=80',
            'food_type' => 'veg',
            'is_available' => true,
            'prep_time_minutes' => 12,
            'spice_level' => 1,
            'is_featured' => true,
            'sort_order' => 2,
        ]);
        $itemDalMakhani->addonGroups()->attach($groupGravy->id);

        $itemPaneerButter = MenuItem::create([
            'restaurant_id' => $restaurant->id,
            'category_id' => $catMains->id,
            'name' => 'Paneer Butter Masala',
            'description' => 'Soft dairy paneer bathed in an aromatic cashew and spiced tomato gravy with rich notes of green cardamom.',
            'base_price' => 290.00,
            'image_url' => 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=600&h=400&q=80',
            'food_type' => 'veg',
            'is_available' => true,
            'prep_time_minutes' => 15,
            'spice_level' => 1,
            'is_featured' => false,
            'sort_order' => 3,
        ]);

        // Biryani
        $itemVegBiryani = MenuItem::create([
            'restaurant_id' => $restaurant->id,
            'category_id' => $catBiryani->id,
            'name' => 'Awadhi Veg Dum Biryani',
            'description' => 'Farm-fresh cauliflower florets, french beans, and carrots layered with kewra-scented Basmati rice and saffron milk.',
            'base_price' => 260.00,
            'image_url' => 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&h=400&q=80',
            'food_type' => 'veg',
            'is_available' => true,
            'prep_time_minutes' => 20,
            'spice_level' => 2,
            'is_featured' => false,
            'sort_order' => 1,
        ]);
        MenuVariant::create(['menu_item_id' => $itemVegBiryani->id, 'name' => 'Regular Handi (Serves 1-2)', 'price_modifier' => 0.00, 'sort_order' => 1]);
        MenuVariant::create(['menu_item_id' => $itemVegBiryani->id, 'name' => 'Large Handi (Serves 3)', 'price_modifier' => 120.00, 'sort_order' => 2]);
        $itemVegBiryani->addonGroups()->attach($groupBiryaniSides->id);

        $itemChickenBiryani = MenuItem::create([
            'restaurant_id' => $restaurant->id,
            'category_id' => $catBiryani->id,
            'name' => 'Dum Pukht Chicken Biryani',
            'description' => 'Succulent cuts of chicken marinated in fried onions and aromatic potli masala, slow-steamed under dough seal.',
            'base_price' => 340.00,
            'image_url' => 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=600&h=400&q=80',
            'food_type' => 'non_veg',
            'is_available' => true,
            'prep_time_minutes' => 20,
            'spice_level' => 3,
            'is_featured' => true,
            'sort_order' => 2,
        ]);
        MenuVariant::create(['menu_item_id' => $itemChickenBiryani->id, 'name' => 'Regular (Serves 1-2, 2 pcs)', 'price_modifier' => 0.00, 'sort_order' => 1]);
        MenuVariant::create(['menu_item_id' => $itemChickenBiryani->id, 'name' => 'Large (Serves 3, 4 pcs)', 'price_modifier' => 150.00, 'sort_order' => 2]);
        $itemChickenBiryani->addonGroups()->attach($groupBiryaniSides->id);

        // Breads
        $itemGarlicNaan = MenuItem::create([
            'restaurant_id' => $restaurant->id,
            'category_id' => $catBreads->id,
            'name' => 'Crisp Garlic Naan',
            'description' => 'Fine flour dough topped with minced roasted garlic, fresh coriander leaves, and brushed with butter.',
            'base_price' => 65.00,
            'image_url' => 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=600&h=400&q=80',
            'food_type' => 'veg',
            'is_available' => true,
            'prep_time_minutes' => 8,
            'spice_level' => 1,
            'is_featured' => false,
            'sort_order' => 1,
        ]);

        $itemButterRoti = MenuItem::create([
            'restaurant_id' => $restaurant->id,
            'category_id' => $catBreads->id,
            'name' => 'Tandoori Butter Roti',
            'description' => 'Stone-ground whole wheat roti puffed inside clay tandoor and glazed with melted butter.',
            'base_price' => 30.00,
            'image_url' => 'https://images.unsplash.com/photo-1505253758473-96b3015f240a?auto=format&fit=crop&w=600&h=400&q=80',
            'food_type' => 'veg',
            'is_available' => true,
            'prep_time_minutes' => 6,
            'spice_level' => 1,
            'is_featured' => false,
            'sort_order' => 2,
        ]);

        // Beverages
        $itemColdCoffee = MenuItem::create([
            'restaurant_id' => $restaurant->id,
            'category_id' => $catDrinks->id,
            'name' => 'Signature Roasted Cold Coffee',
            'description' => 'Double shot espresso shaken with full-cream milk and creamy froth, topped with cocoa powder.',
            'base_price' => 130.00,
            'image_url' => 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=600&h=400&q=80',
            'food_type' => 'veg',
            'is_available' => true,
            'prep_time_minutes' => 6,
            'spice_level' => 1,
            'is_featured' => true,
            'sort_order' => 1,
        ]);

        $itemMangoLassi = MenuItem::create([
            'restaurant_id' => $restaurant->id,
            'category_id' => $catDrinks->id,
            'name' => 'Alphonso Mango Lassi',
            'description' => 'Thick creamy yoghurt blended with sweet Ratnagiri Alphonso mango pulp and crushed pistachios.',
            'base_price' => 110.00,
            'image_url' => 'https://images.unsplash.com/photo-1546173159-315724a31696?auto=format&fit=crop&w=600&h=400&q=80',
            'food_type' => 'veg',
            'is_available' => true,
            'prep_time_minutes' => 5,
            'spice_level' => 1,
            'is_featured' => false,
            'sort_order' => 2,
        ]);

        // Desserts
        $itemGulabJamun = MenuItem::create([
            'restaurant_id' => $restaurant->id,
            'category_id' => $catDesserts->id,
            'name' => 'Hot Gulab Jamun (2 Pcs)',
            'description' => 'Soft khoya dumplings deep fried and soaked in warm rosewater and saffron sugar syrup.',
            'base_price' => 90.00,
            'image_url' => 'https://images.unsplash.com/photo-1541832676-9b763b0239ab?auto=format&fit=crop&w=600&h=400&q=80',
            'food_type' => 'veg',
            'is_available' => true,
            'prep_time_minutes' => 5,
            'spice_level' => 1,
            'is_featured' => true,
            'sort_order' => 1,
        ]);

        // 10. Sample Active Table Session for Table T-01
        $tableT1 = $tables['T-01'];
        $sessionT1 = TableSession::create([
            'restaurant_id' => $restaurant->id,
            'table_id' => $tableT1->id,
            'session_code' => 'SESS-' . strtoupper(Str::random(8)),
            'status' => 'active',
            'started_at' => now()->subMinutes(35),
            'total_orders_count' => 1,
            'total_amount' => 771.75, // (380 + 280 + 65) + 5% tax
        ]);

        // Sample Order on T-01 (Status: Preparing)
        $subtotal = 380.00 + 280.00 + 65.00;
        $tax = round($subtotal * 0.05, 2);
        $total = $subtotal + $tax;

        $order1 = Order::create([
            'restaurant_id' => $restaurant->id,
            'table_id' => $tableT1->id,
            'table_session_id' => $sessionT1->id,
            'order_number' => 'TF-' . now()->format('Ymd') . '-001',
            'order_source' => 'customer_qr',
            'customer_name' => 'Aditya Malhotra',
            'customer_phone' => '+91 99887 76655',
            'subtotal' => $subtotal,
            'tax_amount' => $tax,
            'service_charge' => 0.00,
            'total_amount' => $total,
            'payment_status' => 'unpaid',
            'fulfillment_status' => 'preparing',
            'notes' => 'Please keep the butter chicken medium spicy, not too sweet.',
            'idempotency_key' => 'idem-seed-order-001',
        ]);

        $item1 = OrderItem::create([
            'order_id' => $order1->id,
            'menu_item_id' => $itemButterChicken->id,
            'item_name' => 'Murgh Makhani (Butter Chicken)',
            'base_price' => 380.00,
            'quantity' => 1,
            'variant_name' => 'Boneless Half (500ml)',
            'variant_price' => 0.00,
            'addons_total' => 0.00,
            'subtotal' => 380.00,
            'notes' => null,
        ]);

        $item2 = OrderItem::create([
            'order_id' => $order1->id,
            'menu_item_id' => $itemPaneerTikka->id,
            'item_name' => 'Paneer Tikka Char-Grilled',
            'base_price' => 280.00,
            'quantity' => 1,
            'variant_name' => 'Regular Portion (6 pcs)',
            'variant_price' => 0.00,
            'addons_total' => 0.00,
            'subtotal' => 280.00,
            'notes' => null,
        ]);

        $item3 = OrderItem::create([
            'order_id' => $order1->id,
            'menu_item_id' => $itemGarlicNaan->id,
            'item_name' => 'Crisp Garlic Naan',
            'base_price' => 65.00,
            'quantity' => 1,
            'variant_name' => null,
            'variant_price' => 0.00,
            'addons_total' => 0.00,
            'subtotal' => 65.00,
            'notes' => 'Well done and crisp',
        ]);

        // Order Status History
        OrderStatusHistory::create([
            'order_id' => $order1->id,
            'previous_status' => null,
            'new_status' => 'placed',
            'changed_by' => null,
            'notes' => 'Customer submitted order via QR code',
            'created_at' => now()->subMinutes(25),
        ]);
        OrderStatusHistory::create([
            'order_id' => $order1->id,
            'previous_status' => 'placed',
            'new_status' => 'accepted',
            'changed_by' => $manager->id,
            'notes' => 'Order accepted by manager',
            'created_at' => now()->subMinutes(22),
        ]);
        OrderStatusHistory::create([
            'order_id' => $order1->id,
            'previous_status' => 'accepted',
            'new_status' => 'preparing',
            'changed_by' => $kitchen->id,
            'notes' => 'Kitchen started preparation',
            'created_at' => now()->subMinutes(18),
        ]);

        // Kitchen Ticket for Order 1
        KitchenTicket::create([
            'restaurant_id' => $restaurant->id,
            'order_id' => $order1->id,
            'ticket_number' => 'KOT-001',
            'status' => 'preparing',
            'started_at' => now()->subMinutes(18),
        ]);

        // Sample Waiter Request on Table T-03 (Awaiting Water)
        $tableT3 = $tables['T-03'];
        $sessionT3 = TableSession::create([
            'restaurant_id' => $restaurant->id,
            'table_id' => $tableT3->id,
            'session_code' => 'SESS-' . strtoupper(Str::random(8)),
            'status' => 'active',
            'started_at' => now()->subMinutes(15),
            'total_orders_count' => 0,
            'total_amount' => 0.00,
        ]);

        WaiterRequest::create([
            'restaurant_id' => $restaurant->id,
            'table_id' => $tableT3->id,
            'table_session_id' => $sessionT3->id,
            'request_type' => 'request_water',
            'status' => 'pending',
            'notes' => 'Please bring cold drinking water and 2 extra glasses.',
        ]);

        // Sample Completed Order on Table G-01
        $tableG1 = $tables['G-01'];
        $sessionG1 = TableSession::create([
            'restaurant_id' => $restaurant->id,
            'table_id' => $tableG1->id,
            'session_code' => 'SESS-' . strtoupper(Str::random(8)),
            'status' => 'active',
            'started_at' => now()->subMinutes(50),
            'total_orders_count' => 1,
            'total_amount' => 456.75,
        ]);

        $order2Subtotal = 340.00 + 90.00 + 30.00; // Chicken biryani + gulab jamun + extra raita
        $order2Tax = round($order2Subtotal * 0.05, 2);
        $order2Total = $order2Subtotal + $order2Tax;

        $order2 = Order::create([
            'restaurant_id' => $restaurant->id,
            'table_id' => $tableG1->id,
            'table_session_id' => $sessionG1->id,
            'order_number' => 'TF-' . now()->format('Ymd') . '-002',
            'order_source' => 'customer_qr',
            'customer_name' => 'Meera Nair',
            'customer_phone' => '+91 97766 55443',
            'subtotal' => $order2Subtotal,
            'tax_amount' => $order2Tax,
            'service_charge' => 0.00,
            'total_amount' => $order2Total,
            'payment_status' => 'paid',
            'fulfillment_status' => 'served',
            'notes' => null,
            'idempotency_key' => 'idem-seed-order-002',
            'created_at' => now()->subMinutes(45),
            'updated_at' => now()->subMinutes(10),
        ]);

        OrderItem::create([
            'order_id' => $order2->id,
            'menu_item_id' => $itemChickenBiryani->id,
            'item_name' => 'Dum Pukht Chicken Biryani',
            'base_price' => 340.00,
            'quantity' => 1,
            'variant_name' => 'Regular (Serves 1-2, 2 pcs)',
            'variant_price' => 0.00,
            'addons_total' => 0.00,
            'subtotal' => 340.00,
            'notes' => null,
        ]);

        OrderItem::create([
            'order_id' => $order2->id,
            'menu_item_id' => $itemGulabJamun->id,
            'item_name' => 'Hot Gulab Jamun (2 Pcs)',
            'base_price' => 90.00,
            'quantity' => 1,
            'variant_name' => null,
            'variant_price' => 0.00,
            'addons_total' => 0.00,
            'subtotal' => 90.00,
            'notes' => null,
        ]);

        // Payment record for Order 2
        RestaurantPayment::create([
            'restaurant_id' => $restaurant->id,
            'table_session_id' => $sessionG1->id,
            'order_id' => $order2->id,
            'amount' => $order2Total,
            'payment_method' => 'upi',
            'status' => 'completed',
            'transaction_ref' => 'UPI/GPay/438927164928',
            'recorded_by' => $cashier->id,
            'notes' => 'Customer scanned UPI QR at billing desk',
        ]);

        // 11. Onboarding Tasks (Marked as complete for demo restaurant)
        $steps = [
            'restaurant_details',
            'branding_configured',
            'menu_uploaded',
            'tables_created',
            'staff_invited',
            'test_order_verified',
            'go_live_activated',
        ];

        foreach ($steps as $st) {
            OnboardingTask::create([
                'restaurant_id' => $restaurant->id,
                'step_name' => $st,
                'status' => 'completed',
                'completed_at' => now()->subDays(2),
            ]);
        }

        // 12. Support Ticket for Super Admin Console
        $ticket = SupportTicket::create([
            'ticket_number' => 'TICK-SRXT-2026-001',
            'restaurant_id' => $restaurant->id,
            'user_id' => $owner->id,
            'subject' => 'Request for thermal printer integration guidance',
            'description' => 'Hello Softrenix team, we are excited about the upcoming TableFlow POS launch. Could you clarify which thermal receipt printers (EPSON / TVS) will be natively supported?',
            'priority' => 'medium',
            'status' => 'open',
            'assigned_admin_id' => $superAdmin->id,
        ]);

        SupportTicketMessage::create([
            'support_ticket_id' => $ticket->id,
            'user_id' => $owner->id,
            'message' => 'Hello Softrenix team, we are excited about the upcoming TableFlow POS launch. Could you clarify which thermal receipt printers (EPSON / TVS) will be natively supported?',
            'is_staff_reply' => false,
        ]);

        SupportTicketMessage::create([
            'support_ticket_id' => $ticket->id,
            'user_id' => $superAdmin->id,
            'message' => 'Hi Abhinandan, thank you for reaching out! TableFlow POS will support ESC/POS standard USB and LAN/Wi-Fi printers, including Epson TM-T82 and TVS RP-3160 Star. We will share test profiles shortly.',
            'is_staff_reply' => true,
        ]);

        // 13. Audit Log
        AuditLog::create([
            'restaurant_id' => $restaurant->id,
            'user_id' => $owner->id,
            'action' => 'restaurant.registered',
            'entity_type' => 'Restaurant',
            'entity_id' => $restaurant->id,
            'ip_address' => '127.0.0.1',
            'details' => ['message' => 'Self-service registration completed with 14-day trial activated.'],
        ]);
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MenuCategory;
use App\Models\MenuItem;
use App\Models\OnboardingTask;
use App\Models\RestaurantArea;
use App\Models\RestaurantTable;
use App\Models\RestaurantUser;
use App\Models\TableQrToken;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class OnboardingController extends Controller
{
    private function markTask(int $restaurantId, string $stepName): void
    {
        OnboardingTask::updateOrCreate(
            ['restaurant_id' => $restaurantId, 'step_name' => $stepName],
            ['status' => 'completed', 'completed_at' => now()]
        );
    }

    public function status(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $user = $request->user();

        $tasks = OnboardingTask::where('restaurant_id', $restaurant->id)->get();
        $total = max(1, $tasks->count());
        $completed = $tasks->where('status', 'completed')->count();

        return response()->json([
            'restaurant' => $restaurant,
            'email_verified' => (bool) $user->email_verified_at,
            'tasks' => $tasks,
            'completion_percentage' => (int) round(($completed / $total) * 100),
            'counts' => [
                'categories' => MenuCategory::where('restaurant_id', $restaurant->id)->count(),
                'items' => MenuItem::where('restaurant_id', $restaurant->id)->count(),
                'tables' => RestaurantTable::where('restaurant_id', $restaurant->id)->count(),
                'staff' => RestaurantUser::where('restaurant_id', $restaurant->id)->where('role', '!=', 'owner')->count(),
            ],
        ]);
    }

    public function saveDetails(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $validated = $request->validate([
            'name' => 'required|string|max:191',
            'restaurant_type' => 'nullable|string|max:100',
            'cuisine_type' => 'nullable|string|max:150',
            'address' => 'nullable|string|max:500',
            'city' => 'required|string|max:100',
            'state' => 'required|string|max:100',
            'pincode' => 'nullable|string|max:20',
            'phone' => 'required|string|max:32',
            'description' => 'nullable|string|max:500',
        ]);

        $restaurant->update($validated);
        $this->markTask($restaurant->id, 'restaurant_details');

        return response()->json([
            'message' => 'Restaurant details saved.',
            'restaurant' => $restaurant->fresh(),
        ]);
    }

    public function saveBranding(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $validated = $request->validate([
            'brand_color' => 'required|string|max:16',
            'logo_url' => 'nullable|url:http,https|max:2048',
        ]);

        $restaurant->update($validated);
        $this->markTask($restaurant->id, 'branding_configured');

        return response()->json([
            'message' => 'Branding configuration saved.',
            'restaurant' => $restaurant->fresh(),
        ]);
    }

    public function saveMenuStarter(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $validated = $request->validate([
            'category_name' => 'required|string|max:100',
            'item_name' => 'required|string|max:191',
            'base_price' => 'required|numeric|min:0',
            'food_type' => 'required|in:veg,non_veg,egg',
            'description' => 'nullable|string|max:500',
        ]);

        $item = DB::transaction(function () use ($restaurant, $validated) {
            $category = MenuCategory::firstOrCreate(
                ['restaurant_id' => $restaurant->id, 'name' => $validated['category_name']],
                ['sort_order' => 1, 'is_active' => true]
            );

            return MenuItem::create([
                'restaurant_id' => $restaurant->id,
                'category_id' => $category->id,
                'name' => $validated['item_name'],
                'base_price' => $validated['base_price'],
                'food_type' => $validated['food_type'],
                'description' => $validated['description'] ?? null,
                'is_available' => true,
            ]);
        });

        Cache::forget("public_menu_{$restaurant->id}");
        $this->markTask($restaurant->id, 'menu_uploaded');

        return response()->json([
            'message' => 'Starter menu category and dish created.',
            'item' => $item,
        ], 201);
    }

    public function saveTablesStarter(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $sub = $request->attributes->get('subscription');

        $validated = $request->validate([
            'area_name' => 'required|string|max:100',
            'table_count' => 'required|integer|min:1|max:30',
            'seating_capacity' => 'nullable|integer|min:1|max:20',
        ]);

        $maxTables = $sub?->plan?->max_tables;
        $existingCount = RestaurantTable::where('restaurant_id', $restaurant->id)->count();
        if ($maxTables !== null && ($existingCount + $validated['table_count']) > $maxTables) {
            return response()->json([
                'message' => "Your plan supports up to {$maxTables} tables."
            ], 403);
        }

        $created = DB::transaction(function () use ($restaurant, $validated, $existingCount) {
            $area = RestaurantArea::firstOrCreate(
                ['restaurant_id' => $restaurant->id, 'name' => $validated['area_name']],
                ['sort_order' => 1]
            );

            $tables = [];
            for ($i = 1; $i <= $validated['table_count']; $i++) {
                $num = $existingCount + $i;
                $label = 'T-' . str_pad((string) $num, 2, '0', STR_PAD_LEFT);
                $table = RestaurantTable::create([
                    'restaurant_id' => $restaurant->id,
                    'area_id' => $area->id,
                    'table_number' => $label,
                    'seating_capacity' => $validated['seating_capacity'] ?? 4,
                    'status' => 'available',
                    'is_active' => true,
                ]);
                TableQrToken::create([
                    'restaurant_id' => $restaurant->id,
                    'table_id' => $table->id,
                    'secure_token' => Str::random(24),
                    'is_active' => true,
                ]);
                $tables[] = $table->load('activeQrToken');
            }
            return $tables;
        });

        $this->markTask($restaurant->id, 'tables_created');

        return response()->json([
            'message' => count($created) . ' tables and QR codes generated.',
            'tables' => $created,
        ], 201);
    }

    public function saveStaffStarter(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        if ($request->boolean('skip')) {
            $this->markTask($restaurant->id, 'staff_invited');
            return response()->json(['message' => 'Staff step skipped.']);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:191',
            'email' => 'required|email',
            'role' => 'required|in:manager,cashier,waiter,kitchen',
            'password' => 'required|string|min:8',
        ]);

        $user = User::firstOrCreate(
            ['email' => $validated['email']],
            [
                'name' => $validated['name'],
                'password' => Hash::make($validated['password']),
                'is_platform_admin' => false,
                'is_active' => true,
                'email_verified_at' => now(),
            ]
        );

        RestaurantUser::firstOrCreate(
            ['restaurant_id' => $restaurant->id, 'user_id' => $user->id],
            ['role' => $validated['role'], 'status' => 'active']
        );

        $this->markTask($restaurant->id, 'staff_invited');

        return response()->json(['message' => 'Staff member added.'], 201);
    }

    public function complete(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $restaurant->update(['onboarding_completed_at' => now()]);
        $this->markTask($restaurant->id, 'go_live_activated');

        return response()->json([
            'message' => 'Onboarding completed! Your restaurant is live.',
            'restaurant' => $restaurant->fresh(),
        ]);
    }
}

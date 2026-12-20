<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\OnboardingTask;
use App\Models\Plan;
use App\Models\Restaurant;
use App\Models\RestaurantArea;
use App\Models\RestaurantTable;
use App\Models\RestaurantUser;
use App\Models\Subscription;
use App\Models\TableQrToken;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Self-service restaurant owner registration with 30-day trial
     */
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'restaurant_name' => 'required|string|max:191',
            'name' => 'required|string|max:191',
            'email' => 'required|email|unique:users,email',
            'phone' => 'required|string|max:32',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'],
            'password' => Hash::make($validated['password']),
            'is_platform_admin' => false,
            'is_active' => true,
            'email_verified_at' => now(), // instant verification for demo / streamlined flow
        ]);

        // Generate URL-friendly slug
        $baseSlug = Str::slug($validated['restaurant_name']);
        $slug = $baseSlug;
        $counter = 1;
        while (Restaurant::where('slug', $slug)->exists()) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }

        $restaurant = Restaurant::create([
            'name' => $validated['restaurant_name'],
            'slug' => $slug,
            'owner_id' => $user->id,
            'email' => $validated['email'],
            'phone' => $validated['phone'],
            'brand_color' => '#203829',
            'currency' => 'INR',
            'timezone' => 'Asia/Kolkata',
            'tax_percentage' => 5.00,
            'service_charge_percentage' => 0.00,
            'is_order_acceptance_active' => true,
            'status' => 'trial',
            'trial_ends_at' => now()->addDays(30),
        ]);

        // Assign Owner role
        RestaurantUser::create([
            'restaurant_id' => $restaurant->id,
            'user_id' => $user->id,
            'role' => 'owner',
            'status' => 'active',
        ]);

        // Provision 30-day trial subscription
        $plan = Plan::where('code', 'tableflow_qr')->first() ?? Plan::first();
        if ($plan) {
            Subscription::create([
                'restaurant_id' => $restaurant->id,
                'plan_id' => $plan->id,
                'status' => 'trial',
                'trial_starts_at' => now(),
                'trial_ends_at' => now()->addDays(30),
                'current_period_start' => now(),
                'current_period_end' => now()->addDays(30),
            ]);
        }

        // Initialize default Main Hall & 2 sample tables
        $area = RestaurantArea::create([
            'restaurant_id' => $restaurant->id,
            'name' => 'Main Hall',
            'sort_order' => 1,
        ]);

        for ($i = 1; $i <= 2; $i++) {
            $table = RestaurantTable::create([
                'restaurant_id' => $restaurant->id,
                'area_id' => $area->id,
                'table_number' => "T-0{$i}",
                'seating_capacity' => 4,
                'status' => 'available',
                'is_active' => true,
            ]);

            TableQrToken::create([
                'restaurant_id' => $restaurant->id,
                'table_id' => $table->id,
                'secure_token' => Str::random(24),
                'is_active' => true,
            ]);
        }

        // Setup onboarding tasks
        $steps = ['restaurant_details', 'branding_configured', 'menu_uploaded', 'tables_created', 'staff_invited', 'test_order_verified', 'go_live_activated'];
        foreach ($steps as $st) {
            OnboardingTask::create([
                'restaurant_id' => $restaurant->id,
                'step_name' => $st,
                'status' => ($st === 'restaurant_details' || $st === 'tables_created') ? 'completed' : 'pending',
                'completed_at' => ($st === 'restaurant_details' || $st === 'tables_created') ? now() : null,
            ]);
        }

        AuditLog::create([
            'restaurant_id' => $restaurant->id,
            'user_id' => $user->id,
            'action' => 'restaurant.registered',
            'ip_address' => $request->ip(),
            'details' => ['message' => 'New restaurant registered with 30-day trial.'],
        ]);

        $token = $user->createToken('tableflow_auth_token')->plainTextToken;

        return response()->json([
            'message' => 'Restaurant and owner account created successfully.',
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'is_platform_admin' => $user->is_platform_admin,
            ],
            'restaurant' => $restaurant,
            'role' => 'owner',
        ], 201);
    }

    /**
     * Authenticate user and return token and restaurant context
     */
    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials do not match our records.'],
            ]);
        }

        if (!$user->is_active) {
            return response()->json(['message' => 'This account has been deactivated. Please contact support.'], 403);
        }

        $token = $user->createToken('tableflow_auth_token')->plainTextToken;

        // Platform Super Admin
        if ($user->is_platform_admin) {
            return response()->json([
                'token' => $token,
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'is_platform_admin' => true,
                ],
                'role' => 'super_admin',
                'restaurants' => Restaurant::select('id', 'name', 'slug', 'status')->get(),
                'active_restaurant' => null,
            ]);
        }

        // Restaurant User: fetch accessible restaurants
        $memberships = RestaurantUser::with('restaurant')
            ->where('user_id', $user->id)
            ->where('status', 'active')
            ->get();

        if ($memberships->isEmpty()) {
            return response()->json(['message' => 'No active restaurant associated with this user.'], 403);
        }

        $first = $memberships->first();
        $restaurant = $first->restaurant;

        // Check if 30-day free trial has expired without an active paid subscription
        $isTrialExpired = false;
        if ($restaurant->status === 'expired') {
            $isTrialExpired = true;
        } elseif ($restaurant->trial_ends_at && \Carbon\Carbon::parse($restaurant->trial_ends_at)->isPast()) {
            $hasPaidSub = Subscription::where('restaurant_id', $restaurant->id)
                ->where('status', 'active')
                ->where('current_period_end', '>=', now())
                ->exists();

            if (!$hasPaidSub) {
                if ($restaurant->status !== 'expired') {
                    $restaurant->update(['status' => 'expired']);
                }
                $isTrialExpired = true;
            }
        }

        if ($isTrialExpired) {
            $user->tokens()->where('name', 'tableflow_auth_token')->delete();

            return response()->json([
                'message' => 'Subscription Pending: Your 30-day free trial has concluded. Please subscribe to your 1st-year package to continue accessing TableFlow QR.',
                'subscription_pending' => true,
                'restaurant' => [
                    'id' => $restaurant->id,
                    'name' => $restaurant->name,
                    'slug' => $restaurant->slug,
                    'trial_ends_at' => $restaurant->trial_ends_at,
                ],
                'pricing' => [
                    'package_name' => '1st Year Software License & Setup',
                    'base_price' => 5499.00,
                    'gst_rate' => 18,
                    'gst_amount' => 989.82,
                    'total_amount' => 6488.82,
                    'upi_id' => 'softrenixtechnologies@upi',
                ],
            ], 403);
        }

        return response()->json([
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'is_platform_admin' => false,
            ],
            'role' => $first->role,
            'active_restaurant' => $restaurant,
            'restaurants' => $memberships->map(function ($m) {
                return [
                    'id' => $m->restaurant->id,
                    'name' => $m->restaurant->name,
                    'slug' => $m->restaurant->slug,
                    'role' => $m->role,
                    'status' => $m->restaurant->status,
                ];
            }),
        ]);
    }

    /**
     * Get currently authenticated user details
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->is_platform_admin) {
            return response()->json([
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'is_platform_admin' => true,
                ],
                'role' => 'super_admin',
                'restaurants' => Restaurant::select('id', 'name', 'slug', 'status')->get(),
                'active_restaurant' => null,
            ]);
        }

        $targetRestaurantId = $request->header('X-Restaurant-ID');
        $memberships = RestaurantUser::with('restaurant')
            ->where('user_id', $user->id)
            ->where('status', 'active')
            ->get();

        $activeMembership = null;
        if ($targetRestaurantId) {
            $activeMembership = $memberships->firstWhere('restaurant_id', $targetRestaurantId);
        }
        if (!$activeMembership && $memberships->isNotEmpty()) {
            $activeMembership = $memberships->first();
        }

        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'is_platform_admin' => false,
            ],
            'role' => $activeMembership ? $activeMembership->role : null,
            'active_restaurant' => $activeMembership ? $activeMembership->restaurant : null,
            'restaurants' => $memberships->map(function ($m) {
                return [
                    'id' => $m->restaurant->id,
                    'name' => $m->restaurant->name,
                    'slug' => $m->restaurant->slug,
                    'role' => $m->role,
                    'status' => $m->restaurant->status,
                ];
            }),
        ]);
    }

    /**
     * Logout and revoke tokens
     */
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out successfully.']);
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Restaurant;
use App\Models\RestaurantUser;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class RestaurantSettingsController extends Controller
{
    /**
     * Get restaurant profile, branding, taxes, and staff
     */
    public function index(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        $staff = RestaurantUser::with('user')
            ->where('restaurant_id', $restaurant->id)
            ->get()
            ->map(function ($su) {
                return [
                    'id' => $su->id,
                    'user_id' => $su->user->id,
                    'name' => $su->user->name,
                    'email' => $su->user->email,
                    'phone' => $su->user->phone,
                    'role' => $su->role,
                    'status' => $su->status,
                    'created_at' => $su->created_at,
                ];
            });

        return response()->json([
            'restaurant' => $restaurant,
            'staff' => $staff,
        ]);
    }

    /**
     * Update restaurant profile, brand colors, tax & service charges
     */
    public function updateProfile(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:191',
            'email' => 'sometimes|required|email',
            'phone' => 'sometimes|required|string|max:32',
            'address' => 'nullable|string|max:500',
            'city' => 'nullable|string|max:100',
            'state' => 'nullable|string|max:100',
            'pincode' => 'nullable|string|max:20',
            'logo_url' => 'nullable|string',
            'cover_url' => 'nullable|string',
            'brand_color' => 'nullable|string|max:16',
            'tax_percentage' => 'nullable|numeric|min:0|max:30',
            'service_charge_percentage' => 'nullable|numeric|min:0|max:20',
            'is_order_acceptance_active' => 'nullable|boolean',
            'opening_hours' => 'nullable|array',
        ]);

        $restaurant->update($validated);

        return response()->json([
            'message' => 'Restaurant settings updated successfully.',
            'restaurant' => $restaurant,
        ]);
    }

    /**
     * Upload and update restaurant logo
     */
    public function uploadLogo(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        if ($request->hasFile('logo')) {
            // SVG excluded intentionally to prevent Stored XSS
            $request->validate([
                'logo' => 'required|image|mimes:jpeg,png,jpg,webp,gif|max:5120',
            ]);

            $file = $request->file('logo');
            $filename = 'logo_' . Str::random(16) . '.' . $file->getClientOriginalExtension();
            $destinationPath = public_path("uploads/tenants/{$restaurant->id}/logos");

            if (!file_exists($destinationPath)) {
                mkdir($destinationPath, 0755, true);
            }

            $file->move($destinationPath, $filename);
            $url = url("uploads/tenants/{$restaurant->id}/logos/" . $filename);

            $restaurant->update(['logo_url' => $url]);

            return response()->json([
                'message' => 'Restaurant logo uploaded successfully.',
                'logo_url' => $url,
                'restaurant' => $restaurant,
            ]);
        }

        // Alternatively accept safe HTTP/HTTPS URL
        $validated = $request->validate([
            'logo_url' => 'required|url:http,https|max:2048',
        ]);

        $restaurant->update(['logo_url' => $validated['logo_url']]);

        return response()->json([
            'message' => 'Restaurant logo updated successfully.',
            'logo_url' => $validated['logo_url'],
            'restaurant' => $restaurant,
        ]);
    }

    /**
     * Invite staff member to restaurant (with plan staff limit enforcement)
     */
    public function inviteStaff(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $sub = $request->attributes->get('subscription');

        $validated = $request->validate([
            'name' => 'required|string|max:191',
            'email' => 'required|email',
            'phone' => 'nullable|string|max:32',
            'role' => 'required|in:manager,cashier,waiter,kitchen',
            'password' => 'required|string|min:8',
        ]);

        $maxStaff = $sub?->plan?->max_staff;
        if ($maxStaff !== null) {
            $currentStaffCount = RestaurantUser::where('restaurant_id', $restaurant->id)
                ->where('role', '!=', 'owner')
                ->count();
            if ($currentStaffCount >= $maxStaff) {
                return response()->json([
                    'message' => "Plan limit reached: Your {$sub->plan->name} plan allows up to {$maxStaff} staff accounts (excluding owner)."
                ], 403);
            }
        }

        // Find or create user account
        $user = User::where('email', $validated['email'])->first();
        if (!$user) {
            $user = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'phone' => $validated['phone'] ?? null,
                'password' => Hash::make($validated['password']),
                'is_platform_admin' => false,
                'is_active' => true,
                'email_verified_at' => now(),
            ]);
        }

        // Check if already assigned
        $existing = RestaurantUser::where('restaurant_id', $restaurant->id)
            ->where('user_id', $user->id)
            ->first();

        if ($existing) {
            return response()->json(['message' => 'User is already a member of this restaurant staff.'], 422);
        }

        $staffRecord = RestaurantUser::create([
            'restaurant_id' => $restaurant->id,
            'user_id' => $user->id,
            'role' => $validated['role'],
            'status' => 'active',
        ]);

        return response()->json([
            'message' => "Staff member {$user->name} invited as {$validated['role']}.",
            'staff' => [
                'id' => $staffRecord->id,
                'user_id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $staffRecord->role,
                'status' => $staffRecord->status,
            ],
        ], 201);
    }

    /**
     * Remove or disable staff member
     */
    public function removeStaff(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        $staffRecord = RestaurantUser::where('restaurant_id', $restaurant->id)->findOrFail($id);

        if ($staffRecord->role === 'owner') {
            return response()->json(['message' => 'Cannot remove restaurant owner.'], 403);
        }

        $staffRecord->delete();

        return response()->json(['message' => 'Staff access revoked successfully.']);
    }
}

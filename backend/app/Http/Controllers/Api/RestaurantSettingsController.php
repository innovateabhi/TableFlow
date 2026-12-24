<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Restaurant;
use App\Models\RestaurantUser;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class RestaurantSettingsController extends Controller
{
    private function getScopeRestaurantIds(Restaurant $restaurant): array
    {
        if (!empty($restaurant->organization_id)) {
            return Restaurant::where('organization_id', $restaurant->organization_id)
                ->pluck('id')
                ->all();
        }
        return [$restaurant->id];
    }

    /**
     * Get restaurant profile, branding, taxes, and staff
     */
    public function index(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $sub = $request->attributes->get('subscription');
        $plan = $sub?->plan;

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

        $scopeIds = $this->getScopeRestaurantIds($restaurant);
        $waiterKitchenUsed = RestaurantUser::whereIn('restaurant_id', $scopeIds)
            ->whereIn('role', ['waiter', 'kitchen'])
            ->where('status', 'active')
            ->count();
        $cashierUsed = RestaurantUser::whereIn('restaurant_id', $scopeIds)
            ->where('role', 'cashier')
            ->where('status', 'active')
            ->count();
        $managerUsed = RestaurantUser::whereIn('restaurant_id', $scopeIds)
            ->where('role', 'manager')
            ->where('status', 'active')
            ->count();

        $assistanceBase = \App\Models\WaiterRequest::where('restaurant_id', $restaurant->id)
            ->where('created_at', '>=', now()->subDays(30));

        $avgAckSeconds = (int) round(
            (clone $assistanceBase)
                ->whereNotNull('acknowledged_at')
                ->selectRaw('AVG(TIMESTAMPDIFF(SECOND, created_at, acknowledged_at)) as avg_sec')
                ->value('avg_sec') ?? 0
        );

        $assistanceAnalytics = [
            'total_30d' => (clone $assistanceBase)->count(),
            'pending_now' => \App\Models\WaiterRequest::where('restaurant_id', $restaurant->id)->where('status', 'pending')->count(),
            'urgent_30d' => (clone $assistanceBase)->where('priority', 'critical')->count(),
            'avg_ack_seconds' => $avgAckSeconds,
            'by_type' => [
                'call_waiter' => (clone $assistanceBase)->where('request_type', 'call_waiter')->count(),
                'request_water' => (clone $assistanceBase)->where('request_type', 'request_water')->count(),
                'request_bill' => (clone $assistanceBase)->where('request_type', 'request_bill')->count(),
                'urgent_assistance' => (clone $assistanceBase)->where('request_type', 'urgent_assistance')->count(),
            ],
        ];

        return response()->json([
            'restaurant' => $restaurant,
            'staff' => $staff,
            'staff_usage' => [
                'plan_name' => $plan?->name,
                'plan_code' => $plan?->code,
                'waiter_kitchen_used' => $waiterKitchenUsed,
                'waiter_kitchen_limit' => $plan?->max_waiter_kitchen,
                'cashier_used' => $cashierUsed,
                'cashier_limit' => $plan?->max_cashiers,
                'manager_used' => $managerUsed,
                'manager_limit' => $plan?->max_managers,
            ],
            'assistance_analytics' => $assistanceAnalytics,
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
            'assistance_enabled' => 'nullable|boolean',
            'assistance_config' => 'nullable|array',
            'assistance_config.disabled_types' => 'nullable|array',
            'assistance_config.cooldown_seconds' => 'nullable|integer|min:10|max:600',
            'assistance_config.escalation_minutes' => 'nullable|integer|min:1|max:60',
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

        $plan = $sub?->plan;

        return DB::transaction(function () use ($restaurant, $plan, $validated) {
            // Lock restaurant row to prevent concurrent requests from bypassing staff limits
            Restaurant::where('id', $restaurant->id)->lockForUpdate()->first();
            $scopeIds = $this->getScopeRestaurantIds($restaurant);

            if (in_array($validated['role'], ['waiter', 'kitchen'], true)) {
                $limit = $plan?->max_waiter_kitchen;
                $used = RestaurantUser::whereIn('restaurant_id', $scopeIds)
                    ->whereIn('role', ['waiter', 'kitchen'])
                    ->where('status', 'active')
                    ->count();
                if ($limit !== null && $used >= $limit) {
                    return response()->json([
                        'message' => "Plan limit reached: Your {$plan->name} plan allows up to {$limit} active waiter & kitchen staff accounts combined."
                    ], 403);
                }
                if ($limit === null && $used >= 200) {
                    return response()->json([
                        'message' => 'Maximum safety limit of 200 active waiter & kitchen accounts reached.'
                    ], 403);
                }
            } else {
                $roleLimitMap = [
                    'manager' => $plan?->max_managers,
                    'cashier' => $plan?->max_cashiers,
                ];
                $roleLimit = $roleLimitMap[$validated['role']] ?? null;
                if ($roleLimit !== null) {
                    $currentRoleCount = RestaurantUser::whereIn('restaurant_id', $scopeIds)
                        ->where('role', $validated['role'])
                        ->where('status', 'active')
                        ->count();
                    if ($currentRoleCount >= $roleLimit) {
                        return response()->json([
                            'message' => "Plan limit reached: Your {$plan->name} plan allows up to {$roleLimit} active {$validated['role']} account(s)."
                        ], 403);
                    }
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
        });
    }

    /**
     * Edit staff details, role, status (suspend/activate), or reset password
     */
    public function updateStaff(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $sub = $request->attributes->get('subscription');

        $staffRecord = RestaurantUser::with('user')
            ->where('restaurant_id', $restaurant->id)
            ->findOrFail($id);

        if ($staffRecord->role === 'owner') {
            return response()->json(['message' => 'Owner account must be managed from Profile Settings.'], 403);
        }

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:191',
            'phone' => 'nullable|string|max:32',
            'role' => 'sometimes|required|in:manager,cashier,waiter,kitchen',
            'status' => 'sometimes|required|in:active,suspended',
            'password' => 'nullable|string|min:8',
        ]);

        $targetRole = $validated['role'] ?? $staffRecord->role;
        $targetStatus = $validated['status'] ?? $staffRecord->status;

        return DB::transaction(function () use ($restaurant, $sub, $staffRecord, $validated, $targetRole, $targetStatus) {
            Restaurant::where('id', $restaurant->id)->lockForUpdate()->first();
            $scopeIds = $this->getScopeRestaurantIds($restaurant);
            $plan = $sub?->plan;

            $isBecomingActiveInBucket =
                $targetStatus === 'active' &&
                ($staffRecord->status !== 'active' || $targetRole !== $staffRecord->role);

            if ($isBecomingActiveInBucket) {
                if (in_array($targetRole, ['waiter', 'kitchen'], true)) {
                    $wasAlreadyInBucket = $staffRecord->status === 'active' && in_array($staffRecord->role, ['waiter', 'kitchen'], true);
                    if (!$wasAlreadyInBucket) {
                        $limit = $plan?->max_waiter_kitchen;
                        $used = RestaurantUser::whereIn('restaurant_id', $scopeIds)
                            ->whereIn('role', ['waiter', 'kitchen'])
                            ->where('status', 'active')
                            ->count();
                        if ($limit !== null && $used >= $limit) {
                            return response()->json([
                                'message' => "Plan limit reached: Your {$plan->name} plan allows up to {$limit} active waiter & kitchen staff accounts combined."
                            ], 403);
                        }
                    }
                } else {
                    $roleLimitMap = [
                        'manager' => $plan?->max_managers,
                        'cashier' => $plan?->max_cashiers,
                    ];
                    $roleLimit = $roleLimitMap[$targetRole] ?? null;
                    if ($roleLimit !== null) {
                        $currentRoleCount = RestaurantUser::whereIn('restaurant_id', $scopeIds)
                            ->where('role', $targetRole)
                            ->where('status', 'active')
                            ->count();
                        if ($currentRoleCount >= $roleLimit) {
                            return response()->json([
                                'message' => "Plan limit reached: Your {$plan->name} plan allows up to {$roleLimit} active {$targetRole} account(s)."
                            ], 403);
                        }
                    }
                }
            }

            if ($staffRecord->user) {
                $userUpdates = [];
                if (isset($validated['name'])) $userUpdates['name'] = $validated['name'];
                if (array_key_exists('phone', $validated)) $userUpdates['phone'] = $validated['phone'];
                if (!empty($validated['password'])) $userUpdates['password'] = Hash::make($validated['password']);
                if (!empty($userUpdates)) {
                    $staffRecord->user->update($userUpdates);
                }
            }

            $staffRecord->update(array_intersect_key($validated, array_flip(['role', 'status'])));

            return response()->json([
                'message' => 'Staff account updated successfully.',
                'staff' => $staffRecord->fresh('user'),
            ]);
        });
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

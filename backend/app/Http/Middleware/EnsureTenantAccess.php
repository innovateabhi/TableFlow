<?php

namespace App\Http\Middleware;

use App\Models\Restaurant;
use App\Models\RestaurantUser;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureTenantAccess
{
    public function handle(Request $request, Closure $next, ...$roles): Response
    {
        $user = $request->user();

        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        // Platform Super Admin has universal platform oversight
        if ($user->is_platform_admin) {
            $restaurantId = $request->header('X-Restaurant-ID') ?? $request->route('restaurantId');
            if ($restaurantId) {
                $restaurant = Restaurant::find($restaurantId);
                if ($restaurant) {
                    $request->attributes->set('restaurant', $restaurant);
                    $request->attributes->set('tenant_role', 'owner');
                }
            }
            return $next($request);
        }

        // Determine tenant restaurant id from header or route
        $restaurantId = $request->header('X-Restaurant-ID') ?? $request->route('restaurantId');

        if (!$restaurantId) {
            // Pick user's first active restaurant membership
            $membership = RestaurantUser::where('user_id', $user->id)
                ->where('status', 'active')
                ->first();

            if (!$membership) {
                return response()->json(['message' => 'No active restaurant assigned to this account.'], 403);
            }

            $restaurantId = $membership->restaurant_id;
        }

        // Verify explicit membership in this restaurant
        $membership = RestaurantUser::where('user_id', $user->id)
            ->where('restaurant_id', $restaurantId)
            ->where('status', 'active')
            ->first();

        if (!$membership) {
            return response()->json([
                'message' => 'Unauthorized tenant access. You do not belong to this restaurant.'
            ], 403);
        }

        $restaurant = Restaurant::find($restaurantId);
        if (!$restaurant) {
            return response()->json(['message' => 'Restaurant not found.'], 404);
        }

        // Role check if roles are specified
        if (!empty($roles) && !in_array($membership->role, $roles)) {
            return response()->json([
                'message' => 'Access denied: insufficient permissions for this operation.'
            ], 403);
        }

        $request->attributes->set('restaurant', $restaurant);
        $request->attributes->set('tenant_role', $membership->role);

        return $next($request);
    }
}

<?php

namespace App\Http\Middleware;

use App\Models\Restaurant;
use App\Models\RestaurantUser;
use App\Models\Subscription;
use Carbon\Carbon;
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
        if (!empty($roles) && !in_array($membership->role, $roles, true)) {
            return response()->json([
                'message' => 'Access denied: insufficient permissions for this operation.'
            ], 403);
        }

        // Authoritative subscription & 14-day trial status enforcement
        $sub = Subscription::with('plan')
            ->where('restaurant_id', $restaurant->id)
            ->latest('id')
            ->first();

        $isExpired = false;
        if ($restaurant->status === 'suspended' || ($sub && $sub->status === 'suspended')) {
            return response()->json([
                'message' => 'This restaurant account is currently suspended. Please contact Softrenix Support.',
                'subscription_suspended' => true,
            ], 403);
        }

        if ($restaurant->status === 'expired' || ($sub && in_array($sub->status, ['expired', 'cancelled'], true))) {
            $isExpired = true;
        } elseif ($sub && $sub->status === 'trial' && $sub->trial_ends_at && Carbon::parse($sub->trial_ends_at)->isPast()) {
            $sub->update(['status' => 'expired']);
            $restaurant->update(['status' => 'expired']);
            $isExpired = true;
        } elseif ($sub && $sub->status === 'active' && $sub->current_period_end && Carbon::parse($sub->current_period_end)->isPast()) {
            $sub->update(['status' => 'expired']);
            $restaurant->update(['status' => 'expired']);
            $isExpired = true;
        }

        // If expired, allow subscription renewal, billing history, and settlement of existing sessions/orders,
        // but block creating new menu items, new tables, staff invites, or non-settlement mutations.
        if ($isExpired) {
            $allowedWhenExpired = [
                'api/v1/dashboard',
                'api/v1/pulse',
                'api/v1/subscription',
                'api/v1/subscription/renew',
                'api/v1/orders',
                'api/v1/cashier/sessions',
                'api/v1/reports',
                'api/v1/reports/export/orders',
                'api/v1/settings',
                'api/v1/support',
            ];

            $path = $request->path();
            $isAllowedPath = in_array($path, $allowedWhenExpired, true)
                || preg_match('#^api/v1/orders/\d+(/payments|/status)?$#', $path)
                || preg_match('#^api/v1/tables/\d+/close-session$#', $path)
                || preg_match('#^api/v1/support(/\d+/reply)?$#', $path);

            if (!$isAllowedPath || ($request->isMethod('POST') && !str_contains($path, 'subscription/renew') && !str_contains($path, 'payments') && !str_contains($path, 'close-session') && !str_contains($path, 'support'))) {
                return response()->json([
                    'message' => 'Your trial or subscription has expired. Please renew your TableFlow subscription to continue managing menus, tables, and new orders.',
                    'subscription_expired' => true,
                ], 402);
            }
        }

        $request->attributes->set('restaurant', $restaurant);
        $request->attributes->set('tenant_role', $membership->role);
        $request->attributes->set('subscription', $sub);

        return $next($request);
    }
}

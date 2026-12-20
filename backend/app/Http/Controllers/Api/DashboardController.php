<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\KitchenTicket;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\RestaurantPayment;
use App\Models\RestaurantTable;
use App\Models\WaiterRequest;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    /**
     * Live Restaurant Operations Overview & KPI
     */
    public function index(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $today = Carbon::today();

        // Today's Orders & Values
        $todayOrders = Order::where('restaurant_id', $restaurant->id)
            ->whereDate('created_at', $today)
            ->where('fulfillment_status', '!=', 'cancelled')
            ->get();

        $todayOrdersCount = $todayOrders->count();
        $todayOrderValue = (float) $todayOrders->sum('total_amount');
        $avgOrderValue = $todayOrdersCount > 0 ? round($todayOrderValue / $todayOrdersCount, 2) : 0.00;

        // Collected Revenue Today
        $collectedRevenue = (float) RestaurantPayment::where('restaurant_id', $restaurant->id)
            ->whereDate('created_at', $today)
            ->where('status', 'completed')
            ->sum('amount');

        // Status counts
        $pendingOrders = Order::where('restaurant_id', $restaurant->id)
            ->whereIn('fulfillment_status', ['placed', 'accepted'])
            ->count();

        $preparingOrders = Order::where('restaurant_id', $restaurant->id)
            ->where('fulfillment_status', 'preparing')
            ->count();

        $readyOrders = Order::where('restaurant_id', $restaurant->id)
            ->where('fulfillment_status', 'ready')
            ->count();

        // Tables Status
        $tables = RestaurantTable::where('restaurant_id', $restaurant->id)->get();
        $totalTables = $tables->count();
        $activeTables = $tables->where('status', 'occupied')->count();
        $awaitingServiceTables = $tables->where('status', 'awaiting_service')->count();

        // Kitchen Workload
        $activeKitchenTickets = KitchenTicket::where('restaurant_id', $restaurant->id)
            ->whereIn('status', ['new', 'preparing'])
            ->count();

        // Pending Waiter Calls
        $pendingWaiterCalls = WaiterRequest::where('restaurant_id', $restaurant->id)
            ->where('status', 'pending')
            ->count();

        // Recent Orders
        $recentOrders = Order::with(['table', 'items'])
            ->where('restaurant_id', $restaurant->id)
            ->orderBy('created_at', 'desc')
            ->limit(7)
            ->get();

        // Popular Dishes Today
        $popularItems = OrderItem::join('orders', 'order_items.order_id', '=', 'orders.id')
            ->where('orders.restaurant_id', $restaurant->id)
            ->whereDate('orders.created_at', $today)
            ->where('orders.fulfillment_status', '!=', 'cancelled')
            ->select('order_items.item_name', DB::raw('SUM(order_items.quantity) as total_qty'), DB::raw('SUM(order_items.subtotal) as total_sales'))
            ->groupBy('order_items.item_name')
            ->orderBy('total_qty', 'desc')
            ->limit(5)
            ->get();

        // Hourly Sales Trend (Last 8 Hours or Today's Hours)
        $hourlySales = Order::where('restaurant_id', $restaurant->id)
            ->whereDate('created_at', $today)
            ->where('fulfillment_status', '!=', 'cancelled')
            ->select(DB::raw('HOUR(created_at) as hour'), DB::raw('COUNT(*) as order_count'), DB::raw('SUM(total_amount) as sales_amount'))
            ->groupBy(DB::raw('HOUR(created_at)'))
            ->orderBy('hour', 'asc')
            ->get();

        // Trial / Subscription status
        $sub = $restaurant->currentSubscription;
        $trialDaysRemaining = 0;
        if ($restaurant->trial_ends_at && $restaurant->status === 'trial') {
            $trialDaysRemaining = max(0, (int) now()->diffInDays($restaurant->trial_ends_at, false));
        }

        return response()->json([
            'kpis' => [
                'today_orders_count' => $todayOrdersCount,
                'today_order_value' => $todayOrderValue,
                'collected_revenue' => $collectedRevenue,
                'average_order_value' => $avgOrderValue,
                'total_tables' => $totalTables,
                'active_tables' => $activeTables,
                'awaiting_service_tables' => $awaitingServiceTables,
                'pending_orders' => $pendingOrders,
                'preparing_orders' => $preparingOrders,
                'ready_orders' => $readyOrders,
                'active_kitchen_tickets' => $activeKitchenTickets,
                'pending_waiter_calls' => $pendingWaiterCalls,
            ],
            'subscription' => [
                'status' => $restaurant->status,
                'plan_name' => $sub && $sub->plan ? $sub->plan->name : '30-Day Free Trial',
                'trial_days_remaining' => $trialDaysRemaining,
                'trial_ends_at' => $restaurant->trial_ends_at,
            ],
            'recent_orders' => $recentOrders,
            'popular_items' => $popularItems,
            'hourly_sales' => $hourlySales,
        ]);
    }
}

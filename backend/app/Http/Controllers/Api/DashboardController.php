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
     * Lightweight polling pulse for shared hosting efficiency
     */
    public function pulse(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        $pendingOrders = Order::where('restaurant_id', $restaurant->id)
            ->whereIn('fulfillment_status', ['placed', 'accepted'])
            ->count();
        $activeKitchen = KitchenTicket::where('restaurant_id', $restaurant->id)
            ->whereIn('status', ['new', 'preparing'])
            ->count();
        $pendingCalls = WaiterRequest::where('restaurant_id', $restaurant->id)
            ->where('status', 'pending')
            ->count();
        $urgentAssistanceCount = WaiterRequest::where('restaurant_id', $restaurant->id)
            ->where('status', 'pending')
            ->where('priority', 'critical')
            ->count();
        $billRequestsCount = WaiterRequest::where('restaurant_id', $restaurant->id)
            ->where('status', 'pending')
            ->where('request_type', 'request_bill')
            ->count();
        $latestOrderAt = Order::where('restaurant_id', $restaurant->id)->max('updated_at');

        return response()->json([
            'pending_orders' => $pendingOrders,
            'active_kitchen_tickets' => $activeKitchen,
            'pending_waiter_calls' => $pendingCalls,
            'urgent_assistance_count' => $urgentAssistanceCount,
            'bill_requests_count' => $billRequestsCount,
            'latest_order_at' => $latestOrderAt,
        ]);
    }

    /**
     * Live Restaurant Operations Overview & KPI (SQL aggregates)
     */
    public function index(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $today = Carbon::today();

        $todayStats = Order::where('restaurant_id', $restaurant->id)
            ->whereDate('created_at', $today)
            ->where('fulfillment_status', '!=', 'cancelled')
            ->selectRaw('COUNT(*) as orders_count, COALESCE(SUM(total_amount), 0) as order_value')
            ->first();

        $todayOrdersCount = (int) ($todayStats->orders_count ?? 0);
        $todayOrderValue = (float) ($todayStats->order_value ?? 0.00);
        $avgOrderValue = $todayOrdersCount > 0 ? round($todayOrderValue / $todayOrdersCount, 2) : 0.00;

        $collectedRevenue = (float) RestaurantPayment::where('restaurant_id', $restaurant->id)
            ->whereDate('created_at', $today)
            ->where('status', 'completed')
            ->sum('amount');

        $pendingOrders = Order::where('restaurant_id', $restaurant->id)
            ->whereIn('fulfillment_status', ['placed', 'accepted'])
            ->count();

        $preparingOrders = Order::where('restaurant_id', $restaurant->id)
            ->where('fulfillment_status', 'preparing')
            ->count();

        $readyOrders = Order::where('restaurant_id', $restaurant->id)
            ->where('fulfillment_status', 'ready')
            ->count();

        $tableCounts = RestaurantTable::where('restaurant_id', $restaurant->id)
            ->selectRaw("COUNT(*) as total, SUM(CASE WHEN status = 'occupied' THEN 1 ELSE 0 END) as active, SUM(CASE WHEN status = 'awaiting_service' THEN 1 ELSE 0 END) as awaiting_service")
            ->first();

        $activeKitchenTickets = KitchenTicket::where('restaurant_id', $restaurant->id)
            ->whereIn('status', ['new', 'preparing'])
            ->count();

        $pendingWaiterCalls = WaiterRequest::where('restaurant_id', $restaurant->id)
            ->where('status', 'pending')
            ->count();

        $recentOrders = Order::with(['table', 'items'])
            ->where('restaurant_id', $restaurant->id)
            ->orderBy('created_at', 'desc')
            ->limit(7)
            ->get();

        $popularItems = OrderItem::join('orders', 'order_items.order_id', '=', 'orders.id')
            ->where('orders.restaurant_id', $restaurant->id)
            ->whereDate('orders.created_at', $today)
            ->where('orders.fulfillment_status', '!=', 'cancelled')
            ->select('order_items.item_name', DB::raw('SUM(order_items.quantity) as total_qty'), DB::raw('SUM(order_items.subtotal) as total_sales'))
            ->groupBy('order_items.item_name')
            ->orderBy('total_qty', 'desc')
            ->limit(5)
            ->get();

        $hourlySales = Order::where('restaurant_id', $restaurant->id)
            ->whereDate('created_at', $today)
            ->where('fulfillment_status', '!=', 'cancelled')
            ->select(DB::raw('HOUR(created_at) as hour'), DB::raw('COUNT(*) as order_count'), DB::raw('SUM(total_amount) as sales_amount'))
            ->groupBy(DB::raw('HOUR(created_at)'))
            ->orderBy('hour', 'asc')
            ->get();

        $sub = $request->attributes->get('subscription') ?? $restaurant->currentSubscription;
        $trialEndsAt = $sub?->trial_ends_at ?? $restaurant->trial_ends_at;
        $trialDaysRemaining = 0;
        if ($trialEndsAt && ($sub?->status === 'trial' || $restaurant->status === 'trial')) {
            $trialDaysRemaining = max(0, (int) now()->diffInDays(Carbon::parse($trialEndsAt), false));
        }

        return response()->json([
            'kpis' => [
                'today_orders_count' => $todayOrdersCount,
                'today_order_value' => $todayOrderValue,
                'collected_revenue' => $collectedRevenue,
                'average_order_value' => $avgOrderValue,
                'total_tables' => (int) ($tableCounts->total ?? 0),
                'active_tables' => (int) ($tableCounts->active ?? 0),
                'awaiting_service_tables' => (int) ($tableCounts->awaiting_service ?? 0),
                'pending_orders' => $pendingOrders,
                'preparing_orders' => $preparingOrders,
                'ready_orders' => $readyOrders,
                'active_kitchen_tickets' => $activeKitchenTickets,
                'pending_waiter_calls' => $pendingWaiterCalls,
            ],
            'subscription' => [
                'status' => $sub?->status ?? $restaurant->status,
                'plan_name' => $sub && $sub->plan ? $sub->plan->name : '14-Day Free Trial',
                'trial_days_remaining' => $trialDaysRemaining,
                'trial_ends_at' => $trialEndsAt,
            ],
            'recent_orders' => $recentOrders,
            'popular_items' => $popularItems,
            'hourly_sales' => $hourlySales,
        ]);
    }
}

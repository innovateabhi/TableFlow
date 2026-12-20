<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\RestaurantPayment;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    /**
     * Comprehensive Analytics Overview with Date Range Filtering
     */
    public function index(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $range = $request->get('range', '7days');

        $startDate = match ($range) {
            'today' => Carbon::today(),
            'yesterday' => Carbon::yesterday(),
            '30days' => Carbon::now()->subDays(30),
            'this_month' => Carbon::now()->startOfMonth(),
            default => Carbon::now()->subDays(7),
        };

        $endDate = match ($range) {
            'yesterday' => Carbon::yesterday()->endOfDay(),
            default => Carbon::now()->endOfDay(),
        };

        if ($request->has('start_date') && $request->has('end_date')) {
            $startDate = Carbon::parse($request->start_date)->startOfDay();
            $endDate = Carbon::parse($request->end_date)->endOfDay();
        }

        // Summary metrics
        $ordersQuery = Order::where('restaurant_id', $restaurant->id)
            ->whereBetween('created_at', [$startDate, $endDate])
            ->where('fulfillment_status', '!=', 'cancelled');

        $totalOrders = (int) $ordersQuery->count();
        $totalOrderValue = (float) $ordersQuery->sum('total_amount');
        $avgOrderValue = $totalOrders > 0 ? round($totalOrderValue / $totalOrders, 2) : 0.00;

        $collectedRevenue = (float) RestaurantPayment::where('restaurant_id', $restaurant->id)
            ->whereBetween('created_at', [$startDate, $endDate])
            ->where('status', 'completed')
            ->sum('amount');

        // Daily trend
        $dailyTrend = Order::where('restaurant_id', $restaurant->id)
            ->whereBetween('created_at', [$startDate, $endDate])
            ->where('fulfillment_status', '!=', 'cancelled')
            ->select(DB::raw('DATE(created_at) as date'), DB::raw('COUNT(*) as orders_count'), DB::raw('SUM(total_amount) as revenue'))
            ->groupBy(DB::raw('DATE(created_at)'))
            ->orderBy('date', 'asc')
            ->get();

        // Top 10 selling dishes
        $topDishes = OrderItem::join('orders', 'order_items.order_id', '=', 'orders.id')
            ->where('orders.restaurant_id', $restaurant->id)
            ->whereBetween('orders.created_at', [$startDate, $endDate])
            ->where('orders.fulfillment_status', '!=', 'cancelled')
            ->select('order_items.item_name', DB::raw('SUM(order_items.quantity) as quantity_sold'), DB::raw('SUM(order_items.subtotal) as total_revenue'))
            ->groupBy('order_items.item_name')
            ->orderBy('quantity_sold', 'desc')
            ->limit(10)
            ->get();

        // Payment method breakdown
        $paymentBreakdown = RestaurantPayment::where('restaurant_id', $restaurant->id)
            ->whereBetween('created_at', [$startDate, $endDate])
            ->where('status', 'completed')
            ->select('payment_method', DB::raw('SUM(amount) as total_amount'), DB::raw('COUNT(*) as count'))
            ->groupBy('payment_method')
            ->get();

        return response()->json([
            'range' => $range,
            'start_date' => $startDate->toDateString(),
            'end_date' => $endDate->toDateString(),
            'summary' => [
                'total_orders' => $totalOrders,
                'total_order_value' => $totalOrderValue,
                'collected_revenue' => $collectedRevenue,
                'average_order_value' => $avgOrderValue,
            ],
            'daily_trend' => $dailyTrend,
            'top_dishes' => $topDishes,
            'payment_breakdown' => $paymentBreakdown,
        ]);
    }

    /**
     * Export Orders report as CSV
     */
    public function exportOrdersCsv(Request $request): StreamedResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $orders = Order::with(['table'])
            ->where('restaurant_id', $restaurant->id)
            ->orderBy('created_at', 'desc')
            ->get();

        $headers = [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename="orders_' . now()->format('Ymd_His') . '.csv"',
        ];

        return response()->stream(function () use ($orders) {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, ['Order Number', 'Date', 'Table', 'Customer Name', 'Subtotal (INR)', 'Tax (INR)', 'Total (INR)', 'Payment Status', 'Fulfillment Status']);

            foreach ($orders as $order) {
                fputcsv($handle, [
                    $order->order_number,
                    $order->created_at->format('Y-m-d H:i:s'),
                    $order->table ? $order->table->table_number : 'N/A',
                    $order->customer_name ?? 'Guest',
                    $order->subtotal,
                    $order->tax_amount,
                    $order->total_amount,
                    $order->payment_status,
                    $order->fulfillment_status,
                ]);
            }

            fclose($handle);
        }, 200, $headers);
    }
}

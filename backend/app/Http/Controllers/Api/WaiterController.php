<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Models\WaiterRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WaiterController extends Controller
{
    /**
     * Waiter service dashboard: pending requests & orders ready to be served
     */
    public function index(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        // Active assistance requests from tables
        $requests = WaiterRequest::with(['table.area', 'session'])
            ->where('restaurant_id', $restaurant->id)
            ->whereIn('status', ['pending', 'acknowledged'])
            ->orderBy('created_at', 'asc')
            ->get();

        // Orders that are currently marked "ready" by kitchen and need serving
        $readyOrders = Order::with(['table.area', 'items.addons'])
            ->where('restaurant_id', $restaurant->id)
            ->where('fulfillment_status', 'ready')
            ->orderBy('updated_at', 'asc')
            ->get();

        return response()->json([
            'requests' => $requests,
            'ready_orders' => $readyOrders,
            'pending_requests_count' => $requests->where('status', 'pending')->count(),
            'ready_orders_count' => $readyOrders->count(),
        ]);
    }

    /**
     * Acknowledge waiter assistance request
     */
    public function acknowledgeRequest(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $user = $request->user();

        $waiterReq = WaiterRequest::where('restaurant_id', $restaurant->id)->findOrFail($id);
        $waiterReq->update([
            'status' => 'acknowledged',
            'acknowledged_by' => $user->id,
        ]);

        return response()->json([
            'message' => 'Request acknowledged.',
            'request' => $waiterReq,
        ]);
    }

    /**
     * Resolve waiter assistance request
     */
    public function resolveRequest(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $user = $request->user();

        $waiterReq = WaiterRequest::where('restaurant_id', $restaurant->id)->findOrFail($id);
        $waiterReq->update([
            'status' => 'resolved',
            'resolved_by' => $user->id,
        ]);

        return response()->json([
            'message' => 'Request resolved successfully.',
            'request' => $waiterReq,
        ]);
    }

    /**
     * Mark order as served to table
     */
    public function markOrderServed(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $user = $request->user();

        $order = Order::where('restaurant_id', $restaurant->id)->findOrFail($id);
        $oldStatus = $order->fulfillment_status;

        $order->update(['fulfillment_status' => 'served']);

        OrderStatusHistory::create([
            'order_id' => $order->id,
            'previous_status' => $oldStatus,
            'new_status' => 'served',
            'changed_by' => $user->id,
            'notes' => 'Food served to customer at table.',
            'created_at' => now(),
        ]);

        return response()->json([
            'message' => "Order {$order->order_number} marked as served.",
            'order' => $order,
        ]);
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Models\WaiterRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class WaiterController extends Controller
{
    /**
     * Waiter service dashboard: priority-sorted assistance requests & orders ready to be served
     */
    public function index(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        // Urgent/critical requests first, then oldest waiting time
        $requests = WaiterRequest::with(['table.area', 'session', 'acknowledger:id,name', 'assignee:id,name'])
            ->where('restaurant_id', $restaurant->id)
            ->whereIn('status', ['pending', 'acknowledged'])
            ->orderByRaw("CASE WHEN priority = 'critical' THEN 0 WHEN priority = 'high' THEN 1 ELSE 2 END ASC")
            ->orderBy('created_at', 'asc')
            ->get();

        $completedRequests = WaiterRequest::with(['table.area', 'acknowledger:id,name', 'resolver:id,name'])
            ->where('restaurant_id', $restaurant->id)
            ->whereIn('status', ['completed', 'resolved'])
            ->orderBy('updated_at', 'desc')
            ->limit(20)
            ->get();

        // Orders that are currently marked "ready" by kitchen and need serving
        $readyOrders = Order::with(['table.area', 'items.addons'])
            ->where('restaurant_id', $restaurant->id)
            ->where('fulfillment_status', 'ready')
            ->orderBy('updated_at', 'asc')
            ->get();

        return response()->json([
            'requests' => $requests,
            'completed_requests' => $completedRequests,
            'ready_orders' => $readyOrders,
            'pending_requests_count' => $requests->where('status', 'pending')->count(),
            'urgent_requests_count' => $requests->where('priority', 'critical')->where('status', 'pending')->count(),
            'ready_orders_count' => $readyOrders->count(),
        ]);
    }

    /**
     * Acknowledge waiter assistance request (concurrency-safe)
     */
    public function acknowledgeRequest(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $user = $request->user();

        return DB::transaction(function () use ($restaurant, $user, $id) {
            $waiterReq = WaiterRequest::where('restaurant_id', $restaurant->id)
                ->lockForUpdate()
                ->findOrFail($id);

            if ($waiterReq->status !== 'pending') {
                return response()->json([
                    'message' => 'This request was already acknowledged or completed by another team member.',
                    'request' => $waiterReq,
                ], 409);
            }

            $waiterReq->update([
                'status' => 'acknowledged',
                'acknowledged_by' => $user->id,
                'acknowledged_at' => now(),
            ]);

            return response()->json([
                'message' => 'Request acknowledged.',
                'request' => $waiterReq->fresh(['acknowledger:id,name', 'table.area']),
            ]);
        });
    }

    /**
     * Mark waiter assistance request as completed
     */
    public function resolveRequest(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $user = $request->user();

        $waiterReq = WaiterRequest::where('restaurant_id', $restaurant->id)->findOrFail($id);
        $waiterReq->update([
            'status' => 'completed',
            'resolved_by' => $user->id,
            'completed_at' => now(),
        ]);

        return response()->json([
            'message' => 'Request completed.',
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

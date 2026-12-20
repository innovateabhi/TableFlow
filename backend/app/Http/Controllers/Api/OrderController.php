<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\KitchenTicket;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderStatusHistory;
use App\Models\RestaurantPayment;
use App\Models\RestaurantTable;
use App\Models\TableSession;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class OrderController extends Controller
{
    /**
     * List restaurant orders with live filters
     */
    public function index(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        $query = Order::with(['table.area', 'items.addons', 'statusHistory'])
            ->where('restaurant_id', $restaurant->id);

        if ($request->has('status') && $request->status !== 'all') {
            $query->where('fulfillment_status', $request->status);
        }

        if ($request->has('table_id')) {
            $query->where('table_id', $request->table_id);
        }

        if ($request->has('date')) {
            $query->whereDate('created_at', $request->date);
        }

        if ($request->has('search') && !empty($request->search)) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('order_number', 'like', "%{$search}%")
                    ->orWhere('customer_name', 'like', "%{$search}%")
                    ->orWhere('customer_phone', 'like', "%{$search}%");
            });
        }

        $orders = $query->orderBy('created_at', 'desc')->paginate(20);

        return response()->json($orders);
    }

    /**
     * Get specific order details
     */
    public function show(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        $order = Order::with(['table.area', 'items.addons', 'statusHistory.user', 'kitchenTicket'])
            ->where('restaurant_id', $restaurant->id)
            ->findOrFail($id);

        return response()->json($order);
    }

    /**
     * Update order fulfillment status with state transition validations
     */
    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $user = $request->user();

        $validated = $request->validate([
            'status' => 'required|in:placed,accepted,preparing,ready,served,cancelled',
            'notes' => 'nullable|string|max:255',
        ]);

        $order = Order::where('restaurant_id', $restaurant->id)->findOrFail($id);
        $oldStatus = $order->fulfillment_status;
        $newStatus = $validated['status'];

        if ($oldStatus === $newStatus) {
            return response()->json(['message' => 'Status is already ' . $newStatus, 'order' => $order]);
        }

        DB::transaction(function () use ($order, $oldStatus, $newStatus, $user, $validated, $restaurant) {
            $order->update(['fulfillment_status' => $newStatus]);

            OrderStatusHistory::create([
                'order_id' => $order->id,
                'previous_status' => $oldStatus,
                'new_status' => $newStatus,
                'changed_by' => $user->id,
                'notes' => $validated['notes'] ?? "Status updated from {$oldStatus} to {$newStatus}.",
                'created_at' => now(),
            ]);

            // Sync Kitchen Ticket
            $ticket = KitchenTicket::where('order_id', $order->id)->first();
            if ($ticket) {
                if ($newStatus === 'preparing' && $ticket->status !== 'preparing') {
                    $ticket->update(['status' => 'preparing', 'started_at' => now()]);
                } elseif ($newStatus === 'ready' && $ticket->status !== 'ready') {
                    $ticket->update(['status' => 'ready', 'ready_at' => now()]);
                } elseif ($newStatus === 'served' || $newStatus === 'cancelled') {
                    $ticket->update(['status' => 'completed', 'completed_at' => now()]);
                }
            }
        });

        $order->load(['table', 'items.addons', 'statusHistory']);

        return response()->json([
            'message' => "Order {$order->order_number} marked as {$newStatus}.",
            'order' => $order,
        ]);
    }

    /**
     * Settle / Record payment for order or table session
     */
    public function recordPayment(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $user = $request->user();

        $validated = $request->validate([
            'amount' => 'required|numeric|min:0.01',
            'payment_method' => 'required|in:cash,upi,card,other',
            'transaction_ref' => 'nullable|string|max:100',
            'notes' => 'nullable|string|max:255',
        ]);

        $order = Order::where('restaurant_id', $restaurant->id)->findOrFail($id);

        $payment = RestaurantPayment::create([
            'restaurant_id' => $restaurant->id,
            'table_session_id' => $order->table_session_id,
            'order_id' => $order->id,
            'amount' => $validated['amount'],
            'payment_method' => $validated['payment_method'],
            'status' => 'completed',
            'transaction_ref' => $validated['transaction_ref'] ?? null,
            'recorded_by' => $user->id,
            'notes' => $validated['notes'] ?? null,
        ]);

        // Check if fully paid
        $totalPaid = (float) RestaurantPayment::where('order_id', $order->id)->where('status', 'completed')->sum('amount');
        if ($totalPaid >= $order->total_amount) {
            $order->update(['payment_status' => 'paid']);
        } elseif ($totalPaid > 0) {
            $order->update(['payment_status' => 'partially_paid']);
        }

        return response()->json([
            'message' => 'Payment recorded successfully.',
            'payment' => $payment,
            'order' => $order,
        ]);
    }
}

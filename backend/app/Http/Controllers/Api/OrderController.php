<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Ingredient;
use App\Models\InventoryMovement;
use App\Models\KitchenTicket;
use App\Models\MenuItemRecipe;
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

        $allowedTransitions = [
            'placed' => ['accepted', 'preparing', 'cancelled'],
            'accepted' => ['preparing', 'cancelled'],
            'preparing' => ['ready', 'cancelled'],
            'ready' => ['served'],
            'served' => [],
            'cancelled' => [],
        ];

        if (!in_array($newStatus, $allowedTransitions[$oldStatus] ?? [], true)) {
            return response()->json([
                'message' => "Invalid order status transition from '{$oldStatus}' to '{$newStatus}'."
            ], 422);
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

            // Recipe-based inventory deduction once when order enters 'preparing'
            if ($newStatus === 'preparing') {
                $alreadyDeducted = InventoryMovement::where('restaurant_id', $restaurant->id)
                    ->where('reference_type', 'Order')
                    ->where('reference_id', $order->id)
                    ->where('type', 'consumption')
                    ->exists();

                if (!$alreadyDeducted) {
                    $order->load('items');
                    foreach ($order->items as $orderItem) {
                        $recipes = MenuItemRecipe::where('restaurant_id', $restaurant->id)
                            ->where('menu_item_id', $orderItem->menu_item_id)
                            ->get();

                        foreach ($recipes as $rec) {
                            $ing = Ingredient::where('restaurant_id', $restaurant->id)
                                ->lockForUpdate()
                                ->find($rec->ingredient_id);
                            if (!$ing) continue;

                            $consume = round((float) $rec->quantity_required * (int) $orderItem->quantity, 3);
                            $nextBal = max(0, round((float) $ing->current_stock - $consume, 3));
                            $ing->update(['current_stock' => $nextBal]);

                            InventoryMovement::create([
                                'restaurant_id' => $restaurant->id,
                                'ingredient_id' => $ing->id,
                                'type' => 'consumption',
                                'quantity' => -$consume,
                                'balance_after' => $nextBal,
                                'reference_type' => 'Order',
                                'reference_id' => $order->id,
                                'notes' => "Auto-deducted for {$order->order_number} ({$orderItem->item_name})",
                                'created_by' => $user->id,
                                'created_at' => now(),
                            ]);
                        }
                    }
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

        return DB::transaction(function () use ($restaurant, $user, $validated, $id) {
            $order = Order::where('restaurant_id', $restaurant->id)->lockForUpdate()->findOrFail($id);

            if ($order->fulfillment_status === 'cancelled') {
                return response()->json(['message' => 'Cannot record payment for a cancelled order.'], 422);
            }

            $alreadyPaid = (float) RestaurantPayment::where('order_id', $order->id)
                ->where('status', 'completed')
                ->sum('amount');

            $remaining = round((float) $order->total_amount - $alreadyPaid, 2);
            if ($remaining <= 0) {
                return response()->json(['message' => 'This order is already fully paid.'], 422);
            }

            if ((float) $validated['amount'] > $remaining + 0.01) {
                return response()->json([
                    'message' => "Payment amount exceeds remaining balance of ₹{$remaining}."
                ], 422);
            }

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

            $totalPaid = $alreadyPaid + (float) $validated['amount'];
            if ($totalPaid >= ((float) $order->total_amount - 0.01)) {
                $order->update(['payment_status' => 'paid']);
            } else {
                $order->update(['payment_status' => 'partially_paid']);
            }

            return response()->json([
                'message' => 'Payment recorded successfully.',
                'payment' => $payment,
                'order' => $order->fresh(),
            ]);
        });
    }

    /**
     * Cashier & Billing: List active dining sessions with consolidated orders and balances
     */
    public function cashierSessions(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        $sessions = TableSession::with([
            'table.area',
            'orders' => function ($q) {
                $q->where('fulfillment_status', '!=', 'cancelled')->with(['items', 'payments']);
            },
        ])
            ->where('restaurant_id', $restaurant->id)
            ->where('status', 'active')
            ->orderBy('started_at', 'desc')
            ->get()
            ->map(function ($session) {
                $totalPayable = (float) $session->orders->sum('total_amount');
                $totalPaid = (float) $session->orders->sum(function ($o) {
                    return $o->payments->where('status', 'completed')->sum('amount');
                });
                $balanceDue = max(0, round($totalPayable - $totalPaid, 2));

                return [
                    'id' => $session->id,
                    'session_code' => $session->session_code,
                    'status' => $session->status,
                    'started_at' => $session->started_at,
                    'table' => $session->table,
                    'orders_count' => $session->orders->count(),
                    'total_payable' => round($totalPayable, 2),
                    'total_paid' => round($totalPaid, 2),
                    'balance_due' => $balanceDue,
                    'payment_status' => $balanceDue <= 0.01 && $totalPayable > 0 ? 'paid' : ($totalPaid > 0 ? 'partially_paid' : 'unpaid'),
                    'orders' => $session->orders,
                ];
            });

        return response()->json(['sessions' => $sessions]);
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\CashierShift;
use App\Models\KitchenTicket;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderItemAddon;
use App\Models\OrderStatusHistory;
use App\Models\RestaurantPayment;
use App\Models\RestaurantTable;
use App\Models\TableSession;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CashierController extends Controller
{
    /**
     * Get current open cashier shift + recent shift history
     */
    public function currentShift(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $user = $request->user();

        $openShift = CashierShift::with('cashier:id,name')
            ->where('restaurant_id', $restaurant->id)
            ->where('status', 'open')
            ->latest('id')
            ->first();

        if ($openShift) {
            // Recompute live shift totals from restaurant_payments since opened_at
            $payments = RestaurantPayment::where('restaurant_id', $restaurant->id)
                ->where('created_at', '>=', $openShift->opened_at)
                ->get();

            $cashIn = (float) $payments->where('status', 'completed')->where('payment_method', 'cash')->sum('amount');
            $digitalIn = (float) $payments->where('status', 'completed')->whereIn('payment_method', ['upi', 'card', 'other'])->sum('amount');
            $cashRev = (float) $payments->where('status', 'reversed')->where('payment_method', 'cash')->sum('amount');

            $openShift->cash_received = round($cashIn, 2);
            $openShift->digital_received = round($digitalIn, 2);
            $openShift->cash_refunds = round($cashRev, 2);
            $openShift->expected_closing_cash = round((float) $openShift->opening_cash + $cashIn - $cashRev, 2);
        }

        $history = CashierShift::with('cashier:id,name')
            ->where('restaurant_id', $restaurant->id)
            ->where('status', 'closed')
            ->orderBy('closed_at', 'desc')
            ->limit(15)
            ->get();

        return response()->json([
            'current_shift' => $openShift,
            'history' => $history,
            'current_user_id' => $user->id,
        ]);
    }

    /**
     * Open a new cashier shift
     */
    public function openShift(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $user = $request->user();

        $existing = CashierShift::where('restaurant_id', $restaurant->id)
            ->where('status', 'open')
            ->first();

        if ($existing) {
            return response()->json(['message' => 'A cashier shift is already open. Close it before opening a new one.'], 422);
        }

        $validated = $request->validate([
            'opening_cash' => 'required|numeric|min:0',
            'notes' => 'nullable|string|max:500',
        ]);

        $shift = CashierShift::create([
            'restaurant_id' => $restaurant->id,
            'user_id' => $user->id,
            'status' => 'open',
            'opening_cash' => $validated['opening_cash'],
            'expected_closing_cash' => $validated['opening_cash'],
            'notes' => $validated['notes'] ?? null,
            'opened_at' => now(),
        ]);

        AuditLog::create([
            'restaurant_id' => $restaurant->id,
            'user_id' => $user->id,
            'action' => 'cashier.shift_opened',
            'entity_type' => 'CashierShift',
            'entity_id' => $shift->id,
            'ip_address' => $request->ip(),
            'details' => ['opening_cash' => $shift->opening_cash],
        ]);

        return response()->json(['message' => 'Cashier shift opened.', 'shift' => $shift], 201);
    }

    /**
     * Close the active cashier shift with reconciliation
     */
    public function closeShift(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $user = $request->user();

        $shift = CashierShift::where('restaurant_id', $restaurant->id)
            ->where('status', 'open')
            ->latest('id')
            ->firstOrFail();

        $validated = $request->validate([
            'actual_closing_cash' => 'required|numeric|min:0',
            'notes' => 'nullable|string|max:500',
        ]);

        $payments = RestaurantPayment::where('restaurant_id', $restaurant->id)
            ->where('created_at', '>=', $shift->opened_at)
            ->get();

        $cashIn = (float) $payments->where('status', 'completed')->where('payment_method', 'cash')->sum('amount');
        $digitalIn = (float) $payments->where('status', 'completed')->whereIn('payment_method', ['upi', 'card', 'other'])->sum('amount');
        $cashRev = (float) $payments->where('status', 'reversed')->where('payment_method', 'cash')->sum('amount');

        $expectedCash = round((float) $shift->opening_cash + $cashIn - $cashRev, 2);
        $actualCash = round((float) $validated['actual_closing_cash'], 2);
        $discrepancy = round($actualCash - $expectedCash, 2);

        $shift->update([
            'status' => 'closed',
            'cash_received' => round($cashIn, 2),
            'digital_received' => round($digitalIn, 2),
            'cash_refunds' => round($cashRev, 2),
            'expected_closing_cash' => $expectedCash,
            'actual_closing_cash' => $actualCash,
            'discrepancy' => $discrepancy,
            'notes' => $validated['notes'] ?? $shift->notes,
            'closed_at' => now(),
        ]);

        AuditLog::create([
            'restaurant_id' => $restaurant->id,
            'user_id' => $user->id,
            'action' => 'cashier.shift_closed',
            'entity_type' => 'CashierShift',
            'entity_id' => $shift->id,
            'ip_address' => $request->ip(),
            'details' => [
                'expected_cash' => $expectedCash,
                'actual_cash' => $actualCash,
                'discrepancy' => $discrepancy,
            ],
        ]);

        return response()->json(['message' => 'Shift closed and reconciled.', 'shift' => $shift->fresh()]);
    }

    /**
     * Staff-assisted / manual POS order creation
     */
    public function createManualOrder(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $user = $request->user();

        $validated = $request->validate([
            'table_id' => 'required|integer',
            'customer_name' => 'nullable|string|max:100',
            'customer_phone' => 'nullable|string|max:32',
            'notes' => 'nullable|string|max:500',
            'discount_amount' => 'nullable|numeric|min:0',
            'discount_label' => 'nullable|string|max:100',
            'items' => 'required|array|min:1',
            'items.*.menu_item_id' => 'required|integer',
            'items.*.quantity' => 'required|integer|min:1|max:50',
            'items.*.variant_id' => 'nullable|integer',
            'items.*.addon_ids' => 'nullable|array',
            'items.*.notes' => 'nullable|string|max:200',
        ]);

        $order = DB::transaction(function () use ($restaurant, $user, $validated) {
            $table = RestaurantTable::where('restaurant_id', $restaurant->id)
                ->lockForUpdate()
                ->findOrFail($validated['table_id']);

            $session = TableSession::where('restaurant_id', $restaurant->id)
                ->where('table_id', $table->id)
                ->where('status', 'active')
                ->first();

            if (!$session) {
                $session = TableSession::create([
                    'restaurant_id' => $restaurant->id,
                    'table_id' => $table->id,
                    'session_code' => 'SESS-' . strtoupper(Str::random(10)),
                    'status' => 'active',
                    'started_at' => now(),
                ]);
                if ($table->status === 'available') {
                    $table->update(['status' => 'occupied']);
                }
            }

            $subtotal = 0.0;
            $preparedItems = [];

            foreach ($validated['items'] as $rawItem) {
                $menuItem = MenuItem::with(['variants', 'addonGroups.addons'])
                    ->where('restaurant_id', $restaurant->id)
                    ->findOrFail($rawItem['menu_item_id']);

                $variantName = null;
                $variantPrice = 0.0;
                if (!empty($rawItem['variant_id'])) {
                    $variant = $menuItem->variants->firstWhere('id', $rawItem['variant_id']);
                    if ($variant) {
                        $variantName = $variant->name;
                        $variantPrice = (float) $variant->price_modifier;
                    }
                }

                $addonsTotal = 0.0;
                $addonsToAttach = [];
                if (!empty($rawItem['addon_ids'])) {
                    foreach ($menuItem->addonGroups as $group) {
                        foreach ($group->addons as $addon) {
                            if (in_array($addon->id, $rawItem['addon_ids'], true)) {
                                $addonsTotal += (float) $addon->price;
                                $addonsToAttach[] = ['name' => $addon->name, 'price' => (float) $addon->price];
                            }
                        }
                    }
                }

                $itemSubtotal = ($menuItem->base_price + $variantPrice + $addonsTotal) * $rawItem['quantity'];
                $subtotal += $itemSubtotal;

                $preparedItems[] = [
                    'menu_item_id' => $menuItem->id,
                    'item_name' => $menuItem->name,
                    'base_price' => $menuItem->base_price,
                    'quantity' => $rawItem['quantity'],
                    'variant_name' => $variantName,
                    'variant_price' => $variantPrice,
                    'addons_total' => $addonsTotal,
                    'subtotal' => $itemSubtotal,
                    'notes' => $rawItem['notes'] ?? null,
                    'kitchen_station' => $menuItem->kitchen_station ?? 'Main Kitchen',
                    'addons' => $addonsToAttach,
                ];
            }

            $discount = min($subtotal, round((float) ($validated['discount_amount'] ?? 0), 2));
            $taxable = max(0, $subtotal - $discount);
            $taxAmount = round($taxable * ((float) $restaurant->tax_percentage / 100), 2);
            $serviceCharge = round($taxable * ((float) $restaurant->service_charge_percentage / 100), 2);
            $totalAmount = round($taxable + $taxAmount + $serviceCharge, 2);

            $orderNumber = 'TF-' . now()->format('ymd') . '-' . strtoupper(Str::random(5));
            $newOrder = Order::create([
                'restaurant_id' => $restaurant->id,
                'table_id' => $table->id,
                'table_session_id' => $session->id,
                'order_number' => $orderNumber,
                'order_source' => 'waiter_manual',
                'customer_name' => $validated['customer_name'] ?? null,
                'customer_phone' => $validated['customer_phone'] ?? null,
                'subtotal' => $subtotal,
                'tax_amount' => $taxAmount,
                'service_charge' => $serviceCharge,
                'discount_amount' => $discount,
                'discount_label' => $validated['discount_label'] ?? null,
                'total_amount' => $totalAmount,
                'payment_status' => 'unpaid',
                'fulfillment_status' => 'accepted',
                'notes' => $validated['notes'] ?? null,
                'idempotency_key' => 'staff_' . Str::random(24),
                'receipt_token' => Str::random(32),
            ]);

            foreach ($preparedItems as $pi) {
                $oi = OrderItem::create([
                    'order_id' => $newOrder->id,
                    'menu_item_id' => $pi['menu_item_id'],
                    'item_name' => $pi['item_name'],
                    'base_price' => $pi['base_price'],
                    'quantity' => $pi['quantity'],
                    'variant_name' => $pi['variant_name'],
                    'variant_price' => $pi['variant_price'],
                    'addons_total' => $pi['addons_total'],
                    'subtotal' => $pi['subtotal'],
                    'notes' => $pi['notes'],
                    'kitchen_status' => 'pending',
                    'kitchen_station' => $pi['kitchen_station'],
                ]);
                foreach ($pi['addons'] as $a) {
                    OrderItemAddon::create([
                        'order_item_id' => $oi->id,
                        'addon_name' => $a['name'],
                        'price' => $a['price'],
                    ]);
                }
            }

            OrderStatusHistory::create([
                'order_id' => $newOrder->id,
                'previous_status' => null,
                'new_status' => 'accepted',
                'changed_by' => $user->id,
                'notes' => 'Staff-assisted manual order created.',
                'created_at' => now(),
            ]);

            KitchenTicket::create([
                'restaurant_id' => $restaurant->id,
                'order_id' => $newOrder->id,
                'ticket_number' => 'KOT-' . substr($newOrder->order_number, -4),
                'status' => 'new',
            ]);

            $session->increment('total_orders_count');
            $session->increment('total_amount', $totalAmount);

            return $newOrder;
        });

        return response()->json([
            'message' => 'Manual order created and routed to kitchen.',
            'order' => $order->load(['items.addons', 'table']),
        ], 201);
    }

    /**
     * Consolidated / Split-by-amount / Mixed Payment Settlement for a Table Session
     */
    public function paySession(Request $request, int $sessionId): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $user = $request->user();

        $validated = $request->validate([
            'payments' => 'required|array|min:1',
            'payments.*.amount' => 'required|numeric|min:0.01',
            'payments.*.payment_method' => 'required|in:cash,upi,card,other',
            'payments.*.transaction_ref' => 'nullable|string|max:100',
            'notes' => 'nullable|string|max:255',
        ]);

        return DB::transaction(function () use ($restaurant, $user, $validated, $sessionId, $request) {
            $session = TableSession::where('restaurant_id', $restaurant->id)
                ->lockForUpdate()
                ->findOrFail($sessionId);

            $orders = Order::where('table_session_id', $session->id)
                ->where('fulfillment_status', '!=', 'cancelled')
                ->lockForUpdate()
                ->orderBy('created_at', 'asc')
                ->get();

            if ($orders->isEmpty()) {
                return response()->json(['message' => 'No billable orders in this session.'], 422);
            }

            $totalPayable = (float) $orders->sum('total_amount');
            $alreadyPaid = (float) RestaurantPayment::where('table_session_id', $session->id)
                ->where('status', 'completed')
                ->sum('amount');

            $remainingSession = round($totalPayable - $alreadyPaid, 2);
            $incomingTotal = round(collect($validated['payments'])->sum('amount'), 2);

            if ($remainingSession <= 0.01) {
                return response()->json(['message' => 'This dining session is already fully settled.'], 422);
            }

            if ($incomingTotal > $remainingSession + 0.01) {
                return response()->json([
                    'message' => "Total payment (₹{$incomingTotal}) exceeds remaining session balance (₹{$remainingSession})."
                ], 422);
            }

            // Allocate incoming payments across unpaid orders in chronological order
            $createdPayments = [];
            $orderBalances = [];
            foreach ($orders as $ord) {
                $ordPaid = (float) RestaurantPayment::where('order_id', $ord->id)->where('status', 'completed')->sum('amount');
                $orderBalances[$ord->id] = max(0, round((float) $ord->total_amount - $ordPaid, 2));
            }

            foreach ($validated['payments'] as $payInput) {
                $toAllocate = round((float) $payInput['amount'], 2);

                foreach ($orders as $ord) {
                    if ($toAllocate <= 0.009) break;
                    $bal = $orderBalances[$ord->id];
                    if ($bal <= 0.009) continue;

                    $chunk = min($toAllocate, $bal);
                    $createdPayments[] = RestaurantPayment::create([
                        'restaurant_id' => $restaurant->id,
                        'table_session_id' => $session->id,
                        'order_id' => $ord->id,
                        'amount' => $chunk,
                        'payment_method' => $payInput['payment_method'],
                        'status' => 'completed',
                        'transaction_ref' => $payInput['transaction_ref'] ?? null,
                        'recorded_by' => $user->id,
                        'notes' => $validated['notes'] ?? 'Session checkout payment',
                    ]);

                    $orderBalances[$ord->id] = round($bal - $chunk, 2);
                    $toAllocate = round($toAllocate - $chunk, 2);
                }
            }

            // Refresh order payment statuses
            foreach ($orders as $ord) {
                $ordPaid = (float) RestaurantPayment::where('order_id', $ord->id)->where('status', 'completed')->sum('amount');
                if ($ordPaid >= ((float) $ord->total_amount - 0.01)) {
                    $ord->update(['payment_status' => 'paid']);
                } elseif ($ordPaid > 0) {
                    $ord->update(['payment_status' => 'partially_paid']);
                }
            }

            AuditLog::create([
                'restaurant_id' => $restaurant->id,
                'user_id' => $user->id,
                'action' => 'cashier.session_payment',
                'entity_type' => 'TableSession',
                'entity_id' => $session->id,
                'ip_address' => $request->ip(),
                'details' => ['amount_paid' => $incomingTotal],
            ]);

            return response()->json([
                'message' => 'Session payment recorded successfully.',
                'payments' => $createdPayments,
                'remaining_balance' => max(0, round($remainingSession - $incomingTotal, 2)),
            ], 201);
        });
    }

    /**
     * Authorised Payment Reversal / Refund Record
     */
    public function reversePayment(Request $request, int $paymentId): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $user = $request->user();

        $validated = $request->validate([
            'reason' => 'required|string|max:255',
        ]);

        return DB::transaction(function () use ($restaurant, $user, $validated, $paymentId, $request) {
            $payment = RestaurantPayment::where('restaurant_id', $restaurant->id)
                ->lockForUpdate()
                ->findOrFail($paymentId);

            if ($payment->status === 'reversed') {
                return response()->json(['message' => 'Payment has already been reversed.'], 422);
            }

            $payment->update([
                'status' => 'reversed',
                'reversed_by' => $user->id,
                'reversed_at' => now(),
                'reversal_reason' => $validated['reason'],
            ]);

            if ($payment->order_id) {
                $ord = Order::lockForUpdate()->find($payment->order_id);
                if ($ord) {
                    $paid = (float) RestaurantPayment::where('order_id', $ord->id)->where('status', 'completed')->sum('amount');
                    $ord->update([
                        'payment_status' => $paid >= ((float) $ord->total_amount - 0.01) ? 'paid' : ($paid > 0 ? 'partially_paid' : 'unpaid'),
                    ]);
                }
            }

            AuditLog::create([
                'restaurant_id' => $restaurant->id,
                'user_id' => $user->id,
                'action' => 'cashier.payment_reversed',
                'entity_type' => 'RestaurantPayment',
                'entity_id' => $payment->id,
                'ip_address' => $request->ip(),
                'details' => ['amount' => $payment->amount, 'reason' => $validated['reason']],
            ]);

            return response()->json(['message' => 'Payment reversed.', 'payment' => $payment->fresh()]);
        });
    }
}

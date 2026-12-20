<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\KitchenTicket;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderItemAddon;
use App\Models\OrderStatusHistory;
use App\Models\Restaurant;
use App\Models\RestaurantTable;
use App\Models\TableQrToken;
use App\Models\TableSession;
use App\Models\WaiterRequest;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PublicQrController extends Controller
{
    /**
     * Resolve a scanned QR code secure_token
     * Returns restaurant profile, table details, active table session, and full categorized menu
     */
    public function resolveToken(string $token): JsonResponse
    {
        $qrToken = TableQrToken::with(['restaurant', 'table.area'])
            ->where('secure_token', $token)
            ->where('is_active', true)
            ->first();

        if (!$qrToken) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid or expired QR code. Please ask restaurant staff for assistance.',
            ], 404);
        }

        $restaurant = $qrToken->restaurant;
        $table = $qrToken->table;

        // Check if restaurant trial or subscription allows ordering
        if ($restaurant->status === 'expired' || $restaurant->status === 'suspended') {
            return response()->json([
                'success' => false,
                'message' => 'Online ordering is currently suspended for this establishment.',
            ], 403);
        }

        // Find or create active table session
        $session = TableSession::firstOrCreate(
            [
                'restaurant_id' => $restaurant->id,
                'table_id' => $table->id,
                'status' => 'active',
            ],
            [
                'session_code' => 'SESS-' . strtoupper(Str::random(8)),
                'started_at' => now(),
                'total_orders_count' => 0,
                'total_amount' => 0.00,
            ]
        );

        // Update table status to occupied if it was available
        if ($table->status === 'available') {
            $table->update(['status' => 'occupied']);
        }

        // Fetch full active menu with categories, items, variants, and addons
        $categories = $restaurant->categories()
            ->where('is_active', true)
            ->with([
                'items' => function ($q) {
                    $q->where('is_available', true)
                        ->orderBy('sort_order')
                        ->with(['variants', 'addonGroups.addons' => function ($aq) {
                            $aq->where('is_available', true);
                        }]);
                }
            ])
            ->get();

        return response()->json([
            'success' => true,
            'restaurant' => [
                'id' => $restaurant->id,
                'name' => $restaurant->name,
                'slug' => $restaurant->slug,
                'logo_url' => $restaurant->logo_url,
                'cover_url' => $restaurant->cover_url,
                'brand_color' => $restaurant->brand_color,
                'currency' => $restaurant->currency,
                'tax_percentage' => $restaurant->tax_percentage,
                'service_charge_percentage' => $restaurant->service_charge_percentage,
                'is_order_acceptance_active' => $restaurant->is_order_acceptance_active,
                'opening_hours' => $restaurant->opening_hours,
            ],
            'table' => [
                'id' => $table->id,
                'table_number' => $table->table_number,
                'area_name' => $table->area ? $table->area->name : 'Dining Hall',
                'seating_capacity' => $table->seating_capacity,
            ],
            'session' => [
                'id' => $session->id,
                'session_code' => $session->session_code,
                'started_at' => $session->started_at,
            ],
            'categories' => $categories,
        ]);
    }

    /**
     * Public menu preview by restaurant slug (browse only, without table)
     */
    public function getMenuBySlug(string $slug): JsonResponse
    {
        $restaurant = Restaurant::where('slug', $slug)->first();

        if (!$restaurant) {
            return response()->json(['message' => 'Restaurant not found.'], 404);
        }

        $categories = $restaurant->categories()
            ->where('is_active', true)
            ->with([
                'items' => function ($q) {
                    $q->where('is_available', true)
                        ->orderBy('sort_order')
                        ->with(['variants', 'addonGroups.addons']);
                }
            ])
            ->get();

        return response()->json([
            'restaurant' => $restaurant,
            'categories' => $categories,
        ]);
    }

    /**
     * Customer order placement (Transaction-safe & Idempotent)
     */
    public function placeOrder(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'restaurant_id' => 'required|exists:restaurants,id',
            'table_id' => 'required|exists:restaurant_tables,id',
            'session_code' => 'required|string',
            'idempotency_key' => 'required|string|max:64',
            'customer_name' => 'nullable|string|max:100',
            'customer_phone' => 'nullable|string|max:32',
            'notes' => 'nullable|string|max:500',
            'items' => 'required|array|min:1',
            'items.*.menu_item_id' => 'required|exists:menu_items,id',
            'items.*.quantity' => 'required|integer|min:1|max:50',
            'items.*.variant_id' => 'nullable|integer',
            'items.*.addon_ids' => 'nullable|array',
            'items.*.notes' => 'nullable|string|max:200',
        ]);

        // Check idempotency: if order with this key exists, return it immediately
        $existingOrder = Order::with(['items.addons', 'table', 'restaurant'])
            ->where('idempotency_key', $validated['idempotency_key'])
            ->first();

        if ($existingOrder) {
            return response()->json([
                'message' => 'Order already placed.',
                'order' => $existingOrder,
                'is_duplicate' => true,
            ], 200);
        }

        $restaurant = Restaurant::findOrFail($validated['restaurant_id']);

        if (!$restaurant->is_order_acceptance_active) {
            return response()->json([
                'message' => 'Restaurant is temporarily not accepting new orders. Please check with staff.'
            ], 422);
        }

        // Verify session
        $session = TableSession::where('restaurant_id', $restaurant->id)
            ->where('session_code', $validated['session_code'])
            ->where('status', 'active')
            ->firstOrFail();

        // Calculate and create within atomic database transaction
        $order = DB::transaction(function () use ($validated, $restaurant, $session) {
            $subtotal = 0.0;
            $orderItemsToInsert = [];

            foreach ($validated['items'] as $rawItem) {
                $menuItem = MenuItem::with(['variants', 'addonGroups.addons'])
                    ->where('restaurant_id', $restaurant->id)
                    ->findOrFail($rawItem['menu_item_id']);

                if (!$menuItem->is_available) {
                    throw new \Exception("Item '{$menuItem->name}' is currently sold out.");
                }

                $itemBasePrice = (float) $menuItem->base_price;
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
                            if (in_array($addon->id, $rawItem['addon_ids'])) {
                                $addonsTotal += (float) $addon->price;
                                $addonsToAttach[] = [
                                    'name' => $addon->name,
                                    'price' => (float) $addon->price,
                                ];
                            }
                        }
                    }
                }

                $itemSubtotal = ($itemBasePrice + $variantPrice + $addonsTotal) * $rawItem['quantity'];
                $subtotal += $itemSubtotal;

                $orderItemsToInsert[] = [
                    'menu_item_id' => $menuItem->id,
                    'item_name' => $menuItem->name, // Frozen snapshot
                    'base_price' => $itemBasePrice,
                    'quantity' => $rawItem['quantity'],
                    'variant_name' => $variantName,
                    'variant_price' => $variantPrice,
                    'addons_total' => $addonsTotal,
                    'subtotal' => $itemSubtotal,
                    'notes' => $rawItem['notes'] ?? null,
                    'addons' => $addonsToAttach,
                ];
            }

            // Calculate GST and Service Charge
            $taxRate = (float) $restaurant->tax_percentage;
            $taxAmount = round($subtotal * ($taxRate / 100), 2);

            $serviceChargeRate = (float) $restaurant->service_charge_percentage;
            $serviceCharge = round($subtotal * ($serviceChargeRate / 100), 2);

            $totalAmount = $subtotal + $taxAmount + $serviceCharge;

            // Generate order number
            $orderNumber = 'TF-' . now()->format('ymd') . '-' . strtoupper(Str::random(5));

            $newOrder = Order::create([
                'restaurant_id' => $restaurant->id,
                'table_id' => $validated['table_id'],
                'table_session_id' => $session->id,
                'order_number' => $orderNumber,
                'order_source' => 'customer_qr',
                'customer_name' => $validated['customer_name'] ?? null,
                'customer_phone' => $validated['customer_phone'] ?? null,
                'subtotal' => $subtotal,
                'tax_amount' => $taxAmount,
                'service_charge' => $serviceCharge,
                'total_amount' => $totalAmount,
                'payment_status' => 'unpaid',
                'fulfillment_status' => 'placed',
                'notes' => $validated['notes'] ?? null,
                'idempotency_key' => $validated['idempotency_key'],
            ]);

            // Save items & addons
            foreach ($orderItemsToInsert as $oItem) {
                $orderItem = OrderItem::create([
                    'order_id' => $newOrder->id,
                    'menu_item_id' => $oItem['menu_item_id'],
                    'item_name' => $oItem['item_name'],
                    'base_price' => $oItem['base_price'],
                    'quantity' => $oItem['quantity'],
                    'variant_name' => $oItem['variant_name'],
                    'variant_price' => $oItem['variant_price'],
                    'addons_total' => $oItem['addons_total'],
                    'subtotal' => $oItem['subtotal'],
                    'notes' => $oItem['notes'],
                ]);

                foreach ($oItem['addons'] as $addonData) {
                    OrderItemAddon::create([
                        'order_item_id' => $orderItem->id,
                        'addon_name' => $addonData['name'],
                        'price' => $addonData['price'],
                    ]);
                }
            }

            // Create initial status history
            OrderStatusHistory::create([
                'order_id' => $newOrder->id,
                'previous_status' => null,
                'new_status' => 'placed',
                'notes' => 'Customer placed order via mobile QR code.',
                'created_at' => now(),
            ]);

            // Auto-create Kitchen Ticket
            KitchenTicket::create([
                'restaurant_id' => $restaurant->id,
                'order_id' => $newOrder->id,
                'ticket_number' => 'KOT-' . substr($newOrder->order_number, -4),
                'status' => 'new',
            ]);

            // Update session aggregates
            $session->increment('total_orders_count');
            $session->increment('total_amount', $totalAmount);

            return $newOrder;
        });

        $order->load(['items.addons', 'table', 'restaurant']);

        return response()->json([
            'success' => true,
            'message' => 'Order successfully sent to kitchen!',
            'order' => $order,
        ], 201);
    }

    /**
     * Customer track order status
     */
    public function trackOrder(string $orderNumber): JsonResponse
    {
        $order = Order::with(['items.addons', 'table', 'statusHistory', 'restaurant'])
            ->where('order_number', $orderNumber)
            ->first();

        if (!$order) {
            return response()->json(['message' => 'Order not found.'], 404);
        }

        return response()->json([
            'order' => $order,
        ]);
    }

    /**
     * Table session active orders
     */
    public function getSessionOrders(string $sessionCode): JsonResponse
    {
        $session = TableSession::where('session_code', $sessionCode)->firstOrFail();
        $orders = Order::with(['items.addons', 'table'])
            ->where('table_session_id', $session->id)
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'session' => $session,
            'orders' => $orders,
        ]);
    }

    /**
     * Customer waiter call request
     */
    public function submitWaiterRequest(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'table_id' => 'required|exists:restaurant_tables,id',
            'session_code' => 'required|string',
            'request_type' => 'required|in:call_waiter,request_water,request_bill,general_assistance',
            'notes' => 'nullable|string|max:200',
        ]);

        $session = TableSession::where('session_code', $validated['session_code'])
            ->where('status', 'active')
            ->firstOrFail();

        // Rate limit: Check if a pending request was submitted within the last 30 seconds
        $recentPending = WaiterRequest::where('table_id', $validated['table_id'])
            ->where('request_type', $validated['request_type'])
            ->where('status', 'pending')
            ->where('created_at', '>=', now()->subSeconds(30))
            ->first();

        if ($recentPending) {
            return response()->json([
                'message' => 'Your request is already pending with our service team.',
                'request' => $recentPending,
            ], 200);
        }

        $waiterRequest = WaiterRequest::create([
            'restaurant_id' => $session->restaurant_id,
            'table_id' => $validated['table_id'],
            'table_session_id' => $session->id,
            'request_type' => $validated['request_type'],
            'status' => 'pending',
            'notes' => $validated['notes'] ?? null,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Assistance requested. A team member is on the way!',
            'request' => $waiterRequest,
        ], 201);
    }
}

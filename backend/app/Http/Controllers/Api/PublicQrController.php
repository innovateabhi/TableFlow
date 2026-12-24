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
use App\Models\Subscription;
use App\Models\TableQrToken;
use App\Models\TableSession;
use App\Models\WaiterRequest;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PublicQrController extends Controller
{
    private function isRestaurantOrderable(Restaurant $restaurant): bool
    {
        if (in_array($restaurant->status, ['expired', 'suspended'], true)) {
            return false;
        }

        $sub = Subscription::where('restaurant_id', $restaurant->id)->latest('id')->first();
        if (!$sub) {
            return $restaurant->status !== 'expired';
        }

        if (in_array($sub->status, ['expired', 'suspended', 'cancelled'], true)) {
            return false;
        }

        if ($sub->status === 'trial' && $sub->trial_ends_at && Carbon::parse($sub->trial_ends_at)->isPast()) {
            $sub->update(['status' => 'expired']);
            $restaurant->update(['status' => 'expired']);
            return false;
        }

        if ($sub->status === 'active' && $sub->current_period_end && Carbon::parse($sub->current_period_end)->isPast()) {
            $sub->update(['status' => 'expired']);
            $restaurant->update(['status' => 'expired']);
            return false;
        }

        return true;
    }

    private function getCachedPublicMenu(Restaurant $restaurant)
    {
        return Cache::remember("public_menu_{$restaurant->id}", 300, function () use ($restaurant) {
            return $restaurant->categories()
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
        });
    }

    /**
     * Resolve a scanned QR code secure_token
     */
    public function resolveToken(string $token): JsonResponse
    {
        $qrToken = TableQrToken::with(['restaurant', 'table.area'])
            ->where('secure_token', $token)
            ->where('is_active', true)
            ->first();

        if (!$qrToken || !$qrToken->restaurant || !$qrToken->table || !$qrToken->table->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid or expired QR code. Please ask restaurant staff for assistance.',
            ], 404);
        }

        $restaurant = $qrToken->restaurant;
        $table = $qrToken->table;

        if (!$this->isRestaurantOrderable($restaurant)) {
            return response()->json([
                'success' => false,
                'message' => 'Online ordering is currently unavailable for this establishment.',
            ], 403);
        }

        // Concurrency-safe active table session lookup/creation
        $session = DB::transaction(function () use ($restaurant, $table) {
            $lockedTable = RestaurantTable::where('id', $table->id)->lockForUpdate()->first();

            $activeSession = TableSession::where('restaurant_id', $restaurant->id)
                ->where('table_id', $lockedTable->id)
                ->where('status', 'active')
                ->first();

            if (!$activeSession) {
                $activeSession = TableSession::create([
                    'restaurant_id' => $restaurant->id,
                    'table_id' => $lockedTable->id,
                    'session_code' => 'SESS-' . strtoupper(Str::random(10)),
                    'status' => 'active',
                    'started_at' => now(),
                    'total_orders_count' => 0,
                    'total_amount' => 0.00,
                ]);
            }

            if ($lockedTable->status === 'available') {
                $lockedTable->update(['status' => 'occupied']);
            }

            return $activeSession;
        });

        $categories = $this->getCachedPublicMenu($restaurant);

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

        $categories = $this->getCachedPublicMenu($restaurant);

        return response()->json([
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
            ],
            'categories' => $categories,
        ]);
    }

    /**
     * Customer order placement (Transaction-safe, Session-verified & Idempotent)
     */
    public function placeOrder(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'session_code' => 'required|string',
            'idempotency_key' => 'required|string|max:64',
            'table_id' => 'nullable|integer',
            'restaurant_id' => 'nullable|integer',
            'customer_name' => 'nullable|string|max:100',
            'customer_phone' => 'nullable|string|max:32',
            'notes' => 'nullable|string|max:500',
            'items' => 'required|array|min:1',
            'items.*.menu_item_id' => 'required|integer',
            'items.*.quantity' => 'required|integer|min:1|max:50',
            'items.*.variant_id' => 'nullable|integer',
            'items.*.addon_ids' => 'nullable|array',
            'items.*.notes' => 'nullable|string|max:200',
        ]);

        // Idempotency check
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

        // Derive restaurant and table exclusively from the active TableSession
        $session = TableSession::where('session_code', $validated['session_code'])
            ->where('status', 'active')
            ->first();

        if (!$session) {
            return response()->json([
                'message' => 'Your dining session is closed or invalid. Please re-scan the table QR code.'
            ], 422);
        }

        if (isset($validated['table_id']) && (int) $validated['table_id'] !== (int) $session->table_id) {
            return response()->json(['message' => 'Table mismatch for this dining session.'], 403);
        }
        if (isset($validated['restaurant_id']) && (int) $validated['restaurant_id'] !== (int) $session->restaurant_id) {
            return response()->json(['message' => 'Restaurant mismatch for this dining session.'], 403);
        }

        $restaurant = Restaurant::findOrFail($session->restaurant_id);

        if (!$this->isRestaurantOrderable($restaurant)) {
            return response()->json([
                'message' => 'This restaurant subscription is currently inactive. New orders cannot be placed.'
            ], 403);
        }

        if (!$restaurant->is_order_acceptance_active) {
            return response()->json([
                'message' => 'Restaurant is temporarily not accepting new orders. Please check with staff.'
            ], 422);
        }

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
                    if (!$variant) {
                        throw new \Exception("Invalid portion variant selected for '{$menuItem->name}'.");
                    }
                    $variantName = $variant->name;
                    $variantPrice = (float) $variant->price_modifier;
                }

                $selectedAddonIds = $rawItem['addon_ids'] ?? [];
                $addonsTotal = 0.0;
                $addonsToAttach = [];

                foreach ($menuItem->addonGroups as $group) {
                    $groupAddonIds = $group->addons->where('is_available', true)->pluck('id')->all();
                    $chosenInGroup = array_values(array_intersect($selectedAddonIds, $groupAddonIds));
                    $chosenCount = count($chosenInGroup);

                    if ($group->is_required && $chosenCount < max(1, (int) $group->min_selections)) {
                        throw new \Exception("Please select required option(s) for '{$group->name}' on '{$menuItem->name}'.");
                    }
                    if ($group->min_selections > 0 && $chosenCount < $group->min_selections) {
                        throw new \Exception("Select at least {$group->min_selections} option(s) for '{$group->name}'.");
                    }
                    if ($group->max_selections > 0 && $chosenCount > $group->max_selections) {
                        throw new \Exception("Select at most {$group->max_selections} option(s) for '{$group->name}'.");
                    }

                    foreach ($group->addons as $addon) {
                        if (in_array($addon->id, $chosenInGroup, true)) {
                            $addonsTotal += (float) $addon->price;
                            $addonsToAttach[] = [
                                'name' => $addon->name,
                                'price' => (float) $addon->price,
                            ];
                        }
                    }
                }

                $itemSubtotal = ($itemBasePrice + $variantPrice + $addonsTotal) * $rawItem['quantity'];
                $subtotal += $itemSubtotal;

                $orderItemsToInsert[] = [
                    'menu_item_id' => $menuItem->id,
                    'item_name' => $menuItem->name,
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

            $taxRate = (float) $restaurant->tax_percentage;
            $taxAmount = round($subtotal * ($taxRate / 100), 2);

            $serviceChargeRate = (float) $restaurant->service_charge_percentage;
            $serviceCharge = round($subtotal * ($serviceChargeRate / 100), 2);

            $totalAmount = round($subtotal + $taxAmount + $serviceCharge, 2);
            $orderNumber = 'TF-' . now()->format('ymd') . '-' . strtoupper(Str::random(5));

            $newOrder = Order::create([
                'restaurant_id' => $restaurant->id,
                'table_id' => $session->table_id,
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

            OrderStatusHistory::create([
                'order_id' => $newOrder->id,
                'previous_status' => null,
                'new_status' => 'placed',
                'notes' => 'Customer placed order via mobile QR code.',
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
        $order = Order::with(['items.addons', 'table', 'statusHistory', 'restaurant', 'session'])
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
     * Table session active orders & consolidated bill summary
     */
    public function getSessionOrders(string $sessionCode): JsonResponse
    {
        $session = TableSession::with('table')->where('session_code', $sessionCode)->firstOrFail();
        $orders = Order::with(['items.addons', 'table', 'payments'])
            ->where('table_session_id', $session->id)
            ->orderBy('created_at', 'desc')
            ->get();

        $activeOrders = $orders->where('fulfillment_status', '!=', 'cancelled');
        $totalPayable = (float) $activeOrders->sum('total_amount');
        $totalPaid = (float) $activeOrders->sum(fn ($o) => $o->payments->where('status', 'completed')->sum('amount'));

        return response()->json([
            'session' => $session,
            'orders' => $orders,
            'bill_summary' => [
                'total_payable' => round($totalPayable, 2),
                'total_paid' => round($totalPaid, 2),
                'balance_due' => max(0, round($totalPayable - $totalPaid, 2)),
            ],
        ]);
    }

    /**
     * Customer table assistance request (Session-verified, idempotent & duplicate-safe)
     */
    public function submitWaiterRequest(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'session_code' => 'required|string',
            'table_id' => 'nullable|integer',
            'request_type' => 'required|string|max:40',
            'notes' => 'nullable|string|max:200',
            'idempotency_key' => 'nullable|string|max:80',
        ]);

        $normalizedType = strtolower(trim($validated['request_type']));
        $allowedTypes = ['call_waiter', 'request_water', 'request_bill', 'urgent_assistance', 'general_assistance'];
        if (!in_array($normalizedType, $allowedTypes, true)) {
            return response()->json(['message' => 'Invalid assistance request type.'], 422);
        }

        $session = TableSession::where('session_code', $validated['session_code'])
            ->where('status', 'active')
            ->firstOrFail();

        if (isset($validated['table_id']) && (int) $validated['table_id'] !== (int) $session->table_id) {
            return response()->json(['message' => 'Table mismatch for this dining session.'], 403);
        }

        $restaurant = Restaurant::findOrFail($session->restaurant_id);
        if ($restaurant->assistance_enabled === false) {
            return response()->json(['message' => 'Table assistance is currently disabled by the restaurant.'], 403);
        }

        $config = $restaurant->assistance_config ?? [];
        if (!empty($config['disabled_types']) && is_array($config['disabled_types']) && in_array($normalizedType, $config['disabled_types'], true)) {
            return response()->json(['message' => 'This assistance option is currently disabled.'], 403);
        }

        if (!empty($validated['idempotency_key'])) {
            $byKey = WaiterRequest::where('table_session_id', $session->id)
                ->where('idempotency_key', $validated['idempotency_key'])
                ->first();
            if ($byKey) {
                return response()->json([
                    'success' => true,
                    'duplicate' => true,
                    'message' => 'Request sent. Our staff will assist you shortly.',
                    'request' => $byKey,
                ], 200);
            }
        }

        $isUrgent = $normalizedType === 'urgent_assistance';
        $cooldownSeconds = (int) ($config['cooldown_seconds'] ?? 30);

        // Prevent duplicate identical pending requests on the same table
        $existingPendingQuery = WaiterRequest::where('table_id', $session->table_id)
            ->where('request_type', $normalizedType)
            ->whereIn('status', ['pending', 'acknowledged']);

        if (!$isUrgent && $cooldownSeconds > 0) {
            $existingPendingQuery->where('created_at', '>=', now()->subSeconds(max(30, $cooldownSeconds)));
        }

        $existingPending = $existingPendingQuery->first();
        if ($existingPending) {
            return response()->json([
                'success' => true,
                'duplicate' => true,
                'message' => $existingPending->status === 'acknowledged'
                    ? 'A staff member has acknowledged your request.'
                    : 'Request sent. Our staff will assist you shortly.',
                'request' => $existingPending,
            ], 200);
        }

        $priority = $isUrgent ? 'critical' : ($normalizedType === 'request_bill' ? 'high' : 'normal');

        // Assign to first active waiter if available
        $assignedWaiterId = \App\Models\RestaurantUser::where('restaurant_id', $session->restaurant_id)
            ->where('role', 'waiter')
            ->where('status', 'active')
            ->value('user_id');

        $waiterRequest = WaiterRequest::create([
            'restaurant_id' => $session->restaurant_id,
            'outlet_id' => $session->restaurant_id,
            'table_id' => $session->table_id,
            'table_session_id' => $session->id,
            'request_type' => $normalizedType,
            'priority' => $priority,
            'status' => 'pending',
            'notes' => $validated['notes'] ?? null,
            'idempotency_key' => $validated['idempotency_key'] ?? null,
            'assigned_to' => $assignedWaiterId,
        ]);

        // Bill request updates table status for cashier visibility without charging or closing session
        if ($normalizedType === 'request_bill') {
            RestaurantTable::where('id', $session->table_id)->update(['status' => 'awaiting_service']);
        }

        // Create restaurant-scoped staff notification
        if (class_exists(\App\Models\Notification::class)) {
            $tableNum = $session->table?->table_number ?? "Table #{$session->table_id}";
            $titleMap = [
                'call_waiter' => "Waiter Call • {$tableNum}",
                'request_water' => "Water Request • {$tableNum}",
                'request_bill' => "Bill Requested • {$tableNum}",
                'urgent_assistance' => "URGENT Assistance • {$tableNum}",
                'general_assistance' => "Table Assistance • {$tableNum}",
            ];
            \App\Models\Notification::create([
                'restaurant_id' => $session->restaurant_id,
                'type' => $normalizedType,
                'title' => $titleMap[$normalizedType] ?? "Assistance • {$tableNum}",
                'message' => $validated['notes'] ?? 'Customer requested table assistance.',
                'is_read' => false,
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Request sent. Our staff will assist you shortly.',
            'request' => $waiterRequest,
        ], 201);
    }

    /**
     * Customer request tracking for active table session
     */
    public function getSessionAssistance(string $sessionCode): JsonResponse
    {
        $session = TableSession::where('session_code', $sessionCode)
            ->where('status', 'active')
            ->firstOrFail();

        $requests = WaiterRequest::where('table_session_id', $session->id)
            ->orderBy('created_at', 'desc')
            ->limit(15)
            ->get();

        return response()->json(['requests' => $requests]);
    }

    /**
     * Cancel a pending non-critical assistance request
     */
    public function cancelWaiterRequest(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'session_code' => 'required|string',
        ]);

        $session = TableSession::where('session_code', $validated['session_code'])
            ->where('status', 'active')
            ->firstOrFail();

        $waiterReq = WaiterRequest::where('table_session_id', $session->id)->findOrFail($id);
        if ($waiterReq->status !== 'pending') {
            return response()->json(['message' => 'Only pending requests can be cancelled.'], 422);
        }
        if ($waiterReq->priority === 'critical') {
            return response()->json(['message' => 'Urgent requests must be acknowledged by staff.'], 422);
        }

        $waiterReq->update(['status' => 'cancelled']);

        return response()->json([
            'message' => 'Request cancelled.',
            'request' => $waiterReq,
        ]);
    }
}

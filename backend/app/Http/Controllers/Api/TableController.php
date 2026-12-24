<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\RestaurantArea;
use App\Models\RestaurantTable;
use App\Models\TableQrToken;
use App\Models\TableSession;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class TableController extends Controller
{
    /**
     * List all dining areas and tables with active session status
     */
    public function index(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        $areas = RestaurantArea::where('restaurant_id', $restaurant->id)
            ->orderBy('sort_order', 'asc')
            ->get();

        $tables = RestaurantTable::with([
            'area',
            'activeQrToken',
            'currentSession.orders' => function ($q) {
                $q->where('fulfillment_status', '!=', 'cancelled')
                    ->select('id', 'table_session_id', 'order_number', 'total_amount', 'fulfillment_status', 'payment_status', 'created_at');
            }
        ])
            ->where('restaurant_id', $restaurant->id)
            ->orderBy('table_number', 'asc')
            ->get();

        return response()->json([
            'areas' => $areas,
            'tables' => $tables,
            'counts' => [
                'total' => $tables->count(),
                'occupied' => $tables->where('status', 'occupied')->count(),
                'available' => $tables->where('status', 'available')->count(),
                'awaiting_service' => $tables->where('status', 'awaiting_service')->count(),
                'awaiting_payment' => $tables->where('status', 'awaiting_payment')->count(),
                'cleaning' => $tables->where('status', 'cleaning')->count(),
            ],
        ]);
    }

    /**
     * Store new dining area
     */
    public function storeArea(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'sort_order' => 'nullable|integer',
        ]);

        $area = RestaurantArea::create([
            'restaurant_id' => $restaurant->id,
            'name' => $validated['name'],
            'sort_order' => $validated['sort_order'] ?? (RestaurantArea::where('restaurant_id', $restaurant->id)->count() + 1),
        ]);

        return response()->json([
            'message' => 'Area created successfully.',
            'area' => $area,
        ], 201);
    }

    /**
     * Update dining area
     */
    public function updateArea(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $area = RestaurantArea::where('restaurant_id', $restaurant->id)->findOrFail($id);

        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'sort_order' => 'nullable|integer',
        ]);

        $area->update($validated);

        return response()->json([
            'message' => 'Area updated successfully.',
            'area' => $area,
        ]);
    }

    /**
     * Delete dining area
     */
    public function deleteArea(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $area = RestaurantArea::where('restaurant_id', $restaurant->id)->findOrFail($id);
        $area->delete();

        return response()->json(['message' => 'Area deleted successfully.']);
    }

    /**
     * Store new table and auto-generate its unique secure QR token
     */
    public function storeTable(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $sub = $request->attributes->get('subscription');

        $validated = $request->validate([
            'area_id' => [
                'nullable',
                Rule::exists('restaurant_areas', 'id')->where('restaurant_id', $restaurant->id),
            ],
            'table_number' => 'required|string|max:32',
            'seating_capacity' => 'required|integer|min:1|max:50',
            'status' => 'nullable|in:available,occupied,awaiting_service,awaiting_payment,cleaning',
        ]);

        // Plan table limit enforcement
        $maxTables = $sub?->plan?->max_tables;
        if ($maxTables !== null) {
            $currentCount = RestaurantTable::where('restaurant_id', $restaurant->id)->count();
            if ($currentCount >= $maxTables) {
                return response()->json([
                    'message' => "Plan limit reached: Your {$sub->plan->name} plan allows up to {$maxTables} active tables. Upgrade your plan to add more."
                ], 403);
            }
        }

        // Verify table uniqueness inside tenant
        $exists = RestaurantTable::where('restaurant_id', $restaurant->id)
            ->where('table_number', $validated['table_number'])
            ->exists();

        if ($exists) {
            return response()->json(['message' => 'A table with this number already exists in your restaurant.'], 422);
        }

        $table = RestaurantTable::create([
            'restaurant_id' => $restaurant->id,
            'area_id' => $validated['area_id'] ?? null,
            'table_number' => $validated['table_number'],
            'seating_capacity' => $validated['seating_capacity'],
            'status' => $validated['status'] ?? 'available',
            'is_active' => true,
        ]);

        // Generate secure QR token
        $qrToken = TableQrToken::create([
            'restaurant_id' => $restaurant->id,
            'table_id' => $table->id,
            'secure_token' => Str::random(24),
            'is_active' => true,
        ]);

        $table->load(['area', 'activeQrToken']);

        return response()->json([
            'message' => 'Table created with active QR token.',
            'table' => $table,
        ], 201);
    }

    /**
     * Update table details (number, seating capacity, area, status)
     */
    public function updateTable(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $table = RestaurantTable::where('restaurant_id', $restaurant->id)->findOrFail($id);

        $validated = $request->validate([
            'area_id' => [
                'nullable',
                Rule::exists('restaurant_areas', 'id')->where('restaurant_id', $restaurant->id),
            ],
            'table_number' => 'sometimes|required|string|max:32',
            'seating_capacity' => 'sometimes|required|integer|min:1|max:50',
            'status' => 'sometimes|required|in:available,occupied,awaiting_service,awaiting_payment,cleaning',
        ]);

        if (isset($validated['table_number']) && $validated['table_number'] !== $table->table_number) {
            $exists = RestaurantTable::where('restaurant_id', $restaurant->id)
                ->where('table_number', $validated['table_number'])
                ->where('id', '!=', $table->id)
                ->exists();

            if ($exists) {
                return response()->json(['message' => 'Another table with this number already exists.'], 422);
            }
        }

        $table->update($validated);
        $table->load(['area', 'activeQrToken', 'currentSession']);

        return response()->json([
            'message' => 'Table updated successfully.',
            'table' => $table,
        ]);
    }

    /**
     * Quick status update for table
     */
    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $table = RestaurantTable::where('restaurant_id', $restaurant->id)->findOrFail($id);

        $validated = $request->validate([
            'status' => 'required|in:available,occupied,awaiting_service,awaiting_payment,cleaning',
        ]);

        $table->update(['status' => $validated['status']]);

        return response()->json([
            'message' => "Table {$table->table_number} status updated to {$validated['status']}.",
            'table' => $table,
        ]);
    }

    /**
     * Delete table
     */
    public function deleteTable(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $table = RestaurantTable::where('restaurant_id', $restaurant->id)->findOrFail($id);
        $table->delete();

        return response()->json(['message' => 'Table deleted successfully.']);
    }

    /**
     * Regenerate / Revoke QR code for a table
     */
    public function regenerateQr(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $table = RestaurantTable::where('restaurant_id', $restaurant->id)->findOrFail($id);

        // Deactivate past active tokens
        TableQrToken::where('table_id', $table->id)->update(['is_active' => false, 'revoked_at' => now()]);

        // Issue new token
        $newQr = TableQrToken::create([
            'restaurant_id' => $restaurant->id,
            'table_id' => $table->id,
            'secure_token' => Str::random(24),
            'is_active' => true,
        ]);

        return response()->json([
            'message' => 'New secure QR code generated. Previous codes have been revoked.',
            'qr_token' => $newQr,
        ]);
    }

    /**
     * Close table session and free up table
     */
    public function closeSession(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $role = $request->attributes->get('tenant_role');
        $table = RestaurantTable::where('restaurant_id', $restaurant->id)->findOrFail($id);

        $session = TableSession::where('restaurant_id', $restaurant->id)
            ->where('table_id', $table->id)
            ->where('status', 'active')
            ->first();

        if ($session) {
            $unpaidCount = Order::where('table_session_id', $session->id)
                ->where('fulfillment_status', '!=', 'cancelled')
                ->where('payment_status', '!=', 'paid')
                ->count();

            $force = $request->boolean('force');
            if ($unpaidCount > 0 && (!$force || !in_array($role, ['owner', 'manager'], true))) {
                return response()->json([
                    'message' => "Cannot close session: {$unpaidCount} order(s) still have an unpaid balance. Please settle payment in Cashier/Billing first.",
                    'unpaid_orders_count' => $unpaidCount,
                ], 422);
            }

            $session->update([
                'status' => 'closed',
                'closed_at' => now(),
            ]);
        }

        $table->update(['status' => 'available']);

        return response()->json([
            'message' => "Table {$table->table_number} session closed and marked available.",
            'table' => $table,
        ]);
    }

    /**
     * Staff-assisted table session activation
     */
    public function openSession(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $table = RestaurantTable::where('restaurant_id', $restaurant->id)->findOrFail($id);

        $existing = TableSession::where('restaurant_id', $restaurant->id)
            ->where('table_id', $table->id)
            ->where('status', 'active')
            ->first();

        if ($existing) {
            return response()->json([
                'message' => "Table {$table->table_number} already has an active session.",
                'session' => $existing,
            ]);
        }

        $session = TableSession::create([
            'restaurant_id' => $restaurant->id,
            'table_id' => $table->id,
            'session_code' => 'SESS-' . strtoupper(Str::random(10)),
            'status' => 'active',
            'started_at' => now(),
        ]);

        $table->update(['status' => 'occupied']);

        return response()->json([
            'message' => "Table {$table->table_number} activated.",
            'session' => $session,
            'table' => $table->fresh(),
        ], 201);
    }

    /**
     * Transfer an active dining session & its orders to another available table
     */
    public function transferTable(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $validated = $request->validate([
            'target_table_id' => 'required|integer|different:' . $id,
        ]);

        return \Illuminate\Support\Facades\DB::transaction(function () use ($restaurant, $id, $validated) {
            $source = RestaurantTable::where('restaurant_id', $restaurant->id)->lockForUpdate()->findOrFail($id);
            $target = RestaurantTable::where('restaurant_id', $restaurant->id)->lockForUpdate()->findOrFail($validated['target_table_id']);

            $sourceSession = TableSession::where('restaurant_id', $restaurant->id)
                ->where('table_id', $source->id)
                ->where('status', 'active')
                ->lockForUpdate()
                ->first();

            if (!$sourceSession) {
                return response()->json(['message' => 'Source table has no active dining session to transfer.'], 422);
            }

            $targetSession = TableSession::where('restaurant_id', $restaurant->id)
                ->where('table_id', $target->id)
                ->where('status', 'active')
                ->lockForUpdate()
                ->first();

            if ($targetSession) {
                return response()->json(['message' => "Target table {$target->table_number} already has an active session."], 422);
            }

            $sourceSession->update(['table_id' => $target->id]);
            Order::where('table_session_id', $sourceSession->id)->update(['table_id' => $target->id]);
            $source->update(['status' => 'available']);
            $target->update(['status' => 'occupied']);

            return response()->json([
                'message' => "Session transferred from Table {$source->table_number} to Table {$target->table_number}.",
            ]);
        });
    }
}

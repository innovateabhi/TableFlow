<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Ingredient;
use App\Models\InventoryMovement;
use App\Models\MenuItem;
use App\Models\MenuItemRecipe;
use App\Models\Supplier;
use App\Models\SupplierPurchase;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class InventoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        $ingredients = Ingredient::where('restaurant_id', $restaurant->id)
            ->orderBy('name')
            ->get();

        $lowStock = $ingredients->filter(fn ($i) => $i->current_stock <= $i->min_stock_level)->values();

        $movements = InventoryMovement::with('ingredient:id,name,unit')
            ->where('restaurant_id', $restaurant->id)
            ->orderBy('id', 'desc')
            ->limit(40)
            ->get();

        $recipes = MenuItemRecipe::with(['menuItem:id,name', 'ingredient:id,name,unit'])
            ->where('restaurant_id', $restaurant->id)
            ->get();

        $suppliers = Supplier::where('restaurant_id', $restaurant->id)->orderBy('name')->get();
        $purchases = SupplierPurchase::with(['supplier:id,name', 'ingredient:id,name,unit'])
            ->where('restaurant_id', $restaurant->id)
            ->orderBy('purchased_at', 'desc')
            ->limit(30)
            ->get();

        return response()->json([
            'ingredients' => $ingredients,
            'low_stock' => $lowStock,
            'movements' => $movements,
            'recipes' => $recipes,
            'suppliers' => $suppliers,
            'purchases' => $purchases,
        ]);
    }

    public function storeIngredient(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $user = $request->user();

        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'sku' => 'nullable|string|max:64',
            'unit' => 'required|in:g,kg,ml,l,pcs',
            'opening_stock' => 'nullable|numeric|min:0',
            'min_stock_level' => 'nullable|numeric|min:0',
            'cost_per_unit' => 'nullable|numeric|min:0',
        ]);

        $opening = (float) ($validated['opening_stock'] ?? 0);

        $ingredient = DB::transaction(function () use ($restaurant, $user, $validated, $opening) {
            $ing = Ingredient::create([
                'restaurant_id' => $restaurant->id,
                'name' => $validated['name'],
                'sku' => $validated['sku'] ?? null,
                'unit' => $validated['unit'],
                'current_stock' => $opening,
                'min_stock_level' => $validated['min_stock_level'] ?? 0,
                'cost_per_unit' => $validated['cost_per_unit'] ?? 0,
                'is_active' => true,
            ]);

            if ($opening > 0) {
                InventoryMovement::create([
                    'restaurant_id' => $restaurant->id,
                    'ingredient_id' => $ing->id,
                    'type' => 'opening',
                    'quantity' => $opening,
                    'balance_after' => $opening,
                    'notes' => 'Opening stock',
                    'created_by' => $user->id,
                    'created_at' => now(),
                ]);
            }

            return $ing;
        });

        return response()->json(['message' => 'Ingredient created.', 'ingredient' => $ingredient], 201);
    }

    public function adjustStock(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $user = $request->user();

        $validated = $request->validate([
            'type' => 'required|in:purchase,wastage,adjustment,return',
            'quantity' => 'required|numeric',
            'notes' => 'nullable|string|max:255',
        ]);

        if ((float) $validated['quantity'] == 0.0) {
            return response()->json(['message' => 'Quantity cannot be zero.'], 422);
        }

        return DB::transaction(function () use ($restaurant, $user, $validated, $id, $request) {
            $ing = Ingredient::where('restaurant_id', $restaurant->id)->lockForUpdate()->findOrFail($id);

            $delta = (float) $validated['quantity'];
            if ($validated['type'] === 'wastage' && $delta > 0) {
                $delta = -$delta;
            }

            $nextBalance = round((float) $ing->current_stock + $delta, 3);
            if ($nextBalance < 0) {
                return response()->json(['message' => 'Insufficient stock for this deduction.'], 422);
            }

            $ing->update(['current_stock' => $nextBalance]);

            $movement = InventoryMovement::create([
                'restaurant_id' => $restaurant->id,
                'ingredient_id' => $ing->id,
                'type' => $validated['type'],
                'quantity' => $delta,
                'balance_after' => $nextBalance,
                'notes' => $validated['notes'] ?? ucfirst($validated['type']),
                'created_by' => $user->id,
                'created_at' => now(),
            ]);

            AuditLog::create([
                'restaurant_id' => $restaurant->id,
                'user_id' => $user->id,
                'action' => 'inventory.adjusted',
                'entity_type' => 'Ingredient',
                'entity_id' => $ing->id,
                'ip_address' => $request->ip(),
                'details' => ['type' => $validated['type'], 'delta' => $delta, 'balance' => $nextBalance],
            ]);

            return response()->json([
                'message' => 'Stock updated and logged.',
                'ingredient' => $ing->fresh(),
                'movement' => $movement,
            ]);
        });
    }

    public function saveRecipe(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        $validated = $request->validate([
            'menu_item_id' => [
                'required',
                Rule::exists('menu_items', 'id')->where('restaurant_id', $restaurant->id),
            ],
            'ingredient_id' => [
                'required',
                Rule::exists('ingredients', 'id')->where('restaurant_id', $restaurant->id),
            ],
            'quantity_required' => 'required|numeric|min:0.001',
        ]);

        $recipe = MenuItemRecipe::updateOrCreate(
            [
                'restaurant_id' => $restaurant->id,
                'menu_item_id' => $validated['menu_item_id'],
                'ingredient_id' => $validated['ingredient_id'],
            ],
            ['quantity_required' => $validated['quantity_required']]
        );

        return response()->json([
            'message' => 'Recipe ingredient linked.',
            'recipe' => $recipe->load(['menuItem:id,name', 'ingredient:id,name,unit']),
        ], 201);
    }

    public function deleteRecipe(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $recipe = MenuItemRecipe::where('restaurant_id', $restaurant->id)->findOrFail($id);
        $recipe->delete();

        return response()->json(['message' => 'Recipe link removed.']);
    }

    public function storeSupplier(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'contact_person' => 'nullable|string|max:150',
            'phone' => 'nullable|string|max:32',
            'email' => 'nullable|email|max:150',
            'gstin' => 'nullable|string|max:32',
            'address' => 'nullable|string|max:500',
        ]);

        $supplier = Supplier::create(array_merge($validated, ['restaurant_id' => $restaurant->id]));

        return response()->json(['message' => 'Supplier added.', 'supplier' => $supplier], 201);
    }

    public function recordPurchase(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $user = $request->user();

        $validated = $request->validate([
            'supplier_id' => ['required', Rule::exists('suppliers', 'id')->where('restaurant_id', $restaurant->id)],
            'ingredient_id' => ['required', Rule::exists('ingredients', 'id')->where('restaurant_id', $restaurant->id)],
            'invoice_number' => 'nullable|string|max:64',
            'quantity' => 'required|numeric|min:0.001',
            'unit_cost' => 'required|numeric|min:0',
            'paid_amount' => 'nullable|numeric|min:0',
            'purchased_at' => 'required|date',
            'notes' => 'nullable|string|max:255',
        ]);

        return DB::transaction(function () use ($restaurant, $user, $validated) {
            $supplier = Supplier::where('restaurant_id', $restaurant->id)->lockForUpdate()->findOrFail($validated['supplier_id']);
            $ing = Ingredient::where('restaurant_id', $restaurant->id)->lockForUpdate()->findOrFail($validated['ingredient_id']);

            $qty = (float) $validated['quantity'];
            $totalCost = round($qty * (float) $validated['unit_cost'], 2);
            $paid = min($totalCost, (float) ($validated['paid_amount'] ?? 0));

            $purchase = SupplierPurchase::create([
                'restaurant_id' => $restaurant->id,
                'supplier_id' => $supplier->id,
                'ingredient_id' => $ing->id,
                'invoice_number' => $validated['invoice_number'] ?? null,
                'quantity' => $qty,
                'unit_cost' => $validated['unit_cost'],
                'total_cost' => $totalCost,
                'paid_amount' => $paid,
                'purchased_at' => $validated['purchased_at'],
                'notes' => $validated['notes'] ?? null,
                'recorded_by' => $user->id,
            ]);

            $nextBalance = round((float) $ing->current_stock + $qty, 3);
            $ing->update([
                'current_stock' => $nextBalance,
                'cost_per_unit' => $validated['unit_cost'],
            ]);

            InventoryMovement::create([
                'restaurant_id' => $restaurant->id,
                'ingredient_id' => $ing->id,
                'type' => 'purchase',
                'quantity' => $qty,
                'balance_after' => $nextBalance,
                'reference_type' => 'SupplierPurchase',
                'reference_id' => $purchase->id,
                'notes' => "Purchase from {$supplier->name}",
                'created_by' => $user->id,
                'created_at' => now(),
            ]);

            $balanceDelta = round($totalCost - $paid, 2);
            if ($balanceDelta > 0) {
                $supplier->increment('outstanding_balance', $balanceDelta);
            }

            return response()->json(['message' => 'Purchase recorded and stock updated.', 'purchase' => $purchase], 201);
        });
    }
}

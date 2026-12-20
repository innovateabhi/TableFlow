<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MenuAddon;
use App\Models\MenuAddonGroup;
use App\Models\MenuCategory;
use App\Models\MenuItem;
use App\Models\MenuVariant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class MenuController extends Controller
{
    /**
     * Full menu overview with categories, items, and addon groups
     */
    public function index(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        $categories = MenuCategory::with(['items.variants', 'items.addonGroups.addons'])
            ->where('restaurant_id', $restaurant->id)
            ->orderBy('sort_order', 'asc')
            ->get();

        $addonGroups = MenuAddonGroup::with('addons')
            ->where('restaurant_id', $restaurant->id)
            ->get();

        return response()->json([
            'categories' => $categories,
            'addon_groups' => $addonGroups,
            'total_items_count' => MenuItem::where('restaurant_id', $restaurant->id)->count(),
        ]);
    }

    /**
     * Create category
     */
    public function storeCategory(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'description' => 'nullable|string|max:500',
            'image_url' => 'nullable|string|max:255',
            'sort_order' => 'nullable|integer',
            'is_active' => 'nullable|boolean',
        ]);

        $category = MenuCategory::create([
            'restaurant_id' => $restaurant->id,
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'image_url' => $validated['image_url'] ?? null,
            'sort_order' => $validated['sort_order'] ?? (MenuCategory::where('restaurant_id', $restaurant->id)->count() + 1),
            'is_active' => $validated['is_active'] ?? true,
        ]);

        Cache::forget("public_menu_{$restaurant->id}");

        return response()->json([
            'message' => 'Category created successfully.',
            'category' => $category,
        ], 201);
    }

    /**
     * Update category
     */
    public function updateCategory(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $category = MenuCategory::where('restaurant_id', $restaurant->id)->findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:100',
            'description' => 'nullable|string|max:500',
            'image_url' => 'nullable|string|max:255',
            'sort_order' => 'nullable|integer',
            'is_active' => 'nullable|boolean',
        ]);

        $category->update($validated);
        Cache::forget("public_menu_{$restaurant->id}");

        return response()->json([
            'message' => 'Category updated successfully.',
            'category' => $category,
        ]);
    }

    /**
     * Delete category
     */
    public function deleteCategory(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $category = MenuCategory::where('restaurant_id', $restaurant->id)->findOrFail($id);
        $category->delete();
        Cache::forget("public_menu_{$restaurant->id}");

        return response()->json(['message' => 'Category deleted successfully.']);
    }

    /**
     * Create menu item with optional variants and addon groups
     */
    public function storeItem(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        $validated = $request->validate([
            'category_id' => [
                'required',
                Rule::exists('menu_categories', 'id')->where('restaurant_id', $restaurant->id)->whereNull('deleted_at'),
            ],
            'name' => 'required|string|max:191',
            'description' => 'nullable|string|max:1000',
            'base_price' => 'required|numeric|min:0',
            'image_url' => 'nullable|string|max:500',
            'food_type' => 'required|in:veg,non_veg,egg',
            'is_available' => 'nullable|boolean',
            'prep_time_minutes' => 'nullable|integer|min:1',
            'spice_level' => 'nullable|integer|min:1|max:3',
            'allergen_info' => 'nullable|string|max:255',
            'is_featured' => 'nullable|boolean',
            'variants' => 'nullable|array',
            'variants.*.name' => 'required|string|max:100',
            'variants.*.price_modifier' => 'required|numeric',
            'addon_group_ids' => 'nullable|array',
            'addon_group_ids.*' => [
                Rule::exists('menu_addon_groups', 'id')->where('restaurant_id', $restaurant->id),
            ],
        ]);

        $item = DB::transaction(function () use ($validated, $restaurant) {
            $newItem = MenuItem::create([
                'restaurant_id' => $restaurant->id,
                'category_id' => $validated['category_id'],
                'name' => $validated['name'],
                'description' => $validated['description'] ?? null,
                'base_price' => $validated['base_price'],
                'image_url' => $validated['image_url'] ?? null,
                'food_type' => $validated['food_type'],
                'is_available' => $validated['is_available'] ?? true,
                'prep_time_minutes' => $validated['prep_time_minutes'] ?? 15,
                'spice_level' => $validated['spice_level'] ?? 1,
                'allergen_info' => $validated['allergen_info'] ?? null,
                'is_featured' => $validated['is_featured'] ?? false,
            ]);

            if (!empty($validated['variants'])) {
                foreach ($validated['variants'] as $v) {
                    MenuVariant::create([
                        'menu_item_id' => $newItem->id,
                        'name' => $v['name'],
                        'price_modifier' => $v['price_modifier'],
                    ]);
                }
            }

            if (!empty($validated['addon_group_ids'])) {
                $newItem->addonGroups()->sync($validated['addon_group_ids']);
            }

            return $newItem;
        });

        $item->load(['variants', 'addonGroups.addons']);

        return response()->json([
            'message' => 'Menu item created successfully.',
            'item' => $item,
        ], 201);
    }

    /**
     * Update menu item
     */
    public function updateItem(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $item = MenuItem::where('restaurant_id', $restaurant->id)->findOrFail($id);

        $validated = $request->validate([
            'category_id' => [
                'sometimes',
                'required',
                Rule::exists('menu_categories', 'id')->where('restaurant_id', $restaurant->id)->whereNull('deleted_at'),
            ],
            'name' => 'sometimes|required|string|max:191',
            'description' => 'nullable|string|max:1000',
            'base_price' => 'sometimes|required|numeric|min:0',
            'image_url' => 'nullable|string|max:500',
            'food_type' => 'sometimes|required|in:veg,non_veg,egg',
            'is_available' => 'nullable|boolean',
            'prep_time_minutes' => 'nullable|integer|min:1',
            'spice_level' => 'nullable|integer|min:1|max:3',
            'allergen_info' => 'nullable|string|max:255',
            'is_featured' => 'nullable|boolean',
            'variants' => 'nullable|array',
            'addon_group_ids' => 'nullable|array',
            'addon_group_ids.*' => [
                Rule::exists('menu_addon_groups', 'id')->where('restaurant_id', $restaurant->id),
            ],
        ]);

        DB::transaction(function () use ($item, $validated) {
            $item->update($validated);

            if (isset($validated['variants'])) {
                $item->variants()->delete();
                foreach ($validated['variants'] as $v) {
                    MenuVariant::create([
                        'menu_item_id' => $item->id,
                        'name' => $v['name'],
                        'price_modifier' => $v['price_modifier'],
                    ]);
                }
            }

            if (isset($validated['addon_group_ids'])) {
                $item->addonGroups()->sync($validated['addon_group_ids']);
            }
        });

        $item->load(['variants', 'addonGroups.addons']);
        Cache::forget("public_menu_{$restaurant->id}");

        return response()->json([
            'message' => 'Menu item updated successfully.',
            'item' => $item,
        ]);
    }

    /**
     * Delete menu item
     */
    public function deleteItem(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $item = MenuItem::where('restaurant_id', $restaurant->id)->findOrFail($id);
        $item->delete();
        Cache::forget("public_menu_{$restaurant->id}");

        return response()->json(['message' => 'Menu item deleted successfully.']);
    }

    /**
     * Toggle item availability
     */
    public function toggleAvailability(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $item = MenuItem::where('restaurant_id', $restaurant->id)->findOrFail($id);
        $item->update(['is_available' => !$item->is_available]);
        Cache::forget("public_menu_{$restaurant->id}");

        return response()->json([
            'message' => "Item '{$item->name}' is now " . ($item->is_available ? 'available' : 'marked sold out'),
            'item' => $item,
        ]);
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\RestaurantOffer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OfferController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $offers = RestaurantOffer::where('restaurant_id', $restaurant->id)
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json(['offers' => $offers]);
    }

    public function store(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        $validated = $request->validate([
            'code' => 'nullable|string|max:40',
            'title' => 'required|string|max:150',
            'discount_type' => 'required|in:percentage,flat',
            'discount_value' => 'required|numeric|min:0.01',
            'min_order_amount' => 'nullable|numeric|min:0',
            'max_discount_amount' => 'nullable|numeric|min:0',
            'usage_limit' => 'nullable|integer|min:1',
            'starts_at' => 'nullable|date',
            'ends_at' => 'nullable|date|after_or_equal:starts_at',
            'is_active' => 'nullable|boolean',
        ]);

        if (!empty($validated['code'])) {
            $validated['code'] = strtoupper(trim($validated['code']));
            if (RestaurantOffer::where('restaurant_id', $restaurant->id)->where('code', $validated['code'])->exists()) {
                return response()->json(['message' => 'Coupon code already exists for this restaurant.'], 422);
            }
        }

        $offer = RestaurantOffer::create(array_merge($validated, [
            'restaurant_id' => $restaurant->id,
            'min_order_amount' => $validated['min_order_amount'] ?? 0,
            'is_active' => $validated['is_active'] ?? true,
        ]));

        return response()->json(['message' => 'Offer created.', 'offer' => $offer], 201);
    }

    public function toggle(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $offer = RestaurantOffer::where('restaurant_id', $restaurant->id)->findOrFail($id);
        $offer->update(['is_active' => !$offer->is_active]);

        return response()->json(['message' => 'Offer status updated.', 'offer' => $offer]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $offer = RestaurantOffer::where('restaurant_id', $restaurant->id)->findOrFail($id);
        $offer->delete();

        return response()->json(['message' => 'Offer deleted.']);
    }

    /**
     * Validate and calculate discount amount on backend
     */
    public function validateCode(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $validated = $request->validate([
            'code' => 'required|string|max:40',
            'subtotal' => 'required|numeric|min:0',
        ]);

        $offer = RestaurantOffer::where('restaurant_id', $restaurant->id)
            ->where('code', strtoupper(trim($validated['code'])))
            ->where('is_active', true)
            ->first();

        if (!$offer) {
            return response()->json(['message' => 'Invalid or inactive promo code.'], 404);
        }

        if ($offer->starts_at && $offer->starts_at->isFuture()) {
            return response()->json(['message' => 'This offer is not active yet.'], 422);
        }
        if ($offer->ends_at && $offer->ends_at->isPast()) {
            return response()->json(['message' => 'This offer has expired.'], 422);
        }
        if ($offer->usage_limit !== null && $offer->used_count >= $offer->usage_limit) {
            return response()->json(['message' => 'Offer usage limit reached.'], 422);
        }
        if ((float) $validated['subtotal'] < (float) $offer->min_order_amount) {
            return response()->json([
                'message' => "Minimum order amount of ₹{$offer->min_order_amount} required."
            ], 422);
        }

        $discount = $offer->discount_type === 'percentage'
            ? round((float) $validated['subtotal'] * ((float) $offer->discount_value / 100), 2)
            : (float) $offer->discount_value;

        if ($offer->max_discount_amount !== null) {
            $discount = min($discount, (float) $offer->max_discount_amount);
        }

        $discount = min($discount, (float) $validated['subtotal']);

        return response()->json([
            'valid' => true,
            'offer' => $offer,
            'discount_amount' => round($discount, 2),
        ]);
    }
}

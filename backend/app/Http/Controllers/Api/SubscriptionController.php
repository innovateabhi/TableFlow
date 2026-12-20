<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\SubscriptionInvoice;
use App\Models\SubscriptionPayment;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SubscriptionController extends Controller
{
    /**
     * Current subscription status, trial countdown, and invoices
     */
    public function index(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        $subscription = Subscription::with(['plan', 'payments', 'invoices'])
            ->where('restaurant_id', $restaurant->id)
            ->latest('id')
            ->first();

        $plans = Plan::where('is_active', true)->get();

        $trialDaysRemaining = 0;
        if ($restaurant->trial_ends_at && $restaurant->status === 'trial') {
            $trialDaysRemaining = max(0, (int) now()->diffInDays($restaurant->trial_ends_at, false));
        }

        return response()->json([
            'restaurant_status' => $restaurant->status,
            'trial_ends_at' => $restaurant->trial_ends_at,
            'trial_days_remaining' => $trialDaysRemaining,
            'subscription' => $subscription,
            'plans' => $plans,
            'invoices' => $subscription ? $subscription->invoices : [],
            'payments' => $subscription ? $subscription->payments : [],
        ]);
    }

    /**
     * Submit renewal / upgrade manual payment request for Super Admin verification
     */
    public function requestRenewal(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        $validated = $request->validate([
            'plan_id' => 'required|exists:plans,id',
            'is_first_year' => 'required|boolean',
            'payment_method' => 'required|in:upi,bank_transfer,card,manual_cash',
            'transaction_reference' => 'required|string|max:100',
            'notes' => 'nullable|string|max:500',
        ]);

        $plan = Plan::findOrFail($validated['plan_id']);
        $basePrice = $validated['is_first_year'] ? (float) $plan->first_year_package_price : (float) $plan->annual_price;
        $gstAmount = round($basePrice * ($plan->gst_rate / 100), 2);
        $totalAmount = $basePrice + $gstAmount;

        $sub = $restaurant->currentSubscription;
        if (!$sub) {
            $sub = Subscription::create([
                'restaurant_id' => $restaurant->id,
                'plan_id' => $plan->id,
                'status' => 'past_due',
            ]);
        }

        $payment = SubscriptionPayment::create([
            'subscription_id' => $sub->id,
            'restaurant_id' => $restaurant->id,
            'amount' => $basePrice,
            'gst_amount' => $gstAmount,
            'total_amount' => $totalAmount,
            'payment_method' => $validated['payment_method'],
            'transaction_reference' => $validated['transaction_reference'],
            'status' => 'pending_verification',
            'notes' => $validated['notes'] ?? null,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Payment submitted for verification. Softrenix team will verify and activate your subscription shortly.',
            'payment' => $payment,
        ], 201);
    }

    /**
     * Public payment submission for expired trials from login / activation page
     */
    public function submitTrialPayment(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'restaurant_id' => 'required|exists:restaurants,id',
            'transaction_reference' => 'required|string|max:100',
            'payment_method' => 'nullable|in:upi,bank_transfer',
            'notes' => 'nullable|string|max:500',
        ]);

        $restaurant = \App\Models\Restaurant::findOrFail($validated['restaurant_id']);
        $plan = Plan::where('code', 'tableflow_qr')->first() ?? Plan::first();

        // 1st Year Package Breakdown: ₹5,499.00 + 18% GST (₹989.82) = ₹6,488.82
        $basePrice = (float) $plan->first_year_package_price;
        $gstAmount = round($basePrice * ($plan->gst_rate / 100), 2);
        $totalAmount = $basePrice + $gstAmount;

        $sub = $restaurant->currentSubscription;
        if (!$sub) {
            $sub = Subscription::create([
                'restaurant_id' => $restaurant->id,
                'plan_id' => $plan->id,
                'status' => 'past_due',
            ]);
        }

        $payment = SubscriptionPayment::create([
            'subscription_id' => $sub->id,
            'restaurant_id' => $restaurant->id,
            'amount' => $basePrice,
            'gst_amount' => $gstAmount,
            'total_amount' => $totalAmount,
            'payment_method' => $validated['payment_method'] ?? 'upi',
            'transaction_reference' => $validated['transaction_reference'],
            'status' => 'pending_verification',
            'notes' => $validated['notes'] ?? 'Trial activation payment via softrenixtechnologies@upi',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Payment submitted for verification. Softrenix team will verify UTR and activate your account shortly.',
            'payment' => $payment,
        ], 201);
    }
}

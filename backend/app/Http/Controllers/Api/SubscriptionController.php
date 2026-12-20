<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Plan;
use App\Models\PlatformSetting;
use App\Models\Subscription;
use App\Models\SubscriptionPayment;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SubscriptionController extends Controller
{
    /**
     * Public database-driven plans for Marketing & Pricing pages
     */
    public function publicPlans(): JsonResponse
    {
        $plans = Plan::where('is_active', true)
            ->orderBy('sort_order')
            ->get();

        $trialDays = (int) (PlatformSetting::getValue('trial_days') ?? config('services.tableflow_billing.trial_days', 14));

        return response()->json([
            'plans' => $plans,
            'trial_days' => $trialDays,
            'gst_rate' => 18,
        ]);
    }

    /**
     * Current subscription status, trial countdown, plans, and invoices
     */
    public function index(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        $subscription = Subscription::with(['plan', 'payments.plan', 'invoices'])
            ->where('restaurant_id', $restaurant->id)
            ->latest('id')
            ->first();

        $plans = Plan::where('is_active', true)->orderBy('sort_order')->get();

        $trialDaysRemaining = 0;
        $trialEndsAt = $subscription?->trial_ends_at ?? $restaurant->trial_ends_at;
        if ($trialEndsAt && ($subscription?->status === 'trial' || $restaurant->status === 'trial')) {
            $trialDaysRemaining = max(0, (int) now()->diffInDays(Carbon::parse($trialEndsAt), false));
        }

        $hasPriorPaid = SubscriptionPayment::where('restaurant_id', $restaurant->id)
            ->where('status', 'verified')
            ->exists();

        return response()->json([
            'restaurant_status' => $restaurant->status,
            'trial_ends_at' => $trialEndsAt,
            'trial_days_remaining' => $trialDaysRemaining,
            'is_first_year_eligible' => !$hasPriorPaid,
            'subscription' => $subscription,
            'plans' => $plans,
            'invoices' => $subscription ? $subscription->invoices : [],
            'payments' => $subscription ? $subscription->payments : [],
            'billing_config' => [
                'upi_id' => PlatformSetting::getValue('upi_id') ?? config('services.tableflow_billing.upi_id', ''),
                'upi_merchant_name' => PlatformSetting::getValue('upi_merchant_name') ?? config('services.tableflow_billing.upi_merchant_name', 'Softrenix Technologies'),
            ],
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

        $plan = Plan::where('is_active', true)->findOrFail($validated['plan_id']);

        $hasPriorPaid = SubscriptionPayment::where('restaurant_id', $restaurant->id)
            ->where('status', 'verified')
            ->exists();

        // Enforce first-year setup charge on server side for first-time subscribers
        $isFirstYear = !$hasPriorPaid ? true : (bool) $validated['is_first_year'];
        $setupAmount = $isFirstYear ? (float) $plan->onboarding_fee : 0.00;
        $recurringAmount = (float) $plan->annual_price;
        $basePrice = $setupAmount + $recurringAmount;
        $gstAmount = round($basePrice * ($plan->gst_rate / 100), 2);
        $totalAmount = round($basePrice + $gstAmount, 2);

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
            'plan_id' => $plan->id,
            'is_first_year' => $isFirstYear,
            'amount' => $basePrice,
            'setup_amount' => $setupAmount,
            'recurring_amount' => $recurringAmount,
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
}

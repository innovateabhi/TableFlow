<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AcquisitionEvent;
use App\Models\AppNotification;
use App\Models\Plan;
use App\Models\PlatformSetting;
use App\Models\Subscription;
use App\Models\SubscriptionAddon;
use App\Models\SubscriptionCouponRedemption;
use App\Models\SubscriptionInvoice;
use App\Models\SubscriptionPayment;
use App\Models\User;
use App\Services\Payments\PaymentVerificationService;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class SubscriptionController extends Controller
{
    public function __construct(private PaymentVerificationService $paymentService)
    {
    }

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
            'gst_rate' => (float) (PlatformSetting::getValue('subscription_gst_rate') ?? 18),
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
        $addons = SubscriptionAddon::where('is_active', true)->get();

        $trialDaysTotal = (int) (PlatformSetting::getValue('trial_days') ?? config('services.tableflow_billing.trial_days', 14));
        $trialStartsAt = $subscription?->trial_starts_at ?? $restaurant->created_at;
        $trialEndsAt = $subscription?->trial_ends_at ?? $restaurant->trial_ends_at;
        $trialDaysRemaining = 0;
        if ($trialEndsAt) {
            $trialDaysRemaining = max(0, (int) ceil(now()->floatDiffInDays(Carbon::parse($trialEndsAt), false)));
        }

        $subStartsAt = $subscription?->current_period_start;
        $subEndsAt = $subscription?->current_period_end;
        $subDaysRemaining = $subEndsAt
            ? max(0, (int) ceil(now()->floatDiffInDays(Carbon::parse($subEndsAt), false)))
            : 0;

        $hasPriorPaid = SubscriptionPayment::where('restaurant_id', $restaurant->id)
            ->where('status', 'verified')
            ->exists();

        $pendingPayment = SubscriptionPayment::with('plan')
            ->where('restaurant_id', $restaurant->id)
            ->where('status', 'pending_verification')
            ->latest('id')
            ->first();

        $isTrialExpired = $trialEndsAt ? Carbon::parse($trialEndsAt)->isPast() : false;

        if ($restaurant->status === 'suspended') {
            $effectiveStatus = 'suspended';
        } elseif ($pendingPayment) {
            $effectiveStatus = 'pending_verification';
        } elseif ($restaurant->status === 'trial' || $subscription?->status === 'trial') {
            $effectiveStatus = $isTrialExpired ? 'expired_trial' : 'active_trial';
        } elseif ($restaurant->status === 'expired' || $subscription?->status === 'expired') {
            $effectiveStatus = $hasPriorPaid ? 'expired_paid' : 'expired_trial';
        } elseif ($subscription && $subscription->status === 'active') {
            $effectiveStatus = ($subEndsAt && Carbon::parse($subEndsAt)->isPast()) ? 'expired_paid' : 'active_paid';
        } elseif (!$subscription) {
            $effectiveStatus = 'no_subscription';
        } else {
            $effectiveStatus = 'expired_paid';
        }

        // Current plan entitlement usage
        $activeStaff = \App\Models\RestaurantUser::where('restaurant_id', $restaurant->id)
            ->where('status', 'active')
            ->get();
        $activePlan = $subscription?->plan;

        return response()->json([
            'effective_status' => $effectiveStatus,
            'restaurant_status' => $restaurant->status,
            'trial_starts_at' => $trialStartsAt,
            'trial_ends_at' => $trialEndsAt,
            'trial_days_total' => $trialDaysTotal,
            'trial_days_remaining' => $trialDaysRemaining,
            'subscription_starts_at' => $subStartsAt,
            'subscription_ends_at' => $subEndsAt,
            'subscription_days_remaining' => $subDaysRemaining,
            'is_first_year_eligible' => !$hasPriorPaid,
            'pending_payment' => $pendingPayment,
            'subscription' => $subscription,
            'plans' => $plans,
            'addons' => $addons,
            'invoices' => $subscription ? $subscription->invoices : [],
            'payments' => $subscription ? $subscription->payments : [],
            'entitlement_usage' => [
                'tables_used' => \App\Models\RestaurantTable::where('restaurant_id', $restaurant->id)->where('is_active', true)->count(),
                'tables_limit' => $activePlan?->max_tables,
                'waiter_kitchen_used' => $activeStaff->whereIn('role', ['waiter', 'kitchen'])->count(),
                'waiter_kitchen_limit' => $activePlan?->max_waiter_kitchen,
                'cashiers_used' => $activeStaff->where('role', 'cashier')->count(),
                'cashiers_limit' => $activePlan?->max_cashiers,
                'managers_used' => $activeStaff->where('role', 'manager')->count(),
                'managers_limit' => $activePlan?->max_managers,
            ],
            'billing_config' => [
                'upi_id' => PlatformSetting::getValue('upi_id') ?? config('services.tableflow_billing.upi_id', ''),
                'upi_merchant_name' => PlatformSetting::getValue('upi_merchant_name') ?? config('services.tableflow_billing.upi_merchant_name', 'Softrenix Technologies'),
                'upi_enabled' => $this->paymentService->isUpiEnabled(),
                'payment_verification_mode' => $this->paymentService->getVerificationMode(),
                'checkout_expiry_minutes' => (int) (PlatformSetting::getValue('checkout_expiry_minutes') ?? 30),
                'payment_instructions' => PlatformSetting::getValue('payment_instructions') ?? 'Scan the QR code with any UPI app and submit your 12-digit UTR / Transaction Reference after completing the payment.',
            ],
        ]);
    }

    /**
     * Create an immutable server-side checkout order & dynamic UPI payment URI
     */
    public function createCheckoutOrder(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        $validated = $request->validate([
            'plan_id' => 'required|exists:plans,id',
            'is_first_year' => 'sometimes|boolean',
            'payment_method' => 'required|in:upi,bank_transfer',
            'coupon_code' => 'nullable|string|max:40',
            'billing_address' => 'nullable|string|max:500',
            'gstin' => 'nullable|string|max:32',
        ]);

        $plan = Plan::where('is_active', true)->findOrFail($validated['plan_id']);
        $upiId = trim((string) (PlatformSetting::getValue('upi_id') ?? config('services.tableflow_billing.upi_id', '')));
        $merchantName = trim((string) (PlatformSetting::getValue('upi_merchant_name') ?? config('services.tableflow_billing.upi_merchant_name', 'Softrenix Technologies')));

        if ($validated['payment_method'] === 'upi' && (!$this->paymentService->isUpiEnabled() || $upiId === '')) {
            return response()->json([
                'message' => 'UPI payment is currently unavailable. Please contact Softrenix support or choose Bank Transfer.',
            ], 422);
        }

        $hasPriorPaid = SubscriptionPayment::where('restaurant_id', $restaurant->id)
            ->where('status', 'verified')
            ->exists();
        $isFirstYear = !$hasPriorPaid ? true : (bool) ($validated['is_first_year'] ?? false);

        try {
            $breakdown = $this->paymentService->calculateBreakdown(
                $plan,
                $restaurant,
                $isFirstYear,
                $validated['coupon_code'] ?? null
            );
        } catch (\InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        $expiryMinutes = (int) (PlatformSetting::getValue('checkout_expiry_minutes') ?? 30);

        $order = DB::transaction(function () use ($restaurant, $plan, $isFirstYear, $validated, $breakdown, $upiId, $merchantName, $expiryMinutes) {
            // Expire prior unpaid checkout orders for this restaurant
            SubscriptionPayment::where('restaurant_id', $restaurant->id)
                ->where('status', 'awaiting_payment')
                ->update(['status' => 'expired']);

            $sub = $restaurant->currentSubscription;
            if (!$sub) {
                $sub = Subscription::create([
                    'restaurant_id' => $restaurant->id,
                    'plan_id' => $plan->id,
                    'status' => 'past_due',
                ]);
            }

            $orderRef = 'TFPAY-' . now()->format('Ym') . '-' . strtoupper(Str::random(6));
            $txRef = 'TFTR' . now()->format('YmdHis') . strtoupper(Str::random(4));
            $upiUri = $validated['payment_method'] === 'upi'
                ? $this->paymentService->buildUpiUri($upiId, $merchantName, $txRef, $orderRef, $breakdown['total_amount'])
                : null;

            return SubscriptionPayment::create([
                'subscription_id' => $sub->id,
                'restaurant_id' => $restaurant->id,
                'order_reference' => $orderRef,
                'plan_id' => $plan->id,
                'is_first_year' => $isFirstYear,
                'coupon_code' => $breakdown['coupon']?->code,
                'discount_amount' => $breakdown['discount_amount'],
                'amount' => $breakdown['subtotal_after_discount'],
                'setup_amount' => $breakdown['setup_amount'],
                'recurring_amount' => $breakdown['recurring_amount'],
                'gst_amount' => $breakdown['gst_amount'],
                'total_amount' => $breakdown['total_amount'],
                'payment_method' => $validated['payment_method'],
                'merchant_upi_id' => $upiId ?: null,
                'merchant_name' => $merchantName ?: null,
                'upi_uri' => $upiUri,
                'transaction_reference' => $txRef,
                'expires_at' => now()->addMinutes($expiryMinutes),
                'status' => 'awaiting_payment',
                'billing_address' => $validated['billing_address'] ?? null,
                'gstin' => !empty($validated['gstin']) ? strtoupper(trim($validated['gstin'])) : null,
            ]);
        });

        AcquisitionEvent::create([
            'event_type' => 'checkout_initiated',
            'restaurant_id' => $restaurant->id,
            'user_id' => $request->user()?->id,
            'plan_code' => $plan->code,
            'metadata' => ['order_reference' => $order->order_reference, 'total_amount' => $order->total_amount],
        ]);

        return response()->json([
            'order' => $order,
            'breakdown' => $breakdown,
        ], 201);
    }

    /**
     * Submit payment evidence (UTR + optional payment date & screenshot) against a checkout order
     */
    public function submitPaymentEvidence(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $payment = SubscriptionPayment::where('restaurant_id', $restaurant->id)->findOrFail($id);

        if (in_array($payment->status, ['verified', 'pending_verification'], true)) {
            return response()->json(['message' => 'Payment evidence has already been submitted for this order.'], 422);
        }

        $validated = $request->validate([
            'transaction_reference' => 'required|string|max:100',
            'paid_at_claimed' => 'nullable|date',
            'notes' => 'nullable|string|max:500',
            'screenshot' => 'nullable|file|mimes:jpg,jpeg,png,webp|max:4096',
        ]);

        $txRef = trim($validated['transaction_reference']);
        $duplicateExists = SubscriptionPayment::where('id', '!=', $payment->id)
            ->where(function ($q) use ($txRef) {
                $q->where('transaction_reference', $txRef)->orWhere('verified_reference', $txRef);
            })
            ->whereIn('status', ['verified', 'pending_verification'])
            ->exists();

        if ($duplicateExists) {
            return response()->json([
                'message' => 'This transaction reference has already been submitted. Please verify or contact Softrenix support.',
            ], 422);
        }

        $screenshotPath = $payment->screenshot_path;
        if ($request->hasFile('screenshot')) {
            $screenshotPath = $request->file('screenshot')->store('payment_evidence', 'local');
        }

        $isLate = $payment->status === 'expired' || ($payment->expires_at && $payment->expires_at->isPast());

        DB::transaction(function () use ($payment, $txRef, $validated, $screenshotPath, $isLate, $restaurant) {
            $payment->update([
                'transaction_reference' => $txRef,
                'paid_at_claimed' => $validated['paid_at_claimed'] ?? now(),
                'screenshot_path' => $screenshotPath,
                'status' => 'pending_verification',
                'reconciliation_status' => $isLate ? 'late_payment' : 'none',
                'notes' => $validated['notes'] ?? $payment->notes,
            ]);

            if ($payment->coupon_code) {
                $coupon = \App\Models\SubscriptionCoupon::where('code', $payment->coupon_code)->first();
                if ($coupon) {
                    SubscriptionCouponRedemption::firstOrCreate(
                        ['subscription_payment_id' => $payment->id],
                        [
                            'coupon_id' => $coupon->id,
                            'restaurant_id' => $restaurant->id,
                            'discount_amount' => $payment->discount_amount,
                            'status' => 'reserved',
                        ]
                    );
                }
            }

            // Notify all platform admins & restaurant owner
            $admins = User::where('is_platform_admin', true)->get();
            foreach ($admins as $admin) {
                AppNotification::create([
                    'restaurant_id' => $restaurant->id,
                    'user_id' => $admin->id,
                    'type' => 'subscription_payment_submitted',
                    'title' => 'Payment Verification Pending',
                    'message' => "{$restaurant->name} submitted UTR {$txRef} for INR {$payment->total_amount}.",
                    'created_at' => now(),
                ]);
            }

            if ($restaurant->owner_id) {
                AppNotification::create([
                    'restaurant_id' => $restaurant->id,
                    'user_id' => $restaurant->owner_id,
                    'type' => 'subscription_payment_pending',
                    'title' => 'Payment Under Review',
                    'message' => "Your payment reference {$txRef} is pending verification by Softrenix.",
                    'created_at' => now(),
                ]);
            }

            app(\App\Services\LegalComplianceService::class)->recordAcceptance(
                request()->user()?->id ?? $restaurant->owner_id,
                $restaurant->id,
                ['subscription-policy', 'refund-policy'],
                'checkout',
                request()
            );

            if ($restaurant->email) {
                app(\App\Services\TransactionalEmailService::class)->send(
                    $restaurant->email,
                    'payment_pending_verification',
                    'TableFlow Payment Reference Submitted',
                    "Payment reference {$txRef} for order {$payment->order_reference} (INR {$payment->total_amount}) is pending verification.",
                    $restaurant->owner_id,
                    $restaurant->id,
                    "pay-pending-{$payment->id}"
                );
            }
        });

        return response()->json([
            'success' => true,
            'message' => 'Payment evidence submitted for verification. Your subscription will activate once verified.',
            'payment' => $payment->fresh(),
        ]);
    }

    /**
     * Direct renewal / upgrade submission (preserved for API compatibility)
     */
    public function requestRenewal(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        $validated = $request->validate([
            'plan_id' => 'required|exists:plans,id',
            'is_first_year' => 'required|boolean',
            'payment_method' => 'required|in:upi,bank_transfer,card,manual_cash',
            'transaction_reference' => 'required|string|max:100',
            'coupon_code' => 'nullable|string|max:40',
            'billing_address' => 'nullable|string|max:500',
            'gstin' => 'nullable|string|max:32',
            'notes' => 'nullable|string|max:500',
        ]);

        $txRef = trim($validated['transaction_reference']);
        if (SubscriptionPayment::where('transaction_reference', $txRef)->orWhere('verified_reference', $txRef)->exists()) {
            return response()->json([
                'message' => 'This transaction reference has already been submitted. Please verify or contact Softrenix support.',
            ], 422);
        }

        $plan = Plan::where('is_active', true)->findOrFail($validated['plan_id']);

        $hasPriorPaid = SubscriptionPayment::where('restaurant_id', $restaurant->id)
            ->where('status', 'verified')
            ->exists();

        $isFirstYear = !$hasPriorPaid ? true : (bool) $validated['is_first_year'];

        try {
            $breakdown = $this->paymentService->calculateBreakdown(
                $plan,
                $restaurant,
                $isFirstYear,
                $validated['coupon_code'] ?? null
            );
        } catch (\InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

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
            'order_reference' => 'TFPAY-' . now()->format('Ym') . '-' . strtoupper(Str::random(6)),
            'plan_id' => $plan->id,
            'is_first_year' => $isFirstYear,
            'coupon_code' => $breakdown['coupon']?->code,
            'discount_amount' => $breakdown['discount_amount'],
            'amount' => $breakdown['subtotal_after_discount'],
            'setup_amount' => $breakdown['setup_amount'],
            'recurring_amount' => $breakdown['recurring_amount'],
            'gst_amount' => $breakdown['gst_amount'],
            'total_amount' => $breakdown['total_amount'],
            'payment_method' => $validated['payment_method'],
            'merchant_upi_id' => PlatformSetting::getValue('upi_id') ?? config('services.tableflow_billing.upi_id', ''),
            'merchant_name' => PlatformSetting::getValue('upi_merchant_name') ?? config('services.tableflow_billing.upi_merchant_name', 'Softrenix Technologies'),
            'transaction_reference' => $txRef,
            'status' => 'pending_verification',
            'notes' => $validated['notes'] ?? null,
            'billing_address' => $validated['billing_address'] ?? null,
            'gstin' => !empty($validated['gstin']) ? strtoupper(trim($validated['gstin'])) : null,
        ]);

        if ($breakdown['coupon']) {
            $breakdown['coupon']->increment('used_count');
            SubscriptionCouponRedemption::create([
                'coupon_id' => $breakdown['coupon']->id,
                'restaurant_id' => $restaurant->id,
                'subscription_payment_id' => $payment->id,
                'discount_amount' => $breakdown['discount_amount'],
                'status' => 'reserved',
            ]);
        }

        AcquisitionEvent::create([
            'event_type' => 'payment_submitted',
            'restaurant_id' => $restaurant->id,
            'user_id' => $request->user()?->id,
            'plan_code' => $plan->code,
            'metadata' => ['total_amount' => $breakdown['total_amount']],
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Payment submitted for verification. Softrenix team will verify and activate your subscription shortly.',
            'payment' => $payment,
        ], 201);
    }

    /**
     * Public lightweight acquisition funnel event tracker
     */
    public function trackPublicAcquisitionEvent(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'event_type' => 'required|in:pricing_visit,live_demo_visit',
            'plan_code' => 'nullable|string|max:50',
        ]);

        AcquisitionEvent::create([
            'event_type' => $validated['event_type'],
            'plan_code' => $validated['plan_code'] ?? null,
        ]);

        return response()->json(['recorded' => true], 201);
    }

    /**
     * Record checkout initiation for abandoned checkout monitoring
     */
    public function initiateCheckout(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $validated = $request->validate([
            'plan_code' => 'required|string|max:50',
        ]);

        AcquisitionEvent::create([
            'event_type' => 'checkout_initiated',
            'restaurant_id' => $restaurant->id,
            'user_id' => $request->user()?->id,
            'plan_code' => $validated['plan_code'],
        ]);

        return response()->json(['recorded' => true], 201);
    }

    /**
     * Server-side coupon & GST preview for Checkout Order Summary
     */
    public function previewCoupon(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $validated = $request->validate([
            'plan_id' => 'required|exists:plans,id',
            'coupon_code' => 'required|string|max:40',
            'is_first_year' => 'sometimes|boolean',
        ]);

        $plan = Plan::where('is_active', true)->findOrFail($validated['plan_id']);
        $hasPriorPaid = SubscriptionPayment::where('restaurant_id', $restaurant->id)
            ->where('status', 'verified')
            ->exists();

        $isFirstYear = !$hasPriorPaid ? true : (bool) ($validated['is_first_year'] ?? false);

        try {
            $breakdown = $this->paymentService->calculateBreakdown(
                $plan,
                $restaurant,
                $isFirstYear,
                $validated['coupon_code']
            );
        } catch (\InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        return response()->json([
            'coupon_code' => $breakdown['coupon']?->code,
            'discount_amount' => $breakdown['discount_amount'],
            'subtotal_after_discount' => $breakdown['subtotal_after_discount'],
            'gst_amount' => $breakdown['gst_amount'],
            'total_amount' => $breakdown['total_amount'],
        ]);
    }

    /**
     * Downloadable Softrenix SaaS GST Invoice PDF
     */
    public function downloadInvoicePdf(Request $request, int $invoiceId)
    {
        $restaurant = $request->attributes->get('restaurant');
        $invoice = SubscriptionInvoice::with('subscription.plan')
            ->where('restaurant_id', $restaurant->id)
            ->findOrFail($invoiceId);

        $pdf = Pdf::loadView('receipts.saas_invoice', ['invoice' => $invoice])->setPaper('a4', 'portrait');
        return $pdf->download("invoice-{$invoice->invoice_number}.pdf");
    }
}

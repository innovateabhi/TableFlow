<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AcquisitionEvent;
use App\Models\AppNotification;
use App\Models\AuditLog;
use App\Models\LeadEnquiry;
use App\Models\Order;
use App\Models\Plan;
use App\Models\PlatformSetting;
use App\Models\Restaurant;
use App\Models\SubscriptionAddon;
use App\Models\SubscriptionCoupon;
use App\Models\SubscriptionCouponRedemption;
use App\Models\SubscriptionInvoice;
use App\Models\SubscriptionPayment;
use App\Models\SupportTicket;
use App\Models\SupportTicketMessage;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class SuperAdminController extends Controller
{
    /**
     * Platform Super Admin Dashboard Overview
     */
    public function index(): JsonResponse
    {
        $totalRestaurants = Restaurant::count();
        $activeTrials = Restaurant::where('status', 'trial')->count();
        $activeSubscriptions = Restaurant::where('status', 'active')->count();
        $suspendedRestaurants = Restaurant::where('status', 'suspended')->count();
        $expiredTrials = Restaurant::where('status', 'expired')->count();

        // Verified revenue only, separating annual recurring vs one-time setup
        $verifiedQuery = SubscriptionPayment::where('status', 'verified');
        $totalSaaSRevenue = (float) (clone $verifiedQuery)->sum('total_amount');
        $annualRecurringRevenue = (float) (clone $verifiedQuery)->sum('recurring_amount');
        $setupRevenue = (float) (clone $verifiedQuery)->sum('setup_amount');
        $taxesCollected = (float) (clone $verifiedQuery)->sum('gst_amount');
        $couponDiscounts = (float) (clone $verifiedQuery)->sum('discount_amount');
        $pendingVerifications = SubscriptionPayment::where('status', 'pending_verification')->count();
        $rejectedPayments = SubscriptionPayment::where('status', 'rejected')->count();
        $expiringTrials = Restaurant::where('status', 'trial')
            ->whereBetween('trial_ends_at', [now(), now()->addDays(4)])
            ->count();
        $upcomingRenewals = \App\Models\Subscription::where('status', 'active')
            ->whereBetween('current_period_end', [now(), now()->addDays(30)])
            ->count();

        $platformOrdersCount = Order::count();
        $openSupportTickets = SupportTicket::whereIn('status', ['open', 'in_progress'])->count();

        $recentRestaurants = Restaurant::with(['owner', 'currentSubscription.plan'])
            ->orderBy('created_at', 'desc')
            ->limit(10)
            ->get();

        $pendingPayments = SubscriptionPayment::with(['restaurant', 'subscription.plan', 'plan'])
            ->where('status', 'pending_verification')
            ->orderBy('created_at', 'desc')
            ->get();

        // Acquisition funnel & incomplete checkouts monitoring
        $pricingVisits = AcquisitionEvent::where('event_type', 'pricing_visit')->count();
        $liveDemoVisits = AcquisitionEvent::where('event_type', 'live_demo_visit')->count();
        $checkoutInitiations = AcquisitionEvent::where('event_type', 'checkout_initiated')->count();
        $verifiedPaymentsCount = SubscriptionPayment::where('status', 'verified')->count();
        $demoEnquiriesCount = LeadEnquiry::where('type', 'demo')->count();

        $paidOrPendingRestaurantIds = SubscriptionPayment::whereIn('status', ['verified', 'pending_verification'])
            ->pluck('restaurant_id')
            ->unique()
            ->all();

        $incompleteCheckouts = AcquisitionEvent::where('event_type', 'checkout_initiated')
            ->whereNotNull('restaurant_id')
            ->whereNotIn('restaurant_id', $paidOrPendingRestaurantIds)
            ->orderBy('created_at', 'desc')
            ->limit(15)
            ->get()
            ->unique('restaurant_id')
            ->map(function ($ev) {
                $rest = Restaurant::with('owner')->find($ev->restaurant_id);
                return [
                    'restaurant_id' => $ev->restaurant_id,
                    'restaurant_name' => $rest?->name ?? 'Unknown',
                    'owner_email' => $rest?->owner?->email,
                    'owner_phone' => $rest?->owner?->phone ?? $rest?->phone,
                    'plan_code' => $ev->plan_code,
                    'initiated_at' => $ev->created_at,
                ];
            })
            ->values();

        return response()->json([
            'kpis' => [
                'total_restaurants' => $totalRestaurants,
                'active_trials' => $activeTrials,
                'active_subscriptions' => $activeSubscriptions,
                'suspended_restaurants' => $suspendedRestaurants,
                'expired_trials' => $expiredTrials,
                'total_saas_revenue' => $totalSaaSRevenue,
                'annual_recurring_revenue' => $annualRecurringRevenue,
                'setup_revenue' => $setupRevenue,
                'taxes_collected' => $taxesCollected,
                'coupon_discounts' => $couponDiscounts,
                'pending_verifications' => $pendingVerifications,
                'verified_payments_count' => $verifiedPaymentsCount,
                'rejected_payments' => $rejectedPayments,
                'expiring_trials' => $expiringTrials,
                'upcoming_renewals' => $upcomingRenewals,
                'platform_orders_count' => $platformOrdersCount,
                'open_support_tickets' => $openSupportTickets,
            ],
            'acquisition_funnel' => [
                'pricing_visits' => $pricingVisits,
                'live_demo_visits' => $liveDemoVisits,
                'registrations' => $totalRestaurants,
                'trial_activations' => $activeTrials + $expiredTrials + $activeSubscriptions,
                'checkout_initiations' => $checkoutInitiations,
                'verified_payments' => $verifiedPaymentsCount,
                'subscription_activations' => $activeSubscriptions,
                'demo_enquiries' => $demoEnquiriesCount,
                'incomplete_checkouts' => $incompleteCheckouts,
            ],
            'recent_restaurants' => $recentRestaurants,
            'pending_payments' => $pendingPayments,
        ]);
    }

    /**
     * List all restaurants with search and status filters
     */
    public function restaurants(Request $request): JsonResponse
    {
        $query = Restaurant::with(['owner', 'currentSubscription.plan'])
            ->withCount(['tables', 'orders']);

        if ($request->has('search') && !empty($request->search)) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($request->has('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }

        if ($request->filled('plan_code') && $request->plan_code !== 'all') {
            $planCode = $request->plan_code;
            $query->whereHas('currentSubscription.plan', fn ($q) => $q->where('code', $planCode));
        }

        $restaurants = $query->orderBy('created_at', 'desc')->paginate(20);

        return response()->json($restaurants);
    }

    /**
     * Detailed restaurant view for Super Admin
     */
    public function restaurantDetail(int $id): JsonResponse
    {
        $restaurant = Restaurant::with(['owner:id,name,email,phone', 'currentSubscription.plan'])
            ->withCount(['tables', 'orders'])
            ->findOrFail($id);

        $staff = \App\Models\RestaurantUser::with('user:id,name,email,phone,is_active')
            ->where('restaurant_id', $id)
            ->get();

        $payments = SubscriptionPayment::with(['plan', 'verifier:id,name'])
            ->where('restaurant_id', $id)
            ->orderBy('created_at', 'desc')
            ->get();

        $invoices = SubscriptionInvoice::where('restaurant_id', $id)
            ->orderBy('created_at', 'desc')
            ->get();

        $redemptions = SubscriptionCouponRedemption::with('coupon:id,code,campaign_name')
            ->where('restaurant_id', $id)
            ->orderBy('created_at', 'desc')
            ->get();

        $logs = AuditLog::with('user:id,name,email')
            ->where('restaurant_id', $id)
            ->orderBy('created_at', 'desc')
            ->limit(30)
            ->get();

        return response()->json([
            'restaurant' => $restaurant,
            'staff' => $staff,
            'payments' => $payments,
            'invoices' => $invoices,
            'coupon_redemptions' => $redemptions,
            'audit_logs' => $logs,
        ]);
    }

    public function updateRestaurant(Request $request, int $id): JsonResponse
    {
        $restaurant = Restaurant::findOrFail($id);
        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:191',
            'email' => 'sometimes|required|email|max:191',
            'phone' => 'sometimes|required|string|max:32',
            'city' => 'nullable|string|max:100',
            'state' => 'nullable|string|max:100',
            'reason' => 'required|string|max:300',
        ]);

        $reason = $validated['reason'];
        unset($validated['reason']);
        $restaurant->update($validated);

        AuditLog::create([
            'restaurant_id' => $restaurant->id,
            'user_id' => $request->user()->id,
            'action' => 'superadmin.restaurant_updated',
            'ip_address' => $request->ip(),
            'details' => ['reason' => $reason, 'fields' => array_keys($validated)],
        ]);

        return response()->json(['message' => 'Restaurant details updated.', 'restaurant' => $restaurant->fresh()]);
    }

    public function changeRestaurantPlan(Request $request, int $id): JsonResponse
    {
        $restaurant = Restaurant::with('currentSubscription')->findOrFail($id);
        $validated = $request->validate([
            'plan_id' => 'required|exists:plans,id',
            'reason' => 'required|string|max:300',
        ]);

        $plan = Plan::findOrFail($validated['plan_id']);
        if ($restaurant->currentSubscription) {
            $restaurant->currentSubscription->update(['plan_id' => $plan->id]);
        }

        AuditLog::create([
            'restaurant_id' => $restaurant->id,
            'user_id' => $request->user()->id,
            'action' => 'superadmin.plan_changed',
            'ip_address' => $request->ip(),
            'details' => ['plan_code' => $plan->code, 'reason' => $validated['reason']],
        ]);

        return response()->json(['message' => "Plan changed to {$plan->name}."]);
    }

    public function triggerPasswordReset(Request $request, int $id): JsonResponse
    {
        $restaurant = Restaurant::with('owner')->findOrFail($id);
        $owner = $restaurant->owner;
        if (!$owner) {
            return response()->json(['message' => 'Restaurant owner account not found.'], 404);
        }

        $token = Str::random(64);
        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $owner->email],
            ['token' => Hash::make($token), 'created_at' => now()]
        );

        AuditLog::create([
            'restaurant_id' => $restaurant->id,
            'user_id' => $request->user()->id,
            'action' => 'superadmin.password_reset_initiated',
            'ip_address' => $request->ip(),
            'details' => ['owner_email' => $owner->email],
        ]);

        return response()->json([
            'message' => "Password reset token generated for {$owner->email}.",
        ]);
    }

    public function exportRestaurantsCsv(Request $request)
    {
        $restaurants = Restaurant::with(['owner:id,name,email,phone', 'currentSubscription.plan'])
            ->orderBy('created_at', 'desc')
            ->get();

        $headers = [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename="tableflow-restaurants.csv"',
        ];

        return response()->stream(function () use ($restaurants) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['ID', 'Name', 'Slug', 'Status', 'Plan', 'Owner', 'Email', 'Phone', 'Trial Ends', 'Created At']);
            foreach ($restaurants as $r) {
                fputcsv($out, [
                    $r->id,
                    $r->name,
                    $r->slug,
                    $r->status,
                    $r->currentSubscription?->plan?->name ?? 'None',
                    $r->owner?->name ?? '',
                    $r->email,
                    $r->phone,
                    $r->trial_ends_at ?? '',
                    $r->created_at?->toDateTimeString() ?? '',
                ]);
            }
            fclose($out);
        }, 200, $headers);
    }

    /**
     * Extend restaurant trial
     */
    public function extendTrial(Request $request, int $id): JsonResponse
    {
        $restaurant = Restaurant::findOrFail($id);

        $validated = $request->validate([
            'days' => 'required|integer|min:1|max:90',
        ]);

        $baseDate = $restaurant->trial_ends_at && Carbon::parse($restaurant->trial_ends_at)->isFuture()
            ? Carbon::parse($restaurant->trial_ends_at)
            : now();
        $newExpiry = $baseDate->addDays($validated['days']);

        DB::transaction(function () use ($restaurant, $newExpiry, $validated, $request) {
            $restaurant->update([
                'status' => 'trial',
                'trial_ends_at' => $newExpiry,
            ]);

            if ($restaurant->currentSubscription) {
                $restaurant->currentSubscription->update([
                    'status' => 'trial',
                    'trial_ends_at' => $newExpiry,
                    'current_period_end' => $newExpiry,
                ]);
            }

            AuditLog::create([
                'restaurant_id' => $restaurant->id,
                'user_id' => $request->user()->id,
                'action' => 'superadmin.extend_trial',
                'ip_address' => $request->ip(),
                'details' => ['days_added' => $validated['days'], 'new_expiry' => $newExpiry->toDateTimeString()],
            ]);
        });

        return response()->json([
            'message' => "Trial extended by {$validated['days']} days until {$newExpiry->toDateString()}.",
            'restaurant' => $restaurant->fresh(),
        ]);
    }

    /**
     * Toggle restaurant status (active / suspended / trial / expired)
     */
    public function toggleStatus(Request $request, int $id): JsonResponse
    {
        $restaurant = Restaurant::findOrFail($id);

        $validated = $request->validate([
            'status' => 'required|in:active,suspended,trial,expired',
        ]);

        $restaurant->update(['status' => $validated['status']]);
        if ($restaurant->currentSubscription) {
            $restaurant->currentSubscription->update(['status' => $validated['status']]);
        }

        AuditLog::create([
            'restaurant_id' => $restaurant->id,
            'user_id' => $request->user()->id,
            'action' => 'superadmin.status_update',
            'ip_address' => $request->ip(),
            'details' => ['new_status' => $validated['status']],
        ]);

        return response()->json([
            'message' => "Restaurant status changed to {$validated['status']}.",
            'restaurant' => $restaurant,
        ]);
    }

    /**
     * Verify payment and activate subscription (idempotent & concurrency-safe)
     */
    public function verifyPayment(Request $request, int $paymentId): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'action' => 'required|in:verify,reject',
            'notes' => 'nullable|string|max:500',
            'verified_amount' => 'nullable|numeric|min:0',
            'verified_reference' => 'nullable|string|max:100',
            'reconciliation_status' => 'nullable|in:none,matched,partial_payment,overpayment,late_payment,wrong_destination,duplicate_reference',
        ]);

        if ($validated['action'] === 'verify') {
            $alreadyVerified = false;
            $verifiedPayment = null;

            $conflictError = null;
            DB::transaction(function () use ($paymentId, $user, $validated, $request, &$alreadyVerified, &$verifiedPayment, &$conflictError) {
                $payment = SubscriptionPayment::with(['restaurant', 'subscription.plan', 'plan'])
                    ->lockForUpdate()
                    ->findOrFail($paymentId);

                if ($payment->status === 'verified') {
                    $alreadyVerified = true;
                    $verifiedPayment = $payment;
                    return;
                }

                $verifiedRef = trim((string) ($validated['verified_reference'] ?? $payment->transaction_reference ?? ''));
                if ($verifiedRef !== '') {
                    $dup = SubscriptionPayment::where('id', '!=', $payment->id)
                        ->where('status', 'verified')
                        ->where(function ($q) use ($verifiedRef) {
                            $q->where('verified_reference', $verifiedRef)
                              ->orWhere('transaction_reference', $verifiedRef);
                        })
                        ->exists();
                    if ($dup) {
                        $conflictError = 'This bank transaction reference has already been verified for another subscription.';
                        return;
                    }
                }

                $verifiedAmt = isset($validated['verified_amount'])
                    ? (float) $validated['verified_amount']
                    : (float) $payment->total_amount;

                $reconciliation = $validated['reconciliation_status'] ?? 'matched';
                if (!isset($validated['reconciliation_status'])) {
                    if ($verifiedAmt < (float) $payment->total_amount) {
                        $reconciliation = 'partial_payment';
                    } elseif ($verifiedAmt > (float) $payment->total_amount) {
                        $reconciliation = 'overpayment';
                    }
                }

                $payment->update([
                    'status' => 'verified',
                    'verified_by' => $user->id,
                    'verified_at' => now(),
                    'verified_amount' => $verifiedAmt,
                    'verified_reference' => $verifiedRef ?: $payment->transaction_reference,
                    'reconciliation_status' => $reconciliation,
                    'verification_notes' => $validated['notes'] ?? $payment->verification_notes,
                ]);

                // Finalize coupon redemption atomically
                $redemption = SubscriptionCouponRedemption::where('subscription_payment_id', $payment->id)->first();
                if ($redemption && $redemption->status !== 'redeemed') {
                    $redemption->update(['status' => 'redeemed']);
                } elseif (!$redemption && $payment->coupon_code) {
                    $coupon = SubscriptionCoupon::where('code', $payment->coupon_code)->first();
                    if ($coupon) {
                        SubscriptionCouponRedemption::create([
                            'coupon_id' => $coupon->id,
                            'restaurant_id' => $payment->restaurant_id,
                            'subscription_payment_id' => $payment->id,
                            'discount_amount' => $payment->discount_amount,
                            'status' => 'redeemed',
                        ]);
                        $coupon->increment('used_count');
                    }
                }

                $sub = $payment->subscription;
                $startsAt = now();
                $endsAt = now()->addYear();

                $sub->update([
                    'plan_id' => $payment->plan_id ?? $sub->plan_id,
                    'status' => 'active',
                    'current_period_start' => $startsAt,
                    'current_period_end' => $endsAt,
                ]);

                $restaurant = $payment->restaurant;
                $restaurant->update(['status' => 'active']);

                $invoiceNumber = 'INV-SRXT-' . now()->format('Ym') . '-' . strtoupper(Str::random(4));
                SubscriptionInvoice::create([
                    'invoice_number' => $invoiceNumber,
                    'subscription_id' => $sub->id,
                    'restaurant_id' => $restaurant->id,
                    'billing_name' => $restaurant->name,
                    'billing_address' => trim(($payment->billing_address ?: (($restaurant->address ?? '') . ', ' . ($restaurant->city ?? '') . ', ' . ($restaurant->state ?? ''))), ', '),
                    'gst_number' => PlatformSetting::getValue('gst_number') ?? config('services.tableflow_billing.gst_number', ''),
                    'subtotal' => $payment->amount,
                    'gst_rate' => 18.00,
                    'gst_amount' => $payment->gst_amount,
                    'total_amount' => $payment->total_amount,
                    'status' => 'paid',
                    'invoice_date' => now(),
                ]);

                if ($restaurant->owner_id) {
                    AppNotification::create([
                        'restaurant_id' => $restaurant->id,
                        'user_id' => $restaurant->owner_id,
                        'type' => 'subscription_activated',
                        'title' => 'Subscription Activated',
                        'message' => "Payment verified! Your {$payment->plan?->name} subscription is now active until {$endsAt->toDateString()}.",
                        'created_at' => now(),
                    ]);
                }

                AuditLog::create([
                    'restaurant_id' => $restaurant->id,
                    'user_id' => $user->id,
                    'action' => 'superadmin.payment_verified',
                    'ip_address' => $request->ip(),
                    'details' => [
                        'payment_id' => $payment->id,
                        'verified_amount' => $verifiedAmt,
                        'verified_reference' => $verifiedRef,
                        'reconciliation_status' => $reconciliation,
                    ],
                ]);

                $verifiedPayment = $payment->fresh();
            });

            if ($conflictError) {
                return response()->json(['message' => $conflictError], 422);
            }

            return response()->json([
                'message' => $alreadyVerified
                    ? 'Payment was already verified.'
                    : 'Payment verified and 1-Year subscription activated successfully!',
                'idempotent' => $alreadyVerified,
                'payment' => $verifiedPayment,
            ]);
        }

        $payment = SubscriptionPayment::with('restaurant')->findOrFail($paymentId);
        if ($payment->status === 'verified') {
            return response()->json(['message' => 'Cannot reject an already verified payment.'], 422);
        }

        DB::transaction(function () use ($payment, $user, $validated, $request) {
            $payment->update([
                'status' => 'rejected',
                'verified_by' => $user->id,
                'verified_at' => now(),
                'reconciliation_status' => $validated['reconciliation_status'] ?? 'none',
                'verification_notes' => $validated['notes'] ?? 'Payment rejected by administrator.',
                'notes' => $validated['notes'] ?? $payment->notes,
            ]);

            SubscriptionCouponRedemption::where('subscription_payment_id', $payment->id)
                ->where('status', 'reserved')
                ->update(['status' => 'released']);

            if ($payment->restaurant?->owner_id) {
                AppNotification::create([
                    'restaurant_id' => $payment->restaurant_id,
                    'user_id' => $payment->restaurant->owner_id,
                    'type' => 'subscription_payment_rejected',
                    'title' => 'Payment Verification Rejected',
                    'message' => $validated['notes'] ?? 'Your subscription payment could not be verified. Please contact Softrenix support.',
                    'created_at' => now(),
                ]);
            }

            AuditLog::create([
                'restaurant_id' => $payment->restaurant_id,
                'user_id' => $user->id,
                'action' => 'superadmin.payment_rejected',
                'ip_address' => $request->ip(),
                'details' => ['payment_id' => $payment->id, 'notes' => $validated['notes'] ?? null],
            ]);
        });

        return response()->json([
            'message' => 'Payment verification rejected.',
            'payment' => $payment->fresh(),
        ]);
    }

    /**
     * Stream private payment evidence screenshot to authorized Super Admin
     */
    public function paymentScreenshot(int $paymentId)
    {
        $payment = SubscriptionPayment::findOrFail($paymentId);
        if (!$payment->screenshot_path || !Storage::disk('local')->exists($payment->screenshot_path)) {
            return response()->json(['message' => 'Payment screenshot not found.'], 404);
        }
        return Storage::disk('local')->response($payment->screenshot_path);
    }

    /**
     * List all subscription plans for Super Admin management
     */
    public function plans(): JsonResponse
    {
        return response()->json([
            'plans' => Plan::orderBy('sort_order')->get(),
        ]);
    }

    /**
     * Update subscription plan pricing, limits, and entitlements
     */
    public function updatePlan(Request $request, int $id): JsonResponse
    {
        $plan = Plan::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:100',
            'description' => 'nullable|string|max:500',
            'annual_price' => 'sometimes|required|numeric|min:0',
            'onboarding_fee' => 'sometimes|required|numeric|min:0',
            'gst_rate' => 'sometimes|required|numeric|min:0|max:28',
            'max_outlets' => 'sometimes|required|integer|min:1',
            'max_tables' => 'nullable|integer|min:1',
            'max_staff' => 'nullable|integer|min:1',
            'max_waiter_kitchen' => 'nullable|integer|min:0',
            'max_managers' => 'nullable|integer|min:0',
            'max_cashiers' => 'nullable|integer|min:0',
            'max_waiters' => 'nullable|integer|min:0',
            'max_kitchen' => 'nullable|integer|min:0',
            'features' => 'nullable|array',
            'is_active' => 'nullable|boolean',
            'is_recommended' => 'nullable|boolean',
        ]);

        $annual = $validated['annual_price'] ?? $plan->annual_price;
        $setup = $validated['onboarding_fee'] ?? $plan->onboarding_fee;
        $validated['first_year_package_price'] = round((float) $annual + (float) $setup, 2);

        $plan->update($validated);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'superadmin.plan_updated',
            'entity_type' => 'Plan',
            'entity_id' => $plan->id,
            'ip_address' => $request->ip(),
            'details' => $validated,
        ]);

        return response()->json([
            'message' => "Plan '{$plan->name}' updated successfully.",
            'plan' => $plan->fresh(),
        ]);
    }

    /**
     * Platform settings (Trial days, Trial plan, UPI config)
     */
    public function settings(): JsonResponse
    {
        return response()->json([
            'trial_days' => (int) (PlatformSetting::getValue('trial_days') ?? config('services.tableflow_billing.trial_days', 14)),
            'trial_plan_code' => PlatformSetting::getValue('trial_plan_code', 'professional'),
            'upi_id' => PlatformSetting::getValue('upi_id') ?? config('services.tableflow_billing.upi_id', ''),
            'upi_merchant_name' => PlatformSetting::getValue('upi_merchant_name') ?? config('services.tableflow_billing.upi_merchant_name', 'Softrenix Technologies'),
            'upi_enabled' => filter_var(PlatformSetting::getValue('upi_enabled') ?? 'true', FILTER_VALIDATE_BOOLEAN),
            'payment_verification_mode' => PlatformSetting::getValue('payment_verification_mode', 'manual_upi'),
            'checkout_expiry_minutes' => (int) (PlatformSetting::getValue('checkout_expiry_minutes') ?? 30),
            'payment_instructions' => PlatformSetting::getValue('payment_instructions') ?? 'Scan the QR code with any UPI app and submit your 12-digit UTR / Transaction Reference after completing the payment.',
            'subscription_gst_rate' => (float) (PlatformSetting::getValue('subscription_gst_rate') ?? 18),
            'gst_number' => PlatformSetting::getValue('gst_number') ?? config('services.tableflow_billing.gst_number', ''),
        ]);
    }

    public function updateSettings(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'trial_days' => 'required|integer|min:1|max:90',
            'trial_plan_code' => 'required|exists:plans,code',
            'upi_id' => ['nullable', 'string', 'max:120', 'regex:/^([a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,})?$/'],
            'upi_merchant_name' => 'nullable|string|max:150',
            'upi_enabled' => 'nullable|boolean',
            'payment_verification_mode' => 'nullable|in:manual_upi,gateway_webhook',
            'checkout_expiry_minutes' => 'nullable|integer|min:5|max:1440',
            'payment_instructions' => 'nullable|string|max:1000',
            'subscription_gst_rate' => 'nullable|numeric|min:0|max:28',
            'gst_number' => 'nullable|string|max:32',
            'current_password' => 'nullable|string',
        ]);

        $currentUpi = (string) (PlatformSetting::getValue('upi_id') ?? '');
        $newUpi = trim((string) ($validated['upi_id'] ?? ''));
        $upiChanged = $newUpi !== $currentUpi;

        if ($upiChanged) {
            if (empty($validated['current_password']) || !Hash::check($validated['current_password'], $request->user()->password)) {
                return response()->json([
                    'message' => 'Current Super Admin password is required to change the receiving UPI ID.',
                ], 403);
            }
        }

        unset($validated['current_password']);
        foreach ($validated as $key => $val) {
            $storeVal = is_bool($val) ? ($val ? '1' : '0') : (string) ($val ?? '');
            PlatformSetting::setValue($key, $storeVal);
        }

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => $upiChanged ? 'superadmin.upi_destination_changed' : 'superadmin.settings_updated',
            'ip_address' => $request->ip(),
            'details' => [
                'keys' => array_keys($validated),
                'upi_changed' => $upiChanged,
            ],
        ]);

        if ($upiChanged) {
            foreach (User::where('is_platform_admin', true)->get() as $admin) {
                AppNotification::create([
                    'user_id' => $admin->id,
                    'type' => 'upi_config_changed',
                    'title' => 'Merchant UPI Destination Updated',
                    'message' => "Receiving UPI ID updated to {$newUpi} by {$request->user()->name}.",
                    'created_at' => now(),
                ]);
            }
        }

        return response()->json(['message' => 'Platform settings saved.']);
    }

    /**
     * Security Audit Logs
     */
    public function auditLogs(): JsonResponse
    {
        $logs = AuditLog::with(['user:id,name,email', 'restaurant:id,name'])
            ->orderBy('created_at', 'desc')
            ->paginate(30);

        return response()->json($logs);
    }

    /**
     * Platform Support Tickets List
     */
    public function supportTickets(): JsonResponse
    {
        $tickets = SupportTicket::with(['restaurant', 'user', 'messages'])
            ->orderBy('created_at', 'desc')
            ->paginate(20);

        return response()->json($tickets);
    }

    /**
     * Reply to Support Ticket from Super Admin
     */
    public function replySupportTicket(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $ticket = SupportTicket::findOrFail($id);

        $validated = $request->validate([
            'message' => 'required|string',
            'status' => 'nullable|in:open,in_progress,resolved,closed',
        ]);

        SupportTicketMessage::create([
            'support_ticket_id' => $ticket->id,
            'user_id' => $user->id,
            'message' => $validated['message'],
            'is_staff_reply' => true,
        ]);

        $ticket->update([
            'status' => $validated['status'] ?? 'in_progress',
            'assigned_admin_id' => $user->id,
        ]);

        $ticket->load(['restaurant', 'user', 'messages']);

        return response()->json([
            'message' => 'Reply sent successfully.',
            'ticket' => $ticket,
        ]);
    }

    public function coupons(): JsonResponse
    {
        $coupons = SubscriptionCoupon::withCount(['redemptions as redeemed_count' => fn ($q) => $q->where('status', 'redeemed')])
            ->withSum(['redemptions as total_discount_given' => fn ($q) => $q->where('status', 'redeemed')], 'discount_amount')
            ->where('is_archived', false)
            ->orderBy('created_at', 'desc')
            ->get();
        return response()->json(['coupons' => $coupons]);
    }

    public function storeCoupon(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => 'required|string|max:40|unique:subscription_coupons,code',
            'campaign_name' => 'nullable|string|max:150',
            'description' => 'nullable|string|max:200',
            'discount_type' => 'required|in:percentage,flat',
            'discount_value' => 'required|numeric|min:0.01|max:100',
            'max_discount_amount' => 'nullable|numeric|min:0',
            'applicable_plans' => 'nullable|array',
            'discount_scope' => 'nullable|in:annual_only,setup_only,both',
            'usage_limit' => 'nullable|integer|min:1',
            'max_redemptions_per_restaurant' => 'nullable|integer|min:1',
            'min_subtotal' => 'nullable|numeric|min:0',
            'first_year_eligible' => 'nullable|boolean',
            'renewal_eligible' => 'nullable|boolean',
            'trial_to_paid_eligible' => 'nullable|boolean',
            'valid_from' => 'nullable|date',
            'valid_until' => 'nullable|date',
        ]);
        $validated['code'] = strtoupper(trim($validated['code']));
        $validated['discount_scope'] = $validated['discount_scope'] ?? 'annual_only';
        $coupon = SubscriptionCoupon::create($validated);

        return response()->json(['message' => 'Subscription coupon created.', 'coupon' => $coupon], 201);
    }

    public function updateCoupon(Request $request, int $id): JsonResponse
    {
        $coupon = SubscriptionCoupon::findOrFail($id);
        $validated = $request->validate([
            'campaign_name' => 'nullable|string|max:150',
            'description' => 'nullable|string|max:200',
            'discount_value' => 'sometimes|numeric|min:0.01|max:100',
            'max_discount_amount' => 'nullable|numeric|min:0',
            'applicable_plans' => 'nullable|array',
            'discount_scope' => 'nullable|in:annual_only,setup_only,both',
            'usage_limit' => 'nullable|integer|min:1',
            'max_redemptions_per_restaurant' => 'nullable|integer|min:1',
            'min_subtotal' => 'nullable|numeric|min:0',
            'first_year_eligible' => 'nullable|boolean',
            'renewal_eligible' => 'nullable|boolean',
            'trial_to_paid_eligible' => 'nullable|boolean',
            'valid_from' => 'nullable|date',
            'valid_until' => 'nullable|date',
            'is_active' => 'nullable|boolean',
        ]);
        $coupon->update($validated);
        return response()->json(['message' => 'Coupon updated.', 'coupon' => $coupon->fresh()]);
    }

    public function toggleCoupon(int $id): JsonResponse
    {
        $coupon = SubscriptionCoupon::findOrFail($id);
        $coupon->update(['is_active' => !$coupon->is_active]);
        return response()->json(['message' => 'Coupon status updated.', 'coupon' => $coupon]);
    }

    public function archiveCoupon(int $id): JsonResponse
    {
        $coupon = SubscriptionCoupon::findOrFail($id);
        $coupon->update(['is_archived' => true, 'is_active' => false]);
        return response()->json(['message' => 'Coupon archived.']);
    }

    public function couponRedemptions(int $id): JsonResponse
    {
        $redemptions = SubscriptionCouponRedemption::with(['restaurant:id,name,email', 'payment:id,order_reference,total_amount,status'])
            ->where('coupon_id', $id)
            ->orderBy('created_at', 'desc')
            ->get();
        return response()->json(['redemptions' => $redemptions]);
    }

    public function addons(): JsonResponse
    {
        return response()->json(['addons' => SubscriptionAddon::all()]);
    }

    public function systemHealth(): JsonResponse
    {
        $dbOk = false;
        try {
            DB::select('SELECT 1');
            $dbOk = true;
        } catch (\Throwable $e) {
            $dbOk = false;
        }

        return response()->json([
            'status' => $dbOk ? 'healthy' : 'degraded',
            'database' => $dbOk ? 'connected' : 'error',
            'php_version' => PHP_VERSION,
            'laravel_version' => app()->version(),
            'timezone' => config('app.timezone'),
        ]);
    }
}

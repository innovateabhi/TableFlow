<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Order;
use App\Models\Plan;
use App\Models\PlatformSetting;
use App\Models\Restaurant;
use App\Models\SubscriptionInvoice;
use App\Models\SubscriptionPayment;
use App\Models\SupportTicket;
use App\Models\SupportTicketMessage;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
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
        $pendingVerifications = SubscriptionPayment::where('status', 'pending_verification')->count();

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
                'pending_verifications' => $pendingVerifications,
                'platform_orders_count' => $platformOrdersCount,
                'open_support_tickets' => $openSupportTickets,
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

        $restaurants = $query->orderBy('created_at', 'desc')->paginate(20);

        return response()->json($restaurants);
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
     * Verify payment and activate subscription
     */
    public function verifyPayment(Request $request, int $paymentId): JsonResponse
    {
        $user = $request->user();
        $payment = SubscriptionPayment::with(['restaurant', 'subscription.plan', 'plan'])->findOrFail($paymentId);

        $validated = $request->validate([
            'action' => 'required|in:verify,reject',
            'notes' => 'nullable|string|max:500',
        ]);

        if ($validated['action'] === 'verify') {
            DB::transaction(function () use ($payment, $user, $validated, $request) {
                $payment->update([
                    'status' => 'verified',
                    'verified_by' => $user->id,
                    'verified_at' => now(),
                    'notes' => $validated['notes'] ?? $payment->notes,
                ]);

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
                    'billing_address' => trim(($restaurant->address ?? '') . ', ' . ($restaurant->city ?? '') . ', ' . ($restaurant->state ?? ''), ', '),
                    'gst_number' => PlatformSetting::getValue('gst_number') ?? config('services.tableflow_billing.gst_number', ''),
                    'subtotal' => $payment->amount,
                    'gst_rate' => 18.00,
                    'gst_amount' => $payment->gst_amount,
                    'total_amount' => $payment->total_amount,
                    'status' => 'paid',
                    'invoice_date' => now(),
                ]);

                AuditLog::create([
                    'restaurant_id' => $restaurant->id,
                    'user_id' => $user->id,
                    'action' => 'superadmin.payment_verified',
                    'ip_address' => $request->ip(),
                    'details' => ['payment_id' => $payment->id, 'total' => $payment->total_amount],
                ]);
            });

            return response()->json([
                'message' => 'Payment verified and 1-Year subscription activated successfully!',
                'payment' => $payment->fresh(),
            ]);
        }

        $payment->update([
            'status' => 'rejected',
            'verified_by' => $user->id,
            'verified_at' => now(),
            'notes' => $validated['notes'] ?? 'Payment rejected by administrator.',
        ]);

        return response()->json([
            'message' => 'Payment verification rejected.',
            'payment' => $payment,
        ]);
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
            'max_staff' => 'sometimes|required|integer|min:1',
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
            'gst_number' => PlatformSetting::getValue('gst_number') ?? config('services.tableflow_billing.gst_number', ''),
        ]);
    }

    public function updateSettings(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'trial_days' => 'required|integer|min:1|max:90',
            'trial_plan_code' => 'required|exists:plans,code',
            'upi_id' => 'nullable|string|max:120',
            'upi_merchant_name' => 'nullable|string|max:150',
            'gst_number' => 'nullable|string|max:32',
        ]);

        foreach ($validated as $key => $val) {
            PlatformSetting::setValue($key, (string) ($val ?? ''));
        }

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'superadmin.settings_updated',
            'ip_address' => $request->ip(),
            'details' => ['keys' => array_keys($validated)],
        ]);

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
}

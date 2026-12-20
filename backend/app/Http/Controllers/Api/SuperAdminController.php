<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Order;
use App\Models\Plan;
use App\Models\Restaurant;
use App\Models\Subscription;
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

        $totalSaaSRevenue = (float) SubscriptionPayment::where('status', 'verified')->sum('total_amount');
        $pendingVerifications = SubscriptionPayment::where('status', 'pending_verification')->count();

        $platformOrdersCount = Order::count();
        $openSupportTickets = SupportTicket::whereIn('status', ['open', 'in_progress'])->count();

        $recentRestaurants = Restaurant::with(['owner', 'currentSubscription.plan'])
            ->orderBy('created_at', 'desc')
            ->limit(10)
            ->get();

        $pendingPayments = SubscriptionPayment::with(['restaurant', 'subscription.plan'])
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
        $query = Restaurant::with(['owner', 'currentSubscription.plan', 'tables', 'orders']);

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

        $newExpiry = Carbon::parse($restaurant->trial_ends_at ?? now())->addDays($validated['days']);
        $restaurant->update([
            'status' => 'trial',
            'trial_ends_at' => $newExpiry,
        ]);

        AuditLog::create([
            'restaurant_id' => $restaurant->id,
            'user_id' => $request->user()->id,
            'action' => 'superadmin.extend_trial',
            'ip_address' => $request->ip(),
            'details' => ['days_added' => $validated['days'], 'new_expiry' => $newExpiry->toDateTimeString()],
        ]);

        return response()->json([
            'message' => "Trial extended by {$validated['days']} days until {$newExpiry->toDateString()}.",
            'restaurant' => $restaurant,
        ]);
    }

    /**
     * Toggle restaurant status (active / suspended)
     */
    public function toggleStatus(Request $request, int $id): JsonResponse
    {
        $restaurant = Restaurant::findOrFail($id);

        $validated = $request->validate([
            'status' => 'required|in:active,suspended,trial,expired',
        ]);

        $restaurant->update(['status' => $validated['status']]);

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
     * Verify payment and activate subscription (Annual / First Year package)
     */
    public function verifyPayment(Request $request, int $paymentId): JsonResponse
    {
        $user = $request->user();
        $payment = SubscriptionPayment::with(['restaurant', 'subscription.plan'])->findOrFail($paymentId);

        $validated = $request->validate([
            'action' => 'required|in:verify,reject',
            'notes' => 'nullable|string|max:500',
        ]);

        if ($validated['action'] === 'verify') {
            DB::transaction(function () use ($payment, $user, $validated) {
                $payment->update([
                    'status' => 'verified',
                    'verified_by' => $user->id,
                    'verified_at' => now(),
                    'notes' => $validated['notes'] ?? $payment->notes,
                ]);

                // Activate Subscription for 1 year
                $sub = $payment->subscription;
                $startsAt = now();
                $endsAt = now()->addYear();

                $sub->update([
                    'status' => 'active',
                    'current_period_start' => $startsAt,
                    'current_period_end' => $endsAt,
                ]);

                // Update restaurant status
                $restaurant = $payment->restaurant;
                $restaurant->update(['status' => 'active']);

                // Generate GST Invoice
                $invoiceNumber = 'INV-SRXT-' . now()->format('Ym') . '-' . strtoupper(Str::random(4));
                SubscriptionInvoice::create([
                    'invoice_number' => $invoiceNumber,
                    'subscription_id' => $sub->id,
                    'restaurant_id' => $restaurant->id,
                    'billing_name' => $restaurant->name,
                    'billing_address' => $restaurant->address . ', ' . $restaurant->city . ', ' . $restaurant->state,
                    'gst_number' => '07AAAAA0000A1Z5',
                    'subtotal' => $payment->amount,
                    'gst_rate' => 18.00,
                    'gst_amount' => $payment->gst_amount,
                    'total_amount' => $payment->total_amount,
                    'status' => 'paid',
                    'invoice_date' => now(),
                ]);
            });

            return response()->json([
                'message' => 'Payment verified and 1-Year subscription activated successfully!',
                'payment' => $payment,
            ]);
        } else {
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

        if (!empty($validated['status'])) {
            $ticket->update(['status' => $validated['status']]);
        }

        $ticket->load('messages');

        return response()->json([
            'message' => 'Reply posted successfully.',
            'ticket' => $ticket,
        ]);
    }
}

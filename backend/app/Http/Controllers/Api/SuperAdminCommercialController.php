<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AnnouncementRead;
use App\Models\AuditLog;
use App\Models\EmailLog;
use App\Models\Plan;
use App\Models\PlatformAnnouncement;
use App\Models\PlatformSetting;
use App\Models\Restaurant;
use App\Models\Subscription;
use App\Models\SubscriptionPayment;
use App\Models\User;
use App\Services\TransactionalEmailService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class SuperAdminCommercialController extends Controller
{
    public function globalSearch(Request $request): JsonResponse
    {
        $q = trim((string) $request->query('q', ''));
        if ($q === '') {
            return response()->json(['restaurants' => [], 'payments' => []]);
        }

        $restaurants = Restaurant::select('id', 'name', 'slug', 'status', 'email')
            ->where(function ($w) use ($q) {
                $w->where('name', 'like', "%{$q}%")
                    ->orWhere('slug', 'like', "%{$q}%")
                    ->orWhere('email', 'like', "%{$q}%");
            })
            ->limit(6)
            ->get();

        $payments = SubscriptionPayment::with('restaurant:id,name')
            ->where('order_reference', 'like', "%{$q}%")
            ->orWhere('transaction_reference', 'like', "%{$q}%")
            ->limit(5)
            ->get(['id', 'restaurant_id', 'order_reference', 'transaction_reference', 'total_amount', 'status']);

        return response()->json([
            'restaurants' => $restaurants,
            'payments' => $payments,
        ]);
    }

    public function analytics(Request $request): JsonResponse
    {
        $range = $request->query('range', '365d');
        $since = match ($range) {
            '30d' => now()->subDays(30),
            '90d' => now()->subDays(90),
            'all' => null,
            default => now()->subDays(365),
        };

        $verifiedQuery = SubscriptionPayment::where('status', 'verified');
        if ($since) {
            $verifiedQuery->where('verified_at', '>=', $since);
        }

        $verifiedCollections = (float) (clone $verifiedQuery)->sum('total_amount');
        $arr = (float) (clone $verifiedQuery)->sum('recurring_amount');
        $mrrEquivalent = round($arr / 12, 2);
        $setupRevenue = (float) (clone $verifiedQuery)->sum('setup_amount');
        $taxesCollected = (float) (clone $verifiedQuery)->sum('gst_amount');
        $couponDiscounts = (float) (clone $verifiedQuery)->sum('discount_amount');

        $incompleteAmount = (float) SubscriptionPayment::whereIn('status', ['awaiting_payment', 'expired'])
            ->sum('total_amount');

        $totalCohort = Restaurant::count();
        $paidCohort = Restaurant::where('status', 'active')->count();
        $trialConversionRate = $totalCohort > 0 ? round(($paidCohort / $totalCohort) * 100, 1) : 0.0;

        $planDistribution = Plan::orderBy('sort_order')->get()->map(function ($plan) {
            $activeCount = Subscription::where('plan_id', $plan->id)
                ->whereIn('status', ['active', 'trial'])
                ->count();
            $revenue = (float) SubscriptionPayment::where('plan_id', $plan->id)
                ->where('status', 'verified')
                ->sum('total_amount');
            return [
                'code' => $plan->code,
                'name' => $plan->name,
                'active_count' => $activeCount,
                'verified_revenue' => $revenue,
            ];
        });

        $revenueTrend = SubscriptionPayment::where('status', 'verified')
            ->when($since, fn ($q) => $q->where('verified_at', '>=', $since))
            ->selectRaw("DATE_FORMAT(COALESCE(verified_at, created_at), '%Y-%m') as month, SUM(recurring_amount) as arr, SUM(setup_amount) as setup, SUM(gst_amount) as gst, SUM(total_amount) as total")
            ->groupBy('month')
            ->orderBy('month')
            ->get();

        $acquisitionTrend = Restaurant::when($since, fn ($q) => $q->where('created_at', '>=', $since))
            ->selectRaw("DATE_FORMAT(created_at, '%Y-%m') as month, COUNT(*) as signups")
            ->groupBy('month')
            ->orderBy('month')
            ->get();

        return response()->json([
            'summary' => [
                'verified_collections' => $verifiedCollections,
                'arr' => $arr,
                'mrr_equivalent' => $mrrEquivalent,
                'setup_revenue' => $setupRevenue,
                'taxes_collected' => $taxesCollected,
                'coupon_discounts' => $couponDiscounts,
                'incomplete_checkout_value' => $incompleteAmount,
                'trial_conversion_rate' => $trialConversionRate,
                'total_restaurants' => $totalCohort,
                'active_paid_restaurants' => $paidCohort,
            ],
            'plan_distribution' => $planDistribution,
            'revenue_trend' => $revenueTrend,
            'acquisition_trend' => $acquisitionTrend,
        ]);
    }

    public function grantComplimentaryAccess(Request $request, int $id): JsonResponse
    {
        $restaurant = Restaurant::with('currentSubscription')->findOrFail($id);
        $validated = $request->validate([
            'days' => 'required|integer|min:1|max:365',
            'reason' => 'required|string|max:300',
        ]);

        $until = now()->addDays($validated['days']);
        DB::transaction(function () use ($restaurant, $until, $validated, $request) {
            $restaurant->update([
                'status' => 'active',
                'complimentary_until' => $until,
            ]);
            if ($restaurant->currentSubscription) {
                $restaurant->currentSubscription->update([
                    'status' => 'active',
                    'current_period_end' => $until,
                ]);
            }
            AuditLog::create([
                'restaurant_id' => $restaurant->id,
                'user_id' => $request->user()->id,
                'action' => 'superadmin.complimentary_granted',
                'ip_address' => $request->ip(),
                'details' => ['days' => $validated['days'], 'until' => $until->toDateString(), 'reason' => $validated['reason']],
            ]);
        });

        return response()->json(['message' => "Complimentary access granted until {$until->toDateString()}."]);
    }

    public function announcements(): JsonResponse
    {
        $rows = PlatformAnnouncement::with('creator:id,name')
            ->withCount('reads')
            ->orderByDesc('created_at')
            ->get();
        return response()->json(['announcements' => $rows]);
    }

    public function storeAnnouncement(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => 'required|string|max:191',
            'body' => 'required|string|max:3000',
            'type' => 'required|in:announcement,maintenance,feature_release,offer,operational_alert,security_notice',
            'priority' => 'required|in:normal,high,critical',
            'target_audience' => 'required|in:all,trial,paid,plan,selected',
            'target_plan_code' => 'nullable|string|max:40',
            'target_restaurant_ids' => 'nullable|array',
            'publish_now' => 'nullable|boolean',
            'expires_at' => 'nullable|date',
        ]);

        $publishNow = (bool) ($validated['publish_now'] ?? false);
        unset($validated['publish_now']);

        $ann = PlatformAnnouncement::create([
            ...$validated,
            'status' => $publishNow ? 'published' : 'draft',
            'publish_at' => $publishNow ? now() : null,
            'created_by' => $request->user()->id,
        ]);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'superadmin.announcement_created',
            'ip_address' => $request->ip(),
            'details' => ['announcement_id' => $ann->id, 'status' => $ann->status],
        ]);

        return response()->json(['message' => 'Announcement saved.', 'announcement' => $ann], 201);
    }

    public function toggleAnnouncement(Request $request, int $id): JsonResponse
    {
        $ann = PlatformAnnouncement::findOrFail($id);
        $nextStatus = $ann->status === 'published' ? 'archived' : 'published';
        $ann->update([
            'status' => $nextStatus,
            'publish_at' => $nextStatus === 'published' ? ($ann->publish_at ?? now()) : $ann->publish_at,
        ]);
        return response()->json(['message' => "Announcement {$nextStatus}.", 'announcement' => $ann]);
    }

    public function tenantAnnouncements(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $planCode = $restaurant->currentSubscription?->plan?->code;

        $rows = PlatformAnnouncement::where('status', 'published')
            ->where(function ($q) {
                $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
            })
            ->orderByDesc('publish_at')
            ->get()
            ->filter(function ($a) use ($restaurant, $planCode) {
                return match ($a->target_audience) {
                    'trial' => $restaurant->status === 'trial',
                    'paid' => $restaurant->status === 'active',
                    'plan' => $a->target_plan_code === $planCode,
                    'selected' => in_array($restaurant->id, $a->target_restaurant_ids ?? [], true),
                    default => true,
                };
            })
            ->values();

        return response()->json(['announcements' => $rows]);
    }

    public function markAnnouncementRead(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        AnnouncementRead::firstOrCreate(
            ['announcement_id' => $id, 'user_id' => $request->user()->id],
            ['restaurant_id' => $restaurant->id, 'read_at' => now()]
        );
        return response()->json(['read' => true]);
    }

    public function adminUsers(): JsonResponse
    {
        $admins = User::where('is_platform_admin', true)
            ->select('id', 'name', 'email', 'phone', 'admin_role', 'is_active', 'created_at')
            ->orderBy('id')
            ->get()
            ->map(function ($u) {
                $u->admin_role = $u->admin_role ?: 'super_admin';
                return $u;
            });
        return response()->json(['admins' => $admins]);
    }

    public function storeAdminUser(Request $request): JsonResponse
    {
        if (($request->user()->admin_role ?: 'super_admin') !== 'super_admin') {
            return response()->json(['message' => 'Only a Super Admin can create administrator accounts.'], 403);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:191',
            'email' => 'required|email|unique:users,email',
            'phone' => 'nullable|string|max:32',
            'admin_role' => 'required|in:super_admin,finance_admin,sales_executive,support_executive,technical_admin,auditor',
            'password' => 'required|string|min:8',
        ]);

        $admin = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'password' => Hash::make($validated['password']),
            'is_platform_admin' => true,
            'admin_role' => $validated['admin_role'],
            'is_active' => true,
            'email_verified_at' => now(),
        ]);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'superadmin.admin_created',
            'ip_address' => $request->ip(),
            'details' => ['new_admin_id' => $admin->id, 'role' => $validated['admin_role']],
        ]);

        return response()->json(['message' => 'Administrator account created.', 'admin' => $admin], 201);
    }

    public function updateAdminUser(Request $request, int $id): JsonResponse
    {
        if (($request->user()->admin_role ?: 'super_admin') !== 'super_admin') {
            return response()->json(['message' => 'Only a Super Admin can modify administrator accounts.'], 403);
        }

        $target = User::where('is_platform_admin', true)->findOrFail($id);
        $validated = $request->validate([
            'admin_role' => 'sometimes|in:super_admin,finance_admin,sales_executive,support_executive,technical_admin,auditor',
            'is_active' => 'sometimes|boolean',
        ]);

        $isSuperAdminNow = ($target->admin_role ?: 'super_admin') === 'super_admin' && $target->is_active;
        $demotingOrDeactivating = (isset($validated['admin_role']) && $validated['admin_role'] !== 'super_admin')
            || (isset($validated['is_active']) && $validated['is_active'] === false);

        if ($isSuperAdminNow && $demotingOrDeactivating) {
            $activeSuperAdmins = User::where('is_platform_admin', true)
                ->where('is_active', true)
                ->where(function ($q) {
                    $q->where('admin_role', 'super_admin')->orWhereNull('admin_role');
                })
                ->count();
            if ($activeSuperAdmins <= 1) {
                return response()->json(['message' => 'Cannot deactivate or demote the last active Super Admin.'], 422);
            }
        }

        $target->update($validated);
        if (isset($validated['is_active']) && !$validated['is_active']) {
            $target->tokens()->delete();
        }

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'superadmin.admin_updated',
            'ip_address' => $request->ip(),
            'details' => ['target_admin_id' => $target->id, 'changes' => $validated],
        ]);

        return response()->json(['message' => 'Administrator updated.', 'admin' => $target]);
    }

    public function systemHealthDetailed(TransactionalEmailService $emailService): JsonResponse
    {
        $dbOk = false;
        try {
            DB::select('SELECT 1');
            $dbOk = true;
        } catch (\Throwable) {
            $dbOk = false;
        }

        $failedJobs = DB::getSchemaBuilder()->hasTable('failed_jobs')
            ? DB::table('failed_jobs')->count()
            : 0;

        $diskFreeMb = function_exists('disk_free_space')
            ? round((@disk_free_space(storage_path()) ?: 0) / 1048576, 1)
            : null;

        return response()->json([
            'status' => $dbOk ? 'healthy' : 'degraded',
            'database' => $dbOk ? 'connected' : 'error',
            'smtp_configured' => $emailService->isSmtpConfigured(),
            'email_stats' => [
                'sent' => EmailLog::where('status', 'sent')->count(),
                'failed' => EmailLog::where('status', 'failed')->count(),
                'skipped_unconfigured' => EmailLog::where('status', 'skipped_unconfigured')->count(),
            ],
            'failed_jobs' => $failedJobs,
            'storage_free_mb' => $diskFreeMb,
            'php_version' => PHP_VERSION,
            'laravel_version' => app()->version(),
            'timezone' => config('app.timezone'),
            'maintenance_mode' => filter_var(PlatformSetting::getValue('platform_maintenance_mode') ?? 'false', FILTER_VALIDATE_BOOLEAN),
            'maintenance_notice' => PlatformSetting::getValue('platform_maintenance_notice') ?? '',
            'feature_flags' => [
                'self_registration_enabled' => filter_var(PlatformSetting::getValue('flag_self_registration') ?? 'true', FILTER_VALIDATE_BOOLEAN),
                'public_demo_enabled' => filter_var(PlatformSetting::getValue('flag_public_demo') ?? 'true', FILTER_VALIDATE_BOOLEAN),
                'coupons_enabled' => filter_var(PlatformSetting::getValue('flag_coupons') ?? 'true', FILTER_VALIDATE_BOOLEAN),
            ],
        ]);
    }

    public function updateMaintenance(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'maintenance_mode' => 'required|boolean',
            'maintenance_notice' => 'nullable|string|max:500',
            'self_registration_enabled' => 'required|boolean',
            'public_demo_enabled' => 'required|boolean',
            'coupons_enabled' => 'required|boolean',
        ]);

        PlatformSetting::setValue('platform_maintenance_mode', $validated['maintenance_mode'] ? '1' : '0');
        PlatformSetting::setValue('platform_maintenance_notice', (string) ($validated['maintenance_notice'] ?? ''));
        PlatformSetting::setValue('flag_self_registration', $validated['self_registration_enabled'] ? '1' : '0');
        PlatformSetting::setValue('flag_public_demo', $validated['public_demo_enabled'] ? '1' : '0');
        PlatformSetting::setValue('flag_coupons', $validated['coupons_enabled'] ? '1' : '0');

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'superadmin.maintenance_updated',
            'ip_address' => $request->ip(),
            'details' => $validated,
        ]);

        return response()->json(['message' => 'Maintenance & feature settings saved.']);
    }
}

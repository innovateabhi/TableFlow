<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppNotification;
use App\Models\AuditLog;
use App\Models\EmailLog;
use App\Models\LegalAcceptance;
use App\Models\LegalPolicy;
use App\Models\PlatformSetting;
use App\Models\PrivacyRequest;
use App\Models\User;
use App\Services\LegalComplianceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class LegalController extends Controller
{
    public function __construct(private LegalComplianceService $legalService)
    {
    }

    public function publicIndex(): JsonResponse
    {
        $this->legalService->ensureDefaultDrafts();
        $policies = collect(LegalComplianceService::POLICY_SLUGS)->map(function ($slug) {
            return LegalPolicy::where('slug', $slug)
                ->orderByRaw("CASE WHEN status = 'published' THEN 0 ELSE 1 END")
                ->orderByDesc('id')
                ->first();
        })->filter()->values();

        return response()->json([
            'policies' => $policies,
            'business_legal_info' => $this->legalService->getBusinessLegalInfo(),
        ]);
    }

    public function publicShow(string $slug): JsonResponse
    {
        $this->legalService->ensureDefaultDrafts();
        $policy = LegalPolicy::where('slug', $slug)
            ->orderByRaw("CASE WHEN status = 'published' THEN 0 ELSE 1 END")
            ->orderByDesc('id')
            ->firstOrFail();

        return response()->json([
            'policy' => $policy,
            'business_legal_info' => $this->legalService->getBusinessLegalInfo(),
        ]);
    }

    public function submitPublicPrivacyRequest(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'request_type' => 'required|in:data_export,account_deletion,data_correction,grievance,refund_review',
            'requester_name' => 'required|string|max:191',
            'requester_email' => 'required|email|max:191',
            'details' => 'required|string|max:2000',
        ]);

        $pr = PrivacyRequest::create($validated);

        foreach (User::where('is_platform_admin', true)->get() as $admin) {
            AppNotification::create([
                'user_id' => $admin->id,
                'type' => 'privacy_request_submitted',
                'title' => 'New Privacy / Grievance Request',
                'message' => "{$validated['requester_name']} submitted a {$validated['request_type']} request.",
                'created_at' => now(),
            ]);
        }

        return response()->json([
            'message' => 'Your request has been logged for review by our compliance team.',
            'request' => $pr,
        ], 201);
    }

    public function tenantPrivacyRequests(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $rows = PrivacyRequest::where('restaurant_id', $restaurant->id)
            ->orderByDesc('created_at')
            ->get();

        return response()->json(['requests' => $rows]);
    }

    public function submitTenantPrivacyRequest(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $user = $request->user();

        $validated = $request->validate([
            'request_type' => 'required|in:data_export,account_deletion,data_correction,grievance,refund_review',
            'details' => 'required|string|max:2000',
        ]);

        $pr = PrivacyRequest::create([
            'restaurant_id' => $restaurant->id,
            'user_id' => $user->id,
            'request_type' => $validated['request_type'],
            'requester_name' => $user->name,
            'requester_email' => $user->email,
            'details' => $validated['details'],
            'status' => 'submitted',
        ]);

        AuditLog::create([
            'restaurant_id' => $restaurant->id,
            'user_id' => $user->id,
            'action' => 'tenant.privacy_request_submitted',
            'ip_address' => $request->ip(),
            'details' => ['request_id' => $pr->id, 'type' => $validated['request_type']],
        ]);

        return response()->json([
            'message' => 'Request recorded and queued for verification.',
            'request' => $pr,
        ], 201);
    }

    public function adminOverview(): JsonResponse
    {
        $this->legalService->ensureDefaultDrafts();

        return response()->json([
            'business_legal_info' => $this->legalService->getBusinessLegalInfo(),
            'policies' => LegalPolicy::orderBy('slug')->orderByDesc('id')->get(),
            'acceptances' => LegalAcceptance::with(['user:id,name,email', 'restaurant:id,name'])
                ->orderByDesc('accepted_at')
                ->limit(40)
                ->get(),
            'privacy_requests' => PrivacyRequest::with(['restaurant:id,name', 'handler:id,name'])
                ->orderByDesc('created_at')
                ->get(),
            'email_logs' => EmailLog::orderByDesc('created_at')->limit(30)->get(),
        ]);
    }

    public function updateBusinessLegalInfo(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'brand_name' => 'required|string|max:120',
            'business_name' => 'required|string|max:191',
            'registered_entity_name' => 'nullable|string|max:191',
            'entity_type' => 'nullable|string|max:100',
            'registered_address' => 'nullable|string|max:500',
            'support_email' => 'nullable|email|max:191',
            'support_phone' => 'nullable|string|max:40',
            'grievance_contact' => 'nullable|string|max:255',
            'privacy_contact' => 'nullable|string|max:255',
            'security_contact' => 'nullable|string|max:255',
            'gstin' => 'nullable|string|max:32',
            'registration_identifiers' => 'nullable|string|max:255',
            'official_website' => 'nullable|url|max:255',
        ]);

        $map = [
            'brand_name' => 'legal_brand_name',
            'business_name' => 'legal_business_name',
            'registered_entity_name' => 'legal_entity_name',
            'entity_type' => 'legal_entity_type',
            'registered_address' => 'legal_registered_address',
            'support_email' => 'legal_support_email',
            'support_phone' => 'legal_support_phone',
            'grievance_contact' => 'legal_grievance_contact',
            'privacy_contact' => 'legal_privacy_contact',
            'security_contact' => 'legal_security_contact',
            'gstin' => 'gst_number',
            'registration_identifiers' => 'legal_registration_ids',
            'official_website' => 'legal_website',
        ];

        foreach ($map as $inputKey => $settingKey) {
            PlatformSetting::setValue($settingKey, trim((string) ($validated[$inputKey] ?? '')));
        }

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'superadmin.business_legal_updated',
            'ip_address' => $request->ip(),
            'details' => ['updated_keys' => array_keys($validated)],
        ]);

        return response()->json([
            'message' => 'Business legal information updated.',
            'business_legal_info' => $this->legalService->getBusinessLegalInfo(),
        ]);
    }

    public function storePolicyDraft(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'slug' => 'required|string|max:80',
            'title' => 'required|string|max:191',
            'version' => 'required|string|max:32',
            'effective_date' => 'nullable|date',
            'summary' => 'nullable|string|max:500',
            'sections' => 'required|array|min:1',
            'sections.*.heading' => 'required|string|max:191',
            'sections.*.body' => 'required|string',
        ]);

        $hash = hash('sha256', json_encode($validated['sections']) ?: $validated['title']);

        $policy = LegalPolicy::create([
            'slug' => $validated['slug'],
            'title' => $validated['title'],
            'version' => $validated['version'],
            'status' => 'draft',
            'effective_date' => $validated['effective_date'] ?? null,
            'content_hash' => $hash,
            'summary' => $validated['summary'] ?? null,
            'sections' => $validated['sections'],
            'created_by' => $request->user()->id,
        ]);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'superadmin.policy_draft_created',
            'ip_address' => $request->ip(),
            'details' => ['slug' => $policy->slug, 'version' => $policy->version],
        ]);

        return response()->json(['message' => 'Policy draft created.', 'policy' => $policy], 201);
    }

    public function publishPolicy(Request $request, int $id): JsonResponse
    {
        $policy = LegalPolicy::findOrFail($id);

        DB::transaction(function () use ($policy, $request) {
            LegalPolicy::where('slug', $policy->slug)
                ->where('status', 'published')
                ->where('id', '!=', $policy->id)
                ->update(['status' => 'archived']);

            $policy->update([
                'status' => 'published',
                'effective_date' => $policy->effective_date ?? now()->toDateString(),
                'published_at' => now(),
                'published_by' => $request->user()->id,
            ]);

            AuditLog::create([
                'user_id' => $request->user()->id,
                'action' => 'superadmin.policy_published',
                'ip_address' => $request->ip(),
                'details' => ['slug' => $policy->slug, 'version' => $policy->version, 'hash' => $policy->content_hash],
            ]);
        });

        return response()->json(['message' => "Policy {$policy->title} v{$policy->version} published.", 'policy' => $policy->fresh()]);
    }

    public function handlePrivacyRequest(Request $request, int $id): JsonResponse
    {
        $pr = PrivacyRequest::findOrFail($id);
        $validated = $request->validate([
            'status' => 'required|in:submitted,identity_verified,in_review,approved,completed,rejected',
            'admin_notes' => 'nullable|string|max:1000',
        ]);

        $pr->update([
            'status' => $validated['status'],
            'admin_notes' => $validated['admin_notes'] ?? $pr->admin_notes,
            'handled_by' => $request->user()->id,
            'resolved_at' => in_array($validated['status'], ['completed', 'rejected'], true) ? now() : $pr->resolved_at,
        ]);

        AuditLog::create([
            'restaurant_id' => $pr->restaurant_id,
            'user_id' => $request->user()->id,
            'action' => 'superadmin.privacy_request_updated',
            'ip_address' => $request->ip(),
            'details' => ['privacy_request_id' => $pr->id, 'status' => $validated['status']],
        ]);

        return response()->json(['message' => 'Privacy request updated.', 'request' => $pr->fresh()]);
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LeadEnquiry;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LeadController extends Controller
{
    public function storePublic(Request $request): JsonResponse
    {
        $type = $request->input('type', 'contact');

        if ($type === 'demo') {
            $validated = $request->validate([
                'type' => 'required|in:demo',
                'name' => 'required|string|max:150',
                'restaurant_name' => 'required|string|max:191',
                'restaurant_type' => 'nullable|string|max:80',
                'phone' => 'required|string|max:32',
                'city' => 'required|string|max:100',
                'email' => 'nullable|email|max:150',
                'table_count' => 'nullable|integer|min:1|max:500',
                'preferred_contact_time' => 'nullable|string|max:80',
                'message' => 'nullable|string|max:2000',
            ]);
        } else {
            $validated = $request->validate([
                'type' => 'nullable|in:contact,demo',
                'name' => 'required|string|max:150',
                'email' => 'required|email|max:150',
                'phone' => 'nullable|string|max:32',
                'restaurant_name' => 'nullable|string|max:191',
                'restaurant_type' => 'nullable|string|max:80',
                'city' => 'nullable|string|max:100',
                'table_count' => 'nullable|integer|min:1|max:500',
                'preferred_contact_time' => 'nullable|string|max:80',
                'message' => 'required|string|max:2000',
            ]);
        }

        $lead = LeadEnquiry::create([
            'type' => $validated['type'] ?? 'contact',
            'name' => $validated['name'],
            'email' => $validated['email'] ?? null,
            'phone' => $validated['phone'] ?? null,
            'restaurant_name' => $validated['restaurant_name'] ?? null,
            'restaurant_type' => $validated['restaurant_type'] ?? null,
            'city' => $validated['city'] ?? null,
            'table_count' => $validated['table_count'] ?? null,
            'preferred_contact_time' => $validated['preferred_contact_time'] ?? null,
            'message' => $validated['message'] ?? null,
            'status' => 'new',
        ]);

        return response()->json([
            'message' => 'Thank you! Your request has been received by Softrenix Technologies.',
            'lead_id' => $lead->id,
        ], 201);
    }

    public function indexAdmin(Request $request): JsonResponse
    {
        $query = LeadEnquiry::with('assignee:id,name,email');
        if ($request->filled('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }
        $leads = $query->orderBy('created_at', 'desc')->paginate(50);
        return response()->json($leads);
    }

    public function storeAdmin(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'type' => 'nullable|in:demo,contact',
            'source' => 'nullable|string|max:60',
            'name' => 'required|string|max:150',
            'email' => 'nullable|email|max:150',
            'phone' => 'nullable|string|max:32',
            'restaurant_name' => 'required|string|max:191',
            'restaurant_type' => 'nullable|string|max:80',
            'city' => 'nullable|string|max:100',
            'table_count' => 'nullable|integer|min:1|max:500',
            'quoted_plan_code' => 'nullable|string|max:40',
            'assigned_coupon_code' => 'nullable|string|max:40',
            'quotation_amount' => 'nullable|numeric|min:0',
            'admin_notes' => 'nullable|string|max:1000',
        ]);

        $lead = LeadEnquiry::create([
            'type' => $validated['type'] ?? 'contact',
            'source' => $validated['source'] ?? 'sales_crm',
            'name' => $validated['name'],
            'email' => $validated['email'] ?? null,
            'phone' => $validated['phone'] ?? null,
            'restaurant_name' => $validated['restaurant_name'],
            'restaurant_type' => $validated['restaurant_type'] ?? null,
            'city' => $validated['city'] ?? null,
            'table_count' => $validated['table_count'] ?? null,
            'quoted_plan_code' => $validated['quoted_plan_code'] ?? null,
            'assigned_coupon_code' => !empty($validated['assigned_coupon_code']) ? strtoupper(trim($validated['assigned_coupon_code'])) : null,
            'quotation_amount' => $validated['quotation_amount'] ?? null,
            'admin_notes' => $validated['admin_notes'] ?? null,
            'assigned_to' => $request->user()->id,
            'status' => 'new',
        ]);

        return response()->json(['message' => 'Prospective lead created.', 'lead' => $lead], 201);
    }

    public function updateAdmin(Request $request, int $id): JsonResponse
    {
        $lead = LeadEnquiry::findOrFail($id);
        $validated = $request->validate([
            'status' => 'sometimes|required|in:new,contacted,demo_scheduled,trial_started,negotiation,follow_up,converted,lost,closed',
            'admin_notes' => 'nullable|string|max:1000',
            'assigned_to' => 'nullable|exists:users,id',
            'follow_up_at' => 'nullable|date',
            'quoted_plan_code' => 'nullable|string|max:40',
            'assigned_coupon_code' => 'nullable|string|max:40',
            'quotation_amount' => 'nullable|numeric|min:0',
            'source' => 'nullable|string|max:60',
        ]);
        if (isset($validated['assigned_coupon_code'])) {
            $validated['assigned_coupon_code'] = strtoupper(trim($validated['assigned_coupon_code']));
        }
        $lead->update($validated);
        return response()->json(['message' => 'Lead updated.', 'lead' => $lead->fresh('assignee:id,name,email')]);
    }
}

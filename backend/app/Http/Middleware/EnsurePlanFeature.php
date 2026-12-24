<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePlanFeature
{
    public function handle(Request $request, Closure $next, string $feature): Response
    {
        $user = $request->user();
        if ($user && $user->is_platform_admin) {
            return $next($request);
        }

        $sub = $request->attributes->get('subscription');
        $planCode = $sub?->plan?->code ?? 'starter';

        $featureMap = [
            'inventory' => ['professional', 'business'],
            'offers' => ['professional', 'business'],
            'shifts' => ['professional', 'business'],
            'multi_outlet' => ['business'],
        ];

        $allowedPlans = $featureMap[$feature] ?? ['starter', 'professional', 'business'];

        if (!in_array($planCode, $allowedPlans, true)) {
            $requiredTier = ucfirst($allowedPlans[0]);
            return response()->json([
                'message' => "Feature locked: '{$feature}' requires the {$requiredTier} plan or higher.",
                'upgrade_required' => true,
                'required_plan' => $allowedPlans[0],
            ], 403);
        }

        return $next($request);
    }
}

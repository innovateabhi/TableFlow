<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\EmailVerification;
use App\Models\OnboardingTask;
use App\Models\Plan;
use App\Models\PlatformSetting;
use App\Models\Restaurant;
use App\Models\RestaurantArea;
use App\Models\RestaurantTable;
use App\Models\RestaurantUser;
use App\Models\Subscription;
use App\Models\TableQrToken;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Self-service restaurant owner registration with 14-day Professional trial
     */
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'restaurant_name' => 'required|string|max:191',
            'name' => 'required|string|max:191',
            'email' => 'required|email|unique:users,email',
            'phone' => 'required|string|max:32',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $trialDays = (int) (PlatformSetting::getValue('trial_days') ?? config('services.tableflow_billing.trial_days', 14));
        $trialPlanCode = PlatformSetting::getValue('trial_plan_code', 'professional');

        $result = DB::transaction(function () use ($validated, $trialDays, $trialPlanCode, $request) {
            $user = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'phone' => $validated['phone'],
                'password' => Hash::make($validated['password']),
                'is_platform_admin' => false,
                'is_active' => true,
                'email_verified_at' => null,
            ]);

            $baseSlug = Str::slug($validated['restaurant_name']) ?: 'restaurant';
            $slug = $baseSlug;
            $counter = 1;
            while (Restaurant::withTrashed()->where('slug', $slug)->exists()) {
                $slug = "{$baseSlug}-{$counter}";
                $counter++;
            }

            $trialEndsAt = now()->addDays($trialDays);

            $restaurant = Restaurant::create([
                'name' => $validated['restaurant_name'],
                'slug' => $slug,
                'owner_id' => $user->id,
                'email' => $validated['email'],
                'phone' => $validated['phone'],
                'brand_color' => '#34483B',
                'currency' => 'INR',
                'timezone' => 'Asia/Kolkata',
                'tax_percentage' => 5.00,
                'service_charge_percentage' => 0.00,
                'is_order_acceptance_active' => true,
                'status' => 'trial',
                'trial_ends_at' => $trialEndsAt,
            ]);

            RestaurantUser::create([
                'restaurant_id' => $restaurant->id,
                'user_id' => $user->id,
                'role' => 'owner',
                'status' => 'active',
            ]);

            $plan = Plan::where('code', $trialPlanCode)->first()
                ?? Plan::where('code', 'professional')->first()
                ?? Plan::first();

            if ($plan) {
                Subscription::create([
                    'restaurant_id' => $restaurant->id,
                    'plan_id' => $plan->id,
                    'status' => 'trial',
                    'trial_starts_at' => now(),
                    'trial_ends_at' => $trialEndsAt,
                    'current_period_start' => now(),
                    'current_period_end' => $trialEndsAt,
                ]);
            }

            // Create verification code
            $verificationCode = (string) random_int(100000, 999999);
            EmailVerification::create([
                'user_id' => $user->id,
                'code' => $verificationCode,
                'expires_at' => now()->addMinutes(30),
            ]);

            Log::info("Email verification code generated for user {$user->id}: {$verificationCode}");

            // Setup 8-step onboarding tasks
            $steps = [
                'account_created',
                'email_verified',
                'restaurant_details',
                'branding_configured',
                'menu_uploaded',
                'tables_created',
                'staff_invited',
                'go_live_activated',
            ];
            foreach ($steps as $st) {
                OnboardingTask::create([
                    'restaurant_id' => $restaurant->id,
                    'step_name' => $st,
                    'status' => $st === 'account_created' ? 'completed' : 'pending',
                    'completed_at' => $st === 'account_created' ? now() : null,
                ]);
            }

            AuditLog::create([
                'restaurant_id' => $restaurant->id,
                'user_id' => $user->id,
                'action' => 'restaurant.registered',
                'ip_address' => $request->ip(),
                'details' => ['trial_days' => $trialDays, 'plan_code' => $plan?->code],
            ]);

            foreach (User::where('is_platform_admin', true)->get() as $admin) {
                \App\Models\AppNotification::create([
                    'restaurant_id' => $restaurant->id,
                    'user_id' => $admin->id,
                    'type' => 'new_trial_signup',
                    'title' => 'New 14-Day Trial Registration',
                    'message' => "{$restaurant->name} ({$user->email}) started a {$trialDays}-day free trial.",
                    'created_at' => now(),
                ]);
            }

            return [
                'user' => $user,
                'restaurant' => $restaurant,
                'verification_code' => $verificationCode,
            ];
        });

        $user = $result['user'];
        $restaurant = $result['restaurant'];

        app(\App\Services\LegalComplianceService::class)->recordAcceptance(
            $user->id,
            $restaurant->id,
            ['terms', 'privacy'],
            'registration',
            $request
        );

        app(\App\Services\TransactionalEmailService::class)->send(
            $user->email,
            'welcome_trial',
            'Welcome to TableFlow — 14-Day Free Trial Activated',
            "Welcome {$user->name}, your restaurant {$restaurant->name} is set up with a 14-day free trial on TableFlow.",
            $user->id,
            $restaurant->id,
            "welcome-{$restaurant->id}"
        );

        if ($request->hasSession()) {
            Auth::login($user);
            $request->session()->regenerate();
        }

        $token = $user->createToken('tableflow_auth_token')->plainTextToken;

        $payload = [
            'message' => 'Restaurant and owner account created with a 14-day free trial.',
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'email_verified_at' => $user->email_verified_at,
                'is_platform_admin' => $user->is_platform_admin,
            ],
            'active_restaurant' => $restaurant,
            'restaurant' => $restaurant,
            'restaurants' => [[
                'id' => $restaurant->id,
                'name' => $restaurant->name,
                'slug' => $restaurant->slug,
                'role' => 'owner',
                'status' => $restaurant->status,
            ]],
            'role' => 'owner',
        ];

        if (app()->environment(['local', 'testing'])) {
            $payload['dev_verification_code'] = $result['verification_code'];
        }

        return response()->json($payload, 201);
    }

    /**
     * Verify owner email address with 6-digit OTP
     */
    public function verifyEmail(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => 'required|string|size:6',
        ]);

        $user = $request->user();
        if ($user->email_verified_at) {
            return response()->json(['message' => 'Email is already verified.', 'verified' => true]);
        }

        $record = EmailVerification::where('user_id', $user->id)
            ->where('code', $validated['code'])
            ->whereNull('verified_at')
            ->where('expires_at', '>=', now())
            ->latest('id')
            ->first();

        if (!$record) {
            return response()->json(['message' => 'Invalid or expired verification code.'], 422);
        }

        DB::transaction(function () use ($user, $record) {
            $record->update(['verified_at' => now()]);
            $user->update(['email_verified_at' => now()]);

            $membership = RestaurantUser::where('user_id', $user->id)->first();
            if ($membership) {
                OnboardingTask::where('restaurant_id', $membership->restaurant_id)
                    ->where('step_name', 'email_verified')
                    ->update(['status' => 'completed', 'completed_at' => now()]);
            }
        });

        return response()->json([
            'message' => 'Email verified successfully.',
            'verified' => true,
            'email_verified_at' => $user->fresh()->email_verified_at,
        ]);
    }

    /**
     * Resend email verification OTP
     */
    public function resendVerification(Request $request): JsonResponse
    {
        $user = $request->user();
        if ($user->email_verified_at) {
            return response()->json(['message' => 'Email already verified.']);
        }

        $code = (string) random_int(100000, 999999);
        EmailVerification::create([
            'user_id' => $user->id,
            'code' => $code,
            'expires_at' => now()->addMinutes(30),
        ]);

        Log::info("Email verification code resent for user {$user->id}: {$code}");

        $response = ['message' => 'A new 6-digit verification code has been issued.'];
        if (app()->environment(['local', 'testing'])) {
            $response['dev_verification_code'] = $code;
        }

        return response()->json($response);
    }

    /**
     * Authenticate user and establish stateful session / token
     */
    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials do not match our records.'],
            ]);
        }

        if (!$user->is_active) {
            return response()->json(['message' => 'This account has been deactivated. Please contact support.'], 403);
        }

        if ($request->hasSession()) {
            Auth::login($user);
            $request->session()->regenerate();
        }

        $token = $user->createToken('tableflow_auth_token')->plainTextToken;

        if ($user->is_platform_admin) {
            return response()->json([
                'token' => $token,
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'phone' => $user->phone,
                    'email_verified_at' => $user->email_verified_at,
                    'is_platform_admin' => true,
                ],
                'role' => 'super_admin',
                'restaurants' => Restaurant::select('id', 'name', 'slug', 'status')->get(),
                'active_restaurant' => null,
            ]);
        }

        $memberships = RestaurantUser::with('restaurant')
            ->where('user_id', $user->id)
            ->where('status', 'active')
            ->get()
            ->filter(fn ($m) => $m->restaurant !== null);

        if ($memberships->isEmpty()) {
            return response()->json(['message' => 'No active restaurant associated with this user.'], 403);
        }

        // Sync trial/period expiry for the primary restaurant from authoritative Subscription
        $first = $memberships->first();
        $restaurant = $first->restaurant;
        $sub = Subscription::where('restaurant_id', $restaurant->id)->latest('id')->first();

        if ($sub && $sub->status === 'trial' && $sub->trial_ends_at && Carbon::parse($sub->trial_ends_at)->isPast()) {
            $sub->update(['status' => 'expired']);
            $restaurant->update(['status' => 'expired']);
        } elseif ($sub && $sub->status === 'active' && $sub->current_period_end && Carbon::parse($sub->current_period_end)->isPast()) {
            $sub->update(['status' => 'expired']);
            $restaurant->update(['status' => 'expired']);
        }

        return response()->json([
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'email_verified_at' => $user->email_verified_at,
                'is_platform_admin' => false,
            ],
            'role' => $first->role,
            'active_restaurant' => $restaurant->fresh(),
            'restaurants' => $memberships->values()->map(function ($m) {
                return [
                    'id' => $m->restaurant->id,
                    'name' => $m->restaurant->name,
                    'slug' => $m->restaurant->slug,
                    'role' => $m->role,
                    'status' => $m->restaurant->status,
                ];
            }),
        ]);
    }

    /**
     * Get currently authenticated user details
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->is_platform_admin) {
            return response()->json([
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'phone' => $user->phone,
                    'email_verified_at' => $user->email_verified_at,
                    'is_platform_admin' => true,
                ],
                'role' => 'super_admin',
                'restaurants' => Restaurant::select('id', 'name', 'slug', 'status')->get(),
                'active_restaurant' => null,
            ]);
        }

        $targetRestaurantId = $request->header('X-Restaurant-ID');
        $memberships = RestaurantUser::with('restaurant')
            ->where('user_id', $user->id)
            ->where('status', 'active')
            ->get()
            ->filter(fn ($m) => $m->restaurant !== null);

        $activeMembership = $targetRestaurantId
            ? $memberships->firstWhere('restaurant_id', (int) $targetRestaurantId)
            : $memberships->first();

        $activeMembership = $activeMembership ?? $memberships->first();

        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'email_verified_at' => $user->email_verified_at,
                'is_platform_admin' => false,
            ],
            'role' => $activeMembership?->role,
            'active_restaurant' => $activeMembership?->restaurant,
            'restaurants' => $memberships->values()->map(function ($m) {
                return [
                    'id' => $m->restaurant->id,
                    'name' => $m->restaurant->name,
                    'slug' => $m->restaurant->slug,
                    'role' => $m->role,
                    'status' => $m->restaurant->status,
                ];
            }),
        ]);
    }

    /**
     * Update authenticated user's own profile
     */
    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'name' => 'required|string|max:191',
            'phone' => 'nullable|string|max:32',
        ]);

        $user->update($validated);

        return response()->json([
            'message' => 'Profile updated successfully.',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'email_verified_at' => $user->email_verified_at,
                'is_platform_admin' => $user->is_platform_admin,
            ],
        ]);
    }

    /**
     * Change authenticated user's password
     */
    public function changePassword(Request $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'current_password' => 'required|string',
            'password' => 'required|string|min:8|confirmed',
        ]);

        if (!Hash::check($validated['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['Your current password does not match our records.'],
            ]);
        }

        $user->update(['password' => Hash::make($validated['password'])]);

        return response()->json(['message' => 'Password updated successfully.']);
    }

    /**
     * Logout & revoke session/token
     */
    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();
        if ($user && $user->currentAccessToken() && method_exists($user->currentAccessToken(), 'delete')) {
            $user->currentAccessToken()->delete();
        }

        if ($request->hasSession()) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->json(['message' => 'Logged out successfully.']);
    }

    /**
     * Request password reset token (non-disclosing response)
     */
    public function forgotPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => 'required|email',
        ]);

        $user = User::where('email', $validated['email'])->first();
        if ($user) {
            $plainToken = Str::random(64);
            DB::table('password_reset_tokens')->updateOrInsert(
                ['email' => $user->email],
                ['token' => Hash::make($plainToken), 'created_at' => now()]
            );

            AuditLog::create([
                'user_id' => $user->id,
                'action' => 'auth.password_reset_requested',
                'ip_address' => $request->ip(),
            ]);

            Log::info("Password reset token generated for {$user->email}");

            app(\App\Services\TransactionalEmailService::class)->send(
                $user->email,
                'password_reset',
                'TableFlow Password Reset Request',
                "Use this token to reset your password within 60 minutes: {$plainToken}",
                $user->id,
                null
            );
        }

        return response()->json([
            'message' => 'If an account with that email exists, a password reset link has been prepared. Please check your email or contact support if email delivery is not configured.',
        ]);
    }

    /**
     * Reset password using expiring single-use token
     */
    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'token' => 'required|string',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $record = DB::table('password_reset_tokens')
            ->where('email', $validated['email'])
            ->first();

        if (!$record || !Hash::check($validated['token'], $record->token)) {
            return response()->json(['message' => 'Invalid or expired password reset token.'], 422);
        }

        if (Carbon::parse($record->created_at)->addMinutes(60)->isPast()) {
            DB::table('password_reset_tokens')->where('email', $validated['email'])->delete();
            return response()->json(['message' => 'Password reset token has expired. Please request a new one.'], 422);
        }

        $user = User::where('email', $validated['email'])->first();
        if (!$user) {
            return response()->json(['message' => 'Invalid password reset request.'], 422);
        }

        DB::transaction(function () use ($user, $validated, $request) {
            $user->update(['password' => Hash::make($validated['password'])]);
            $user->tokens()->delete();
            DB::table('password_reset_tokens')->where('email', $validated['email'])->delete();

            AuditLog::create([
                'user_id' => $user->id,
                'action' => 'auth.password_reset_completed',
                'ip_address' => $request->ip(),
            ]);
        });

        return response()->json(['message' => 'Password has been reset successfully. You can now log in.']);
    }
}

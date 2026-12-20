<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\KitchenController;
use App\Http\Controllers\Api\MenuController;
use App\Http\Controllers\Api\OnboardingController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\PublicQrController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\RestaurantSettingsController;
use App\Http\Controllers\Api\SubscriptionController;
use App\Http\Controllers\Api\SuperAdminController;
use App\Http\Controllers\Api\SupportController;
use App\Http\Controllers\Api\TableController;
use App\Http\Controllers\Api\WaiterController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes — TableFlow v1
|--------------------------------------------------------------------------
*/

Route::prefix('v1')->group(function () {

    // -------------------------------------------------------------
    // Public Endpoints (Rate-limited Authentication & Customer QR)
    // -------------------------------------------------------------
    Route::prefix('auth')->middleware('throttle:15,1')->group(function () {
        Route::post('register', [AuthController::class, 'register']);
        Route::post('login', [AuthController::class, 'login']);
    });

    Route::prefix('public')->group(function () {
        Route::get('plans', [SubscriptionController::class, 'publicPlans']);

        // Customer QR Entry & Digital Menu
        Route::get('q/{token}', [PublicQrController::class, 'resolveToken']);
        Route::get('r/{slug}/menu', [PublicQrController::class, 'getMenuBySlug']);

        // Order Placement & Live Tracking
        Route::post('orders', [PublicQrController::class, 'placeOrder'])->middleware('throttle:20,1');
        Route::get('orders/{orderNumber}', [PublicQrController::class, 'trackOrder']);
        Route::get('sessions/{sessionCode}/orders', [PublicQrController::class, 'getSessionOrders']);

        // Waiter Assistance Call
        Route::post('waiter-requests', [PublicQrController::class, 'submitWaiterRequest'])->middleware('throttle:20,1');
    });

    // -------------------------------------------------------------
    // Authenticated Endpoints (Sanctum Protected)
    // -------------------------------------------------------------
    Route::middleware('auth:sanctum')->group(function () {

        Route::prefix('auth')->group(function () {
            Route::get('me', [AuthController::class, 'me']);
            Route::post('logout', [AuthController::class, 'logout']);
            Route::post('verify-email', [AuthController::class, 'verifyEmail'])->middleware('throttle:10,1');
            Route::post('resend-verification', [AuthController::class, 'resendVerification'])->middleware('throttle:5,1');
            Route::put('profile', [AuthController::class, 'updateProfile']);
            Route::put('password', [AuthController::class, 'changePassword']);
        });

        // ---------------------------------------------------------
        // Softrenix Platform Super Admin Console
        // ---------------------------------------------------------
        Route::prefix('admin')->middleware('platform.admin')->group(function () {
            Route::get('dashboard', [SuperAdminController::class, 'index']);
            Route::get('restaurants', [SuperAdminController::class, 'restaurants']);
            Route::post('restaurants/{id}/trial', [SuperAdminController::class, 'extendTrial']);
            Route::post('restaurants/{id}/status', [SuperAdminController::class, 'toggleStatus']);
            Route::post('payments/{id}/verify', [SuperAdminController::class, 'verifyPayment']);
            Route::get('plans', [SuperAdminController::class, 'plans']);
            Route::put('plans/{id}', [SuperAdminController::class, 'updatePlan']);
            Route::get('settings', [SuperAdminController::class, 'settings']);
            Route::put('settings', [SuperAdminController::class, 'updateSettings']);
            Route::get('audit-logs', [SuperAdminController::class, 'auditLogs']);
            Route::get('support', [SuperAdminController::class, 'supportTickets']);
            Route::post('support/{id}/reply', [SuperAdminController::class, 'replySupportTicket']);
        });

        // ---------------------------------------------------------
        // Restaurant Operations (Tenant-Scoped + Role-Based)
        // ---------------------------------------------------------

        // Shared operational pulse & dashboard (Owner, Manager, Cashier)
        Route::middleware('tenant:owner,manager,cashier,waiter,kitchen')->group(function () {
            Route::get('pulse', [DashboardController::class, 'pulse']);
        });

        Route::middleware('tenant:owner,manager,cashier')->group(function () {
            Route::get('dashboard', [DashboardController::class, 'index']);
            Route::get('orders', [OrderController::class, 'index']);
            Route::get('orders/{id}', [OrderController::class, 'show']);
            Route::patch('orders/{id}/status', [OrderController::class, 'updateStatus']);
            Route::post('orders/{id}/payments', [OrderController::class, 'recordPayment']);
            Route::get('cashier/sessions', [OrderController::class, 'cashierSessions']);
            Route::get('tables', [TableController::class, 'index']);
            Route::patch('tables/{id}/status', [TableController::class, 'updateStatus']);
            Route::post('tables/{id}/close-session', [TableController::class, 'closeSession']);
        });

        // Kitchen Display System (Owner, Manager, Kitchen)
        Route::middleware('tenant:owner,manager,kitchen')->group(function () {
            Route::get('kitchen/tickets', [KitchenController::class, 'tickets']);
            Route::patch('kitchen/tickets/{id}/status', [KitchenController::class, 'updateStatus']);
        });

        // Waiter Station & Service Calls (Owner, Manager, Waiter)
        Route::middleware('tenant:owner,manager,waiter')->group(function () {
            Route::get('waiter/dashboard', [WaiterController::class, 'index']);
            Route::patch('waiter/requests/{id}/acknowledge', [WaiterController::class, 'acknowledgeRequest']);
            Route::patch('waiter/requests/{id}/resolve', [WaiterController::class, 'resolveRequest']);
            Route::patch('waiter/orders/{id}/serve', [WaiterController::class, 'markOrderServed']);
        });

        // Menu, Tables & Reports Management (Owner, Manager)
        Route::middleware('tenant:owner,manager')->group(function () {
            Route::get('menu', [MenuController::class, 'index']);
            Route::post('menu/categories', [MenuController::class, 'storeCategory']);
            Route::put('menu/categories/{id}', [MenuController::class, 'updateCategory']);
            Route::delete('menu/categories/{id}', [MenuController::class, 'deleteCategory']);

            Route::post('menu/items', [MenuController::class, 'storeItem']);
            Route::put('menu/items/{id}', [MenuController::class, 'updateItem']);
            Route::delete('menu/items/{id}', [MenuController::class, 'deleteItem']);
            Route::patch('menu/items/{id}/availability', [MenuController::class, 'toggleAvailability']);

            Route::post('tables/areas', [TableController::class, 'storeArea']);
            Route::put('tables/areas/{id}', [TableController::class, 'updateArea']);
            Route::delete('tables/areas/{id}', [TableController::class, 'deleteArea']);
            Route::post('tables', [TableController::class, 'storeTable']);
            Route::put('tables/{id}', [TableController::class, 'updateTable']);
            Route::delete('tables/{id}', [TableController::class, 'deleteTable']);
            Route::post('tables/{id}/regenerate-qr', [TableController::class, 'regenerateQr']);

            Route::get('reports', [ReportController::class, 'index']);
            Route::get('reports/export/orders', [ReportController::class, 'exportOrdersCsv']);

            Route::get('settings', [RestaurantSettingsController::class, 'index']);
            Route::put('settings/profile', [RestaurantSettingsController::class, 'updateProfile']);
            Route::post('settings/logo', [RestaurantSettingsController::class, 'uploadLogo']);

            Route::get('support', [SupportController::class, 'index']);
            Route::post('support', [SupportController::class, 'store']);
            Route::post('support/{id}/reply', [SupportController::class, 'reply']);
        });

        // Owner-only: Onboarding, Staff Invitations & SaaS Subscriptions
        Route::middleware('tenant:owner')->group(function () {
            Route::get('onboarding', [OnboardingController::class, 'status']);
            Route::post('onboarding/details', [OnboardingController::class, 'saveDetails']);
            Route::post('onboarding/branding', [OnboardingController::class, 'saveBranding']);
            Route::post('onboarding/menu', [OnboardingController::class, 'saveMenuStarter']);
            Route::post('onboarding/tables', [OnboardingController::class, 'saveTablesStarter']);
            Route::post('onboarding/staff', [OnboardingController::class, 'saveStaffStarter']);
            Route::post('onboarding/complete', [OnboardingController::class, 'complete']);

            Route::post('settings/staff', [RestaurantSettingsController::class, 'inviteStaff']);
            Route::delete('settings/staff/{id}', [RestaurantSettingsController::class, 'removeStaff']);

            Route::get('subscription', [SubscriptionController::class, 'index']);
            Route::post('subscription/renew', [SubscriptionController::class, 'requestRenewal']);
        });

    });

});

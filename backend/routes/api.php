<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\KitchenController;
use App\Http\Controllers\Api\MenuController;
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
| API Routes — TableFlow QR v1
|--------------------------------------------------------------------------
*/

Route::prefix('v1')->group(function () {

    // -------------------------------------------------------------
    // Public Endpoints (Authentication & Customer QR Experience)
    // -------------------------------------------------------------
    Route::prefix('auth')->group(function () {
        Route::post('register', [AuthController::class, 'register']);
        Route::post('login', [AuthController::class, 'login']);
    });

    Route::prefix('public')->group(function () {
        // Customer QR Entry & Digital Menu
        Route::get('q/{token}', [PublicQrController::class, 'resolveToken']);
        Route::get('r/{slug}/menu', [PublicQrController::class, 'getMenuBySlug']);

        // Order Placement & Live Tracking
        Route::post('orders', [PublicQrController::class, 'placeOrder']);
        Route::get('orders/{orderNumber}', [PublicQrController::class, 'trackOrder']);
        Route::get('sessions/{sessionCode}/orders', [PublicQrController::class, 'getSessionOrders']);

        // Waiter Assistance Call
        Route::post('waiter-requests', [PublicQrController::class, 'submitWaiterRequest']);

        // Trial Activation Payment Submission
        Route::post('subscription/submit-trial-payment', [SubscriptionController::class, 'submitTrialPayment']);
    });

    // -------------------------------------------------------------
    // Authenticated Endpoints (Sanctum Protected)
    // -------------------------------------------------------------
    Route::middleware('auth:sanctum')->group(function () {

        Route::prefix('auth')->group(function () {
            Route::get('me', [AuthController::class, 'me']);
            Route::post('logout', [AuthController::class, 'logout']);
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
            Route::get('support', [SuperAdminController::class, 'supportTickets']);
            Route::post('support/{id}/reply', [SuperAdminController::class, 'replySupportTicket']);
        });

        // ---------------------------------------------------------
        // Restaurant Operations (Tenant-Scoped)
        // ---------------------------------------------------------
        Route::middleware('tenant')->group(function () {

            // Executive Dashboard & KPI
            Route::get('dashboard', [DashboardController::class, 'index']);

            // Live Order Management
            Route::get('orders', [OrderController::class, 'index']);
            Route::get('orders/{id}', [OrderController::class, 'show']);
            Route::patch('orders/{id}/status', [OrderController::class, 'updateStatus']);
            Route::post('orders/{id}/payments', [OrderController::class, 'recordPayment']);

            // Kitchen Display System (KDS)
            Route::get('kitchen/tickets', [KitchenController::class, 'tickets']);
            Route::patch('kitchen/tickets/{id}/status', [KitchenController::class, 'updateStatus']);

            // Waiter Station & Service Calls
            Route::get('waiter/dashboard', [WaiterController::class, 'index']);
            Route::patch('waiter/requests/{id}/acknowledge', [WaiterController::class, 'acknowledgeRequest']);
            Route::patch('waiter/requests/{id}/resolve', [WaiterController::class, 'resolveRequest']);
            Route::patch('waiter/orders/{id}/serve', [WaiterController::class, 'markOrderServed']);

            // Menu Management
            Route::get('menu', [MenuController::class, 'index']);
            Route::post('menu/categories', [MenuController::class, 'storeCategory']);
            Route::put('menu/categories/{id}', [MenuController::class, 'updateCategory']);
            Route::delete('menu/categories/{id}', [MenuController::class, 'deleteCategory']);

            Route::post('menu/items', [MenuController::class, 'storeItem']);
            Route::put('menu/items/{id}', [MenuController::class, 'updateItem']);
            Route::delete('menu/items/{id}', [MenuController::class, 'deleteItem']);
            Route::patch('menu/items/{id}/availability', [MenuController::class, 'toggleAvailability']);

            // Table & QR Management
            Route::get('tables', [TableController::class, 'index']);
            Route::post('tables/areas', [TableController::class, 'storeArea']);
            Route::put('tables/areas/{id}', [TableController::class, 'updateArea']);
            Route::delete('tables/areas/{id}', [TableController::class, 'deleteArea']);
            Route::post('tables', [TableController::class, 'storeTable']);
            Route::put('tables/{id}', [TableController::class, 'updateTable']);
            Route::patch('tables/{id}/status', [TableController::class, 'updateStatus']);
            Route::delete('tables/{id}', [TableController::class, 'deleteTable']);
            Route::post('tables/{id}/regenerate-qr', [TableController::class, 'regenerateQr']);
            Route::post('tables/{id}/close-session', [TableController::class, 'closeSession']);

            // Analytics & Reports
            Route::get('reports', [ReportController::class, 'index']);
            Route::get('reports/export/orders', [ReportController::class, 'exportOrdersCsv']);

            // SaaS Subscriptions & Billing
            Route::get('subscription', [SubscriptionController::class, 'index']);
            Route::post('subscription/renew', [SubscriptionController::class, 'requestRenewal']);

            // Settings, Branding & Staff
            Route::get('settings', [RestaurantSettingsController::class, 'index']);
            Route::put('settings/profile', [RestaurantSettingsController::class, 'updateProfile']);
            Route::post('settings/logo', [RestaurantSettingsController::class, 'uploadLogo']);
            Route::post('settings/staff', [RestaurantSettingsController::class, 'inviteStaff']);
            Route::delete('settings/staff/{id}', [RestaurantSettingsController::class, 'removeStaff']);

            // Support Tickets
            Route::get('support', [SupportController::class, 'index']);
            Route::post('support', [SupportController::class, 'store']);
            Route::post('support/{id}/reply', [SupportController::class, 'reply']);
        });

    });

});

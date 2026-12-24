<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CashierController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\InventoryController;
use App\Http\Controllers\Api\KitchenController;
use App\Http\Controllers\Api\LeadController;
use App\Http\Controllers\Api\LegalController;
use App\Http\Controllers\Api\MenuController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\OfferController;
use App\Http\Controllers\Api\OnboardingController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\PublicQrController;
use App\Http\Controllers\Api\ReceiptController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\RestaurantSettingsController;
use App\Http\Controllers\Api\SubscriptionController;
use App\Http\Controllers\Api\SuperAdminCommercialController;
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
        Route::post('forgot-password', [AuthController::class, 'forgotPassword']);
        Route::post('reset-password', [AuthController::class, 'resetPassword']);
    });

    Route::prefix('public')->group(function () {
        Route::get('plans', [SubscriptionController::class, 'publicPlans']);
        Route::get('legal', [LegalController::class, 'publicIndex']);
        Route::get('legal/{slug}', [LegalController::class, 'publicShow']);
        Route::post('privacy-requests', [LegalController::class, 'submitPublicPrivacyRequest'])->middleware('throttle:10,1');
        Route::post('acquisition-event', [SubscriptionController::class, 'trackPublicAcquisitionEvent'])->middleware('throttle:60,1');
        Route::post('leads', [LeadController::class, 'storePublic'])->middleware('throttle:10,1');

        // Customer QR Entry & Digital Menu
        Route::get('q/{token}', [PublicQrController::class, 'resolveToken']);
        Route::get('r/{slug}/menu', [PublicQrController::class, 'getMenuBySlug']);

        // Order Placement & Live Tracking
        Route::post('orders', [PublicQrController::class, 'placeOrder'])->middleware('throttle:20,1');
        Route::get('orders/{orderNumber}', [PublicQrController::class, 'trackOrder']);
        Route::get('sessions/{sessionCode}/orders', [PublicQrController::class, 'getSessionOrders']);
        Route::get('receipts/{receiptToken}', [ReceiptController::class, 'publicOrderReceipt']);

        // Waiter Assistance Call & Customer Tracking
        Route::post('waiter-requests', [PublicQrController::class, 'submitWaiterRequest'])->middleware('throttle:20,1');
        Route::get('sessions/{sessionCode}/assistance', [PublicQrController::class, 'getSessionAssistance']);
        Route::post('waiter-requests/{id}/cancel', [PublicQrController::class, 'cancelWaiterRequest'])->middleware('throttle:20,1');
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
            Route::get('search', [SuperAdminCommercialController::class, 'globalSearch']);
            Route::get('analytics', [SuperAdminCommercialController::class, 'analytics']);
            Route::get('restaurants', [SuperAdminController::class, 'restaurants']);
            Route::get('restaurants/export', [SuperAdminController::class, 'exportRestaurantsCsv']);
            Route::get('restaurants/{id}', [SuperAdminController::class, 'restaurantDetail']);
            Route::put('restaurants/{id}', [SuperAdminController::class, 'updateRestaurant']);
            Route::post('restaurants/{id}/plan', [SuperAdminController::class, 'changeRestaurantPlan']);
            Route::post('restaurants/{id}/complimentary', [SuperAdminCommercialController::class, 'grantComplimentaryAccess']);
            Route::post('restaurants/{id}/password-reset', [SuperAdminController::class, 'triggerPasswordReset']);
            Route::post('restaurants/{id}/trial', [SuperAdminController::class, 'extendTrial']);
            Route::post('restaurants/{id}/status', [SuperAdminController::class, 'toggleStatus']);
            Route::post('payments/{id}/verify', [SuperAdminController::class, 'verifyPayment']);
            Route::get('payments/{id}/screenshot', [SuperAdminController::class, 'paymentScreenshot']);
            Route::get('plans', [SuperAdminController::class, 'plans']);
            Route::put('plans/{id}', [SuperAdminController::class, 'updatePlan']);
            Route::get('settings', [SuperAdminController::class, 'settings']);
            Route::put('settings', [SuperAdminController::class, 'updateSettings']);
            Route::get('audit-logs', [SuperAdminController::class, 'auditLogs']);
            Route::get('coupons', [SuperAdminController::class, 'coupons']);
            Route::post('coupons', [SuperAdminController::class, 'storeCoupon']);
            Route::put('coupons/{id}', [SuperAdminController::class, 'updateCoupon']);
            Route::patch('coupons/{id}/toggle', [SuperAdminController::class, 'toggleCoupon']);
            Route::patch('coupons/{id}/archive', [SuperAdminController::class, 'archiveCoupon']);
            Route::get('coupons/{id}/redemptions', [SuperAdminController::class, 'couponRedemptions']);
            Route::get('legal/overview', [LegalController::class, 'adminOverview']);
            Route::put('legal/business-info', [LegalController::class, 'updateBusinessLegalInfo']);
            Route::post('legal/policies', [LegalController::class, 'storePolicyDraft']);
            Route::post('legal/policies/{id}/publish', [LegalController::class, 'publishPolicy']);
            Route::patch('legal/privacy-requests/{id}', [LegalController::class, 'handlePrivacyRequest']);
            Route::get('addons', [SuperAdminController::class, 'addons']);
            Route::get('leads', [LeadController::class, 'indexAdmin']);
            Route::post('leads', [LeadController::class, 'storeAdmin']);
            Route::patch('leads/{id}', [LeadController::class, 'updateAdmin']);
            Route::get('health', [SuperAdminCommercialController::class, 'systemHealthDetailed']);
            Route::put('maintenance', [SuperAdminCommercialController::class, 'updateMaintenance']);
            Route::get('announcements', [SuperAdminCommercialController::class, 'announcements']);
            Route::post('announcements', [SuperAdminCommercialController::class, 'storeAnnouncement']);
            Route::patch('announcements/{id}/toggle', [SuperAdminCommercialController::class, 'toggleAnnouncement']);
            Route::get('users', [SuperAdminCommercialController::class, 'adminUsers']);
            Route::post('users', [SuperAdminCommercialController::class, 'storeAdminUser']);
            Route::put('users/{id}', [SuperAdminCommercialController::class, 'updateAdminUser']);
            Route::get('support', [SuperAdminController::class, 'supportTickets']);
            Route::post('support/{id}/reply', [SuperAdminController::class, 'replySupportTicket']);
        });

        // ---------------------------------------------------------
        // Restaurant Operations (Tenant-Scoped + Role-Based)
        // ---------------------------------------------------------

        // Shared operational pulse & dashboard (Owner, Manager, Cashier)
        Route::middleware('tenant:owner,manager,cashier,waiter,kitchen')->group(function () {
            Route::get('pulse', [DashboardController::class, 'pulse']);
            Route::get('notifications', [NotificationController::class, 'index']);
            Route::patch('notifications/{id}/read', [NotificationController::class, 'markRead']);
            Route::post('notifications/mark-all-read', [NotificationController::class, 'markAllRead']);
        });

        Route::middleware('tenant:owner,manager,cashier')->group(function () {
            Route::get('dashboard', [DashboardController::class, 'index']);
            Route::get('orders', [OrderController::class, 'index']);
            Route::get('orders/{id}', [OrderController::class, 'show']);
            Route::post('orders/manual', [CashierController::class, 'createManualOrder']);
            Route::patch('orders/{id}/status', [OrderController::class, 'updateStatus']);
            Route::post('orders/{id}/payments', [OrderController::class, 'recordPayment']);
            Route::get('orders/{id}/receipt.pdf', [ReceiptController::class, 'orderReceipt']);
            Route::get('cashier/sessions', [OrderController::class, 'cashierSessions']);
            Route::post('cashier/sessions/{sessionId}/pay', [CashierController::class, 'paySession']);
            Route::get('cashier/sessions/{sessionId}/receipt.pdf', [ReceiptController::class, 'sessionReceipt']);
            Route::get('cashier/shifts/current', [CashierController::class, 'currentShift'])->middleware('plan.feature:shifts');
            Route::post('cashier/shifts/open', [CashierController::class, 'openShift'])->middleware('plan.feature:shifts');
            Route::post('cashier/shifts/close', [CashierController::class, 'closeShift'])->middleware('plan.feature:shifts');
            Route::get('tables', [TableController::class, 'index']);
            Route::post('tables/{id}/open-session', [TableController::class, 'openSession']);
            Route::post('tables/{id}/transfer', [TableController::class, 'transferTable']);
            Route::patch('tables/{id}/status', [TableController::class, 'updateStatus']);
            Route::post('tables/{id}/close-session', [TableController::class, 'closeSession']);
        });

        // Kitchen Display System (Owner, Manager, Kitchen)
        Route::middleware('tenant:owner,manager,kitchen')->group(function () {
            Route::get('kitchen/tickets', [KitchenController::class, 'tickets']);
            Route::patch('kitchen/tickets/{id}/status', [KitchenController::class, 'updateStatus']);
            Route::patch('kitchen/items/{itemId}/status', [KitchenController::class, 'updateItemStatus']);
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
            Route::post('menu/items/{id}/image', [MenuController::class, 'uploadItemImage']);
            Route::patch('menu/items/{id}/availability', [MenuController::class, 'toggleAvailability']);
            Route::post('menu/items/bulk-availability', [MenuController::class, 'bulkAvailability']);
            Route::post('menu/addon-groups', [MenuController::class, 'storeAddonGroup']);
            Route::delete('menu/addon-groups/{id}', [MenuController::class, 'deleteAddonGroup']);
            Route::get('menu/export', [MenuController::class, 'exportCsv']);

            Route::post('cashier/payments/{paymentId}/reverse', [CashierController::class, 'reversePayment']);

            // Inventory, Recipes & Suppliers (Professional & Business)
            Route::middleware('plan.feature:inventory')->group(function () {
                Route::get('inventory', [InventoryController::class, 'index']);
                Route::post('inventory/ingredients', [InventoryController::class, 'storeIngredient']);
                Route::post('inventory/ingredients/{id}/adjust', [InventoryController::class, 'adjustStock']);
                Route::post('inventory/recipes', [InventoryController::class, 'saveRecipe']);
                Route::delete('inventory/recipes/{id}', [InventoryController::class, 'deleteRecipe']);
                Route::post('inventory/suppliers', [InventoryController::class, 'storeSupplier']);
                Route::post('inventory/purchases', [InventoryController::class, 'recordPurchase']);
            });

            // Offers & Discounts (Professional & Business)
            Route::middleware('plan.feature:offers')->group(function () {
                Route::get('offers', [OfferController::class, 'index']);
                Route::post('offers', [OfferController::class, 'store']);
                Route::patch('offers/{id}/toggle', [OfferController::class, 'toggle']);
                Route::delete('offers/{id}', [OfferController::class, 'destroy']);
                Route::post('offers/validate', [OfferController::class, 'validateCode']);
            });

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
            Route::get('privacy-requests', [LegalController::class, 'tenantPrivacyRequests']);
            Route::post('privacy-requests', [LegalController::class, 'submitTenantPrivacyRequest']);
            Route::get('announcements', [SuperAdminCommercialController::class, 'tenantAnnouncements']);
            Route::post('announcements/{id}/read', [SuperAdminCommercialController::class, 'markAnnouncementRead']);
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
            Route::put('settings/staff/{id}', [RestaurantSettingsController::class, 'updateStaff']);
            Route::delete('settings/staff/{id}', [RestaurantSettingsController::class, 'removeStaff']);

            Route::get('subscription', [SubscriptionController::class, 'index']);
            Route::post('subscription/checkout-init', [SubscriptionController::class, 'initiateCheckout']);
            Route::post('subscription/checkout-order', [SubscriptionController::class, 'createCheckoutOrder']);
            Route::post('subscription/orders/{id}/submit-proof', [SubscriptionController::class, 'submitPaymentEvidence']);
            Route::post('subscription/coupon-preview', [SubscriptionController::class, 'previewCoupon']);
            Route::post('subscription/renew', [SubscriptionController::class, 'requestRenewal']);
            Route::get('subscription/invoices/{invoiceId}/pdf', [SubscriptionController::class, 'downloadInvoicePdf']);
        });

    });

});

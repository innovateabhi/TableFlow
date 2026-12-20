# API Documentation (`API_DOCUMENTATION.md`)

**Base URL:** `/api/v1` (Defined in `backend/routes/api.php`)  
**Authentication:** Laravel Sanctum Bearer Token (`Authorization: Bearer <token>`) + Tenant Header (`X-Restaurant-ID: <id>`).

---

## 1. Public & Authentication Endpoints

| Method | Endpoint | Auth / Middleware | Controller Method | Notes |
|---|---|---|---|---|
| `POST` | `/auth/register` | Public | `AuthController@register` | Creates user + restaurant + 30-day trial + 2 tables. No rate limit. |
| `POST` | `/auth/login` | Public | `AuthController@login` | Returns Bearer token; blocks expired trials (HTTP 403 `subscription_pending`). No rate limit. |
| `GET` | `/auth/me` | `auth:sanctum` | `AuthController@me` | Returns user, role, `active_restaurant`, `restaurants`. |
| `POST` | `/auth/logout` | `auth:sanctum` | `AuthController@logout` | Revokes current access token. |
| `GET` | `/public/q/{token}` | Public | `PublicQrController@resolveToken` | Resolves QR token, opens/reuses `TableSession`, returns menu. |
| `GET` | `/public/r/{slug}/menu` | Public | `PublicQrController@getMenuBySlug` | Public menu preview by slug. |
| `POST` | `/public/orders` | Public | `PublicQrController@placeOrder` | Idempotent order creation + auto KOT creation. |
| `GET` | `/public/orders/{orderNumber}` | Public | `PublicQrController@trackOrder` | Order status + history. |
| `GET` | `/public/sessions/{sessionCode}/orders` | Public | `PublicQrController@getSessionOrders` | All orders for a dining session. |
| `POST` | `/public/waiter-requests` | Public | `PublicQrController@submitWaiterRequest` | 30s anti-spam check per table & request type. |
| `POST` | `/public/subscription/submit-trial-payment` | Public | `SubscriptionController@submitTrialPayment` | **Security Risk:** Unauthenticated endpoint accepting `restaurant_id`. |

---

## 2. Restaurant Tenant Endpoints (`auth:sanctum` + `tenant`)

> **CRITICAL FINDING:** None of these routes currently specify role restrictions (e.g., `tenant:owner,manager`). Any authenticated staff member (`waiter`, `kitchen`, `cashier`) can currently call any endpoint below.

| Module | Method | Endpoint | Controller Method |
|---|---|---|---|
| **Dashboard** | `GET` | `/dashboard` | `DashboardController@index` |
| **Orders** | `GET` | `/orders` | `OrderController@index` |
| | `GET` | `/orders/{id}` | `OrderController@show` |
| | `PATCH` | `/orders/{id}/status` | `OrderController@updateStatus` |
| | `POST` | `/orders/{id}/payments` | `OrderController@recordPayment` |
| **Kitchen** | `GET` | `/kitchen/tickets` | `KitchenController@tickets` |
| | `PATCH` | `/kitchen/tickets/{id}/status` | `KitchenController@updateStatus` |
| **Waiter** | `GET` | `/waiter/dashboard` | `WaiterController@index` |
| | `PATCH` | `/waiter/requests/{id}/acknowledge` | `WaiterController@acknowledgeRequest` |
| | `PATCH` | `/waiter/requests/{id}/resolve` | `WaiterController@resolveRequest` |
| | `PATCH` | `/waiter/orders/{id}/serve` | `WaiterController@markOrderServed` |
| **Menu** | `GET` | `/menu` | `MenuController@index` |
| | `POST/PUT/DELETE` | `/menu/categories[/{id}]` | `MenuController@storeCategory/updateCategory/deleteCategory` |
| | `POST/PUT/DELETE` | `/menu/items[/{id}]` | `MenuController@storeItem/updateItem/deleteItem` |
| | `PATCH` | `/menu/items/{id}/availability` | `MenuController@toggleAvailability` |
| **Tables** | `GET` | `/tables` | `TableController@index` |
| | `POST/PUT/DELETE` | `/tables/areas[/{id}]` | `TableController@storeArea/updateArea/deleteArea` |
| | `POST/PUT/DELETE` | `/tables[/{id}]` | `TableController@storeTable/updateTable/deleteTable` |
| | `PATCH` | `/tables/{id}/status` | `TableController@updateStatus` |
| | `POST` | `/tables/{id}/regenerate-qr` | `TableController@regenerateQr` |
| | `POST` | `/tables/{id}/close-session` | `TableController@closeSession` |
| **Reports** | `GET` | `/reports` | `ReportController@index` |
| | `GET` | `/reports/export/orders` | `ReportController@exportOrdersCsv` |
| **Subscription** | `GET` | `/subscription` | `SubscriptionController@index` |
| | `POST` | `/subscription/renew` | `SubscriptionController@requestRenewal` |
| **Settings** | `GET` | `/settings` | `RestaurantSettingsController@index` |
| | `PUT` | `/settings/profile` | `RestaurantSettingsController@updateProfile` |
| | `POST` | `/settings/logo` | `RestaurantSettingsController@uploadLogo` |
| | `POST` | `/settings/staff` | `RestaurantSettingsController@inviteStaff` |
| | `DELETE` | `/settings/staff/{id}` | `RestaurantSettingsController@removeStaff` |
| **Support** | `GET/POST` | `/support` | `SupportController@index/store` |
| | `POST` | `/support/{id}/reply` | `SupportController@reply` |

---

## 3. Super Admin Endpoints (`auth:sanctum` + `platform.admin`)

| Method | Endpoint | Controller Method |
|---|---|---|
| `GET` | `/admin/dashboard` | `SuperAdminController@index` |
| `GET` | `/admin/restaurants` | `SuperAdminController@restaurants` |
| `POST` | `/admin/restaurants/{id}/trial` | `SuperAdminController@extendTrial` |
| `POST` | `/admin/restaurants/{id}/status` | `SuperAdminController@toggleStatus` |
| `POST` | `/admin/payments/{id}/verify` | `SuperAdminController@verifyPayment` |
| `GET` | `/admin/support` | `SuperAdminController@supportTickets` |
| `POST` | `/admin/support/{id}/reply` | `SuperAdminController@replySupportTicket` |

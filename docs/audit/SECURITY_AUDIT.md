# Security Audit (`SECURITY_AUDIT.md`)

**Methodology:** Non-destructive static source code and configuration audit across Laravel backend (`backend/`) and React frontend (`frontend/`). No credentials, tokens, or PII are disclosed.

---

## 1. Critical Findings

| ID | Vulnerability | Location | Impact & Remediation |
|---|---|---|---|
| **SEC-01** | **Missing Role-Based Authorization on Tenant APIs** | `backend/routes/api.php:66-138` | `Route::middleware('tenant')` does not pass role parameters (`tenant:owner,manager`), and `AuthServiceProvider.php` has no policies. A `kitchen` or `waiter` user can currently invite/remove staff, export all financial CSVs, delete menu items, or submit subscription renewals. **Fix:** Enforce `tenant:owner,manager` etc. per route group and implement Laravel Policies. |
| **SEC-02** | **Cross-Tenant IDOR in Menu & Table Creation** | `MenuController.php:111,123,174`; `TableController.php:113,157` | Validation rules use global `exists:menu_categories,id`, `exists:menu_addon_groups,id`, and `exists:restaurant_areas,id` without scoping to `$restaurant->id`. An authenticated user in Restaurant A can attach Restaurant B's category, addon group, or dining area ID to their items/tables. **Fix:** Use `Rule::exists(...)->where('restaurant_id', $restaurant->id)`. |
| **SEC-03** | **Stored XSS Risk via SVG Logo Upload & Unvalidated URL** | `RestaurantSettingsController.php:84,109` | `uploadLogo` allows `svg` in `mimes:jpeg,png,jpg,webp,svg,gif` and stores it directly in `public/uploads/logos/`, allowing arbitrary JavaScript execution on the API domain. The fallback `logo_url` only validates `required\|string`, permitting `javascript:` URIs. **Fix:** Remove `svg` from allowed mimes, store on `storage/app/public` with strict `Content-Security-Policy` headers, and validate URLs with `url:http,https`. |
| **SEC-04** | **Unauthenticated Subscription Payment Spam** | `routes/api.php:43`, `SubscriptionController.php:95-139` | `POST /public/subscription/submit-trial-payment` requires no authentication and accepts any `restaurant_id`. Anyone can flood `subscription_payments` for any restaurant. **Fix:** Issue a short-lived signed/scoped activation token during expired-trial login instead of accepting raw `restaurant_id`. |

---

## 2. High Findings

| ID | Vulnerability | Location | Impact & Remediation |
|---|---|---|---|
| **SEC-05** | **Tokens Stored in `localStorage` (XSS Exposure)** | `frontend/src/services/api.ts:13`, `authStore.ts:31` | Sanctum Bearer tokens are stored in `localStorage`, making them readable by any XSS payload. `EnsureFrontendRequestsAreStateful` is commented out in `backend/app/Http/Kernel.php:41`. **Fix:** Enable Sanctum stateful SPA cookie authentication (`HttpOnly`, `Secure`, `SameSite=Lax`) with CSRF protection. |
| **SEC-06** | **Subscription/Trial Expiry Bypass via Existing Token** | `EnsureTenantAccess.php`, `AuthController.php:191-228` | Trial expiry is only checked during `POST /auth/login`. A user with an existing token in `localStorage` can continue using all `/api/v1/*` tenant endpoints indefinitely after expiry or suspension. **Fix:** Enforce active subscription/trial status in `EnsureTenantAccess` (allowing read-only `/subscription` & `/reports/export` for expired accounts). |
| **SEC-07** | **Public Order `table_id` Mismatch (Remote Table Spoofing)** | `PublicQrController.php:141,381` | `placeOrder` and `submitWaiterRequest` validate `table_id` via global `exists:restaurant_tables,id` without verifying `$request->table_id == $session->table_id`. An attacker with a valid `session_code` for Table 1 can place orders/waiter calls onto Table 5 (even in another restaurant for waiter requests if not checked!). **Fix:** Derive `table_id` and `restaurant_id` exclusively from the validated `TableSession` on the backend. |
| **SEC-08** | **Missing Rate Limiting on Auth & Public QR Writes** | `routes/api.php:27-44` | `auth/login`, `auth/register`, and `public/orders` rely only on the global 60/min `api` throttle. **Fix:** Apply strict per-IP/email rate limiters (`throttle:5,1` on login/register, `throttle:10,1` on public order placement). |

---

## 3. Medium & Low Findings

| ID | Severity | Vulnerability | Location | Remediation |
|---|---|---|---|---|
| **SEC-09** | **Medium** | **Unrestricted Order State Transitions** | `OrderController.php:70-114` | `updateStatus` permits any transition (e.g., `cancelled` → `served`). Enforce an explicit transition map. |
| **SEC-10** | **Medium** | **Unverified Email on Registration & No Password Reset** | `AuthController.php:40` | `email_verified_at` is set to `now()` immediately; no email verification or forgot-password flow exists. |
| **SEC-11** | **Medium** | **Order Overpayment Allowed** | `OrderController.php:126-164` | `recordPayment` does not cap payment at remaining balance. |
| **SEC-12** | **Medium** | **Single-Restaurant Trial Check on Login** | `AuthController.php:188-205` | Only checks `$memberships->first()`; if a user belongs to 2 restaurants and the first is expired, login fails for all. |
| **SEC-13** | **Low** | **Price Calculation & Trust Review** | `PublicQrController.php:178-235`, `SubscriptionController.php:62` | **Good:** Order prices, taxes, and subscription prices are recalculated on the backend from DB records, not trusted from frontend. However, `PublicQrController` does not yet enforce `MenuAddonGroup.is_required` / `min_selections` / `max_selections`. |
| **SEC-14** | **Low** | **Hardcoded Demo Passwords in Frontend & Seeder** | `LoginPage.tsx:24-25`, `DatabaseSeeder.php` | Pre-filled demo credentials in `LoginPage.tsx` must be gated behind `import.meta.env.DEV` before production build. |

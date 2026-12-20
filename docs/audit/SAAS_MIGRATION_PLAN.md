# Multi-Tenant SaaS Migration Plan (`SAAS_MIGRATION_PLAN.md`)

---

## 1. Current Tenancy Assessment

**Verdict:** The database schema and middleware are **designed as a shared-database, shared-schema multi-tenant architecture**, using `restaurant_id` foreign keys and `restaurant_users` memberships. However, **tenant isolation is incomplete at the application and authorization layers**, making it unsafe for untrusted commercial tenants today.

### What Currently Exists
- `restaurants` table with unique `slug` and `owner_id`.
- `restaurant_users` pivot table allowing one user to belong to multiple restaurants with roles (`owner`, `manager`, `cashier`, `waiter`, `kitchen`).
- `EnsureTenantAccess` middleware (`backend/app/Http/Middleware/EnsureTenantAccess.php`) verifying `RestaurantUser` membership for `X-Restaurant-ID` or defaulting to the first active membership.
- Frontend `X-Restaurant-ID` header injection in `api.ts`.

### What Is Missing or Broken for True Multi-Tenancy
1. **No Global Tenant Scope / Trait:** Every controller manually remembers to write `->where('restaurant_id', $restaurant->id)`. A single missed `where` clause (or validation rule like `exists:menu_categories,id` in `MenuController.php:111`) causes cross-tenant data leakage/corruption.
2. **No Multi-Restaurant Switcher UI:** Although `authStore.ts` stores `restaurants[]` and `activeRestaurant`, `Header.tsx` does not provide a working restaurant/outlet switcher dropdown that updates `X-Restaurant-ID` and invalidates TanStack Query caches.
3. **No Outlet Hierarchy (`Business` Plan):** Currently 1 `Restaurant` = 1 physical location. Supporting multiple outlets under one brand requires an `outlets` or `parent_restaurant_id` organization model.
4. **No Tenant-Scoped File Storage:** Logos are saved in `public/uploads/logos/logo_{id}_{time}.ext`—not isolated in `storage/app/public/tenants/{restaurant_id}/`.
5. **No Subscription Entitlement Enforcement:** `EnsureTenantAccess` does not check whether the tenant's trial/subscription is active or which plan tier (`Starter`, `Professional`, `Business`) features are unlocked.

---

## 2. Safe Migration Strategy to Production Multi-Tenancy

```mermaid
flowchart LR
    A[Request + Sanctum Auth] --> B[EnsureTenantAccess Middleware]
    B --> C{Active Membership?}
    C -- No --> D[403 Forbidden]
    C -- Yes --> E{Subscription Active or Trial Valid?}
    E -- Expired/Suspended --> F[402/403 Lockout except /subscription]
    E -- Valid --> G[Bind Tenant Context & Plan Entitlements]
    G --> H[Role/Policy Check + Scoped Queries]
```

### Phase 1: Hardening Isolation (Zero Schema Breaking Changes)
1. **Create `BelongsToRestaurant` Eloquent Trait + Global Scope:** Automatically filter all tenant-owned models (`MenuCategory`, `MenuItem`, `RestaurantTable`, `Order`, `KitchenTicket`, `WaiterRequest`, `RestaurantPayment`, etc.) by the bound tenant ID in the service container.
2. **Scoped Validation Rules:** Replace all raw `exists:table,id` rules with `Rule::exists('table', 'id')->where('restaurant_id', $restaurant->id)`.
3. **Enforce Roles & Policies:** Add route middleware `tenant:owner,manager` etc. and register Laravel Policies in `AuthServiceProvider.php`.
4. **Enforce Subscription State in Middleware:** Block operational writes/QR ordering when `status` is `expired` or `suspended`.

### Phase 2: Business Model & 3-Tier Plan Alignment
1. Update `plans` seeder/records to **Starter** (₹6,499 / ₹4,999), **Professional** (₹9,999 / ₹7,999), and **Business** (₹14,999 / ₹11,999), plus **14-day free trial** on registration.
2. Add `plan_limits` JSON (e.g., `max_tables`, `max_staff`, `max_outlets`, `kds_enabled`, `pos_enabled`, `analytics_level`) and an `EnsurePlanFeature` middleware.
3. Add `parent_restaurant_id` (nullable) or `organizations` table to support multi-outlet restaurants on the Business plan without breaking existing single-outlet `restaurant_id` foreign keys.

### Phase 3: Cross-Tenant Automated Test Suite
Add mandatory PHPUnit tests verifying that User A (Restaurant 1) receives `403` or `404` when attempting to read, update, delete, or attach IDs belonging to Restaurant 2 across every controller.

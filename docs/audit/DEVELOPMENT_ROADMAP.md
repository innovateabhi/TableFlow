# Development Roadmap (`DEVELOPMENT_ROADMAP.md`)

Prioritised sequence for evolving `tableflow-qr-srxt` into the complete commercial **TableFlow** SaaS platform without breaking existing working functionality.

---

## Phase 1 — Security, Multi-Tenancy & Data Integrity (Priority: Critical)
1. **Enforce Role-Based Access Control:** Add role middleware (`tenant:owner,manager`, etc.) in `routes/api.php` and implement Laravel Policies for Orders, Menu, Tables, Staff, Settings, Reports, and Subscriptions.
2. **Fix Cross-Tenant IDORs & Validation:** Scope `category_id`, `addon_group_ids`, `area_id`, and `table_id` validation to `$restaurant->id` / `$session->table_id`; add `BelongsToRestaurant` global scope trait.
3. **Auth & Session Hardening:** Switch Sanctum from `localStorage` Bearer tokens to HTTP-only SPA cookies; add rate limiting on `/auth/login`, `/auth/register`, and `/public/orders`; remove `.svg` from logo upload mimes.
4. **Enforce Active Subscription in Middleware:** Check trial/subscription expiry in `EnsureTenantAccess` and `PublicQrController`.
5. **Fix Data Bugs:** Add `softDeletes()` to menu/table models; fix `KitchenController` `OrderStatusHistory` `previous_status` bug; enforce valid order state transitions; lock `TableSession` creation inside a transaction.

## Phase 2 — Commercial Subscription & 14-Day Trial Engine (Priority: High)
1. **Align Plans & Pricing:** Update `plans` schema/seeders to **Starter** (₹6,499 / ₹4,999 + GST), **Professional** (₹9,999 / ₹7,999 + GST), and **Business** (₹14,999 / ₹11,999 + GST), and change default trial from 30 days to **14 days**.
2. **Dynamic Pricing UI:** Remove hardcoded ₹5,499 in `SubscriptionPage.tsx` and `LoginPage.tsx`; drive all pricing/breakups from backend `plans` API.
3. **Server-Side Feature Entitlements:** Enforce plan limits (tables, staff, outlets, POS/KDS access) via backend middleware.
4. **Discount Coupons, Upgrades & Renewal Automation:** Add `coupons` table, upgrade/downgrade proration, grace-period handling, and Laravel Scheduler cron jobs for automated trial/renewal reminder emails.
5. **Payment Gateway Integration:** Integrate Razorpay / Cashfree for automated SaaS subscription activation while keeping manual UPI verification as a fallback.

## Phase 3 — Cashier / POS & Operational Completeness (Priority: High)
1. **Session-Level Cashier POS Screen (`/app/cashier`):** Combine multiple orders in a `TableSession` into one consolidated bill; prevent closing sessions with unpaid orders unless authorized.
2. **Discounts, Split Bills & Reversals:** Support flat/percentage bill discounts, split-by-item or split-by-amount, and permissioned payment reversals.
3. **PDF Receipts & Invoices:** Install `barryvdh/laravel-dompdf` for thermal/A4 customer bills and downloadable Softrenix GST invoices.
4. **KDS & Waiter Enhancements:** Add WebAudio/chime alert on new KDS tickets, KOT print view, item-level status (`kitchen_ticket_items`), and waiter table assignments.
5. **Wire Onboarding & Email Flows:** Connect `OnboardingWizardPage.tsx` to backend APIs; implement real email verification and forgot/reset password flows.

## Phase 4 — Performance, UI/UX Polish & Launch Readiness (Priority: Medium)
1. **Shared Hosting Optimization:** Add public menu caching (`Cache::remember`), lightweight polling pulse endpoint, SQL aggregate optimization in `DashboardController`, and `SuperAdminController` `withCount()`.
2. **Frontend Modernization:** Migrate pages to `@tanstack/react-query`, replace `window.alert()` with accessible Toast notifications, use `react-hook-form` + `zod`, add route-level `React.lazy()` code splitting, and fix all `oxlint` warnings.
3. **Testing & Verification:** Add cross-tenant isolation tests, subscription entitlement tests, Playwright E2E suite, and load testing before MilesWeb / VPS production deployment.

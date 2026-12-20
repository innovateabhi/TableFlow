# Feature Gap Analysis (`FEATURE_GAP_ANALYSIS.md`)

Legend:
- **Implemented:** Complete backend + frontend + persistence, verified in source.
- **Partial:** Core exists, but missing key sub-features, validation, or backend persistence.
- **Broken / Misaligned:** Contains logic bugs, security flaws, or conflicts with target business rules.
- **Missing:** Not present in codebase.

---

## 1. Customer-Facing QR Ordering System

| Feature | Status | Source Files | Quality & Necessary Improvements |
|---|---|---|---|
| **QR code scanning & Table ID** | Implemented | `PublicQrController.php:27-105`, `CustomerQrPage.tsx:37-65` | Good. Validates `is_active` token and restaurant `status`. Needs active subscription expiry check on every scan. |
| **Digital food menu & Categories** | Implemented | `PublicQrController.php:66-76`, `CustomerQrPage.tsx:188-260` | Good. Category sticky nav and item cards work cleanly. |
| **Food photographs** | Implemented | `MenuItem.image_url`, `CustomerQrPage.tsx` | Works via external URLs; no local dish-image upload endpoint yet (`MenuPage.tsx` only accepts URL strings). |
| **Search & Dietary filtering** | Implemented | `CustomerQrPage.tsx:91-106`, `165-185` | Client-side filtering for search, Veg, Non-Veg (note: `egg` filter pill is omitted in UI). |
| **Food customisation & add-ons** | Implemented | `DishDetailModal.tsx`, `PublicQrController.php:185-232` | Backend recalculates variant/addon prices. Needs `min_selections` / `max_selections` / `is_required` enforcement on backend. |
| **Cart management** | Implemented | `cartStore.ts`, `CartDrawer.tsx` | Good. Supports quantity, variant+addon deduplication, and notes. |
| **Order placement & Idempotency** | Implemented | `PublicQrController.php:139-330`, `CartDrawer.tsx` | Transaction-safe with `idempotency_key`. **Bug:** Does not validate `table_id` matches `$session->table_id` (`PublicQrController.php:145`). |
| **Order tracking & Multi-order session** | Implemented | `CustomerOrderTrackingPage.tsx`, `PublicQrController.php:340-375` | Supports multiple orders under one `session_code`. Uses 10s polling. |
| **Call waiter & Request bill** | Implemented | `WaiterCallModal.tsx`, `PublicQrController.php:378-419` | 30-second duplicate rate limit implemented. **Bug:** `table_id` not checked against `$session->table_id`. |
| **Customer payment options** | Partial | `OrderController.php:119-165` | Only staff-recorded payments exist; customers cannot view itemized bill summary or initiate online UPI/gateway payment from QR app. |
| **Mobile responsiveness** | Implemented | `CustomerQrPage.tsx`, `CartDrawer.tsx` | Mobile-first `max-w-md` layout with sticky bottom cart bar. |

---

## 2. Restaurant Administration

| Feature | Status | Source Files | Quality & Necessary Improvements |
|---|---|---|---|
| **Dashboard** | Implemented | `DashboardController.php`, `DashboardPage.tsx` | Live KPIs, Recharts hourly trend, popular items, recent orders. Uses 15s polling. |
| **Profile & Branding (Logo upload)** | Implemented | `RestaurantSettingsController.php:48-115`, `SettingsPage.tsx` | Supports logo upload & dynamic favicon/title (`branding.ts`). **Security:** Allows `.svg` upload (XSS risk). |
| **Menu & Category management** | Partial | `MenuController.php`, `MenuPage.tsx` | Basic CRUD + availability toggle work. **Missing:** Variant/addon-group CRUD endpoints/UI, dish image file upload, CSV import/export, bulk actions. **Security:** Missing tenant check on `category_id` and `addon_group_ids`. |
| **Table & QR management** | Implemented | `TableController.php`, `TablesPage.tsx` | Rich UI (Grid/List/Floor Plan, PNG/SVG download, print card, copy link, QR regeneration, close session). **Security:** `area_id` not tenant-validated. |
| **Order management** | Partial | `OrderController.php`, `OrdersPage.tsx` | Listing, search, status filter, payment recording work. **Missing:** State transition validation (`cancelled` → `served` currently possible), staff-assisted order creation. |
| **Staff management** | Partial | `RestaurantSettingsController.php:120-196`, `SettingsPage.tsx` | Can invite/remove staff. **Critical Gap:** Roles (`manager`, `cashier`, `waiter`, `kitchen`) are NOT enforced in `routes/api.php` or Policies; no invitation email/acceptance flow. |
| **Reports & Analytics** | Partial | `ReportController.php`, `ReportsPage.tsx` | Date filters, daily trend, top dishes, payment breakdown, CSV export. **Missing:** Category performance, prep time SLA, cancellation rate, table utilization. |
| **Inventory management** | Missing | — | No tables, models, or UI for stock/ingredients. |
| **Discounts & Offers** | Missing | — | No promo codes, item discounts, or bill-level discounts. |
| **Settings** | Partial | `RestaurantSettingsController.php`, `SettingsPage.tsx` | Profile, taxes, service charge, order acceptance toggle work. **Missing:** Opening hours editor UI, notification preferences, password change UI. |
| **Onboarding Wizard** | Broken / Static | `OnboardingWizardPage.tsx` | UI renders 5 steps, but `handleNext()` never calls any backend API; data entered is discarded on navigation. |

---

## 3. Kitchen Portal (KDS)

| Feature | Status | Source Files | Quality & Necessary Improvements |
|---|---|---|---|
| **Incoming orders & Prep queue** | Implemented | `KitchenController.php`, `KitchenPage.tsx` | 3-column Kanban (`New`, `Preparing`, `Ready`) with 8s polling. |
| **Notification alerts** | Partial | `KitchenPage.tsx:9` | `soundEnabled` toggle state exists in UI, **but no audio playback (`Audio` / WebAudio) is triggered** when new tickets arrive. |
| **Preparation timers** | Implemented | `KitchenController.php:34-36` | Server calculates `elapsed_minutes`. |
| **Preparing & Ready statuses** | Broken (History) | `KitchenController.php:100-118` | Ticket & order status update works, **but `OrderStatusHistory` logs identical `previous_status` and `new_status`** because history is created after `$order->update()`. |
| **Individual item status** | Missing | — | `kitchen_ticket_items` table does not exist; tickets only move as a whole. |
| **Print KOT / Fullscreen** | Missing | — | No print KOT template or fullscreen toggle in `KitchenPage.tsx`. |

---

## 4. Waiter Portal

| Feature | Status | Source Files | Quality & Necessary Improvements |
|---|---|---|---|
| **Active orders & Ready-to-serve** | Implemented | `WaiterController.php:15-39`, `WaiterPage.tsx` | Shows ready orders and active requests with 8s polling. |
| **Customer service requests** | Implemented | `WaiterController.php:44-76` | Acknowledge and resolve actions work. |
| **Mark order as served** | Implemented | `WaiterController.php:81-108` | Moves order to `served`. |
| **Assigned tables & Table availability** | Missing | `WaiterController.php` | Waiters see all restaurant requests/orders; no waiter-to-table assignment or table status grid in `WaiterPage.tsx`. |

---

## 5. Cashier and POS

| Feature | Status | Source Files | Quality & Necessary Improvements |
|---|---|---|---|
| **Basic order payment recording** | Implemented | `OrderController.php:119-165`, `OrdersPage.tsx` | Records `cash`, `upi`, `card`, `other` against a single order. |
| **Multiple orders under one table session** | Partial | `TableController.php:254-275` | `TableSession` aggregates `total_amount`, **but there is no session-level checkout/billing endpoint**; `closeSession` closes even if orders are unpaid! |
| **Discounts & Configurable taxes** | Partial | `restaurants.tax_percentage` | Restaurant-level GST & service charge work; **discounts are missing**. |
| **Split bills** | Missing | — | No split-by-item or split-by-amount workflow. |
| **PDF invoices & Receipt printing** | Missing | — | No PDF library or thermal/A4 customer receipt generator. |
| **Daily sales & Shift management** | Missing | — | No cashier shift open/close, cash drawer reconciliation, or payment reversal endpoint. |

---

## 6. SaaS Super Admin & Subscription Engine

| Feature | Status | Source Files | Quality & Necessary Improvements |
|---|---|---|---|
| **Restaurant tenant management** | Implemented | `SuperAdminController.php`, `SuperAdminRestaurants.tsx` | Search, filter, trial extension, activate/suspend work. |
| **Subscription & Plan management** | Broken / Misaligned | `DatabaseSeeder.php:37-85`, `SubscriptionPage.php` | Seeded plans (`tableflow_qr` ₹5,499/₹3,999, `tableflow_pos`, `tableflow_qr_pos`) & 30-day trial **do not match** the required 3-tier plans (Starter/Professional/Business) & 14-day trial. `SubscriptionPage.tsx:40-44` hardcodes ₹5,499 in the payment modal! |
| **Trial expiry enforcement** | Partial | `AuthController.php:191-228` | Blocks *new logins* after trial expiry, **but `EnsureTenantAccess` does not block already-issued Bearer tokens**! |
| **Server-side feature entitlements** | Missing | — | `plans.features` is a display-only JSON array; no backend middleware checks plan limits. |
| **Automated renewal reminders & Coupons** | Missing | `app/Console/Kernel.php` | No scheduled cron jobs, email notifications, or discount coupons. |
| **Payment gateway integration** | Missing | `SubscriptionController.php` | Manual UPI UTR submission only. Public `submitTrialPayment` lacks auth/verification. |
| **Support & Audit logs** | Partial | `SupportController.php`, `SuperAdminController.php` | Support tickets work; `AuditLog` model exists **but has no Super Admin viewer UI or API endpoint**. |
| **System monitoring** | Missing | — | No health-check endpoint or queue/error monitoring UI. |

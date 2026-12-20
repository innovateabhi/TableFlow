# Database Architecture & Audit (`DATABASE_ARCHITECTURE.md`)

**Engine:** MySQL 8 (InnoDB, UTF8MB4)  
**Migrations:** 13 files in `backend/database/migrations/` (4 Laravel core + 9 TableFlow domain migrations).

---

## 1. Entity-Relationship Diagram (Existing Schema)

```mermaid
erDiagram
    users ||--o{ restaurants : "owns (owner_id)"
    users ||--o{ restaurant_users : "belongs to"
    restaurants ||--o{ restaurant_users : "has staff"
    restaurants ||--o{ subscriptions : "has"
    plans ||--o{ subscriptions : "defines"
    subscriptions ||--o{ subscription_payments : "tracks"
    subscriptions ||--o{ subscription_invoices : "generates"

    restaurants ||--o{ restaurant_areas : "has"
    restaurant_areas ||--o{ restaurant_tables : "contains"
    restaurants ||--o{ restaurant_tables : "owns"
    restaurant_tables ||--o{ table_qr_tokens : "identifies"
    restaurant_tables ||--o{ table_sessions : "opens"

    restaurants ||--o{ menu_categories : "organizes"
    menu_categories ||--o{ menu_items : "contains"
    menu_items ||--o{ menu_variants : "has"
    menu_items }o--o{ menu_addon_groups : "links (pivot)"
    menu_addon_groups ||--o{ menu_addons : "contains"

    table_sessions ||--o{ orders : "groups"
    restaurant_tables ||--o{ orders : "receives"
    orders ||--o{ order_items : "contains"
    order_items ||--o{ order_item_addons : "includes"
    orders ||--o{ order_status_history : "logs"
    orders ||--o| kitchen_tickets : "spawns"
    table_sessions ||--o{ waiter_requests : "triggers"
    table_sessions ||--o{ restaurant_payments : "settles"
    orders ||--o{ restaurant_payments : "pays"

    restaurants ||--o{ onboarding_tasks : "tracks"
    restaurants ||--o{ support_tickets : "raises"
    support_tickets ||--o{ support_ticket_messages : "contains"
    restaurants ||--o{ audit_logs : "audits"
```

---

## 2. Existing Tables & Schema Inventory

### 2.1 Core & Tenancy
- **`users`**: `id`, `name`, `email` (unique), `phone`, `email_verified_at`, `password`, `is_platform_admin` (bool), `is_active` (bool), `remember_token`, timestamps.
- **`restaurants`**: `id`, `name`, `slug` (unique), `owner_id` (FK `users`), `email`, `phone`, `address`, `city`, `state`, `pincode`, `logo_url` (`longText`), `cover_url` (`longText`), `brand_color`, `currency` (`INR`), `timezone` (`Asia/Kolkata`), `opening_hours` (`json`), `tax_percentage` (`5.00`), `service_charge_percentage` (`0.00`), `is_order_acceptance_active`, `status` (`trial|active|suspended|expired`), `trial_ends_at`, timestamps.
- **`restaurant_users`**: `id`, `restaurant_id` (FK), `user_id` (FK), `role` (`owner|manager|cashier|waiter|kitchen`), `permissions` (`json`), `status` (`active|invited|suspended`). Unique `(restaurant_id, user_id)`.

### 2.2 SaaS Subscriptions
- **`plans`**: `id`, `code` (unique), `name`, `description`, `annual_price`, `first_year_package_price`, `onboarding_fee`, `gst_rate` (`18.00`), `features` (`json`), `is_active`.
- **`subscriptions`**: `id`, `restaurant_id` (FK), `plan_id` (FK), `status` (`trial|active|past_due|grace_period|expired|suspended|cancelled`), `trial_starts_at`, `trial_ends_at`, `current_period_start`, `current_period_end`, `cancels_at`.
- **`subscription_payments`**: `id`, `subscription_id` (FK), `restaurant_id` (FK), `amount`, `gst_amount`, `total_amount`, `payment_method` (`upi|bank_transfer|card|manual_cash`), `transaction_reference`, `status` (`pending_verification|verified|rejected`), `notes`, `verified_by` (FK `users`), `verified_at`.
- **`subscription_invoices`**: `id`, `invoice_number` (unique), `subscription_id` (FK), `restaurant_id` (FK), `billing_name`, `billing_address`, `gst_number`, `subtotal`, `gst_rate`, `gst_amount`, `total_amount`, `status` (`paid|void|unpaid`), `invoice_date`.

### 2.3 Tables, QR & Sessions
- **`restaurant_areas`**: `id`, `restaurant_id` (FK), `name`, `sort_order`.
- **`restaurant_tables`**: `id`, `restaurant_id` (FK), `area_id` (FK nullable), `table_number`, `seating_capacity`, `status` (`available|occupied|awaiting_service|awaiting_payment|cleaning`), `is_active`. Unique `(restaurant_id, table_number)`.
- **`table_qr_tokens`**: `id`, `restaurant_id` (FK), `table_id` (FK), `secure_token` (unique), `is_active`, `revoked_at`.
- **`table_sessions`**: `id`, `restaurant_id` (FK), `table_id` (FK), `session_code` (unique), `status` (`active|closed`), `started_at`, `closed_at`, `total_orders_count`, `total_amount`.

### 2.4 Menu System
- **`menu_categories`**: `id`, `restaurant_id` (FK), `name`, `description`, `image_url`, `sort_order`, `is_active`.
- **`menu_items`**: `id`, `restaurant_id` (FK), `category_id` (FK), `name`, `description`, `base_price`, `image_url`, `food_type` (`veg|non_veg|egg`), `is_available`, `prep_time_minutes`, `spice_level`, `is_featured`, `sort_order`.
- **`menu_variants`**: `id`, `menu_item_id` (FK), `name`, `price_modifier`, `sort_order`.
- **`menu_addon_groups`**: `id`, `restaurant_id` (FK), `name`, `min_selections`, `max_selections`, `is_required`.
- **`menu_addons`**: `id`, `addon_group_id` (FK), `name`, `price`, `is_available`.
- **`menu_item_addon_groups`**: composite PK `(menu_item_id, addon_group_id)`.

### 2.5 Orders, Kitchen & Payments
- **`orders`**: `id`, `restaurant_id` (FK), `table_id` (FK), `table_session_id` (FK), `order_number`, `order_source` (`customer_qr|waiter_manual`), `customer_name`, `customer_phone`, `subtotal`, `tax_amount`, `service_charge`, `total_amount`, `payment_status` (`unpaid|partially_paid|paid`), `fulfillment_status` (`placed|accepted|preparing|ready|served|cancelled`), `notes`, `idempotency_key` (unique).
- **`order_items`**: `id`, `order_id` (FK), `menu_item_id` (FK), `item_name` (snapshot), `base_price`, `quantity`, `variant_name`, `variant_price`, `addons_total`, `subtotal`, `notes`.
- **`order_item_addons`**: `id`, `order_item_id` (FK), `addon_name`, `price`, `created_at`.
- **`order_status_history`**: `id`, `order_id` (FK), `previous_status`, `new_status`, `changed_by` (FK `users`), `notes`, `created_at`.
- **`kitchen_tickets`**: `id`, `restaurant_id` (FK), `order_id` (FK), `ticket_number`, `status` (`new|preparing|ready|completed`), `started_at`, `ready_at`, `completed_at`.
- **`waiter_requests`**: `id`, `restaurant_id` (FK), `table_id` (FK), `table_session_id` (FK), `request_type` (`call_waiter|request_water|request_bill|general_assistance`), `status` (`pending|acknowledged|resolved`), `notes`, `acknowledged_by`, `resolved_by`.
- **`restaurant_payments`**: `id`, `restaurant_id` (FK), `table_session_id` (FK), `order_id` (FK nullable), `amount`, `payment_method` (`cash|upi|card|other`), `status` (`completed|reversed`), `transaction_ref`, `recorded_by` (FK `users`), `notes`.

### 2.6 Platform Support & Audit
- **`onboarding_tasks`**, **`support_tickets`**, **`support_ticket_messages`**, **`audit_logs`**.

---

## 3. Database Audit Findings & Recommendations

1. **Duplicate Trial State:** `trial_ends_at` is stored on both `restaurants` and `subscriptions`. **Fix:** Treat `subscriptions` as the single source of truth for billing/trial dates.
2. **Missing Soft Deletes on Menu & Tables:** `MenuController::deleteItem` and `TableController::deleteTable` run hard `delete()`. Because `order_items.menu_item_id` and `orders.table_id` have restrictive foreign keys (`constrained()` without `cascadeOnDelete`), deleting a dish or table that has past orders will throw a **MySQL Integrity Constraint Violation (500 Error)**! **Fix:** Add `softDeletes()` to `menu_items`, `menu_categories`, `restaurant_tables`, and `restaurants`.
3. **Concurrent Active Table Session Race Condition:** `table_sessions` has no database-level guarantee against two simultaneous QR scans creating two `active` sessions for the same `table_id` (`PublicQrController.php:48`). **Fix:** Wrap `firstOrCreate` in a transaction with `lockForUpdate()` on `restaurant_tables` or add a generated unique column for active sessions.
4. **Missing Domain Tables for Production Roadmap:**
   - `restaurant_outlets` (for Business plan multi-outlet support).
   - `kitchen_ticket_items` (for item-level KDS tracking).
   - `discount_coupons` & `order_discounts` (for both SaaS subscription coupons and restaurant bill discounts).
   - `cashier_shifts` (for POS shift reconciliation).
   - `notifications` (Laravel database notifications table).
5. **Composite Indexes:** Add `(restaurant_id, created_at)` on `orders` and `restaurant_payments` to optimize `DashboardController` and `ReportController` date-range queries.

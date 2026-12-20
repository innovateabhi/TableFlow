# TableFlow QR — Database Design

## 1. Relational Entity Overview

The database contains 28 tables supporting all SaaS functions:

1. **`users`**: Platform administrators and restaurant staff.
2. **`restaurants`**: Tenant profiles, branding color, GST percentage, operating hours, and 30-day trial status.
3. **`restaurant_users`**: Pivot with role (`owner`, `manager`, `cashier`, `waiter`, `kitchen`).
4. **`plans`**: Commercial subscription tiers (`tableflow_qr` at ₹3,999 annual / ₹5,499 1st-year package).
5. **`subscriptions`**: Tenancy status (`trial`, `active`, `past_due`, `expired`, `suspended`).
6. **`subscription_payments`**: Manual offline UPI / bank transfer proofs for Super Admin verification.
7. **`subscription_invoices`**: Legally compliant 18% GST SaaS software invoices.
8. **`restaurant_areas`**: Floor sections (e.g. Main Hall, Outdoor Courtyard, Rooftop).
9. **`restaurant_tables`**: Physical tables with seating capacity and live occupancy state.
10. **`table_qr_tokens`**: Unpredictable cryptographic secure tokens mapped to tables.
11. **`table_sessions`**: Dining sessions tracking cumulative orders and payments.
12. **`menu_categories`**: Appetizers, Mains, Biryani, Breads, Beverages, Desserts.
13. **`menu_items`**: Base prices, veg/non-veg dietary indicators, prep times.
14. **`menu_variants`**: Portion sizes (Half / Full / Regular / Large).
15. **`menu_addon_groups` & `menu_addons`**: Dips, extra gravy, and accompaniments.
16. **`orders`**: Order numbers, frozen subtotal, 5% GST, service charge, grand total.
17. **`order_items` & `order_item_addons`**: Frozen item copies protecting past sales records.
18. **`order_status_history`**: Audit trail of fulfillment transitions.
19. **`kitchen_tickets`**: Ticket queues for KDS with start, ready, and completed timestamps.
20. **`waiter_requests`**: Water, waiter call, and bill requests.
21. **`restaurant_payments`**: Bill settlement records (Cash, UPI, Card).
22. **`support_tickets` & `support_ticket_messages`**: Platform support desk.
23. **`onboarding_tasks`**: Progress tracking for self-service onboarding.
24. **`audit_logs`**: System audit trail.

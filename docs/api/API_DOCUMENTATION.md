# TableFlow QR — API Documentation
**Version:** 1.0.0  
**Base URL:** `http://localhost:8000/api/v1`

---

## 1. Authentication Endpoints

### Register Restaurant & Activate Trial
- **POST** `/auth/register`
- **Body:** `{ restaurant_name, name, email, phone, password, password_confirmation }`
- **Response (201):** `{ token, user, restaurant, role: 'owner' }`

### Login
- **POST** `/auth/login`
- **Body:** `{ email, password }`
- **Response (200):** `{ token, user, role, active_restaurant, restaurants }`

### Current User Context
- **GET** `/auth/me` (Header: `Authorization: Bearer <token>`)

---

## 2. Public Customer QR Endpoints

### Resolve QR Code
- **GET** `/public/q/{secure_token}`
- **Response (200):** `{ restaurant, table, session, categories }`

### Place Order (Idempotent)
- **POST** `/public/orders`
- **Body:** `{ restaurant_id, table_id, session_code, idempotency_key, customer_name, customer_phone, items: [...] }`
- **Response (201 / 200 duplicate):** `{ success: true, order }`

### Track Order
- **GET** `/public/orders/{orderNumber}`

### Call Staff / Waiter
- **POST** `/public/waiter-requests`
- **Body:** `{ table_id, session_code, request_type, notes }`

---

## 3. Restaurant Backoffice Operations (Header `X-Restaurant-ID: <id>`)

### Live Dashboard
- **GET** `/dashboard` (Returns live KPI cards, sales progression, and popular items)

### Order Management
- **GET** `/orders` (Filter by `status`, `search`, `date`)
- **PATCH** `/orders/{id}/status` (Body: `{ status: 'placed'|'accepted'|'preparing'|'ready'|'served'|'cancelled' }`)
- **POST** `/orders/{id}/payments` (Body: `{ amount, payment_method, transaction_ref }`)

### Kitchen Display System (KDS)
- **GET** `/kitchen/tickets` (Returns active tickets with elapsed cooking minutes)
- **PATCH** `/kitchen/tickets/{id}/status` (Body: `{ status: 'new'|'preparing'|'ready'|'completed' }`)

### Menu Management
- **GET** `/menu` (Full menu catalog)
- **POST** `/menu/items` (Create dish with variants and addon groups)
- **PATCH** `/menu/items/{id}/availability` (Toggle Available / Sold Out)

### Tables & High-Res QR
- **GET** `/tables` (Floor areas and tables)
- **POST** `/tables` (Add table with auto-generated secure QR token)
- **POST** `/tables/{id}/regenerate-qr` (Revoke and re-issue QR code)

### Subscriptions & Invoices
- **GET** `/subscription` (Status, trial countdown, GST invoices)
- **POST** `/subscription/renew` (Submit offline UPI reference for Super Admin approval)

---

## 4. Softrenix Platform Super Admin

- **GET** `/admin/dashboard` (Multi-tenant overview & metrics)
- **GET** `/admin/restaurants` (Tenant directory)
- **POST** `/admin/restaurants/{id}/trial` (Body: `{ days: 30 }`)
- **POST** `/admin/payments/{id}/verify` (Body: `{ action: 'verify'|'reject' }`)
- **GET** `/admin/support` (All restaurant support tickets)

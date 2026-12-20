# TableFlow QR — Security Architecture & Guidelines

---

## 1. Multi-Tenant Isolation
- **No Client Trust**: The frontend client is never trusted to specify tenant authorization. Tenant context is derived strictly from the authenticated user's `restaurant_users` membership or verified cryptographic QR tokens.
- **`EnsureTenantAccess` Middleware**: Guards all backoffice API routes. Any attempt by a user from Restaurant A to view or mutate orders from Restaurant B returns `403 Forbidden`.

---

## 2. Cryptographic QR Tokens
- Dynamic tokens are 24-to-64 character random cryptographic hashes (`Str::random(24)`).
- Sequential table IDs are never exposed in public QR URLs.
- Table tokens can be revoked and regenerated on demand if printed standees are compromised.

---

## 3. Idempotency & Financial Safeguards
- **Duplicate Prevention**: Order placement requires client-generated `idempotency_key`. Rapid double-clicks on mobile devices return the existing order without duplicate kitchen tickets or double billing.
- **Price Freezing**: Order items store frozen price snapshots (`base_price`, `variant_price`, `addons_total`). Future menu price increases never mutate historical financial records.
- **Rate Limiting**: Public QR ordering endpoints are rate-limited to 30 requests/minute, and waiter assistance calls are throttled to 1 request per 30 seconds per table.

# TableFlow QR — System Architecture
**By Softrenix Technologies**  
*Tagline: Engineering Beyond Boundaries.*

---

## 1. Architectural Philosophy

TableFlow QR is engineered as a commercial-grade, multi-tenant SaaS application specifically targeted at Indian restaurants, cafés, casual dining outlets, and food courts.

### Core Tenancy Model
- **Shared Database, Shared Schema**: High performance, zero cold starts, and immediate provisioning of 30-day trials without schema creation delays.
- **Tenant Isolation**: Every operational query enforces restaurant scope validation via the `EnsureTenantAccess` middleware and indexed `restaurant_id` foreign keys.
- **Data Protection**: Price snapshots are permanently frozen at the time of order submission to safeguard past accounting data from menu price edits.
- **Idempotency**: Orders use unique client-generated UUID keys to prevent double billing from duplicate clicks or flaky mobile connections.

---

## 2. Technology Stack

### Frontend
- React 18+ & Vite
- TypeScript
- Tailwind CSS with Forest Green (`#203829`) & Muted Terracotta (`#B96339`) tokens
- React Router v6
- TanStack Query
- Axios with interceptors
- Zustand for lightweight client state
- Recharts for operational analytics
- Canvas Confetti & QRCode SVG rendering

### Backend
- PHP 8.2+ & Laravel 10
- Laravel Sanctum for secure token/cookie authentication
- Laravel Form Requests, Middleware, & Database Transactions
- Centralized REST API under `/api/v1`

### Database
- MySQL 8 with InnoDB engine
- UTF8MB4 charset with `utf8mb4_unicode_ci` collation
- Explicit foreign keys, cascading rules, and composite indexes on `(restaurant_id, status)` and `(restaurant_id, created_at)`

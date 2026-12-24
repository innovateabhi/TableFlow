# TableFlow — Restaurant QR Ordering & Management SaaS
**By Softrenix Technologies** · [https://tableflow.softrenix.com](https://tableflow.softrenix.com)

TableFlow is a multi-tenant commercial restaurant QR menu, table ordering, Kitchen Display System (KDS), waiter service, POS billing, inventory, and SaaS subscription platform built for Indian restaurants, cafés, and hospitality businesses.

---

## Key Features
- **Customer QR Menu & Ordering:** Instant browser-based QR menu (`/q/{token}`), dietary filters, variants & add-ons, special instructions, idempotent order placement, live order tracking, and 4-option **Table Assistance** (Call Waiter, Request Water, Request Bill, Urgent Assistance).
- **Kitchen Display System (KDS):** Real-time polling KOT board (`new` → `preparing` → `ready` → `served`), item-level completion, preparation timers, audible new-order alerts, and duplicate KOT prevention.
- **Waiter Portal:** Priority-sorted assistance calls (critical urgent alerts above normal), conflict-safe acknowledgement (`409` race protection), and ready-to-serve food notifications.
- **Cashier POS & Billing:** Table selection, QR + manual orders, split bills/payments, server-calculated GST & discounts, PDF receipt download (`58mm`/`80mm`/A4), cashier shift open/close reconciliation, and table session closure.
- **Restaurant Owner Backoffice:** Dashboard analytics, menu/category/variant/add-on management, visual table grid & QR code generator, staff role management, inventory & recipe deduction, offers, reports, and support tickets.
- **Softrenix Super Admin Console:** Collapsible 5-group business management console covering Platform Overview, Business Analytics (ARR/MRR/GST), Restaurants & Free Trials, Sales CRM & Leads, Subscription Plans, UPI QR Payment Verification & Coupons, Announcements, System Health, Audit Logs, Legal & Compliance, and RBAC Administrator Management.

---

## User Roles
| Scope | Roles |
| :--- | :--- |
| **Platform (Softrenix)** | Super Admin, Finance Admin, Sales Executive, Support Executive, Technical Admin, Read-only Auditor |
| **Restaurant Tenant** | Owner, Manager, Cashier, Waiter, Kitchen Staff |
| **Dining Guest** | Anonymous / Guest QR Session Customer |

---

## Technology Stack
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS, React Router 7, TanStack React Query, Zustand, React Hook Form, Zod, Lucide Icons, Recharts, Framer Motion (`motion`)
- **Backend:** PHP 8.3+, Laravel, Laravel Sanctum, DomPDF
- **Database:** MySQL 8 (InnoDB, `utf8mb4`)

---

## System Architecture

```mermaid
flowchart LR
  Guest["Guest Mobile QR (/q/:token)"] --> API["Laravel REST API (/api/v1)"]
  Portal["Restaurant Portals (/app/*)"] --> API
  Admin["Super Admin Console (/admin/*)"] --> API
  API --> Auth["Sanctum + Tenant & Plan Middleware"]
  Auth --> DB[("MySQL 8 (Multi-Tenant DB)")]
  Auth --> Private["Private Storage (Payment Evidence)"]
```

## Restaurant Ordering Workflow

```mermaid
sequenceDiagram
  participant G as Guest (QR)
  participant API as Laravel API
  participant KDS as Kitchen (KDS)
  participant W as Waiter
  participant POS as Cashier POS
  G->>API: POST /public/orders (idempotency_key)
  API->>KDS: Create KitchenTicket (new)
  KDS->>API: Accept & Mark Ready
  API->>W: Ready-to-Serve & Table Assistance Alerts
  W->>API: Mark Served / Acknowledge Assistance
  G->>API: Request Bill (awaiting_service)
  POS->>API: Settle Bill & Close Session
```

## Subscription Pricing & Entitlements (INR, excl. GST)

| Plan | Annual Renewal | One-Time Setup (Yr 1) | First-Year Total | Outlets | Active Tables | Waiter & Kitchen Combined | Cashiers | Managers |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Starter** | ₹4,999 + GST | ₹1,500 | ₹6,499 + GST | 1 | 10 | 10 | 2 | 1 |
| **Professional** | ₹7,999 + GST | ₹2,000 | ₹9,999 + GST | 1 | 30 | 40 | 5 | 3 |
| **Business** | ₹11,999 + GST | ₹3,000 | ₹14,999 + GST | 3 | Unlimited | Unlimited | Unlimited | Unlimited |

- **14-Day Free Trial:** Full Professional-tier trial access for new restaurants with no upfront payment or automatic charge at expiry.
- **Zero Order Commission:** TableFlow charges no per-order commission.

## UPI Payment Verification Workflow

```mermaid
flowchart LR
  Init["POST /subscription/checkout-order"] --> QR["Server UPI URI (upi://pay?...) & Order Ref"]
  QR --> Proof["POST /subscription/orders/{id}/submit-proof (UTR + Optional Screenshot)"]
  Proof --> Queue["Pending Verification Queue (Admin Notified)"]
  Queue --> Verify["Manual Bank Reconciliation & Atomic Activation"]
  Verify --> Invoice["GST Invoice Generated & Subscription Activated"]
```

---

## Local Installation & Running

### Prerequisites
- PHP 8.3+, Composer, MySQL 8 (or XAMPP)
- Node.js 20+ LTS and npm

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
composer install
php artisan key:generate
# Configure DB_DATABASE, DB_USERNAME, DB_PASSWORD in .env
php artisan migrate --seed
php artisan serve --port=8000
```

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev -- --port 5173
```

---

## Automated Testing
- **Backend PHPUnit Suite:**
  ```bash
  cd backend
  php artisan test
  ```
- **Frontend Lint, Unit Tests & Production Build:**
  ```bash
  cd frontend
  npm run lint
  node --experimental-strip-types --test src/utils/navigation.test.mjs
  npm run build
  ```

---

## Production Deployment (MilesWeb Shared PHP Hosting)
See [docs/DEPLOYMENT_MILESWEB.md](docs/DEPLOYMENT_MILESWEB.md) for `.htaccess` routing, environment setup, cron configuration (`artisan schedule:run`), database backup/restore, and rollback procedures.

---

## License & Copyright
**Proprietary Commercial Software.**  
Copyright © Softrenix Technologies. All rights reserved. Unauthorized copying, redistribution, or public source disclosure is prohibited without written authorization from Softrenix Technologies.

<div align="center">

<!-- Logo asset is included in the README kit: docs/assets/tableflow-logo.png -->
<img src="docs/assets/tableflow-logo.png" alt="TableFlow logo — a serving cloche over the TF monogram" width="128" />

# TableFlow

### From the first scan to the final bill.

**Restaurant QR ordering, kitchen operations and billing — in one connected workspace.**

A restaurant management SaaS by **Softrenix Technologies**

[![React](https://img.shields.io/badge/React-Frontend-38291F?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Type_safe-C77928?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Laravel](https://img.shields.io/badge/Laravel-REST_API-38291F?style=for-the-badge&logo=laravel&logoColor=white)](https://laravel.com/)
[![MySQL](https://img.shields.io/badge/MySQL-Database-C77928?style=for-the-badge&logo=mysql&logoColor=white)](https://www.mysql.com/)

![SaaS](https://img.shields.io/badge/Multi--tenant-SaaS-38291F?style=flat-square)
![Trial](https://img.shields.io/badge/Free_trial-14_days-C77928?style=flat-square)
![Commission](https://img.shields.io/badge/TableFlow_order_commission-0%25-29654B?style=flat-square)
![Market](https://img.shields.io/badge/Built_for-Indian_restaurants-38291F?style=flat-square)
![Design](https://img.shields.io/badge/Design-Mobile_first-C77928?style=flat-square)

[Product website](https://tableflow.softrenix.com/) · [Features](#features) · [Pricing](#subscription-plans) · [Architecture](#system-architecture) · [Local setup](#local-development) · [Deployment](#production-deployment)

</div>

---

## Overview

TableFlow connects the dining table, kitchen, service team, cashier and restaurant owner through a browser-based workspace. Diners scan a table-specific QR code, browse the restaurant's menu, customize dishes and place an order from their own phones. The restaurant can process that order, prepare the food, handle service requests and settle the bill without switching between disconnected spreadsheets or paper order slips.

Designed for cafés, quick-service restaurants, casual dining, cloud-enabled restaurant operations and multi-outlet businesses in India, TableFlow follows an annual subscription model rather than charging a commission on every food order.

> **Documentation note:** This README describes the intended commercial release using the available TableFlow project audit, subsequent product requirements and UI references. The final repository source, deployed instance and release test evidence were not available for independent verification. Module availability, dependency versions, API contracts and hosting settings must be reconciled against the release branch before launch. The website link is the planned production address.

## Contents

- [Why TableFlow?](#why-tableflow)
- [Product interfaces](#product-interfaces)
- [Features](#features)
- [Restaurant workflow](#restaurant-workflow)
- [Subscription plans](#subscription-plans)
- [Subscription lifecycle and payments](#subscription-lifecycle-and-payments)
- [System architecture](#system-architecture)
- [Technology stack](#technology-stack)
- [Database design](#database-design)
- [Repository structure](#repository-structure)
- [API overview](#api-overview)
- [Screenshots](#screenshots)
- [Local development](#local-development)
- [Production deployment](#production-deployment)
- [Security and privacy](#security-and-privacy)
- [Testing and release checklist](#testing-and-release-checklist)
- [Search visibility](#search-visibility)
- [Roadmap](#roadmap)
- [Support and licensing](#support-and-licensing)

## Why TableFlow?

| Restaurant challenge | TableFlow approach |
| --- | --- |
| Printed menus become outdated | Update menu items, prices and availability centrally |
| Waiters repeatedly take the same order verbally | Let diners submit orders through table QR codes |
| Kitchen and service staff lose track of order status | Use a shared order workflow and kitchen display |
| Customers struggle to get a waiter's attention | Send table-specific service requests |
| Billing becomes difficult during rush hours | Consolidate dining-session orders and record payments through POS |
| Owners lack a clear business overview | Review operational reports and sales data |
| Multiple locations create management overhead | Organize outlets and access according to the selected plan |
| Per-order platform fees reduce margins | Annual software subscription; zero TableFlow order commission |

TableFlow is intended to operate as a connected system. Integration with an existing third-party POS is not assumed: availability of a supported connector must be confirmed separately.

## Product interfaces

| Interface | Intended users | Responsibilities |
| --- | --- | --- |
| Public website | Prospective restaurant owners | Product information, live demo, plans, registration |
| QR menu | Restaurant guests | Browse dishes, order, track status and request service |
| Restaurant workspace | Owners and managers | Menu, tables, orders, staff, reports and subscription |
| Kitchen display (KDS) | Kitchen staff | Incoming KOTs, preparation queue and ready status |
| Waiter station | Service staff | Table requests, ready orders and service handoff |
| POS & billing | Cashiers | Session billing, payment collection records and receipts |
| Platform console | Authorized Softrenix administrators | Tenants, trials, subscriptions, verified payments, coupons and support |

The UI should present only the controls needed for each role. Backend authorization, rather than navigation visibility, determines actual access.

## Features

### Guest experience

- Table-specific QR menu, accessible without installing an app.
- Restaurant branding, categories, dish images, search and dietary filters.
- Vegetarian, non-vegetarian and egg indicators where configured.
- Dish variants, portion choices, add-ons, quantities and special instructions.
- Cart, order review and server-calculated totals in Indian rupees.
- Order confirmation, tracking and additional orders within the dining session.
- Four service-request actions: call waiter, request water, request bill and urgent/general assistance. Urgent assistance alerts restaurant staff; it is not an emergency-services system.
- Phone-first layout with readable text, large touch targets and accessible controls.

### Owner and manager workspace

- Restaurant overview, order history and operational status.
- Menu/category management, pricing, variants, add-ons and availability.
- Dining areas, table management, QR code generation, print/download and token regeneration.
- Table occupancy and active dining sessions.
- Staff invitations, individual accounts, role assignment and access revocation.
- Configurable restaurant profile, branding, business settings and applicable tax settings.
- Inventory, ingredient and stock movement workflows, where enabled.
- Sales and item-level reporting, date filters and export.
- Subscription details, trial countdown, plan changes, renewal and invoices.
- Notification centre, profile and account settings.

### Kitchen and service operations

- Kitchen order tickets (KOTs) with table references, items, quantities and instructions.
- Preparation and ready-for-service queues, status transitions and elapsed-time display.
- New-order notifications, with optional sound after browser audio permission/interaction.
- Waiter requests grouped by table, with acknowledge and resolve actions.
- Ready-item/order handoff to service staff.
- Shared state updates without forcing a full page reload; manual refresh and reconnect handling.

### Restaurant POS and billing

- View table sessions and outstanding orders.
- Calculate session totals, applicable tax, eligible discounts and configured charges on the server.
- Record cash, UPI, card or other enabled payment methods.
- Split/partial payments, cashier shifts, receipts and reversal workflows where supported.
- Close a settled table session and release the table for new diners.
- Historical food order records and restaurant-level sales reports.

Restaurant food sales are separate from TableFlow software subscription revenue. A payment recorded in a POS is not necessarily an independently verified bank transfer.

### Super Admin console

- Restaurant directory covering trial, paid, expired, suspended and onboarding states.
- Plan administration, entitlement management, subscription history and renewal follow-up.
- UPI merchant configuration, payment submissions, manual verification and invoice records.
- Percentage discount coupons, validity windows, eligible plans and redemption limits.
- Trial management and authorized extensions with audit history.
- Platform acquisition funnel, leads, incomplete checkouts and conversion reporting.
- Support requests, platform notifications, operational audit events and administrative settings.
- Permission-controlled suspension, reactivation and exceptional account changes.

### User experience

- Responsive customer and staff interfaces for phones, tablets and desktops.
- Warm ivory, cocoa brown and caramel-inspired brand direction.
- Light and dark themes, clear focus indicators, consistent spacing and readable contrast.
- Fixed/sticky workspace navigation when appropriate; independently scrollable content.
- Isolated interactive demo, separate from live tenant data and transactions.
- Clear signup and checkout funnel, meaningful empty/error states and non-blocking feedback.

## Restaurant workflow

```mermaid
flowchart LR
    A["Guest scans table QR"] --> B["Browse menu and customize"]
    B --> C["Submit order"]
    C --> D["Order and KOT saved"]
    D --> E["Kitchen prepares"]
    E --> F["Ready for service"]
    F --> G["Waiter serves"]
    G --> H["Cashier reviews bill"]
    H --> I["Record payment"]
    I --> J["Close session"]
    J --> K["Table available"]
    C -. "Order updates" .-> L["Guest status"]
    E -.-> L
    F -.-> L
```

### Order lifecycle

```mermaid
stateDiagram-v2
    [*] --> Placed
    Placed --> Accepted
    Accepted --> Preparing
    Preparing --> Ready
    Ready --> Served
    Served --> [*]
    Placed --> Cancelled
    Accepted --> Cancelled
    Preparing --> Cancelled: Authorized exception
    Cancelled --> [*]
```

The diagram illustrates the intended fulfillment sequence. Payment status is tracked independently (unpaid, partially paid or paid). A dining session may contain multiple orders. Cancellation, reversal and closure must enforce the current backend state rules and authorized permissions.

## Subscription plans

Annual recurring prices are shown first. Setup and training charges are included **only in the first-year package**.

| | Starter | Professional | Business |
| --- | ---: | ---: | ---: |
| **Annual subscription from Year 2** | **₹4,999** | **₹7,999** | **₹11,999** |
| First-year package | ₹6,499 | ₹9,999 | ₹14,999 |
| One-time setup & training included | ₹1,500 | ₹2,000 | ₹3,000 |
| Restaurant outlets | 1 | 1 | Up to 3 |
| Active tables | Up to 10 | Up to 30 | Unlimited |
| Waiter + kitchen staff accounts (combined) | Up to 10 | Up to 40 | Unlimited |
| Food orders | Unlimited | Unlimited | Unlimited |
| TableFlow per-order commission | 0% | 0% | 0% |

All listed amounts exclude GST (18% as configured in the product pricing requirements). The first-year package already includes the one-time setup fee; it must not be added twice. The final checkout displays the applicable tax, discount and total before payment. Confirm tax treatment and the current commercial policy before publishing or invoicing.

**14-day free trial:** Restaurant owners can evaluate the workspace before choosing a paid plan. Exact trial entitlements and separate manager/cashier limits should be read from the configured plan catalog. Additional third-party costs, if any, are not included in the zero-order-commission claim.

[Explore TableFlow](https://tableflow.softrenix.com/)

## Subscription lifecycle and payments

```mermaid
flowchart TD
    A["Visit TableFlow"] --> B["Create restaurant account"]
    B --> C{"Choose path"}
    C -->|Free trial| D["Trial workspace"]
    C -->|Paid signup| E["Select plan"]
    D --> E
    E --> F["Server calculates price, coupon and tax"]
    F --> G["Generate merchant UPI QR"]
    G --> H["Customer pays and submits reference"]
    H --> I["Pending verification"]
    I --> J{"Trusted payment evidence checked"}
    J -->|Verified| K["Activate or renew subscription"]
    J -->|Rejected| L["Request correction or retry"]
    L --> H
    K --> M["Issue invoice and enable entitlements"]
    M --> N["Renewal or plan management"]
```

1. Signup creates a restaurant/owner relationship with appropriate trial or pending-payment state.
2. The platform calculates the payable amount using its trusted plan catalog, coupon rules and applicable tax.
3. A UPI QR is generated from the configured business payee, amount and payment reference.
4. The owner submits the transaction reference and any required supporting evidence.
5. An authorized platform administrator checks the actual merchant credit/transaction record independently.
6. Only a verified payment activates or renews a subscription; retries must not create duplicate entitlements or invoices.
7. Trial and paid status must remain consistent across the owner portal, plan controls and Super Admin console.

A QR scan, UTR submission or uploaded screenshot is **not proof of settlement**. Automated verification requires an authorized payment-provider integration and validated server-side callbacks. Manual verification is the intended initial approach.

## System architecture

```mermaid
flowchart TB
    subgraph Clients["Browser interfaces"]
        A["Marketing + signup"]
        B["Customer QR menu"]
        C["Owner / manager"]
        D["Kitchen / waiter"]
        E["Cashier / POS"]
        F["Super Admin"]
    end

    A --> UI
    B --> UI
    C --> UI
    D --> UI
    E --> UI
    F --> UI

    UI["React + TypeScript + Vite"] -->|"HTTPS / REST"| API["Laravel API"]
    API --> AUTH["Authentication, role checks and tenant scope"]
    AUTH --> CORE["Orders, menu, tables, kitchen and billing"]
    AUTH --> SAAS["Subscriptions, coupons and platform administration"]
    CORE --> DB[("MySQL")]
    SAAS --> DB
    CORE --> EVENTS["Notifications and status updates"]
    SAAS --> EVENTS
    EVENTS -. "Polling / refresh" .-> UI
    SAAS --> PAY["UPI payment review"]
    API --> FILES["Protected files and receipts"]
```

### Architectural principles

- Separate the presentation layer, API/business rules and persistent storage.
- Authenticate staff and validate tenant membership and role on every protected operation.
- Scope records to the selected restaurant/outlet, including nested references.
- Compute amounts, entitlement limits and sensitive state transitions server-side.
- Use transactions, locking and idempotency for orders, table sessions and subscription payments.
- Treat the database as authoritative; a browser cache or theme preference must never determine billing or access.
- Keep marketing/demo routes independent of production tenant data.
- Prefer lightweight polling and backoff for shared hosting unless the deployed infrastructure supports a reliable push mechanism.

## Technology stack

The baseline project audit documents this stack; use the final lockfiles for exact versions and the release environment requirements.

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript |
| Bundling and build | Vite |
| Styling | Tailwind CSS |
| Routing | React Router |
| State management | Zustand; TanStack Query in the audited dependencies |
| API client | Axios |
| Visualization and QR | Recharts, qrcode |
| Backend | PHP, Laravel (audited baseline: Laravel 10) |
| Authentication | Laravel Sanctum |
| Database | MySQL, InnoDB |
| Tests | PHPUnit/Laravel feature tests; frontend scripts from package.json |
| Hosting target | MilesWeb shared PHP hosting / Apache |
| Localization | INR, Indian telephone and date formats, Asia/Kolkata business time |

Use security-supported PHP, framework and dependency versions for production; update the lockfiles and retest the application if the audited versions no longer receive security fixes.

## Database design

The conceptual ER diagram is based on the original audited schema. It highlights the primary relationships rather than listing every column, migration or future addition.

```mermaid
erDiagram
    USERS ||--o{ RESTAURANT_USERS : has
    RESTAURANTS ||--o{ RESTAURANT_USERS : contains
    RESTAURANTS ||--o{ SUBSCRIPTIONS : subscribes
    PLANS ||--o{ SUBSCRIPTIONS : defines
    SUBSCRIPTIONS ||--o{ SUBSCRIPTION_PAYMENTS : receives
    SUBSCRIPTIONS ||--o{ SUBSCRIPTION_INVOICES : generates
    RESTAURANTS ||--o{ RESTAURANT_AREAS : organizes
    RESTAURANT_AREAS o|--o{ RESTAURANT_TABLES : contains
    RESTAURANTS ||--o{ RESTAURANT_TABLES : owns
    RESTAURANT_TABLES ||--o{ TABLE_QR_TOKENS : identifies
    RESTAURANT_TABLES ||--o{ TABLE_SESSIONS : hosts
    RESTAURANTS ||--o{ MENU_CATEGORIES : contains
    MENU_CATEGORIES ||--o{ MENU_ITEMS : lists
    MENU_ITEMS ||--o{ MENU_VARIANTS : offers
    TABLE_SESSIONS ||--o{ ORDERS : groups
    ORDERS ||--o{ ORDER_ITEMS : contains
    ORDERS ||--o| KITCHEN_TICKETS : generates
    TABLE_SESSIONS ||--o{ WAITER_REQUESTS : receives
    TABLE_SESSIONS ||--o{ RESTAURANT_PAYMENTS : settles
    RESTAURANTS ||--o{ SUPPORT_TICKETS : raises
    RESTAURANTS ||--o{ AUDIT_LOGS : records
```

| Domain | Representative tables from audited baseline |
| --- | --- |
| Identity and tenants | users, restaurants, restaurant_users |
| SaaS | plans, subscriptions, subscription_payments, subscription_invoices |
| Tables and QR | restaurant_areas, restaurant_tables, table_qr_tokens, table_sessions |
| Menu | menu_categories, menu_items, menu_variants, menu_addon_groups, menu_addons |
| Operations | orders, order_items, order_item_addons, kitchen_tickets, order_status_history, waiter_requests |
| Restaurant billing | restaurant_payments |
| Support and onboarding | onboarding_tasks, support_tickets, support_ticket_messages, audit_logs |

For new outlet, inventory, coupon, shift and notification modules, consult the release migrations. Monetary data should use fixed-precision decimals or integer minor units, not floating-point arithmetic.

## Repository structure

```text
TableFlow/
├── backend/
│   ├── app/
│   │   ├── Http/Controllers/Api/
│   │   ├── Http/Middleware/
│   │   └── Models/
│   ├── config/
│   ├── database/
│   │   ├── migrations/
│   │   └── seeders/
│   ├── public/
│   ├── routes/
│   ├── storage/
│   ├── tests/Feature/
│   ├── .env.example
│   ├── composer.json
│   └── composer.lock
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/common/
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── customer/
│   │   │   ├── marketing/
│   │   │   ├── onboarding/
│   │   │   ├── restaurant/
│   │   │   └── super-admin/
│   │   ├── layouts/
│   │   ├── services/
│   │   ├── stores/
│   │   ├── types/
│   │   ├── utils/
│   │   └── App.tsx
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.ts
├── docs/
│   ├── assets/
│   └── screenshots/
├── scripts/
└── README.md
```

This is the baseline structure with the README asset directories added. The release branch may introduce additional feature folders, middleware, services, migrations and test suites.

## API overview

The audited API uses a versioned base path: `/api/v1`. These examples describe its baseline route names; use the final Laravel route list as the authority.

| Method | Path (relative to base) | Purpose |
| --- | --- | --- |
| POST | /auth/register | Register restaurant owner |
| POST | /auth/login | Authenticate user |
| GET | /auth/me | Retrieve authenticated identity |
| POST | /auth/logout | End session |
| GET | /public/q/{token} | Resolve table QR |
| GET | /public/r/{slug}/menu | Retrieve public menu |
| POST | /public/orders | Submit guest order |
| POST | /public/waiter-requests | Request staff assistance |
| GET | /dashboard | Restaurant dashboard |
| GET | /orders | List scoped restaurant orders |
| PATCH | /orders/{id}/status | Update an authorized order state |
| GET | /kitchen/tickets | Kitchen queue |
| GET | /waiter/dashboard | Waiter station |
| GET | /menu | Restaurant menu management |
| GET | /tables | Tables and sessions |
| GET | /reports | Restaurant reports |
| GET | /subscription | Subscription overview |
| POST | /subscription/renew | Initiate renewal |

Protected endpoints require the release's configured Sanctum authentication and appropriate authorization. Public order/tracking endpoints require server-validated table/session access and rate limits. Any tenant-selection header is only a selector, never proof of authorization. Keep secrets and credentials out of API examples.

## Screenshots

The following is the screenshot gallery plan for the final build. Use real captures from a dedicated demo tenant with synthetic records; do not publish customer information, owner contact details, actual payment identifiers or working private QR/session tokens.

| Capture | Suggested file |
| --- | --- |
| Marketing landing page | docs/screenshots/01-landing.webp |
| Responsive customer QR menu | docs/screenshots/02-qr-menu.webp |
| Cart and order tracking | docs/screenshots/03-order-tracking.webp |
| Restaurant owner dashboard | docs/screenshots/04-owner-dashboard.webp |
| Kitchen display | docs/screenshots/05-kitchen.webp |
| Waiter station | docs/screenshots/06-waiter.webp |
| POS and billing | docs/screenshots/07-pos.webp |
| Table and QR management | docs/screenshots/08-tables.webp |
| Subscription and checkout | docs/screenshots/09-subscription.webp |
| Super Admin console | docs/screenshots/10-super-admin.webp |

<!--
Gallery template: add actual files first, then uncomment and extend.

### Restaurant owner dashboard
![Restaurant owner dashboard](docs/screenshots/04-owner-dashboard.webp)

### Mobile QR menu
![Guest QR menu](docs/screenshots/02-qr-menu.webp)

### Kitchen display and POS
| Kitchen Display | POS & Billing |
| --- | --- |
| ![Kitchen display](docs/screenshots/05-kitchen.webp) | ![POS and billing](docs/screenshots/07-pos.webp) |

### Platform console
![Super Admin dashboard](docs/screenshots/10-super-admin.webp)
-->

## Local development

### Prerequisites

- Git.
- Node.js and npm matching the frontend lockfile and Vite engine requirements.
- PHP compatible with the current Composer dependencies and a supported release for production.
- Composer 2 and required PHP extensions (including PDO MySQL, OpenSSL, Mbstring, XML and Fileinfo as required).
- MySQL and a dedicated local database/user.
- Two terminals for the frontend and API.

### 1. Clone the repository

```bash
git clone https://github.com/innovateabhi/TableFlow.git
cd TableFlow
```

If you already have the source in the original project folder, use that checkout rather than cloning again.

### 2. Configure the backend

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
```

Windows PowerShell equivalent for the copy command: `Copy-Item .env.example .env`.

Create an empty local MySQL database and set the corresponding environment values in the local `.env`. For example:

```dotenv
APP_NAME=TableFlow
APP_ENV=local
APP_DEBUG=true
APP_URL=http://127.0.0.1:8000

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=tableflow_local
DB_USERNAME=tableflow_local_user
DB_PASSWORD=replace_with_your_local_password
```

These are illustrative local settings, not production credentials. Configure the release's authentication, CORS, mail, storage and frontend origins using its environment template. Generate the application key locally; never copy a production key into a dev environment.

```bash
php artisan migrate
php artisan route:list --path=api
php artisan serve --host=127.0.0.1 --port=8000
```

Use the reviewed seeders only on a disposable local database. Do not run a demo seeder against a production database. No default administrator credentials are published here.

### 3. Run the frontend

In a separate terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open the development URL printed by Vite (commonly http://localhost:5173). Use the project's actual environment template or Vite proxy to connect to the Laravel API. Do not place private API keys or payment secrets in Vite-exposed variables.

### 4. Build and test

From the frontend:

```bash
npm run
npm run build
```

Run the lint, typecheck and test commands actually defined in package.json. From the backend:

```bash
php artisan test
composer audit
```

Configure tests against a separate test environment/database first. Never execute destructive migration or test reset commands on live data.

## Production deployment

**Target:** https://tableflow.softrenix.com/ on MilesWeb shared PHP hosting.

The following is a deployment checklist, not a claim that the server has been configured.

| Stage | Action |
| --- | --- |
| Hosting | Verify PHP version/extensions, MySQL, Apache rewrite support, cron, storage, SSL and account limits |
| Build | Build the React frontend locally or in CI using the locked dependencies |
| Backend | Install Composer production dependencies; keep the application root outside the public document root |
| Database | Create a dedicated production DB/user, configure credentials privately, back up before migrations |
| Routing | Serve the SPA and API without SPA fallback intercepting API routes; expose only Laravel's public entrypoint |
| Environment | Use production environment settings, HTTPS URL, debug disabled, securely generated app key and exact allowed origins |
| Storage | Configure protected uploads, framework write permissions and appropriate public asset access |
| Tasks | Configure scheduler and required jobs using supported cron/queue execution; verify expiry and notifications |
| HTTPS | Enforce secure transport, safe cookie settings and correct proxy configuration |
| Validation | Verify signup, orders, billing, payments, role isolation, backups and mobile UI in staging |
| Launch | Deploy a versioned release with backup and rollback instructions; execute smoke tests |

Typical Laravel release commands after installing dependencies and taking a verified backup:

```bash
composer install --no-dev --prefer-dist --optimize-autoloader
php artisan migrate --force
php artisan config:cache
php artisan view:cache
```

Run these from the backend application directory with the correct production environment. Only use route caching if supported by the release's route definitions. Do not serve .env, vendor source, logs, private storage, database dumps, backups or repository metadata. A Node server is not necessary for serving the compiled SPA unless the final project specifically introduces server-side rendering.

Do not assume shared hosting supports persistent workers or WebSockets. Validate resource limits, polling traffic, scheduler execution, queue handling and restore procedures before accepting restaurant subscriptions.

## Security and privacy

Security is an ongoing engineering and operational requirement. The original audit identified authorization and tenancy gaps, so remediation must be demonstrated on the final code before publishing a production-ready claim.

- **Authentication:** password hashing, login throttling, safe password reset and email verification; secure session/cookie or reviewed token lifecycle.
- **Authorization:** deny by default, role-based policies and strict per-restaurant/outlet isolation on every API operation.
- **Public QR access:** random scoped tokens, invalidation/regeneration, safe session lifecycle, rate limiting and minimal public data.
- **Input and database safety:** validated requests, parameterized queries, escaped output, allowed upload types, size limits and storage controls.
- **Financial integrity:** server-calculated amounts, coupon validation, transaction locks, independent payment confirmation, replay/duplicate protection and auditable ledger changes.
- **Secrets:** no real .env, tokens, administrator logins, payment credentials or production dumps in Git, logs, screenshots or frontend bundles.
- **Browser security:** verified HTTPS, origin controls, CSRF protection where relevant, security headers and appropriately scoped cookies.
- **Data protection:** data minimization, redacted logs, access-controlled invoices, retention/deletion procedures, backups and tested recovery.
- **Administrative oversight:** privileged action audit history, limited admin access, and stronger authentication for platform administrators.
- **Dependencies:** review Composer/npm advisories and patch supported releases; investigate findings rather than suppressing them.

Never report a vulnerability in a public issue with exploitable details or personal records. Contact Softrenix Technologies through the official support channel.

## Testing and release checklist

Expected release evidence: test run logs, sanitized screenshots, environment/build metadata, resolved issues and explicit outstanding limitations. The following matrix is a verification plan, not a completed test report.

| Area | Required verification |
| --- | --- |
| Marketing | Navigation, theme switch, demo isolation, responsive layout, pricing consistency |
| Registration | New owner, correct tenant creation, trial dates, validation, duplicate account handling |
| Subscription | Plan catalog, first year vs renewal, discount limits, inactive/expired coupons, invoice totals |
| Payments | QR amount/reference, pending/rejected states, trusted verification, duplicate/replay protection |
| Entitlements | Per-plan tables/outlets/staff, trial expiry, access revocation, upgrade and renewal |
| QR ordering | Valid/revoked QR, menu availability, variants, cart, session isolation, duplicate requests |
| Kitchen | KOT arrival, correct state transitions, ready status, alerts and concurrent updates |
| Waiter | Four assistance actions, acknowledgment, resolution, ready-order handoff |
| POS | Multiple orders, partial/split payments where enabled, cancellation, reversal and session closure |
| Inventory | Stock, deductions and reconciliation where enabled |
| Owner | Menu/table/staff CRUD, dashboard figures, filters, exports and settings |
| Super Admin | All trial/paid tenants, payment approval, coupons, support, permission and audit checks |
| Security | Cross-tenant access attempts, role/ID tampering, session handling, uploads, rate limits |
| Resilience | Network failures, reconnect, repeated clicks, simultaneous orders, database consistency |
| Accessibility | Keyboard navigation, focus, contrast, readable labels, reduced-motion and mobile touch targets |
| Performance | Production build size, slow-network behavior, query performance and shared-host concurrency |
| Deployment | HTTPS, private files blocked, redirects, cron, backup/restore and smoke tests |

Release only after critical security issues, payment-integrity failures, data-isolation bugs and blocking workflows are resolved and retested. Do not label unexecuted tests as passing.

## Search visibility

Public acquisition pages should answer restaurant owners' real search intent. Suggested content topics include restaurant QR ordering software, digital menu for restaurants, restaurant POS and billing, kitchen display systems and table ordering software in India.

- Unique, human-readable title and description per public page.
- Canonical production URLs, stable routes and appropriate indexing directives.
- Production sitemap.xml and robots.txt covering intended public pages only.
- Search Console verification and sitemap submission after deployment.
- Structured data that accurately describes the visible software, provider and eligible offers.
- Clear pricing, real product walkthroughs, accessible images and concise FAQs.
- Indexable HTML for marketing content; prerender or use an appropriate rendering strategy if the SPA is not reliably discoverable.
- Keep authenticated portals, private invoices, payment pages, tenant QR sessions and internal/demo data out of search indexes; enforce authentication independently of robots directives.
- Optimized media, consistent metadata, meaningful links and genuine business citations rather than spam backlinks.

SEO, AEO (answer engine optimization) and GEO (generative engine optimization) are ongoing discovery practices. Search placement is not guaranteed by a README, sitemap, keywords or structured data.

## Roadmap

| Direction | Scope |
| --- | --- |
| Release hardening | Complete functional/security regression, deployment verification and support documentation |
| Onboarding refinement | Faster menu setup, template imports and clearer training steps |
| Payment automation | Authorized payment-provider integration and verified event processing |
| POS interoperability | Supported third-party APIs or authorized import/export workflows |
| Advanced restaurant operations | Explore interactive floor planning, richer analytics and optional integrations |

The interactive drag-and-drop floor planner and external POS connectors are future considerations, not part of the promised initial release.

## Support and licensing

**TableFlow — by Softrenix Technologies**

- Product: https://tableflow.softrenix.com/
- Source repository: https://github.com/innovateabhi/TableFlow
- Organization: https://github.com/softrenix
- Support: use the official product contact/support channel once published.

For general technical issues, provide the affected module, expected and actual behavior, reproduction steps, application version and a sanitized screenshot. Never attach credentials or live customer/payment records.

This README does not grant an open-source license. The product is intended for commercial subscription use; repository access, redistribution and permitted use are governed by the actual license and applicable product terms. Confirm that the intended license and official legal pages are in place before publication.

---

<div align="center">

**TableFlow**

*Less friction at the table. Better flow across the restaurant.*

A product of **Softrenix Technologies**

© 2026 Softrenix Technologies.

</div>

# Project Directory Structure (`PROJECT_STRUCTURE.md`)

**Repository Root:** `d:\tableflow-qr-srxt`  
**Version Control:** `.git` directory is **not initialized** in the project root (`fatal: not a git repository`).

---

## 1. High-Level Directory Tree

```text
tableflow-qr-srxt/
├── backend/                          # Laravel 10 REST API & MySQL Migrations
│   ├── app/
│   │   ├── Console/Kernel.php        # Artisan scheduler (currently empty)
│   │   ├── Exceptions/Handler.php    # Exception formatting
│   │   ├── Http/
│   │   │   ├── Kernel.php            # Middleware stack & aliases ('tenant', 'platform.admin')
│   │   │   ├── Controllers/Api/      # 13 REST API controllers
│   │   │   └── Middleware/           # Auth, CORS, Tenant, PlatformAdmin guards
│   │   ├── Models/                   # 22 Eloquent models
│   │   └── Providers/                # App, Auth, Event, Route providers
│   ├── config/                       # app, auth, cors, database, filesystems, sanctum, session
│   ├── database/
│   │   ├── migrations/               # 13 migration files (4 Laravel core + 9 TableFlow domain)
│   │   └── seeders/DatabaseSeeder.php# Seeds 3 plans, Super Admin, The Olive Bistro demo data
│   ├── public/
│   │   ├── .htaccess                 # Apache rewrite rules for Laravel front controller
│   │   └── index.php                 # Laravel entry point
│   ├── routes/
│   │   ├── api.php                   # All /api/v1/* endpoints
│   │   └── web.php                   # Default '/' welcome route
│   ├── storage/                      # Logs, framework cache, uploaded files
│   ├── tests/Feature/                # TableFlowApiTest.php (6 feature tests)
│   ├── .env / .env.example           # Environment configuration (credentials redacted)
│   ├── composer.json / composer.lock # PHP dependencies
│   └── phpunit.xml                   # PHPUnit test config
│
├── frontend/                         # React 19 + Vite + TypeScript + Tailwind SPA
│   ├── public/
│   │   └── favicon.svg               # Default TableFlow terracotta SVG favicon
│   ├── src/
│   │   ├── assets/                   # Static images (hero.png, svg icons)
│   │   ├── components/common/        # Reusable UI: Badge, Button, Card, Header, Modal, Sidebar, TableFlowLogo
│   │   ├── features/
│   │   │   ├── auth/                 # LoginPage.tsx, RegisterPage.tsx
│   │   │   ├── customer/             # CustomerQrPage.tsx, CartDrawer.tsx, DishDetailModal.tsx, WaiterCallModal.tsx, CustomerOrderTrackingPage.tsx
│   │   │   ├── marketing/            # HomePage.tsx, FeaturesPage.tsx, PricingPage.tsx, ContactPage.tsx
│   │   │   ├── onboarding/           # OnboardingWizardPage.tsx
│   │   │   ├── restaurant/           # Dashboard, Orders, Menu, Tables, Kitchen, Waiter, Reports, Subscription, Settings, Support
│   │   │   └── super-admin/          # SuperAdminDashboard, Restaurants, Subscriptions, Support
│   │   ├── layouts/                  # DashboardLayout.tsx (Sidebar + Header + dynamic branding)
│   │   ├── services/api.ts           # Axios client with Bearer token & X-Restaurant-ID header
│   │   ├── stores/                   # authStore.ts, cartStore.ts (Zustand)
│   │   ├── types/index.ts            # TypeScript interfaces for domain entities
│   │   ├── utils/                    # branding.ts (title/favicon), format.ts (INR, dates, badges)
│   │   ├── App.tsx                   # React Router v7 routes & ProtectedRoute wrapper
│   │   ├── index.css                 # Tailwind directives, custom scrollbars, print rules
│   │   └── main.tsx                  # React DOM root mount
│   ├── .oxlintrc.json                # Oxlint rules
│   ├── package.json / package-lock.json
│   ├── tailwind.config.js            # Forest green, terracotta, canvas color tokens
│   ├── tsconfig.json                 # TypeScript configuration
│   └── vite.config.ts                # Vite build config
│
├── docs/                             # Existing project documentation + new docs/audit/
│   ├── api/API_DOCUMENTATION.md
│   ├── architecture/ARCHITECTURE.md
│   ├── database/DATABASE_DESIGN.md
│   ├── deployment/PRODUCTION_DEPLOYMENT.md
│   ├── operations/LOCAL_SETUP.md
│   ├── security/SECURITY_GUIDE.md
│   └── audit/                        # Current phase audit deliverables (10 files)
│
├── scripts/                          # Windows batch helpers (setup.bat, start-dev.bat, seed-db.bat, test-all.bat)
└── README.md                         # Project overview and demo credentials
```

---

## 2. Significant Backend Files Explained

| File | Purpose |
|---|---|
| `backend/routes/api.php` | Defines all `/api/v1` public, auth, `platform.admin`, and `tenant` routes. |
| `backend/app/Http/Middleware/EnsureTenantAccess.php` | Resolves `X-Restaurant-ID` or user's first active `RestaurantUser` record and injects `restaurant` and `tenant_role` into request attributes. |
| `backend/app/Http/Middleware/EnsurePlatformAdmin.php` | Restricts `/api/v1/admin/*` routes to users with `is_platform_admin = true`. |
| `backend/app/Http/Controllers/Api/AuthController.php` | Handles `/auth/register`, `/auth/login` (including trial-expiry lockout), `/auth/me`, and `/auth/logout`. |
| `backend/app/Http/Controllers/Api/PublicQrController.php` | Handles `/public/q/{token}`, menu by slug, transactional idempotent order creation, order tracking, and waiter calls. |
| `backend/app/Http/Controllers/Api/OrderController.php` | Order listing, status updates (synced to `KitchenTicket`), and order-level payment recording. |
| `backend/app/Http/Controllers/Api/KitchenController.php` | KDS ticket feed with elapsed minutes and Kanban status transitions (`new` → `preparing` → `ready` → `completed`). |
| `backend/app/Http/Controllers/Api/WaiterController.php` | Waiter request queue (acknowledge/resolve) and ready-to-serve order handoff. |
| `backend/app/Http/Controllers/Api/MenuController.php` | CRUD for categories and menu items with variants/addon-groups and availability toggle. |
| `backend/app/Http/Controllers/Api/TableController.php` | Dining areas, tables, QR token generation/revocation, and active session closure. |
| `backend/app/Http/Controllers/Api/SubscriptionController.php` | Restaurant subscription overview, manual UPI renewal submission, and public expired-trial payment submission. |
| `backend/app/Http/Controllers/Api/SuperAdminController.php` | Platform KPIs, restaurant management, trial extensions, status toggles, manual payment verification + GST invoice generation, and support replies. |
| `backend/app/Http/Controllers/Api/RestaurantSettingsController.php` | Profile, tax/service charge settings, logo upload (`public/uploads/logos`), and staff invitation/removal. |
| `backend/app/Http/Controllers/Api/DashboardController.php` & `ReportController.php` | Real-time KPIs, hourly/daily sales trends, top dishes, and CSV order export. |

---

## 3. Significant Frontend Files Explained

| File | Purpose |
|---|---|
| `frontend/src/App.tsx` | Configures `QueryClientProvider`, `BrowserRouter`, public routes, `/q/:token`, `/app/*`, and `/admin/*` with `ProtectedRoute`. |
| `frontend/src/services/api.ts` | Axios instance attaching `Bearer` token and `X-Restaurant-ID` from `localStorage`. |
| `frontend/src/stores/authStore.ts` | Zustand store managing `user`, `role`, `token`, `activeRestaurant`, and `restaurants`. |
| `frontend/src/stores/cartStore.ts` | Zustand cart store computing variants, add-ons, subtotal, GST, and service charge client-side. |
| `frontend/src/features/customer/CustomerQrPage.tsx` | Mobile-first QR menu with search, dietary filters, category scroll, dish modal, cart drawer, and waiter call modal. |
| `frontend/src/features/restaurant/TablesPage.tsx` | Comprehensive table/area management (floor plan/grid/list views, QR download/print, copy link, close session). |
| `frontend/src/features/restaurant/SubscriptionPage.tsx` | Subscription status, plan cards, and UPI QR modal (`softrenixtechnologies@upi`) with UTR submission. |
| `frontend/src/components/common/Sidebar.tsx` & `TableFlowLogo.tsx` | Forest-green sidebar navigation with terracotta active indicator and vector brand mark. |
| `frontend/src/utils/branding.ts` | Dynamically updates `document.title` and `<link rel="icon">` to the active restaurant's name and logo. |

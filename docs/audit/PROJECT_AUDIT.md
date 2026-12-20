# TableFlow QR — Complete Project Audit (`PROJECT_AUDIT.md`)

**Product:** TableFlow  
**Company:** Softrenix Technologies  
**Planned Production Domain:** `https://tableflow.softrenix.com`  
**Audit Date:** 2026-12-21  
**Audit Scope:** Full-stack static code inspection, database schema audit, security review, UI/UX evaluation, SaaS multi-tenancy assessment, and MilesWeb shared PHP hosting compatibility check.  
**Constraint Compliance:** Read-only investigation; no application source files, dependencies, or database records were modified.

---

## 1. Executive Summary

TableFlow QR is an existing, functional **initial working model** built with **React 19 + TypeScript + Vite + Tailwind CSS** on the frontend and **Laravel 10 + PHP 8.2 + Sanctum + MySQL 8** on the backend. Unlike a static mockup, it has a real relational schema (24+ domain tables across 9 migrations), an atomic transaction-based QR ordering engine with idempotency protection, a Kitchen Display System (KDS), a Waiter portal, a Table & QR management suite, and a Super Admin console.

However, **it is not yet production-ready for commercial multi-tenant SaaS launch**. Critical gaps exist in:
1. **Authorization & Multi-Tenancy Enforcement:** Route-level role checks (`owner`, `manager`, `cashier`, `waiter`, `kitchen`), Laravel Policies, and cross-tenant foreign key validation (`category_id`, `area_id`, `addon_group_ids`, `table_id`) are missing.
2. **Subscription & Business Model Alignment:** Currently configured for a single primary `TableFlow QR` plan (₹5,499 first year / ₹3,999 renewal) with a 30-day trial, whereas the commercial target requires **3 tiered plans** (Starter ₹6,499/₹4,999, Professional ₹9,999/₹7,999, Business ₹14,999/₹11,999), a **14-day free trial**, automated reminders, coupons, upgrades/downgrades, and payment gateway integration.
3. **Authentication & Security:** Bearer tokens are stored in `localStorage` instead of HTTP-only Sanctum cookies; login lacks rate limiting; email verification is auto-stamped (`now()`); logo upload permits `.svg` (Stored XSS risk); and `public/subscription/submit-trial-payment` is unauthenticated.
4. **Cashier / POS & Operational Completeness:** Missing split bills, PDF receipt/invoice generation, shift management, discounts/coupons, inventory tracking, and real onboarding API persistence (`OnboardingWizardPage.tsx` is static).
5. **Shared Hosting (MilesWeb) Compatibility:** Polling intervals (8–15s) and lack of server-side response caching will strain shared MySQL/PHP worker limits under concurrent dining traffic unless optimized.

---

## 2. Technology Stack Assessment

### 2.1 Verified Stack (From `frontend/package.json` & `backend/composer.json`)

| Layer | Technology | Verified Version | Suitability for Production |
|---|---|---|---|
| **Frontend Core** | React + TypeScript | React `^19.3.1`, TS `~7.0.2` | **Suitable** (modern, strict types) |
| **Build Tool** | Vite | `^8.3.6` | **Suitable** (needs code-splitting; bundle currently ~1.09 MB JS) |
| **Styling** | Tailwind CSS | `^3.4.19` | **Suitable** (custom forest/terracotta tokens configured) |
| **Routing** | React Router DOM | `^7.18.6` | **Suitable** |
| **Server State** | TanStack React Query | `^5.108.2` | **Installed but unused** in pages (pages use raw `useEffect` + `axios`) |
| **Client State** | Zustand | `^5.1.0` | **Suitable** (`authStore.ts`, `cartStore.ts`) |
| **Forms & Validation** | React Hook Form + Zod | RHF `^7.92.0`, Zod `^4.6.7` | **Installed but largely unused** (forms use manual `useState`) |
| **Charts & QR** | Recharts + `qrcode` | Recharts `^3.11.0`, QR `^1.5.4` | **Suitable** |
| **Backend Framework** | Laravel (PHP) | Laravel `^10.10`, PHP `^8.1` (Local: `8.2.12`) | **Suitable** (well-supported on MilesWeb PHP 8.2) |
| **Auth** | Laravel Sanctum | `^3.3` | **Suitable** (requires switch from `localStorage` Bearer to HTTP-only SPA cookies) |
| **Database** | MySQL (InnoDB / UTF8MB4) | MySQL 8 | **Suitable** |
| **PDF / Billing** | None installed | — | **Missing** (needs `barryvdh/laravel-dompdf` or equivalent) |
| **Payment Gateway** | Manual UPI QR (`softrenixtechnologies@upi`) | — | **Partial** (needs Razorpay / Cashfree / PhonePe for automated SaaS & optional POS) |

### 2.2 Recommendation on Stack
**Do NOT migrate the stack.** React + Vite + TypeScript + Tailwind + Laravel 10 + MySQL is the ideal stack for both TableFlow's requirements and MilesWeb shared PHP hosting. Focus effort on fixing security, utilizing already-installed libraries (`@tanstack/react-query`, `react-hook-form`, `zod`), and completing missing modules.

---

## 3. Verification Status Summary

| Check | Status | Details |
|---|---|---|
| **Static Source Inspection** | **Verified** | All backend routes, controllers, middleware, migrations, and frontend pages inspected. |
| **Frontend Lint (`npm run lint`)** | **Verified (0 errors, 114 warnings)** | `oxlint` passed with 0 errors and 114 warnings (mostly unused imports and `react-hooks/exhaustive-deps` / `set-state-in-effect`). |
| **Frontend Production Build** | **Not re-run in this session** | Prior `dist/` exists; `vite.config.ts` lacks manual chunk splitting. |
| **PHP Runtime & Extensions** | **Verified** | Local PHP `8.2.12` has `bcmath`, `ctype`, `curl`, `dom`, `fileinfo`, `gd`, `mbstring`, `openssl`, `pdo_mysql`, `tokenizer`, `xml`, `zip`. |
| **Live DB / E2E Execution** | **Unverified (MySQL Offline)** | Local MySQL on `127.0.0.1:3306` refused connection during audit (`SQLSTATE[HY000] [2002]`). Live API/E2E flow could not be executed in this session. |

---

## 4. Production Readiness Score: **44 / 100**

| Category | Weight | Score | Rationale |
|---|---:|---:|---|
| **Core QR Ordering & KDS** | 20 | 14 | Transaction-safe order creation, idempotency, KDS Kanban, and waiter calls exist; lacks item-level KDS status and strict state-machine guards. |
| **Multi-Tenancy & Isolation** | 20 | 7 | `restaurant_id` columns and `EnsureTenantAccess` exist, but missing role enforcement, Policies, and scoped foreign-key validation (IDOR risks). |
| **Security & Auth** | 20 | 5 | `localStorage` tokens, SVG upload XSS risk, unauthenticated trial payment endpoint, missing rate limiting, and missing email verification/password reset. |
| **SaaS Billing & Plans** | 15 | 6 | Manual UPI workflow works for 1st-year package, but lacks 3-tier plans, 14-day trial alignment, feature gating, automated renewals, and gateway integration. |
| **Cashier, POS & Admin** | 15 | 6 | Basic order payment recording exists; missing split bills, PDF invoices, shifts, discounts, inventory, and live onboarding persistence. |
| **UI/UX & Performance** | 10 | 6 | Clean forest/terracotta design system; needs TanStack Query caching, code-splitting, mobile table/POS polish, and accessibility fixes. |
| **Total** | **100** | **44** | **Strong prototype foundation; requires targeted hardening and SaaS completion before commercial launch.** |

# TableFlow — Landing Page & Brand System Redesign Report

**Product:** TableFlow — By Softrenix Technologies  
**Domain:** `https://tableflow.softrenix.com`  
**Date:** 2026-12-21  

---

## 1. Implemented Design System & Brand Identity

### Colour Tokens (`frontend/src/index.css` & `frontend/tailwind.config.js`)
- **Light Mode (default unless visitor has an existing or system preference):**
  - Espresso Black (Primary Heading / Text): `#242321`
  - Primary Brick Red (Primary Accent / CTA): `#B8462F`
  - Warm Cream Background: `#F9F6F0`
  - White Surface: `#FFFFFF`
  - Secondary Surface: `#F2EDE4`
  - Champagne Accent: `#D9B98C`
  - Secondary Text: `#59534C`
  - Subtle Warm Border: `#E5DFD5`
- **Dark Mode:**
  - Main Background: `#181715`
  - Surface: `#24221F`
  - Secondary Surface: `#302C27`
  - Primary Accent: `#E27A60`
  - Primary Text: `#F7F3EC`
  - Muted Text: `#ADA59A`
  - Subtle Warm Border: `#3B3630`
- **Typography (`frontend/index.html` & `frontend/tailwind.config.js`):**
  - Headings: `Manrope`
  - Interface / Body: `DM Sans`
  - Financial values: `tabular-nums`
- **Theme Persistence (`frontend/src/stores/themeStore.ts` & `frontend/index.html`):**
  - Supports Light, Dark, and System preferences persisted across refreshes without flash-of-unstyled-theme (FOUC). Default initial preference set to `light`.
- **Brand Mark & Portal Consistency:**
  - Updated `frontend/src/components/common/TableFlowLogo.tsx` and `frontend/public/favicon.svg` with Espresso (`#242321`), Brick Red (`#B8462F`), and Champagne (`#D9B98C`) styling.
  - Updated `frontend/src/components/common/Sidebar.tsx` to use the Espresso (`#242321` / `#181715`) sidebar palette, Champagne (`#D9B98C`) secondary label, and Brick Red (`#B8462F`) active indicator while preserving all operational dashboards, KDS, Waiter, Cashier POS, and Super Admin layouts.

---

## 2. Functional & Structural Changes

### Public Marketing Website
- **`frontend/src/features/marketing/MarketingLayout.tsx`:**
  - Compact sticky header with TableFlow logo, `Features`, `How It Works`, `Pricing`, `Live Demo`, `ThemeSelector`, `Log in`, and `Start Free Trial`, plus responsive mobile menu.
  - Clean footer with TableFlow by Softrenix Technologies branding, product links, pricing, demo request anchor, support, contact, and legal links.
- **`frontend/src/features/marketing/HomePage.tsx`:**
  - Split-layout Hero (`Less waiting. More serving.`), primary (`Start your 14-day free trial`) and secondary (`View live demo`) CTAs, and product preview composition.
  - Product Value Strip (First year from ₹6,499 + GST, Renewal from ₹4,999/year + GST, 14-day free trial, Zero TableFlow commission, No customer app required).
  - 5-tab Interactive Product Showcase (Mobile QR Menu, Restaurant Dashboard, Kitchen Display, Cashier POS, Table Management).
  - 6 Workflow Challenge & Solution pairs.
  - 3-step `How It Works` (`Scan`, `Order`, `Serve`).
  - Alternating Feature Showcase.
  - DB-driven 3-tier Commercial Pricing section (`Starter`, `Professional` recommended, `Business`) fetched from `/api/v1/public/plans`.
  - Onboarding Reassurance section detailing first-year setup inclusions.
  - Qualified Demo Enquiry Form (`#request-demo`) submitting `name`, `restaurant_name`, `phone`, `city`, optional `email`, `table_count`, and `message` to `POST /api/v1/public/leads`.
  - 12-item expandable FAQ accordion.
  - Non-obstructive sticky mobile CTA bar.
- **Conversion Analytics (`frontend/src/utils/analytics.ts`, `PricingPage.tsx`, `RegisterPage.tsx`):**
  - Added privacy-conscious `trackConversionEvent` helper pushing events (`start_free_trial_click`, `registration_completed`, `demo_request_submitted`, `pricing_page_viewed`, `live_demo_clicked`) to `window.dataLayer` only when present, without collecting payment or dietary data.

### Backend & Super Admin Lead Management
- **`backend/database/migrations/2026_12_21_000005_update_lead_enquiries_fields.php`:**
  - Made `lead_enquiries.email` and `lead_enquiries.message` nullable for short demo enquiry forms, added `table_count`, and updated `status` enum to `['new', 'contacted', 'demo_scheduled', 'follow_up', 'converted', 'closed']`.
- **`backend/app/Models/LeadEnquiry.php` & `backend/app/Http/Controllers/Api/LeadController.php`:**
  - Added `table_count` fillable/cast, enforced `name, restaurant_name, phone, city` for `type=demo` public submissions, and updated `updateAdmin` status validation to `new,contacted,demo_scheduled,follow_up,converted,closed`.
- **`frontend/src/features/super-admin/SuperAdminSupport.tsx`:**
  - Added `Support Tickets` and `Demo & Lead Enquiries` tabs with live status dropdown (`new`, `contacted`, `demo_scheduled`, `follow_up`, `converted`, `closed`) and toast notifications.

---

## 3. Verification & Test Results

- **Database Migrations:**
  - `php artisan migrate --no-interaction` executed cleanly on both `tableflow_db` and `tableflow_test` (`2026_12_21_000005_update_lead_enquiries_fields` — DONE).
- **Backend Automated Tests (`php artisan test`):**
  - **18 passed, 0 failed (83 assertions)** in `2.68s`, including new `test_demo_enquiry_and_super_admin_lead_status_update` verifying `POST /api/v1/public/leads` and `PATCH /api/v1/admin/leads/{id}`.
- **Frontend Lint & Production Build:**
  - `npm run lint` (`oxlint`): **0 errors**, 75 pre-existing warnings across 57 files.
  - `npm run build` (`tsc -b && vite build`): **Succeeded in 1.28s**, producing `dist/` bundle cleanly.
- **Live HTTP Verification:**
  - `GET http://localhost:5173/` returned HTTP `200` with updated `Manrope` typography in `index.html`.
  - `GET http://127.0.0.1:8000/api/v1/public/plans` returned HTTP `200` (2,193 bytes).

---

## 4. Unresolved Issues / Blockers

- **Automated Chrome Browser Screenshots:**
  - Attempted to capture desktop (`1440x900`) and mobile (`390x844`) screenshots via Chrome DevTools, which reported `BLOCKED`: `DevToolsActivePort` was not found at `C:\Users\ABHINANDAN\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`.
  - Visual screenshot inspection in a live Chrome window should be performed manually or after enabling Chrome remote debugging (`chrome://inspect/#remote-debugging`).

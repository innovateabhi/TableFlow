# TableFlow — Self-Service Funnel & Website Refinement Report

**Product:** TableFlow — By Softrenix Technologies  
**Domain:** `https://tableflow.softrenix.com`  
**Date:** 2026-12-24  

---

## 1. Visual Identity & Typography

- **Light Mode (`frontend/src/index.css`, `frontend/tailwind.config.js`):**
  - Primary Accent (Saffron): `#C77928` (`#AE6420` hover)
  - Main Background: `#FFF9F0`
  - Surface / Cards: `#FFFFFF`
  - Primary Text: `#38291F`
  - Secondary Text: `#726253`
  - Secondary Background: `#F3E5D3`
  - Border: `#E7DCCD`
- **Dark Mode:**
  - Main Background: `#1E1915`
  - Surface: `#2C241E`
  - Secondary Surface: `#362B23`
  - Primary Accent: `#E8AD68` (with dark `#1E1915` text contrast on filled accent buttons)
  - Primary Text: `#FFF5E8`
  - Secondary Text: `#BEB0A1`
  - Border: `#493C31`
- **Typography (`frontend/index.html`):** `DM Sans` and `Manrope` with `tabular-nums` on financial figures.

---

## 2. Public Website, Dedicated Feature Pages & Live Demo

- **Navigation (`frontend/src/features/marketing/MarketingLayout.tsx`):**
  - Compact header: TableFlow logo, `Product` dropdown (6 dedicated module pages), `How It Works`, `Pricing`, `Live Demo`, discreet `ThemeSelector`, `Log In`, and `Get Started`.
- **7-Section Homepage (`frontend/src/features/marketing/HomePage.tsx`):**
  1. Hero (*"Your restaurant. In sync."* / *"QR ordering, kitchen and billing — together in one simple system."* / `View Pricing`, `Try Live Demo`, *"14-day free trial. No credit card required."*)
  2. Interactive 5-tab Product Showcase (`QR Ordering`, `POS & Billing`, `Kitchen`, `Inventory`, `Reports` + `Open Live Demo`)
  3. How It Works (`Scan`, `Order`, `Serve`)
  4. Core Product Capabilities (links to `/qr-ordering`, `/pos`, `/kitchen-management`, `/inventory`, `/reports`, `/multi-outlet`)
  5. Compact Subscription Pricing (`Starter` ₹6,499 / ₹4,999 renewal; `Professional` Recommended ₹9,999 / ₹7,999 renewal; `Business` ₹14,999 / ₹11,999 renewal; all excl. GST)
  6. Frequently Asked Questions (6-item accordion)
  7. Final CTA & Footer
- **Isolated Live Demo (`frontend/src/features/marketing/LiveDemoPage.tsx` at `/live-demo`):**
  - Zero-registration interactive demonstration covering Customer QR Menu (`/q/olive-t1-qr-token`), Kitchen Workflow (KDS), POS & Billing settlement, and Restaurant Dashboard with a persistent unobtrusive `Choose Plan` / `Start 14-Day Free Trial` top bar.

---

## 3. Self-Service Acquisition Funnel, Checkout & Confirmation

- **Direct Subscription Purchase:**
  - `Pricing` (`/pricing`) → `Choose <Plan>` → `Register` (`/register?intent=subscribe&plan=<code>`) → Dedicated Two-Column `Checkout` (`/app/checkout?plan=<code>`) → Payment Reference Submission → `Pending Verification` / `Subscription Active` (`/app/subscription/status`).
- **Free Trial:**
  - `Start Free Trial` → `Register` (`/register`) → `14-Day Trial Activated` → `Onboarding` (`/onboarding`) → `Dashboard` (`/app/dashboard`).
- **Two-Column Checkout (`frontend/src/features/restaurant/CheckoutPage.tsx`):**
  - Left column: Plan switcher, Billing Address, optional GSTIN, Payment Method (`UPI QR & Reference` / `NEFT/IMPS Bank Transfer`), Terms & Refund Policy acceptance, and authorized UPI QR payment step.
  - Right column: Server-calculated Order Summary (Annual subscription, One-time setup charge for first-year subscribers, Coupon discount via `POST /api/v1/subscription/coupon-preview`, 18% GST, Final Payable Amount, Year 2+ Renewal Price).
- **Honest Verification Status (`frontend/src/features/restaurant/SubscriptionStatusPage.tsx`):**
  - Manual UPI submissions route to `/app/subscription/status?state=pending` (**Pending Verification**) and do **not** falsely claim instant activation until verified by Softrenix Super Admin.
  - Verified subscriptions display activation dates, invoice number, `Download Invoice` PDF link, `Continue Setup`, and `Go to Dashboard`.

---

## 4. Backend & Super Admin Acquisition Monitoring

- **Migration (`backend/database/migrations/2026_12_24_000007_create_acquisition_events_and_checkout_fields.php`):**
  - Added `acquisition_events` table and `billing_address`, `gstin` columns on `subscription_payments`.
- **APIs (`SubscriptionController.php`, `SuperAdminController.php`, `routes/api.php`):**
  - `POST /api/v1/public/acquisition-event` (`pricing_visit`, `live_demo_visit`)
  - `POST /api/v1/subscription/checkout-init` (tracks checkout initiation)
  - `POST /api/v1/subscription/coupon-preview` (server-side coupon & GST calculation)
  - `POST /api/v1/subscription/renew` (stores `billing_address` & `gstin`, blocks duplicate `transaction_reference` submissions with HTTP `422`)
  - `GET /api/v1/admin/dashboard` (returns `acquisition_funnel` metrics and `incomplete_checkouts` list separately from demo enquiries).
- **Super Admin UI (`frontend/src/features/super-admin/SuperAdminDashboard.tsx`):**
  - Displays Pricing Visits, Live Demo Visits, Registrations, Checkout Starts, Verified Payments, and an Incomplete Checkouts follow-up table.

---

## 5. Verification Results & Remaining Blockers

- **Database Migrations:** Applied cleanly on both `tableflow_db` and `tableflow_test`.
- **Backend Automated Tests (`php artisan test`):** **19 passed, 0 failed** (including `test_acquisition_funnel_checkout_preview_and_duplicate_utr_blocked`).
- **Frontend Lint & Production Build:** `npm run lint` (`oxlint`) passed with **0 errors** (80 warnings across 64 files); `npm run build` (`tsc -b && vite build`) succeeded in `2.73s`.
- **Local Servers:** Frontend (`http://localhost:5173/`) and Backend (`http://127.0.0.1:8000/api/v1/public/plans`) both verified returning HTTP `200`.
- **Remaining Blockers:**
  1. Automated payment gateway (e.g., Razorpay/Cashfree webhook) is not configured in this local environment; subscription activation uses the verified manual UPI reference + Super Admin verification workflow.
  2. Automated Chrome DevTools screenshots could not be captured on this host because `DevToolsActivePort` is not active (`chrome://inspect/#remote-debugging`).

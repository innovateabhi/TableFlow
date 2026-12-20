# UI/UX & Responsiveness Audit (`UI_UX_AUDIT.md`)

**Design Tokens (`frontend/tailwind.config.js`):**
- Forest Green: `#203829` (dark `#162B20`, light `#2D4E3A`)
- Muted Terracotta: `#B96339` (hover `#A4512D`, light `#F5ECE7`)
- Warm Canvas: `#F8F8F6`, Card: `#FFFFFF`, Border: `#E5E7E4`
- Typography: `Inter` sans-serif

---

## 1. Visual & Design System Assessment

### Strengths
- **Cohesive Brand Identity:** Deep forest green navigation + warm off-white `#F8F8F6` canvas + terracotta accents look clean, grounded, and commercial—avoiding generic purple/neon AI aesthetics.
- **Signature Vector Branding:** `TableFlowLogo.tsx` and dynamic browser tab title/favicon (`utils/branding.ts`) give each restaurant a tailored white-label feel.
- **Customer QR Menu (`CustomerQrPage.tsx`):** Clean mobile-first `max-w-md` layout, sticky header with "Call Staff", clear veg/non-veg icons, search, category pills, and sticky bottom cart bar.
- **Tables & QR Suite (`TablesPage.tsx`):** Thoughtful Grid / List / Floor Plan views, 1-click copy link, PNG/SVG QR download, and print-ready standee layout.

### Weaknesses & Gaps
1. **Hardcoded Plan Pricing in UI (`SubscriptionPage.tsx:40-44`, `DashboardPage.tsx:66`):** `SubscriptionPage.tsx` hardcodes `basePackagePrice = 5499.0` for the UPI modal regardless of which plan card is clicked, and `DashboardPage.tsx` hardcodes "₹3,999 + 18% GST" in the trial banner instead of reading from the backend plan API and matching the new 3-tier pricing.
2. **Unused Component Library Potential:** `@tanstack/react-query` is configured in `App.tsx`, but pages (`DashboardPage`, `OrdersPage`, `KitchenPage`, `WaiterPage`, `TablesPage`) use raw `useEffect` + `setInterval` + `useState` without skeleton loaders, stale-while-revalidate caching, or retry backoff.
3. **Form Validation & Error UX:** `react-hook-form` and `zod` are installed, yet forms (`RegisterPage.tsx`, `MenuPage.tsx`, `SettingsPage.tsx`) use `useState` and `window.alert()` for errors! Replace `alert()` with an accessible Toast notification system.
4. **Static Onboarding (`OnboardingWizardPage.tsx`):** Clicking through the 5 steps does not save anything to the backend; `Users` and `api` imports are unused.
5. **Missing Cashier / POS View:** There is no dedicated `/app/cashier` or session-billing screen; payments are buried inside `OrdersPage.tsx` row actions on a per-order basis rather than per-table session.
6. **Lint & React Anti-Patterns (`npm run lint`):** 114 warnings reported by `oxlint` (unused imports/variables and `set-state-in-effect` / `exhaustive-deps` warnings).

---

## 2. Responsiveness & Accessibility Review

- **Mobile (320px–430px):** `CustomerQrPage.tsx` and `DashboardLayout.tsx` (collapsible mobile drawer) handle mobile cleanly. However, `OrdersPage.tsx` and `SuperAdminRestaurants.tsx` rely on wide HTML `<table>` elements with horizontal scroll rather than mobile card views.
- **Tablet (768px–1024px):** `KitchenPage.tsx` 3-column Kanban (`grid-cols-1 md:grid-cols-3`) works well on landscape tablets, though it needs a fullscreen mode and working audio alert for busy kitchens.
- **Accessibility (WCAG 2.2 AA):**
  - `Modal.tsx` and `CartDrawer.tsx` should be audited for focus trapping, `Escape` key dismissal, and `aria-modal="true"`.
  - Icon-only buttons (copy/edit/delete) need consistent `aria-label` attributes.
  - `LoginPage.tsx` pre-fills demo credentials in `useState`—should be removed or hidden behind a dev-only toggle.

---

## 3. Component Disposition

| Component / Page | Action | Notes |
|---|---|---|
| `TableFlowLogo.tsx`, `Sidebar.tsx`, `Header.tsx`, `Card.tsx`, `Badge.tsx` | **Retain** | Solid design-system foundation. |
| `CustomerQrPage.tsx`, `DishDetailModal.tsx`, `CartDrawer.tsx`, `WaiterCallModal.tsx` | **Retain & Extend** | Add egg filter pill, session bill view, and required-addon validation feedback. |
| `TablesPage.tsx` | **Retain & Refactor** | Clean up unused imports; add session-level billing shortcut. |
| `OrdersPage.tsx`, `KitchenPage.tsx`, `WaiterPage.tsx` | **Improve** | Migrate to TanStack Query, replace `alert()` with toasts, add KDS audio & KOT print. |
| `SubscriptionPage.tsx`, `PricingPage.tsx`, `HomePage.tsx` | **Refactor** | Align with 14-day trial and 3-tier pricing (Starter / Professional / Business); remove hardcoded ₹5,499. |
| `OnboardingWizardPage.tsx` | **Rewrite / Wire to API** | Connect every step to backend persistence. |
| **New Needed:** `CashierPosPage.tsx`, `ToastProvider.tsx` | **Build New** | Session billing, split bills, PDF receipt, and accessible error/success toasts. |

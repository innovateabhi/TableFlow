import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  QrCode,
  ChefHat,
  Receipt,
  Boxes,
  BarChart3,
  Building2,
  MonitorSmartphone,
} from 'lucide-react';
import { MarketingLayout } from './MarketingLayout';
import { slideUpVariants, VIEWPORT_ONCE } from '../../utils/motion';
import { trackConversionEvent } from '../../utils/analytics';

interface FeaturePageConfig {
  badge: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  highlights: { title: string; description: string }[];
  capabilities: string[];
  planNote: string;
}

const FeatureDetailTemplate: React.FC<FeaturePageConfig> = ({
  badge,
  title,
  subtitle,
  icon,
  highlights,
  capabilities,
  planNote,
}) => {
  return (
    <MarketingLayout>
      {/* Hero */}
      <section className="bg-surface border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-secondary border border-border text-xs font-semibold text-terracotta">
              {icon}
              <span>{badge}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-heading tracking-tight leading-tight">
              {title}
            </h1>
            <p className="text-base text-subtext leading-relaxed max-w-2xl">{subtitle}</p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/book-demo"
                className="px-5 py-3 rounded-lg bg-forest hover:bg-forest-hover text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <span>Book a Free Demo</span>
                <ArrowRight size={15} />
              </Link>
              <Link
                to="/register"
                onClick={() => trackConversionEvent('start_free_trial_click', { location: badge })}
                className="px-5 py-3 rounded-lg border border-border bg-canvas hover:bg-surface-secondary text-heading text-sm font-semibold transition-colors"
              >
                Start 14-Day Free Trial
              </Link>
              <Link
                to="/pricing"
                className="px-4 py-3 text-sm font-semibold text-terracotta hover:underline"
              >
                View Pricing
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 bg-canvas border border-border rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-bold text-heading uppercase tracking-wider">
              Implemented Capabilities
            </h2>
            <ul className="space-y-2.5 text-sm text-heading">
              {capabilities.map((cap) => (
                <li key={cap} className="flex items-start gap-2.5">
                  <Check size={16} className="text-status-success shrink-0 mt-0.5" />
                  <span>{cap}</span>
                </li>
              ))}
            </ul>
            <div className="pt-3 border-t border-border text-xs text-subtext">{planNote}</div>
          </div>
        </div>
      </section>

      {/* Operational Highlights */}
      <motion.section
        variants={slideUpVariants}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8"
      >
        <div className="max-w-2xl space-y-2">
          <h2 className="text-2xl font-bold text-heading">How it works on your floor</h2>
          <p className="text-sm text-subtext">
            Connected directly to your tables, kitchen display, and MySQL database.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {highlights.map((h) => (
            <div key={h.title} className="bg-surface border border-border rounded-xl p-6 shadow-subtle space-y-2">
              <h3 className="text-base font-bold text-heading">{h.title}</h3>
              <p className="text-sm text-subtext leading-relaxed">{h.description}</p>
            </div>
          ))}
        </div>
      </motion.section>

      {/* Bottom CTA */}
      <section className="bg-surface border-t border-border py-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-heading">See TableFlow with your own menu</h2>
            <p className="text-sm text-subtext mt-1">
              Book a guided walkthrough or start a 14-day free trial with no credit card required.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/book-demo"
              className="px-5 py-2.5 rounded-lg bg-forest hover:bg-forest-hover text-white text-sm font-semibold"
            >
              Book a Free Demo
            </Link>
            <Link
              to="/q/olive-t1-qr-token"
              className="px-5 py-2.5 rounded-lg border border-border bg-canvas hover:bg-surface-secondary text-heading text-sm font-semibold"
            >
              Try Live Demo
            </Link>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
};

export const PosPage: React.FC = () => (
  <FeatureDetailTemplate
    badge="Restaurant POS"
    icon={<MonitorSmartphone size={14} />}
    title="Fast browser-based Restaurant POS for dine-in and counter orders."
    subtitle="Manage dine-in table sessions, staff-assisted manual orders, kitchen routing, and shift reconciliation from any tablet or desktop browser."
    capabilities={[
      'Dine-in table session & manual staff order creation',
      'Live order status tracking from Placed to Served & Completed',
      'Cashier shift opening, cash drawer tracking, and closing summary',
      'Role-based access for Owners, Managers, Cashiers, Waiters, and Kitchen',
      'Works on existing tablets, laptops, and desktops without proprietary hardware',
    ]}
    highlights={[
      {
        title: 'Unified QR + Staff Orders',
        description: 'Orders placed by guests via QR and orders punched in by staff flow into the exact same table session.',
      },
      {
        title: 'Shift Reconciliation',
        description: 'Cashiers open and close shifts with expected vs counted cash totals and payment method breakdowns.',
      },
      {
        title: 'Tenant-Isolated Data',
        description: 'Every menu item, order, and payment is strictly scoped to your authorized restaurant organization.',
      },
    ]}
    planNote="Core POS & live order management is included in Starter; advanced POS, shifts, and split billing are included in Professional and Business."
  />
);

export const QrOrderingPage: React.FC = () => (
  <FeatureDetailTemplate
    badge="QR Ordering"
    icon={<QrCode size={14} />}
    title="Contactless QR menu and table ordering with zero app downloads."
    subtitle="Guests scan their table QR code, filter Veg/Non-Veg/Egg dishes, customize portions and add-ons, and place orders directly to your kitchen."
    capabilities={[
      'Unique table QR codes with downloadable print-ready standees',
      'Dietary filters (Veg, Non-Veg, Egg) and instant menu search',
      'Portion variants, required/optional add-on groups, and cooking notes',
      'One-tap Call Waiter, Request Water, and Request Bill actions',
      'Additional orders consolidated into the active dining session',
    ]}
    highlights={[
      {
        title: 'Mobile-First Speed',
        description: 'Opens instantly in mobile Chrome or Safari without forcing diners to install an app or register an account.',
      },
      {
        title: 'Server-Verified Pricing',
        description: 'All dish prices, modifiers, and taxes are recalculated on the backend to prevent client-side price tampering.',
      },
      {
        title: 'Live Order Status',
        description: 'Diners can track Placed, Accepted, Preparing, Ready, and Served progress right from their table session.',
      },
    ]}
    planNote="Included in Starter, Professional, and Business plans with unlimited customer food orders and zero per-order commission."
  />
);

export const KitchenManagementPage: React.FC = () => (
  <FeatureDetailTemplate
    badge="Kitchen Management"
    icon={<ChefHat size={14} />}
    title="Real-time Kitchen Display System (KDS) & Waiter Coordination."
    subtitle="Replace handwritten KOT slips with structured kitchen queues, elapsed prep timers, audible alerts, and instant waiter pickup notifications."
    capabilities={[
      'Dedicated New, Preparing, and Ready for Pickup KDS columns',
      'Elapsed preparation timers with visual warning thresholds',
      'Deduplicated audible chime alerts for genuinely new tickets',
      'Portion variants, add-ons, and special customer cooking notes',
      'Direct Ready-to-Serve handoff to the Waiter Station portal',
    ]}
    highlights={[
      {
        title: 'Zero Lost Tickets',
        description: 'Every confirmed order creates a kitchen ticket automatically—no manual re-entry or misread handwriting.',
      },
      {
        title: 'Tablet-Ready Layout',
        description: 'Fullscreen mode and high-contrast cards designed for landscape kitchen tablets in busy service hours.',
      },
      {
        title: 'Waiter Service Sync',
        description: 'Waiters see ready orders and customer assistance calls (water, bill, help) in one dedicated mobile view.',
      },
    ]}
    planNote="Kitchen Display System and Waiter Portal are included across Starter, Professional, and Business plans."
  />
);

export const BillingFeaturePage: React.FC = () => (
  <FeatureDetailTemplate
    badge="Restaurant Billing"
    icon={<Receipt size={14} />}
    title="Consolidated table billing, split payments, and GST receipts."
    subtitle="Combine multiple QR and staff orders under one dining session into a clean GST-ready bill with Cash, UPI, Card, and split payment recording."
    capabilities={[
      'Automatic consolidation of multiple orders per table dining session',
      'Configurable GST percentage and optional service charge',
      'Cash, UPI, Card, and split/mixed payment recording',
      'Discount & promo code application with backend validation',
      'Printable 58mm, 80mm thermal, and A4 PDF receipts',
    ]}
    highlights={[
      {
        title: 'Accurate Table Settlement',
        description: 'Add-on orders placed mid-meal automatically merge into the open session bill before settlement.',
      },
      {
        title: 'Split Billing',
        description: 'Record partial Cash + UPI or multi-guest split payments cleanly without closing the wrong table.',
      },
      {
        title: 'Audit-Ready Receipts',
        description: 'Every settled bill stores an immutable invoice snapshot and payment audit trail in MySQL.',
      },
    ]}
    planNote="Basic billing & PDF receipts are included in Starter; advanced split billing, discounts, and cashier shifts are included in Professional and Business."
  />
);

export const InventoryFeaturePage: React.FC = () => (
  <FeatureDetailTemplate
    badge="Inventory Management"
    icon={<Boxes size={14} />}
    title="Recipe-linked ingredient inventory and low-stock alerts."
    subtitle="Track raw materials, link ingredient quantities to menu dishes, automatically deduct stock on orders, and manage supplier restocks."
    capabilities={[
      'Ingredient catalog with units (kg, g, L, ml, pcs) and reorder thresholds',
      'Dish-to-ingredient recipe mapping for automatic stock deduction',
      'Stock ledger tracking purchases, deductions, and manual adjustments',
      'Low-stock alerts for kitchen and purchasing managers',
      'Supplier directory linked to restock entries',
    ]}
    highlights={[
      {
        title: 'Automatic Recipe Deduction',
        description: 'When an order is placed or prepared, linked ingredient quantities deduct automatically from current stock.',
      },
      {
        title: 'Clear Stock Ledger',
        description: 'Review every inward purchase and outward consumption entry with timestamps and staff attribution.',
      },
      {
        title: 'Prevent Stockouts',
        description: 'Spot low-stock ingredients early before dinner service and toggle unavailable dishes in one click.',
      },
    ]}
    planNote="Inventory and supplier management are included in the Professional and Business plans."
  />
);

export const ReportsFeaturePage: React.FC = () => (
  <FeatureDetailTemplate
    badge="Reports & Analytics"
    icon={<BarChart3 size={14} />}
    title="Daily sales, item performance, and tax reporting."
    subtitle="Understand what sells best, monitor collected vs pending order values, and export clean financial summaries for your accountant."
    capabilities={[
      'Daily, weekly, and custom date-range sales summaries',
      'Payment method breakdown across Cash, UPI, and Card',
      'Top-selling dishes and category revenue analysis',
      'Tax & discount summaries for GST filing preparation',
      'Cashier shift logs and order history exports',
    ]}
    highlights={[
      {
        title: 'Live Dashboard KPIs',
        description: 'See today’s live order volume, collected revenue, and active table occupancy at a glance.',
      },
      {
        title: 'Menu Engineering',
        description: 'Identify high-volume dishes and slow movers using real order item data.',
      },
      {
        title: 'Accountant-Friendly',
        description: 'Consistent INR tabular numerals and itemized GST breakdowns across all reports.',
      },
    ]}
    planNote="Basic sales reports are included in Starter; advanced analytics are included in Professional and Business."
  />
);

export const MultiOutletPage: React.FC = () => (
  <FeatureDetailTemplate
    badge="Multi-Outlet Management"
    icon={<Building2 size={14} />}
    title="Manage up to 3 restaurant outlets from one Softrenix account."
    subtitle="Switch seamlessly between authorized branches, assign branch-specific staff roles, and keep menus, tables, and billing cleanly separated."
    capabilities={[
      'Switch active outlets from the dashboard header without re-logging in',
      'Up to 3 restaurant outlets and 30 staff accounts on the Business plan',
      'Outlet-scoped menus, tables, QR codes, orders, and cashier shifts',
      'Granular staff role permissions per restaurant branch',
      'Centralised subscription & billing management under one organization',
    ]}
    highlights={[
      {
        title: 'Strict Branch Isolation',
        description: 'Each outlet maintains independent tables, kitchen queues, and financial ledgers while owners oversee all branches.',
      },
      {
        title: 'Single Sign-On Switching',
        description: 'Owners and regional managers move between outlets in one click from the top navigation bar.',
      },
      {
        title: 'Predictable Annual Pricing',
        description: 'Business plan is ₹11,999 + GST/year (₹14,999 + GST in Year 1 including ₹3,000 one-time setup) for up to 3 outlets.',
      },
    ]}
    planNote="Multi-outlet management (up to 3 outlets and 30 staff accounts) is included in the Business plan."
  />
);

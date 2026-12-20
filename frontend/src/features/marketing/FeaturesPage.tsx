import React from 'react';
import { Link } from 'react-router-dom';
import {
  QrCode,
  ChefHat,
  ShoppingBag,
  BarChart3,
  BellRing,
  Receipt,
  ShieldCheck,
  Users,
  ArrowRight,
} from 'lucide-react';
import { MarketingLayout } from './MarketingLayout';

export const FeaturesPage: React.FC = () => {
  const items = [
    {
      title: 'Mobile-First QR Menu',
      desc: 'Veg, Non-Veg, and Egg filters, portion variants, required/optional add-ons, allergen notes, and instant cart updates.',
      icon: QrCode,
    },
    {
      title: 'Kitchen Display System (KDS)',
      desc: 'Incoming, Preparing, and Ready queues with elapsed time alerts, fullscreen display mode, and audible order chime.',
      icon: ChefHat,
    },
    {
      title: 'Waiter Service Desk',
      desc: 'Real-time call waiter, water, and bill requests plus ready-to-serve dish handoff.',
      icon: BellRing,
    },
    {
      title: 'Order & Session Management',
      desc: 'Idempotent order placement, multi-order dining sessions, and validated order fulfillment transitions.',
      icon: ShoppingBag,
    },
    {
      title: 'Cashier & Table Settlement',
      desc: 'Consolidated session bills with Cash, UPI, and Card recording and unpaid-balance checks before closing tables.',
      icon: Receipt,
    },
    {
      title: 'Role-Based Staff Access',
      desc: 'Granular Owner, Manager, Cashier, Waiter, and Kitchen permissions enforced on the backend.',
      icon: Users,
    },
    {
      title: 'Tenant Data Isolation',
      desc: 'Strict restaurant-level scoping so menus, tables, staff, and financial records stay isolated per tenant.',
      icon: ShieldCheck,
    },
    {
      title: 'Business Reports & CSV Export',
      desc: 'Date-filtered order totals, collected revenue, top dishes, payment method breakdown, and CSV export.',
      icon: BarChart3,
    },
  ];

  return (
    <MarketingLayout>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-terracotta">
            Platform Capabilities
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-heading">
            Built for Smooth Dining Room & Kitchen Operations
          </h1>
          <p className="text-sm sm:text-base text-subtext">
            Every module in TableFlow shares one database and consistent business rules—from table QR scan to cashier settlement.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {items.map((item) => (
            <div key={item.title} className="bg-surface border border-border rounded-xl p-5 shadow-card space-y-2.5">
              <div className="w-10 h-10 rounded-lg bg-surface-secondary text-forest dark:text-sage flex items-center justify-center">
                <item.icon size={20} />
              </div>
              <h2 className="text-base font-bold text-heading">{item.title}</h2>
              <p className="text-xs text-subtext leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="text-center">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-forest hover:bg-forest-hover text-white text-sm font-semibold transition-colors"
          >
            <span>Start 14-Day Free Trial</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      </section>
    </MarketingLayout>
  );
};

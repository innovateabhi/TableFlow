import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  QrCode,
  ChefHat,
  ShoppingBag,
  BarChart3,
  BellRing,
  Receipt,
  Check,
  ArrowRight,
  Smartphone,
  ShieldCheck,
} from 'lucide-react';
import { MarketingLayout } from './MarketingLayout';
import api from '../../services/api';
import { Plan } from '../../types';
import { formatCurrency } from '../../utils/format';

export const HomePage: React.FC = () => {
  const { data: plansData } = useQuery({
    queryKey: ['public-plans'],
    queryFn: async () => {
      const res = await api.get('/public/plans');
      return res.data;
    },
  });

  const plans: Plan[] = plansData?.plans || [];
  const trialDays: number = plansData?.trial_days || 14;

  const features = [
    {
      title: 'Contactless QR Table Menu',
      desc: 'Guests scan the table QR code and browse a fast, mobile-first digital menu in their browser with no app download.',
      icon: Smartphone,
    },
    {
      title: 'Live Order & Kitchen Display (KDS)',
      desc: 'Confirmed table orders route directly to your Kitchen Display System with prep timers and status updates.',
      icon: ChefHat,
    },
    {
      title: 'Waiter Service Requests',
      desc: 'Diners can request water, call a waiter, or ask for the bill from their table, with instant staff acknowledgement.',
      icon: BellRing,
    },
    {
      title: 'Table & QR Standee Management',
      desc: 'Organize dining sections, set seating capacities, download PNG/SVG QR cards, and manage active dining sessions.',
      icon: QrCode,
    },
    {
      title: 'Cashier Settlement & GST Billing',
      desc: 'Consolidate multiple orders under one table session, record Cash, UPI, or Card payments, and track unpaid balances.',
      icon: Receipt,
    },
    {
      title: 'Daily Operations Analytics',
      desc: 'Monitor today’s order value, collected revenue, popular dishes, and export order reports to CSV.',
      icon: BarChart3,
    },
  ];

  const faqs = [
    {
      q: 'Do my guests need to install an app or register?',
      a: 'No. Customers simply scan the table QR code with their phone camera and place orders directly in their mobile browser.',
    },
    {
      q: 'How does the 14-day free trial work?',
      a: 'New restaurants receive a 14-day free trial with Professional-tier access and no credit card required. You are never charged automatically.',
    },
    {
      q: 'What is included in the first-year setup fee?',
      a: 'The one-time setup charge covers initial restaurant onboarding, menu structuring assistance, and QR standee configuration.',
    },
    {
      q: 'Does TableFlow charge commission on food orders?',
      a: 'No. TableFlow is a flat annual SaaS subscription with unlimited food orders and zero per-order commission.',
    },
  ];

  return (
    <MarketingLayout>
      {/* Hero Section */}
      <section className="border-b border-border bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-secondary border border-border text-xs font-semibold text-forest dark:text-sage">
              <ShieldCheck size={14} />
              <span>By Softrenix Technologies • {trialDays}-Day Free Trial</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-heading tracking-tight leading-tight">
              Turn every dining table into a faster, organized ordering workflow.
            </h1>

            <p className="text-base sm:text-lg text-subtext max-w-2xl leading-relaxed">
              TableFlow gives restaurants, cafés, and dining venues a branded mobile QR menu, real-time Kitchen Display System, waiter call desk, and table billing in one unified platform.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-forest hover:bg-forest-hover text-white text-sm font-semibold transition-colors shadow-subtle"
              >
                <span>Start Free Trial</span>
                <ArrowRight size={16} />
              </Link>
              <Link
                to="/pricing"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-border bg-surface hover:bg-surface-secondary text-heading text-sm font-semibold transition-colors"
              >
                <span>View Pricing</span>
              </Link>
              <Link
                to="/q/olive-t1-qr-token"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-lg text-terracotta hover:underline text-sm font-semibold"
              >
                <span>Try Live Customer Menu</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl overflow-hidden border border-border bg-canvas shadow-card">
              <img
                src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=80"
                alt="Modern restaurant dining room powered by TableFlow QR ordering"
                className="w-full h-64 sm:h-80 object-cover"
              />
              <div className="p-4 bg-surface border-t border-border flex items-center justify-between text-xs">
                <div>
                  <span className="font-semibold text-heading block">Built for Indian Hospitality</span>
                  <span className="text-subtext">INR billing, Veg/Non-Veg/Egg markers, GST-ready</span>
                </div>
                <ShoppingBag size={18} className="text-terracotta shrink-0" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Product Interface Previews */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
        <div className="max-w-2xl space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-terracotta">
            Unified Operations
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-heading">
            Designed for guests, kitchen staff, waiters, and owners
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-surface border border-border rounded-xl p-5 shadow-card space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-subtext">
              <span>Customer Mobile Menu</span>
              <span className="px-2 py-0.5 rounded bg-surface-secondary text-heading">Table T-01</span>
            </div>
            <div className="rounded-lg border border-border bg-canvas p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between font-semibold text-heading">
                <span>Paneer Tikka</span>
                <span className="tabular-nums">₹280.00</span>
              </div>
              <div className="flex items-center justify-between text-subtext">
                <span>Portion: Full • Extra Mint Chutney</span>
                <span className="px-2 py-0.5 rounded bg-forest text-white text-[11px]">Add</span>
              </div>
            </div>
          </div>

          <div className="bg-surface border border-border rounded-xl p-5 shadow-card space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-subtext">
              <span>Kitchen Display (KDS)</span>
              <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">Preparing</span>
            </div>
            <div className="rounded-lg border border-border bg-canvas p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between font-semibold text-heading">
                <span>KOT-4912 • Table T-01</span>
                <span className="tabular-nums text-subtext">6m elapsed</span>
              </div>
              <div className="text-subtext">2x Butter Chicken, 4x Garlic Naan</div>
            </div>
          </div>

          <div className="bg-surface border border-border rounded-xl p-5 shadow-card space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-subtext">
              <span>Cashier & Table Session</span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">Settle</span>
            </div>
            <div className="rounded-lg border border-border bg-canvas p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between font-semibold text-heading">
                <span>Session SESS-8821</span>
                <span className="tabular-nums">₹1,420.00</span>
              </div>
              <div className="text-subtext">Cash / UPI / Card settlement tracking</div>
            </div>
          </div>
        </div>
      </section>

      {/* Key Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="max-w-2xl space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-terracotta">
            Core Capabilities
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-heading">
            Everything needed to run QR table ordering cleanly
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => (
            <div key={f.title} className="bg-surface border border-border rounded-xl p-6 shadow-card space-y-3">
              <div className="w-10 h-10 rounded-lg bg-surface-secondary text-forest dark:text-sage flex items-center justify-center">
                <f.icon size={20} />
              </div>
              <h3 className="text-base font-bold text-heading">{f.title}</h3>
              <p className="text-sm text-subtext leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Database-Driven Subscription Plan Preview */}
      {plans.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-terracotta">
                Transparent Annual Plans
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-heading">
                Simple pricing in INR, excluding GST
              </h2>
            </div>
            <Link to="/pricing" className="text-sm font-semibold text-forest dark:text-sage hover:underline inline-flex items-center gap-1">
              <span>Compare all plan limits</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`bg-surface rounded-xl p-6 shadow-card flex flex-col justify-between ${
                  plan.is_recommended ? 'border-2 border-forest dark:border-sage' : 'border border-border'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-heading">{plan.name}</h3>
                    {plan.is_recommended && (
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-forest text-white">
                        Recommended
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-subtext">{plan.description}</p>
                  <div className="p-3.5 rounded-lg bg-canvas border border-border space-y-1">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-2xl font-bold text-heading tabular-nums">
                        {formatCurrency(plan.first_year_package_price)}
                      </span>
                      <span className="text-xs text-subtext">+ GST (1st year)</span>
                    </div>
                    <p className="text-xs text-subtext tabular-nums">
                      Annual renewal: {formatCurrency(plan.annual_price)} + GST
                    </p>
                  </div>
                  <ul className="space-y-2 text-xs text-heading">
                    {plan.features?.slice(0, 5).map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check size={14} className="text-status-success shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to="/register"
                  className={`mt-6 w-full py-2.5 rounded-lg text-xs font-semibold text-center transition-colors ${
                    plan.is_recommended
                      ? 'bg-forest hover:bg-forest-hover text-white'
                      : 'border border-border bg-surface hover:bg-surface-secondary text-heading'
                  }`}
                >
                  Start {trialDays}-Day Free Trial
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* FAQ */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <h2 className="text-2xl font-bold text-heading text-center">Frequently Asked Questions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {faqs.map((item) => (
            <div key={item.q} className="bg-surface border border-border rounded-xl p-5 space-y-2">
              <h3 className="text-sm font-bold text-heading">{item.q}</h3>
              <p className="text-xs text-subtext leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </section>
    </MarketingLayout>
  );
};

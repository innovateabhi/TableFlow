import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ArrowRight,
  Plus,
  Minus,
  Smartphone,
  ChefHat,
  Receipt,
  Boxes,
  BarChart3,
  Clock,
} from 'lucide-react';
import { MarketingLayout } from './MarketingLayout';
import heroCounterImg from '../../assets/hero-counter.jpg';
import api from '../../services/api';
import { Plan } from '../../types';
import { formatCurrency } from '../../utils/format';
import { trackConversionEvent } from '../../utils/analytics';
import { useAuthStore } from '../../stores/authStore';
import {
  MOTION_EASE,
  TRANSITION_FAST,
  VIEWPORT_ONCE,
  slideUpVariants,
  staggerContainerVariants,
  staggerItemVariants,
} from '../../utils/motion';

type DemoTab = 'qr_menu' | 'pos' | 'kds' | 'inventory' | 'reports';

export const HomePage: React.FC = () => {
  const { token } = useAuthStore();
  const location = useLocation();
  const [activeDemoTab, setActiveDemoTab] = useState<DemoTab>('qr_menu');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.replace('#', '');
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
      }
    });
  }, [location.hash]);

  const { data: plansData } = useQuery({
    queryKey: ['public-plans'],
    queryFn: async () => (await api.get('/public/plans')).data,
  });

  const plans: Plan[] = plansData?.plans || [];
  const trialDays: number = plansData?.trial_days || 14;
  const gstRate: number = plansData?.gst_rate || 18;

  const demoTabs: {
    id: DemoTab;
    label: string;
    icon: React.ReactNode;
    benefit: string;
    summary: string;
    bullets: string[];
  }[] = [
    {
      id: 'qr_menu',
      label: 'QR Ordering',
      icon: <Smartphone size={15} />,
      benefit: 'Let guests order straight from their table',
      summary: 'Diners scan their table QR code in any mobile browser—no app download or signup required.',
      bullets: [
        'Veg, Non-Veg & Egg dietary filters with instant search',
        'Portion variants, required add-ons & cooking notes',
        'One-tap Call Waiter, Request Water & Request Bill',
      ],
    },
    {
      id: 'pos',
      label: 'POS & Billing',
      icon: <Receipt size={15} />,
      benefit: 'Keep every table session and payment clean',
      summary: 'Merge multiple QR and staff orders into one accurate GST bill with split payment support.',
      bullets: [
        'Cash, UPI, Card & split/mixed payment recording',
        'Cashier shift drawer opening & closing reconciliation',
        '58mm, 80mm thermal & A4 PDF receipts',
      ],
    },
    {
      id: 'kds',
      label: 'Kitchen Display',
      icon: <ChefHat size={15} />,
      benefit: 'Manage your kitchen without confusion',
      summary: 'Replace handwritten KOT slips with structured prep queues, timers, and waiter pickup alerts.',
      bullets: [
        'New, Preparing & Ready for Pickup columns',
        'Elapsed preparation timers & deduplicated sound alerts',
        'Instant Ready-to-Serve sync to the Waiter portal',
      ],
    },
    {
      id: 'inventory',
      label: 'Inventory',
      icon: <Boxes size={15} />,
      benefit: 'Track raw ingredients automatically',
      summary: 'Link dish recipes to ingredients so every order deducts stock accurately in real time.',
      bullets: [
        'Recipe-based automatic ingredient deduction',
        'Low-stock threshold alerts before service',
        'Supplier directory & purchase stock ledger',
      ],
    },
    {
      id: 'reports',
      label: 'Reports & Analytics',
      icon: <BarChart3 size={15} />,
      benefit: 'Know how your restaurant is performing',
      summary: 'Monitor daily revenue, top-selling dishes, payment splits, and GST-ready exports.',
      bullets: [
        'Daily, weekly & custom date-range sales trends',
        'Collected vs pending order value visibility',
        'Exportable order & GST tax summaries',
      ],
    },
  ];

  const planTaglines: Record<string, string> = {
    starter: 'For cafés and small restaurants',
    professional: 'For growing restaurants',
    business: 'For multi-outlet businesses',
  };

  const faqs = [
    {
      q: 'What is TableFlow?',
      a: 'TableFlow is a restaurant QR ordering, Kitchen Display System (KDS), waiter service, cashier POS, and inventory SaaS platform built by Softrenix Technologies.',
    },
    {
      q: 'Do customers need to download an app?',
      a: 'No. Diners scan the table QR code and order directly in their mobile browser without downloading an app or creating an account.',
    },
    {
      q: 'How does QR table ordering work?',
      a: 'Each table has a unique QR code. When scanned, guests browse your digital menu, customize dishes, and submit orders straight to your kitchen and POS.',
    },
    {
      q: 'Can I try TableFlow before purchasing?',
      a: 'Yes. You can explore the Live Interactive Demo without signing up, or activate a 14-day free trial with no credit card required.',
    },
    {
      q: 'Does TableFlow charge any order commission?',
      a: 'No. TableFlow charges zero commission on food orders across all plans.',
    },
    {
      q: 'Why are first-year charges higher?',
      a: 'Year 1 includes a one-time setup, onboarding, and training fee (₹1,500 Starter, ₹2,000 Professional, ₹3,000 Business). Subsequent annual renewals (₹4,999, ₹7,999, ₹11,999 + GST) exclude setup charges.',
    },
    {
      q: 'Can I use my existing POS software?',
      a: 'TableFlow includes its own browser-based POS, table billing, and PDF receipt printing. External third-party POS integrations are not included.',
    },
    {
      q: 'Can I import my current restaurant menu?',
      a: 'Yes. You can add categories and dishes during onboarding or from Menu Management, and export/manage menu availability anytime.',
    },
    {
      q: 'How many staff accounts can I create?',
      a: 'Starter includes up to 10 waiter & kitchen staff combined, 2 cashiers, and 1 manager. Professional includes up to 40 waiter & kitchen combined, 5 cashiers, and 3 managers. Business includes unlimited staff accounts.',
    },
    {
      q: 'Can I manage multiple restaurant outlets?',
      a: 'Yes. The Business plan supports up to 3 restaurant outlets under one organization with seamless outlet switching.',
    },
    {
      q: 'What happens after my free trial expires?',
      a: 'Your menu, tables, and historical reports remain preserved. New QR ordering is paused while staff can settle open bills and subscribe anytime.',
    },
    {
      q: 'What support and training are included?',
      a: 'Initial menu configuration, QR code setup, owner & staff training, and ticket-based Softrenix support are included.',
    },
  ];

  const currentTab = demoTabs.find((t) => t.id === activeDemoTab) || demoTabs[0];

  return (
    <MarketingLayout>
      <div className="pb-16 md:pb-0">
        {/* 1. Approved Hero Section */}
        <section id="hero" className="scroll-mt-28 bg-canvas border-b border-border/70">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <motion.div
              variants={staggerContainerVariants}
              initial="hidden"
              animate="visible"
              className="lg:col-span-5 space-y-5"
            >
              <motion.h1
                variants={staggerItemVariants}
                className="text-4xl sm:text-5xl xl:text-[56px] font-extrabold text-heading tracking-tight leading-[1.08]"
              >
                Your restaurant.
                <br />
                Everything in sync.
              </motion.h1>

              <motion.p
                variants={staggerItemVariants}
                className="text-base sm:text-lg text-subtext leading-relaxed max-w-md"
              >
                QR ordering, kitchen and billing. One connected system for your restaurant.
              </motion.p>

              <motion.div
                variants={staggerItemVariants}
                className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1"
              >
                <Link
                  to="/pricing"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-forest hover:bg-forest-hover text-white text-sm font-semibold transition-all duration-150 active:scale-[0.98]"
                >
                  <span>View Pricing</span>
                  <ArrowRight size={16} />
                </Link>
                <Link
                  to="/live-demo"
                  onClick={() => trackConversionEvent('live_demo_clicked', { location: 'hero' })}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg border border-border bg-surface hover:bg-surface-secondary text-heading text-sm font-semibold transition-all duration-150 active:scale-[0.98]"
                >
                  <span>Try Live Demo</span>
                </Link>
              </motion.div>

              <motion.p variants={staggerItemVariants} className="text-xs text-subtext font-medium pt-0.5">
                {trialDays}-day free trial. No credit card required.
              </motion.p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.985, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.36, ease: MOTION_EASE, delay: 0.06 }}
              className="lg:col-span-7"
            >
              <div className="rounded-2xl overflow-hidden border border-border/70 shadow-card bg-surface">
                <img
                  src={heroCounterImg}
                  alt="Restaurant counter with TableFlow POS tablet, smartphone QR ordering menu, and tabletop QR stand"
                  width={1027}
                  height={632}
                  className="w-full h-auto object-cover block"
                />
              </div>
            </motion.div>
          </div>
        </section>

        {/* 2. Product Walkthrough Redesign */}
        <motion.section
          variants={slideUpVariants}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 space-y-8"
        >
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-heading tracking-tight">
              Everything your restaurant needs to run smoothly.
            </h2>
            <p className="text-base text-subtext">
              From the first order to the final bill.
            </p>
          </div>

          {/* Compact Tab Navigation with Animated Active Indicator */}
          <div className="flex flex-wrap gap-2 border-b border-border pb-3">
            {demoTabs.map((t) => {
              const active = activeDemoTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveDemoTab(t.id)}
                  className={`relative px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                    active ? 'text-white' : 'text-heading hover:bg-surface-secondary'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="walkthrough-tab"
                      transition={TRANSITION_FAST}
                      className="absolute inset-0 bg-forest rounded-lg"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-2">
                    {t.icon}
                    <span>{t.label}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="bg-surface border border-border rounded-2xl p-6 sm:p-8 lg:p-10 shadow-card">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeDemoTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={TRANSITION_FAST}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center"
              >
                {/* Left: Benefit, Summary, 3 Features & CTA */}
                <div className="lg:col-span-5 space-y-5">
                  <div className="space-y-2">
                    <h3 className="text-xl sm:text-2xl font-bold text-heading">{currentTab.benefit}</h3>
                    <p className="text-sm text-subtext leading-relaxed">{currentTab.summary}</p>
                  </div>
                  <ul className="space-y-2.5 text-xs sm:text-sm text-heading">
                    {currentTab.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2.5">
                        <Check size={15} className="text-status-success shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-1">
                    <Link
                      to="/live-demo"
                      onClick={() => trackConversionEvent('live_demo_clicked', { location: 'walkthrough' })}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-forest hover:bg-forest-hover text-white text-xs sm:text-sm font-semibold transition-colors"
                    >
                      <span>Try Live Demo</span>
                      <ArrowRight size={15} />
                    </Link>
                  </div>
                </div>

                {/* Right: Realistic TableFlow Application Frame */}
                <div className="lg:col-span-7 bg-canvas border border-border rounded-xl p-4 sm:p-6">
                  {activeDemoTab === 'qr_menu' && (
                    <div className="max-w-md mx-auto bg-surface border border-border rounded-xl overflow-hidden shadow-subtle">
                      <div className="px-4 py-3 border-b border-border flex items-center justify-between bg-surface-secondary/50">
                        <div>
                          <span className="text-sm font-bold text-heading block">The Olive Bistro</span>
                          <span className="text-[11px] font-semibold text-terracotta">Table T-01 • Active Session</span>
                        </div>
                        <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-surface border border-border text-heading">
                          Veg / Non-Veg
                        </span>
                      </div>
                      <div className="p-4 space-y-3 text-xs">
                        {[
                          { name: 'Paneer Tikka', desc: 'Char-grilled cottage cheese, mint chutney', price: 280 },
                          { name: 'Veg Dum Biryani', desc: 'Slow-cooked basmati rice, raita', price: 340 },
                          { name: 'Dal Makhani', desc: '24-hour simmered black lentils', price: 220 },
                        ].map((dish) => (
                          <div
                            key={dish.name}
                            className="p-3 rounded-lg bg-canvas border border-border flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <span className="font-bold text-heading block">{dish.name}</span>
                              <span className="text-[11px] text-subtext truncate block">{dish.desc}</span>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="font-bold text-heading tabular-nums">{formatCurrency(dish.price)}</span>
                              <span className="px-2.5 py-1 rounded-md bg-forest text-white text-[11px] font-semibold">
                                + Add
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="px-4 py-3 bg-forest text-white flex items-center justify-between text-xs font-semibold">
                        <span>2 Items • ₹620</span>
                        <span>View Cart & Order →</span>
                      </div>
                    </div>
                  )}

                  {activeDemoTab === 'pos' && (
                    <div className="bg-surface border border-border rounded-xl overflow-hidden shadow-subtle text-xs">
                      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                        <span className="font-bold text-heading">Cashier POS • Table T-01 Session</span>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-status-success font-semibold">
                          2 Orders Merged
                        </span>
                      </div>
                      <div className="p-4 space-y-2.5">
                        <div className="flex justify-between text-heading">
                          <span>1x Paneer Tikka (Full)</span>
                          <span className="tabular-nums font-semibold">₹280</span>
                        </div>
                        <div className="flex justify-between text-heading">
                          <span>1x Veg Dum Biryani</span>
                          <span className="tabular-nums font-semibold">₹340</span>
                        </div>
                        <div className="border-t border-border pt-2 flex justify-between text-subtext">
                          <span>GST (5%)</span>
                          <span className="tabular-nums">₹31</span>
                        </div>
                        <div className="border-t border-border pt-2 flex justify-between text-sm font-bold text-heading">
                          <span>Total Payable</span>
                          <span className="tabular-nums text-terracotta">₹651</span>
                        </div>
                        <div className="pt-2 grid grid-cols-3 gap-2 text-center font-semibold">
                          <span className="py-2 rounded-lg bg-canvas border border-border text-heading">Cash</span>
                          <span className="py-2 rounded-lg bg-forest text-white">UPI</span>
                          <span className="py-2 rounded-lg bg-canvas border border-border text-heading">Split</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeDemoTab === 'kds' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div className="bg-surface border border-border rounded-xl p-4 space-y-3 shadow-subtle">
                        <div className="flex items-center justify-between border-b border-border pb-2">
                          <span className="font-bold text-heading">Table T-04 • KOT #4108</span>
                          <span className="inline-flex items-center gap-1 text-terracotta font-semibold tabular-nums">
                            <Clock size={12} /> 2m
                          </span>
                        </div>
                        <div className="space-y-1 text-heading">
                          <div>2x Masala Dosa</div>
                          <div>1x Filter Coffee</div>
                        </div>
                        <div className="py-2 rounded-lg bg-amber-600 text-white text-center font-semibold">
                          Start Prep
                        </div>
                      </div>
                      <div className="bg-surface border border-border rounded-xl p-4 space-y-3 shadow-subtle">
                        <div className="flex items-center justify-between border-b border-border pb-2">
                          <span className="font-bold text-heading">Table T-01 • KOT #4107</span>
                          <span className="text-status-success font-semibold">Ready</span>
                        </div>
                        <div className="space-y-1 text-heading">
                          <div>1x Paneer Tikka</div>
                          <div>2x Garlic Naan</div>
                        </div>
                        <div className="py-2 rounded-lg bg-emerald-600 text-white text-center font-semibold">
                          Notify Waiter
                        </div>
                      </div>
                    </div>
                  )}

                  {activeDemoTab === 'inventory' && (
                    <div className="bg-surface border border-border rounded-xl overflow-hidden shadow-subtle text-xs">
                      <div className="px-4 py-3 border-b border-border font-bold text-heading">
                        Ingredient Stock & Recipe Deductions
                      </div>
                      <div className="divide-y divide-border">
                        {[
                          { item: 'Fresh Paneer Block', stock: '14.5 kg', status: 'Healthy', cls: 'text-status-success' },
                          { item: 'Aged Basmati Rice', stock: '3.2 kg', status: 'Low Stock', cls: 'text-status-warning' },
                          { item: 'Cooking Cream (1L)', stock: '12 pcs', status: 'Healthy', cls: 'text-status-success' },
                        ].map((row) => (
                          <div key={row.item} className="px-4 py-3 flex items-center justify-between">
                            <span className="font-semibold text-heading">{row.item}</span>
                            <div className="flex items-center gap-4 tabular-nums">
                              <span className="text-subtext">{row.stock}</span>
                              <span className={`font-semibold ${row.cls}`}>{row.status}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeDemoTab === 'reports' && (
                    <div className="space-y-4 text-xs">
                      <div className="grid grid-cols-3 gap-3">
                        <div className="bg-surface border border-border rounded-xl p-3.5">
                          <span className="text-subtext block">Today Orders</span>
                          <strong className="text-xl font-bold text-heading tabular-nums mt-1 block">28</strong>
                        </div>
                        <div className="bg-surface border border-border rounded-xl p-3.5">
                          <span className="text-subtext block">Collected</span>
                          <strong className="text-xl font-bold text-heading tabular-nums mt-1 block">₹18,420</strong>
                        </div>
                        <div className="bg-surface border border-border rounded-xl p-3.5">
                          <span className="text-subtext block">UPI Share</span>
                          <strong className="text-xl font-bold text-terracotta tabular-nums mt-1 block">64%</strong>
                        </div>
                      </div>
                      <div className="bg-surface border border-border rounded-xl p-4 flex items-center justify-between">
                        <span className="font-semibold text-heading">Top Dish: Paneer Tikka</span>
                        <span className="text-subtext tabular-nums">19 orders today</span>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.section>

        {/* 3. How It Works Redesign */}
        <section id="how-it-works" className="scroll-mt-28 bg-surface border-y border-border py-16 lg:py-20">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-xl space-y-2">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-heading tracking-tight">
                From table to kitchen, in seconds.
              </h2>
              <p className="text-sm sm:text-base text-subtext">
                Built so guests and restaurant staff can use it with zero training.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 relative">
              {[
                {
                  step: 'Step 1',
                  title: 'Scan the table QR',
                  desc: 'Guests scan the TableFlow QR stand on their table using their phone camera.',
                  img: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=700&q=80',
                  alt: 'Restaurant guest scanning a QR code at a table',
                },
                {
                  step: 'Step 2',
                  title: 'Choose and order',
                  desc: 'Customers browse your digital menu, customize dishes, and place their order.',
                  img: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=700&q=80',
                  alt: 'Guests browsing digital menu and ordering at a restaurant',
                },
                {
                  step: 'Step 3',
                  title: 'Prepare and serve',
                  desc: 'Kitchen receives the ticket, staff serve the food, and the cashier settles the bill.',
                  img: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=700&q=80',
                  alt: 'Restaurant kitchen preparing and serving table orders',
                },
              ].map((item) => (
                <div key={item.step} className="space-y-4">
                  <div className="aspect-[16/10] rounded-xl overflow-hidden border border-border bg-canvas">
                    <img
                      src={item.img}
                      alt={item.alt}
                      loading="lazy"
                      width={700}
                      height={438}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-terracotta">{item.step}</span>
                    <h3 className="text-lg font-bold text-heading">{item.title}</h3>
                    <p className="text-sm text-subtext leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Editorial Platform Modules (Varied-Width Outcome Layout) */}
        <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 space-y-10">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-heading tracking-tight">
              Built for real restaurant operations.
            </h2>
            <p className="text-sm sm:text-base text-subtext">
              Explore dedicated modules designed around daily dining-floor outcomes.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Wide Feature 1 */}
            <div className="lg:col-span-7 bg-surface border border-border rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-2 max-w-lg">
                <h3 className="text-xl font-bold text-heading">Keep every order organized.</h3>
                <p className="text-sm text-subtext leading-relaxed">
                  Whether guests order via table QR or staff punch manual dine-in orders, every item flows into one consolidated table session and GST bill.
                </p>
              </div>
              <div className="flex flex-wrap gap-4 text-xs font-semibold">
                <Link to="/pos" className="text-terracotta hover:underline inline-flex items-center gap-1">
                  <span>Restaurant POS &amp; Billing</span>
                  <ArrowRight size={13} />
                </Link>
                <Link to="/qr-ordering" className="text-terracotta hover:underline inline-flex items-center gap-1">
                  <span>QR Menu &amp; Ordering</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>

            {/* Narrow Feature 2 */}
            <div className="lg:col-span-5 bg-surface border border-border rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-heading">Manage your kitchen without confusion.</h3>
                <p className="text-sm text-subtext leading-relaxed">
                  Live KDS prep queues with timers and instant waiter pickup alerts replace lost paper KOTs.
                </p>
              </div>
              <Link to="/kitchen-management" className="text-xs font-semibold text-terracotta hover:underline inline-flex items-center gap-1">
                <span>Kitchen Management</span>
                <ArrowRight size={13} />
              </Link>
            </div>

            {/* Narrow Feature 3 */}
            <div className="lg:col-span-5 bg-surface border border-border rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-heading">Know how your restaurant is performing.</h3>
                <p className="text-sm text-subtext leading-relaxed">
                  Track daily revenue, dish performance, and recipe-linked ingredient stock levels from one dashboard.
                </p>
              </div>
              <div className="flex flex-wrap gap-4 text-xs font-semibold">
                <Link to="/reports" className="text-terracotta hover:underline inline-flex items-center gap-1">
                  <span>Reports &amp; Analytics</span>
                  <ArrowRight size={13} />
                </Link>
                <Link to="/inventory" className="text-terracotta hover:underline inline-flex items-center gap-1">
                  <span>Inventory</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>

            {/* Wide Feature 4 */}
            <div className="lg:col-span-7 bg-surface border border-border rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-2 max-w-lg">
                <h3 className="text-xl font-bold text-heading">Manage your team and outlets from one place.</h3>
                <p className="text-sm text-subtext leading-relaxed">
                  Assign individual accounts for waiters, chefs, cashiers, and managers—and switch seamlessly across up to 3 outlets on the Business plan.
                </p>
              </div>
              <Link to="/multi-outlet" className="text-xs font-semibold text-terracotta hover:underline inline-flex items-center gap-1">
                <span>Multi-Outlet Management</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </section>

        {/* 5. Premium Pricing Section (White Starter, Dark Cocoa Professional, White Business) */}
        <section id="pricing" className="scroll-mt-28 bg-surface border-y border-border py-16 lg:py-20">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-heading tracking-tight">
                One subscription. Zero order commission.
              </h2>
              <p className="text-sm sm:text-base text-subtext">
                Choose a plan that fits your restaurant. Annual subscription is the recurring charge; one-time setup applies in Year 1 only.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
              {plans.map((plan) => {
                const isPro = plan.is_recommended || plan.code === 'professional';
                const tagline = planTaglines[plan.code] || plan.description;

                return (
                  <div
                    key={plan.id}
                    className={`rounded-2xl p-6 sm:p-7 flex flex-col justify-between transition-[box-shadow,border-color] duration-200 ${
                      isPro
                        ? 'bg-[#38291F] dark:bg-[#2C241E] text-[#FFF5E8] border-2 border-[#C77928] shadow-elevated'
                        : 'bg-surface text-heading border border-border shadow-subtle hover:shadow-card'
                    }`}
                  >
                    <div className="space-y-5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className={`text-lg font-bold ${isPro ? 'text-[#FFF5E8]' : 'text-heading'}`}>
                            {plan.name}
                          </h3>
                          {tagline && (
                            <p className={`text-xs mt-0.5 ${isPro ? 'text-[#BEB0A1]' : 'text-subtext'}`}>
                              {tagline}
                            </p>
                          )}
                        </div>
                        {isPro && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#C77928] text-white shrink-0">
                            Recommended
                          </span>
                        )}
                      </div>

                      <div>
                        <div className={`text-3xl font-extrabold tabular-nums ${isPro ? 'text-[#FFF5E8]' : 'text-heading'}`}>
                          {formatCurrency(plan.annual_price)}
                        </div>
                        <p className={`text-xs mt-0.5 ${isPro ? 'text-[#BEB0A1]' : 'text-subtext'}`}>
                          + {gstRate}% GST / year (annual renewal)
                        </p>
                      </div>

                      <ul className={`space-y-2 text-xs pt-4 border-t ${isPro ? 'border-white/15 text-[#FFF5E8]/90' : 'border-border text-heading'}`}>
                        {plan.features?.slice(0, 5).map((feat, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <Check size={14} className={`${isPro ? 'text-[#E8AD68]' : 'text-status-success'} shrink-0 mt-0.5`} />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-6 space-y-3">
                      <div
                        className={`p-3 rounded-xl border text-xs space-y-0.5 ${
                          isPro
                            ? 'bg-white/5 border-white/15 text-[#FFF5E8]'
                            : 'bg-canvas border-border text-heading'
                        }`}
                      >
                        <div className={`font-semibold ${isPro ? 'text-[#BEB0A1]' : 'text-subtext'}`}>
                          First-year subscription
                        </div>
                        <div className="font-bold tabular-nums">
                          {formatCurrency(plan.first_year_package_price)} + GST
                        </div>
                        <div className={`text-[11px] tabular-nums ${isPro ? 'text-[#BEB0A1]' : 'text-subtext'}`}>
                          Includes {formatCurrency(plan.onboarding_fee)} one-time setup &amp; training.
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Link
                          to={
                            token
                              ? `/app/checkout?plan=${encodeURIComponent(plan.code)}`
                              : `/register?intent=subscribe&plan=${encodeURIComponent(plan.code)}`
                          }
                          className="w-full py-2.5 rounded-lg bg-forest hover:bg-forest-hover text-white text-xs font-semibold text-center block transition-colors"
                        >
                          Choose Plan
                        </Link>
                        <Link
                          to={`/register?plan=${encodeURIComponent(plan.code)}`}
                          className={`w-full py-2 rounded-lg border text-xs font-semibold text-center block transition-colors ${
                            isPro
                              ? 'border-white/25 text-[#FFF5E8] hover:bg-white/10'
                              : 'border-border bg-surface hover:bg-surface-secondary text-heading'
                          }`}
                        >
                          Start {trialDays}-Day Free Trial
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="text-center">
              <Link
                to="/pricing"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-terracotta hover:underline"
              >
                <span>Compare all plan features &amp; role limits</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>

        {/* 6. Premium Two-Column FAQ Section */}
        <section id="faqs" className="scroll-mt-28 max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* Left Column */}
            <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-28">
              <div className="space-y-3">
                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-heading tracking-tight leading-tight">
                  A few things you might want to know.
                </h2>
                <p className="text-sm sm:text-base text-subtext leading-relaxed max-w-md">
                  Everything you need to know before getting started with TableFlow.
                </p>
              </div>

              <div className="pt-4 border-t border-border space-y-2">
                <p className="text-xs font-semibold text-subtext">Still have questions?</p>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-terracotta hover:underline"
                >
                  <span>Talk to our team</span>
                  <ArrowRight size={15} />
                </Link>
              </div>
            </div>

            {/* Right Column: Minimal Horizontal-Divider Accordion */}
            <div className="lg:col-span-7 border-y border-border divide-y divide-border">
              {faqs.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                const panelId = `faq-panel-${idx}`;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full py-4 sm:py-5 text-left flex items-center justify-between gap-4 text-sm sm:text-base font-semibold text-heading hover:text-terracotta transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-forest rounded"
                    >
                      <span>{item.q}</span>
                      <span className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-subtext">
                        {isOpen ? <Minus size={16} /> : <Plus size={16} />}
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={panelId}
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.22, ease: MOTION_EASE }}
                          className="overflow-hidden"
                        >
                          <p className="pb-5 pr-8 text-xs sm:text-sm text-subtext leading-relaxed max-w-2xl">
                            {item.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. Final Conversion Section */}
        <section className="bg-[#38291F] dark:bg-[#2C241E] text-[#FFF5E8] border-t border-white/10">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-3">
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                  Less managing. More serving.
                </h2>
                <p className="text-sm sm:text-base text-[#BEB0A1] leading-relaxed max-w-md">
                  Give your restaurant a simpler way to manage orders, kitchen operations and billing.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <Link
                  to="/register"
                  onClick={() => trackConversionEvent('start_free_trial_click', { location: 'final_cta' })}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-[#C77928] hover:bg-[#AE6420] text-white text-sm font-bold transition-colors duration-200"
                >
                  <span>Start 14-Day Free Trial</span>
                  <ArrowRight size={16} />
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center justify-center px-6 py-3.5 rounded-lg border border-white/25 text-[#FFF5E8] hover:bg-white/10 text-sm font-semibold transition-colors duration-200"
                >
                  Talk to Sales
                </Link>
              </div>

              <p className="text-xs text-[#BEB0A1] font-medium">
                14-day free trial · Zero order commission
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-xl overflow-hidden border border-white/15 aspect-[16/10] bg-[#251C16]">
                <img
                  src="https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=900&q=80"
                  alt="Restaurant owner and team managing dining service smoothly"
                  loading="lazy"
                  width={900}
                  height={563}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>
      </div>
    </MarketingLayout>
  );
};

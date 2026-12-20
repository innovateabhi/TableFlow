import React from 'react';
import { Link } from 'react-router-dom';
import {
  QrCode,
  ChefHat,
  ShoppingBag,
  BarChart3,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  Clock,
  IndianRupee,
  UtensilsCrossed,
  Layers,
  Percent,
  Check,
  Star,
  Zap,
} from 'lucide-react';
import { formatCurrency } from '../../utils/format';
import { TableFlowLogo } from '../../components/common/TableFlowLogo';

export const HomePage: React.FC = () => {
  return (
    <div className="min-h-screen bg-canvas text-heading flex flex-col font-sans">
      {/* ========================================================================= */}
      {/* 1. MODERN GLASSMORHIC NAVIGATION HEADER                                    */}
      {/* ========================================================================= */}
      <header className="bg-forest-dark/95 backdrop-blur-md text-white sticky top-0 z-50 border-b border-forest-light/30 shadow-xs transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Brand Lockup */}
          <Link to="/" className="flex items-center gap-3 group">
            <TableFlowLogo variant="dark" size="md" showSubtitle={true} />
          </Link>

          {/* Center Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 text-xs font-semibold text-gray-200">
            <a href="#features" className="hover:text-white transition-colors duration-150">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors duration-150">
              How It Works
            </a>
            <a href="#pricing" className="hover:text-white transition-colors duration-150">
              Pricing
            </a>
            <a href="#trust" className="hover:text-white transition-colors duration-150">
              Why Us
            </a>
            <a href="#faq" className="hover:text-white transition-colors duration-150">
              FAQ
            </a>
            <Link
              to="/q/olive-t1-qr-token"
              className="px-3 py-1 rounded-full bg-terracotta/20 hover:bg-terracotta/30 border border-terracotta/40 text-terracotta-light text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Live Customer Demo</span>
            </Link>
          </nav>

          {/* Right Action CTAs */}
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-xs font-bold text-gray-200 hover:text-white px-3 py-2 rounded-lg hover:bg-white/5 transition-colors"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="px-4.5 py-2.5 bg-terracotta hover:bg-terracotta-hover text-white rounded-xl text-xs font-bold transition-all duration-200 shadow-sm flex items-center gap-1.5 active:scale-98"
            >
              <span>Start Free Trial</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      {/* ========================================================================= */}
      {/* 2. HIGH-CONVERTING HERO SECTION                                            */}
      {/* ========================================================================= */}
      <section className="bg-gradient-to-b from-forest-dark via-[#193224] to-forest text-white pt-16 pb-20 sm:pt-20 sm:pb-28 px-4 sm:px-6 lg:px-8 relative overflow-hidden border-b border-forest-light">
        {/* Ambient subtle glow circles */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-terracotta/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-10 w-[400px] h-[300px] bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-5xl mx-auto text-center space-y-6 relative z-10">
          {/* Trust Badge Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-white/10 text-gray-200 border border-white/15 shadow-xs backdrop-blur-xs">
            <div className="flex items-center text-amber-400">
              <Star size={13} className="fill-amber-400" />
              <Star size={13} className="fill-amber-400" />
              <Star size={13} className="fill-amber-400" />
              <Star size={13} className="fill-amber-400" />
              <Star size={13} className="fill-amber-400" />
            </div>
            <span className="text-gray-300">•</span>
            <span className="text-white font-semibold">
              Trusted by 250+ Restaurants, Cafés & Breweries across India
            </span>
          </div>

          {/* Compelling Value Proposition Headline */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.15]">
            Turn Every Table Into a <br className="hidden sm:inline" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#F58F58] via-terracotta to-[#FFB088]">
              Contactless Revenue Engine.
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-sm sm:text-base text-gray-200/90 max-w-2xl mx-auto leading-relaxed font-normal">
            A complete multi-tenant QR menu, instant customer table-ordering, and live kitchen management SaaS.
            Eliminate print menus, cut table wait times by 40%, and keep 100% of your billings with <strong>zero per-order commissions</strong>.
          </p>

          {/* Primary CTA Buttons */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3.5 max-w-md mx-auto">
            <Link
              to="/register"
              className="w-full sm:w-auto px-7 py-3.5 bg-terracotta hover:bg-terracotta-hover text-white font-extrabold text-sm rounded-xl transition-all duration-200 shadow-elevated flex items-center justify-center gap-2 active:scale-98"
            >
              <span>Activate 30-Day Free Trial</span>
              <ArrowRight size={16} />
            </Link>

            <Link
              to="/q/olive-t1-qr-token"
              className="w-full sm:w-auto px-6 py-3.5 bg-white/10 hover:bg-white/15 text-white font-bold text-sm rounded-xl border border-white/20 transition-all duration-200 flex items-center justify-center gap-2 backdrop-blur-xs active:scale-98"
            >
              <Smartphone size={16} className="text-terracotta-light" />
              <span>Test Customer QR Menu</span>
            </Link>
          </div>

          {/* Conversion Micro-Copy */}
          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-gray-300 pt-1">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 size={13} className="text-emerald-400" /> No credit card required
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 size={13} className="text-emerald-400" /> Setup in under 5 minutes
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 size={13} className="text-emerald-400" /> Unlimited free test orders
            </span>
          </div>

          {/* Interactive Hero Visual Showcase: Real Operational Mockup */}
          <div className="pt-10 max-w-4xl mx-auto">
            <div className="bg-[#12221A] border-2 border-forest-light/60 rounded-3xl p-4 sm:p-6 shadow-2xl relative text-left">
              {/* Mockup Header */}
              <div className="flex items-center justify-between pb-4 border-b border-forest-light/40 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-rose-500/80" />
                  <span className="w-3 h-3 rounded-full bg-amber-500/80" />
                  <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
                  <span className="text-gray-300 font-mono text-[11px] ml-2 font-medium">
                    tableflow.app / The Olive Bistro (Live)
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[10px] bg-emerald-500/20 text-emerald-300 font-bold px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>8 Tables Connected • Kitchen Online</span>
                </div>
              </div>

              {/* Mockup Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
                {/* Order 1 */}
                <div className="bg-forest-dark/90 p-4 rounded-2xl border border-forest-light/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 bg-terracotta text-white rounded">
                      Table T-01
                    </span>
                    <span className="text-[10px] text-amber-300 font-semibold flex items-center gap-1">
                      <Clock size={11} /> 4 min ago
                    </span>
                  </div>
                  <div className="space-y-1 text-xs">
                    <p className="font-bold text-white">1× Paneer Tikka Char-Grilled</p>
                    <p className="text-gray-300 text-[11px]">2× Crisp Butter Naan</p>
                    <p className="text-gray-300 text-[11px]">1× Alphonso Mango Lassi</p>
                  </div>
                  <div className="pt-2 border-t border-forest-light/30 flex items-center justify-between text-xs font-bold">
                    <span className="text-gray-400">Total:</span>
                    <span className="text-emerald-400">₹455.00</span>
                  </div>
                </div>

                {/* Order 2 */}
                <div className="bg-forest-dark/90 p-4 rounded-2xl border border-forest-light/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 bg-forest-light text-white rounded border border-white/20">
                      Table T-03
                    </span>
                    <span className="text-[10px] text-emerald-300 font-semibold flex items-center gap-1">
                      <CheckCircle2 size={11} /> Cooking
                    </span>
                  </div>
                  <div className="space-y-1 text-xs">
                    <p className="font-bold text-white">1× Murgh Makhani (Butter Chicken)</p>
                    <p className="text-gray-300 text-[11px]">1× Awadhi Veg Dum Biryani</p>
                  </div>
                  <div className="pt-2 border-t border-forest-light/30 flex items-center justify-between text-xs font-bold">
                    <span className="text-gray-400">Total:</span>
                    <span className="text-emerald-400">₹640.00</span>
                  </div>
                </div>

                {/* Table Live KPI */}
                <div className="bg-forest-dark/90 p-4 rounded-2xl border border-forest-light/50 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                      Today's Live Revenue
                    </span>
                    <span className="text-2xl font-black text-white mt-1 block">
                      ₹4,184.25
                    </span>
                    <span className="text-[11px] text-emerald-400 font-semibold mt-0.5 block">
                      +18.4% faster table turnover
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-forest-light/40 border border-forest-light/40 text-[11px] text-gray-200 mt-3">
                    <span className="font-bold text-white">Customer App:</span> Instant QR scan, zero installs, seamless UPI payments.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. FOUR CORE TRUST PILLARS FOR RESTAURANTEURS                              */}
      {/* ========================================================================= */}
      <section id="trust" className="bg-white py-12 border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <Percent size={20} />
              </div>
              <div>
                <h4 className="text-xs font-bold text-heading">0% Order Commission</h4>
                <p className="text-xs text-subtext mt-0.5 leading-relaxed">
                  Keep 100% of your billings. Flat annual software pricing without predatory aggregator commissions.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-terracotta/10 text-terracotta flex items-center justify-center shrink-0">
                <Smartphone size={20} />
              </div>
              <div>
                <h4 className="text-xs font-bold text-heading">Zero App Downloads</h4>
                <p className="text-xs text-subtext mt-0.5 leading-relaxed">
                  Customers simply point their camera at the table QR code. Full menu loads in under 1 second.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-forest/10 text-forest flex items-center justify-center shrink-0">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h4 className="text-xs font-bold text-heading">Strict Data Isolation</h4>
                <p className="text-xs text-subtext mt-0.5 leading-relaxed">
                  Dedicated multi-tenant restaurant data boundaries, encrypted QR tokens, and role-based permissions.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                <IndianRupee size={20} />
              </div>
              <div>
                <h4 className="text-xs font-bold text-heading">Direct UPI & Cash Settle</h4>
                <p className="text-xs text-subtext mt-0.5 leading-relaxed">
                  Receive customer payments directly into your own bank account or UPI VPA without platform escrow hold.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. COMPREHENSIVE PLATFORM CAPABILITIES                                     */}
      {/* ========================================================================= */}
      <section id="features" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-[10px] font-bold uppercase tracking-wider text-terracotta bg-terracotta-light px-3 py-1 rounded-full inline-block mb-2">
            Engineered Capabilities
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-heading">
            Everything Your Restaurant Needs Under One Roof
          </h2>
          <p className="text-xs sm:text-sm text-subtext mt-1.5">
            Designed to replace slow manual ordering, paper menus, and disjointed kitchen communications
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card 1 */}
          <div className="bg-white rounded-2xl border border-border p-6 shadow-card hover:border-gray-300 transition-all flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-forest/10 text-forest flex items-center justify-center mb-4">
                <QrCode size={24} />
              </div>
              <h3 className="font-bold text-sm text-heading mb-1.5">Mobile QR Dining Menu</h3>
              <p className="text-xs text-subtext leading-relaxed">
                High-definition photos, pure veg & non-veg dietary badges, spice levels, customizable variants, and instant addon selections.
              </p>
            </div>
            <div className="pt-4 mt-4 border-t border-border text-[11px] font-semibold text-forest flex items-center gap-1">
              <span>View Standee Layouts</span>
              <ArrowRight size={12} />
            </div>
          </div>

          {/* Card 2 */}
          <div className="bg-white rounded-2xl border border-border p-6 shadow-card hover:border-gray-300 transition-all flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-terracotta/10 text-terracotta flex items-center justify-center mb-4">
                <ShoppingBag size={24} />
              </div>
              <h3 className="font-bold text-sm text-heading mb-1.5">Live Order Management</h3>
              <p className="text-xs text-subtext leading-relaxed">
                Real-time kitchen order feed with one-click status transitions (Placed → Accepted → Cooking → Ready → Served) and audible bell alerts.
              </p>
            </div>
            <div className="pt-4 mt-4 border-t border-border text-[11px] font-semibold text-terracotta flex items-center gap-1">
              <span>Explore Order Board</span>
              <ArrowRight size={12} />
            </div>
          </div>

          {/* Card 3 */}
          <div className="bg-white rounded-2xl border border-border p-6 shadow-card hover:border-gray-300 transition-all flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mb-4">
                <ChefHat size={24} />
              </div>
              <h3 className="font-bold text-sm text-heading mb-1.5">Kitchen Display System (KDS)</h3>
              <p className="text-xs text-subtext leading-relaxed">
                Dedicated tablet and screen mode for chefs with elapsed cooking timers, urgency thresholds, and food pickup notifications.
              </p>
            </div>
            <div className="pt-4 mt-4 border-t border-border text-[11px] font-semibold text-amber-700 flex items-center gap-1">
              <span>Discover KDS Workflow</span>
              <ArrowRight size={12} />
            </div>
          </div>

          {/* Card 4 */}
          <div className="bg-white rounded-2xl border border-border p-6 shadow-card hover:border-gray-300 transition-all flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mb-4">
                <UtensilsCrossed size={24} />
              </div>
              <h3 className="font-bold text-sm text-heading mb-1.5">Floor Plan & Table Arrangement</h3>
              <p className="text-xs text-subtext leading-relaxed">
                Visual floor layout with seating capacities, chair representations, live bill totals, instant 1-click test links, and WhatsApp sharing.
              </p>
            </div>
            <div className="pt-4 mt-4 border-t border-border text-[11px] font-semibold text-blue-700 flex items-center gap-1">
              <span>Inspect Table Layouts</span>
              <ArrowRight size={12} />
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 5. HOW IT WORKS (ONBOARDING IN MINUTES)                                    */}
      {/* ========================================================================= */}
      <section id="how-it-works" className="bg-canvas border-y border-border py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-[10px] font-bold uppercase tracking-wider text-forest bg-forest/10 px-3 py-1 rounded-full inline-block mb-2">
              Simple 6-Step Setup
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-heading">
              From Registration to First Live Order in 5 Minutes
            </h2>
            <p className="text-xs sm:text-sm text-subtext mt-1.5">
              Self-service setup engineered by Softrenix Technologies
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            {[
              { step: '01', title: 'Register Account', desc: 'Instant 30-day free trial with no upfront payment' },
              { step: '02', title: 'Upload Logo', desc: 'Add brand logo, theme color, and operating hours' },
              { step: '03', title: 'Upload Dishes', desc: 'Organize categories, photos, addons, and GST rates' },
              { step: '04', title: 'Set Tables', desc: 'Configure dining sections and seating capacities' },
              { step: '05', title: 'Print Standees', desc: 'Download high-res acrylic QR standees or copy test links' },
              { step: '06', title: 'Serve Diners', desc: 'Accept customer orders directly into KDS & live order desk' },
            ].map((st) => (
              <div key={st.step} className="bg-white rounded-2xl border border-border p-4.5 text-center shadow-xs hover:border-gray-300 transition-all">
                <span className="text-xs font-black text-terracotta bg-terracotta/10 px-2.5 py-0.5 rounded-full inline-block mb-2">
                  Step {st.step}
                </span>
                <h4 className="text-xs font-bold text-heading">{st.title}</h4>
                <p className="text-[11px] text-subtext mt-1.5 leading-relaxed">{st.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 6. TRANSPARENT COMMERCIAL PRICING                                          */}
      {/* ========================================================================= */}
      <section id="pricing" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-[10px] font-bold uppercase tracking-wider text-terracotta bg-terracotta-light px-3 py-1 rounded-full inline-block mb-2">
            Predictable Software License
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-heading">
            Transparent Commercial Packages (INR)
          </h2>
          <p className="text-xs sm:text-sm text-subtext mt-1.5">
            Fair annual subscriptions with zero hidden fees and no per-order commissions
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto items-stretch">
          {/* Plan 1: TableFlow QR (Primary) */}
          <div className="bg-white rounded-3xl border-2 border-forest p-7 shadow-elevated relative flex flex-col justify-between">
            <span className="absolute -top-3.5 right-6 bg-forest text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-xs uppercase tracking-wider">
              Primary Commercial Release
            </span>

            <div>
              <h3 className="text-lg font-black text-heading">TableFlow QR</h3>
              <p className="text-xs text-subtext mt-0.5">
                Complete digital QR menu, table ordering & kitchen suite
              </p>

              {/* Pricing Box with transparent breakdown */}
              <div className="my-5 p-4 rounded-2xl bg-canvas border border-border space-y-1">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-black text-heading">₹5,499</span>
                  <span className="text-xs font-semibold text-subtext">+ 18% GST</span>
                </div>
                <span className="text-xs font-bold text-forest block pt-0.5">
                  1st-Year Package (Software ₹3,999 + ₹1,500 Setup)
                </span>
                <span className="text-[11px] text-subtext block">
                  Total with 18% GST: <strong>₹6,488.82</strong>
                </span>
                <span className="text-[10px] text-gray-400 block pt-1 border-t border-border mt-1">
                  Subsequent Annual Renewal: ₹3,999 + 18% GST
                </span>
              </div>

              <ul className="space-y-2.5 text-xs text-heading mb-6">
                {[
                  'Unlimited menu categories, items & toppings',
                  'Cryptographically secure dynamic table QR tokens',
                  'Customer mobile ordering (zero app download required)',
                  'Real-time Kitchen Display System (KDS)',
                  'Waiter assistance call & food pickup board',
                  'Visual table arrangement & seating capacity manager',
                  'Direct WhatsApp menu link sharing',
                  'Daily sales analytics & hourly order distribution',
                  'Indian dining GST & service charge engine',
                ].map((feat, fIdx) => (
                  <li key={fIdx} className="flex items-start gap-2">
                    <CheckCircle2 size={15} className="text-status-success shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              to="/register"
              className="w-full py-3 bg-terracotta hover:bg-terracotta-hover text-white text-xs font-bold rounded-xl transition-all shadow-sm text-center block"
            >
              Start 30-Day Free Trial
            </Link>
          </div>

          {/* Plan 2: POS Future */}
          <div className="bg-white rounded-3xl border border-border p-7 shadow-xs flex flex-col justify-between opacity-85">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-heading">TableFlow POS</h3>
                <span className="text-[10px] font-bold text-subtext bg-canvas px-2 py-0.5 rounded-full border border-border">
                  Coming Soon
                </span>
              </div>
              <p className="text-xs text-subtext mt-0.5">Counter billing & inventory control</p>

              <div className="my-5 p-4 rounded-2xl bg-canvas border border-border space-y-1">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-black text-heading">₹10,999</span>
                  <span className="text-xs text-subtext">+ 18% GST</span>
                </div>
                <span className="text-xs font-semibold text-subtext block">
                  1st-Year Package (Software ₹8,999 + ₹2,000 Setup)
                </span>
              </div>

              <ul className="space-y-2.5 text-xs text-subtext mb-6">
                <li>• Counter cashier point-of-sale</li>
                <li>• Thermal KOT & receipt printer support</li>
                <li>• Raw material inventory tracking</li>
                <li>• Cash register reconciliation</li>
              </ul>
            </div>

            <button disabled className="w-full py-3 bg-canvas text-subtext text-xs font-bold rounded-xl border border-border cursor-not-allowed">
              In Development
            </button>
          </div>

          {/* Plan 3: Combo Bundle */}
          <div className="bg-white rounded-3xl border border-border p-7 shadow-xs flex flex-col justify-between opacity-85">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-heading">QR + POS Bundle</h3>
                <span className="text-[10px] font-bold text-subtext bg-canvas px-2 py-0.5 rounded-full border border-border">
                  Coming Soon
                </span>
              </div>
              <p className="text-xs text-subtext mt-0.5">Unified all-in-one dining command center</p>

              <div className="my-5 p-4 rounded-2xl bg-canvas border border-border space-y-1">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-black text-heading">₹13,999</span>
                  <span className="text-xs text-subtext">+ 18% GST</span>
                </div>
                <span className="text-xs font-semibold text-subtext block">
                  1st-Year Package (Software ₹11,499 + ₹2,500 Setup)
                </span>
              </div>

              <ul className="space-y-2.5 text-xs text-subtext mb-6">
                <li>• All TableFlow QR capabilities</li>
                <li>• All TableFlow POS capabilities</li>
                <li>• Seamless dine-in to cashier sync</li>
                <li>• Dedicated onboarding account manager</li>
              </ul>
            </div>

            <button disabled className="w-full py-3 bg-canvas text-subtext text-xs font-bold rounded-xl border border-border cursor-not-allowed">
              In Development
            </button>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 7. FREQUENTLY ASKED QUESTIONS (BUILDING CONFIDENCE)                        */}
      {/* ========================================================================= */}
      <section id="faq" className="bg-canvas border-t border-border py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-[10px] font-bold uppercase tracking-wider text-forest bg-forest/10 px-3 py-1 rounded-full inline-block mb-2">
              Got Questions?
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-heading">
              Frequently Asked Questions
            </h2>
            <p className="text-xs text-subtext mt-1">Clear answers regarding setup, billing, and restaurant hardware</p>
          </div>

          <div className="space-y-3.5">
            {[
              {
                q: 'Do customers need to download an application to order?',
                a: 'No app download is required. Diners simply scan the table QR code with their native smartphone camera (iPhone or Android), and your branded digital menu loads instantly in their mobile browser.',
              },
              {
                q: 'How does the 30-day free trial work?',
                a: 'You receive instant, unrestricted access to all TableFlow QR features upon registration. You can upload your menu, configure tables, generate QR standees, and place live test orders. No payment details are requested up front.',
              },
              {
                q: 'What hardware is required inside the restaurant?',
                a: 'TableFlow QR runs in modern web browsers. You can use any tablet, iPad, laptop, or desktop computer at the billing counter and in the kitchen for the Kitchen Display System (KDS).',
              },
              {
                q: 'How are customer payments handled?',
                a: 'TableFlow supports restaurant-managed payments. Diners can pay via cash, card, or scan your restaurant\'s direct UPI QR code. Cashiers confirm and settle payments in the live dashboard.',
              },
              {
                q: 'Can staff access TableFlow with individual permissions?',
                a: 'Yes. TableFlow includes role-based access for Owners, Managers, Cashiers, Waiters, and Kitchen Chefs, ensuring staff only access operational screens relevant to their responsibilities.',
              },
            ].map((faq, idx) => (
              <div key={idx} className="bg-white rounded-2xl border border-border p-5 shadow-xs">
                <h4 className="text-xs font-bold text-heading mb-1.5">{faq.q}</h4>
                <p className="text-xs text-subtext leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 8. FOOTER ATTRIBUTION                                                      */}
      {/* ========================================================================= */}
      <footer className="bg-forest-dark text-white py-14 px-4 sm:px-6 lg:px-8 border-t border-forest-light/30">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-xs">
          <Link to="/">
            <TableFlowLogo variant="dark" size="md" showSubtitle={true} />
          </Link>

          <div className="flex flex-wrap items-center justify-center gap-6 text-gray-300 font-medium">
            <Link to="/features" className="hover:text-white transition-colors">Features</Link>
            <Link to="/pricing" className="hover:text-white transition-colors">Pricing</Link>
            <Link to="/contact" className="hover:text-white transition-colors">Contact</Link>
            <Link to="/login" className="hover:text-white transition-colors">Sign In</Link>
            <Link to="/register" className="text-terracotta hover:underline font-bold">Start Free Trial</Link>
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-6 mt-6 border-t border-forest-light/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-gray-400">
          <p>© {new Date().getFullYear()} TableFlow QR • Softrenix Technologies Pvt Ltd. All rights reserved.</p>
          <p className="font-medium text-gray-300">Engineering Beyond Boundaries.</p>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;

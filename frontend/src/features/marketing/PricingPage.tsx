import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { TableFlowLogo } from '../../components/common/TableFlowLogo';

export const PricingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-canvas text-heading flex flex-col">
      <header className="bg-forest-dark text-white py-4 px-6 border-b border-forest-light">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link to="/">
            <TableFlowLogo variant="dark" size="sm" />
          </Link>
          <Link to="/register" className="px-4 py-1.5 bg-terracotta hover:bg-terracotta-hover text-white text-xs font-bold rounded-lg">
            Start Free Trial
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-16 flex-1 space-y-10">
        <div className="text-center space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-forest bg-forest/10 px-2.5 py-0.5 rounded-full inline-block">
            Transparent Pricing
          </span>
          <h1 className="text-3xl font-extrabold text-heading">Simple, Transparent Pricing (INR)</h1>
          <p className="text-xs text-subtext">No hidden percentage fees, no customer convenience charges</p>
        </div>

        <div className="bg-white rounded-2xl border-2 border-forest p-8 shadow-card max-w-xl mx-auto">
          <h3 className="text-xl font-bold text-heading">TableFlow QR Annual Software License</h3>
          <p className="text-xs text-subtext mt-1">Full access to all QR ordering, KDS, and analytics features</p>

          <div className="my-6 p-4 rounded-xl bg-canvas border border-border">
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-extrabold text-heading">₹5,499</span>
              <span className="text-xs text-subtext">+ 18% GST (₹989.82)</span>
            </div>
            <span className="text-xs font-bold text-forest block mt-1.5">
              Total First Year Amount: ₹6,488.82
            </span>
            <span className="text-[11px] text-subtext block mt-1">
              Includes 1-Year Cloud Software Subscription (₹3,999) + One-Time Onboarding & Menu Setup (₹1,500)
            </span>
            <div className="mt-3 pt-3 border-t border-border text-xs text-heading font-semibold">
              Subsequent Annual Renewal: ₹3,999 + 18% GST (₹4,718.82/year)
            </div>
          </div>

          <ul className="space-y-3 text-xs text-heading mb-6">
            <li className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-status-success shrink-0" />
              <span>Unlimited customer table scans and orders</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-status-success shrink-0" />
              <span>Real-time Kitchen Display System (KDS)</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-status-success shrink-0" />
              <span>Configurable Indian dining GST (5%) & Service Charge</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-status-success shrink-0" />
              <span>Waiter assistance call desk (Water, Bill, Staff)</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-status-success shrink-0" />
              <span>Official GST Tax Invoices for Softrenix software fees</span>
            </li>
          </ul>

          <Link
            to="/register"
            className="w-full py-3 bg-terracotta hover:bg-terracotta-hover text-white text-xs font-bold rounded-xl transition-all shadow-sm text-center block"
          >
            Start 30-Day Free Trial
          </Link>
        </div>
      </main>
    </div>
  );
};

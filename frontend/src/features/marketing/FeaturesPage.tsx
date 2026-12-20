import React from 'react';
import { Link } from 'react-router-dom';
import { QrCode, ChefHat, ShoppingBag, BarChart3, Users, ShieldCheck, Sparkles, Smartphone } from 'lucide-react';
import { TableFlowLogo } from '../../components/common/TableFlowLogo';

export const FeaturesPage: React.FC = () => {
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

      <main className="max-w-5xl mx-auto px-4 py-16 flex-1 space-y-12">
        <div className="text-center space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-terracotta bg-terracotta-light px-2.5 py-0.5 rounded-full inline-block">
            Product Capabilities
          </span>
          <h1 className="text-3xl font-extrabold text-heading">Engineered for Fast-Paced Dining</h1>
          <p className="text-xs text-subtext max-w-xl mx-auto">
            Everything your restaurant needs to digitize dining tables, eliminate paper menus, and accelerate kitchen throughput.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-border p-6 shadow-card space-y-2">
            <QrCode size={24} className="text-forest" />
            <h3 className="text-base font-bold text-heading">Dynamic High-Resolution QR Tokens</h3>
            <p className="text-xs text-subtext leading-relaxed">
              Every table generates a cryptographically unpredictable secure token. Download print-ready standees in SVG or PNG format anytime, or revoke and regenerate compromised QR codes with one click.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-border p-6 shadow-card space-y-2">
            <ChefHat size={24} className="text-amber-600" />
            <h3 className="text-base font-bold text-heading">Kitchen Display System (KDS)</h3>
            <p className="text-xs text-subtext leading-relaxed">
              Chefs manage prep tickets across New, Cooking, and Ready columns on any kitchen tablet. Visual timer badges warn if an order takes longer than 15 minutes.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-border p-6 shadow-card space-y-2">
            <ShoppingBag size={24} className="text-terracotta" />
            <h3 className="text-base font-bold text-heading">Idempotent Order Engine</h3>
            <p className="text-xs text-subtext leading-relaxed">
              Guaranteed duplicate-free order placement even on flaky mobile connections or accidental double taps. Frozen item price snapshots protect accounting integrity.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-border p-6 shadow-card space-y-2">
            <Users size={24} className="text-emerald-600" />
            <h3 className="text-base font-bold text-heading">Role-Based Staff Access</h3>
            <p className="text-xs text-subtext leading-relaxed">
              Separate operational interfaces for Managers, Cashiers, Waiters, and Kitchen Chefs. Keep billing, configuration, and sensitive subscription controls restricted.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

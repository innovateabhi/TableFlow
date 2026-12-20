import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, ArrowRight } from 'lucide-react';
import { TableFlowLogo } from '../../components/common/TableFlowLogo';
import { ThemeSelector } from '../../components/common/ThemeSelector';

interface MarketingLayoutProps {
  children: React.ReactNode;
}

export const MarketingLayout: React.FC<MarketingLayoutProps> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: 'Features', to: '/features' },
    { label: 'How It Works', to: '/how-it-works' },
    { label: 'Pricing', to: '/pricing' },
    { label: 'Contact', to: '/contact' },
    { label: 'Support', to: '/support' },
  ];

  return (
    <div className="min-h-screen bg-canvas text-heading flex flex-col font-sans">
      <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0" aria-label="TableFlow Home">
            <TableFlowLogo variant="auto" size="md" showSubtitle={true} />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-subtext">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `transition-colors hover:text-heading ${
                    isActive ? 'text-forest dark:text-sage font-semibold' : ''
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:block">
              <ThemeSelector compact={true} />
            </div>
            <Link
              to="/login"
              className="hidden sm:inline-flex px-3.5 py-2 rounded-lg text-sm font-semibold text-heading hover:bg-surface-secondary transition-colors"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-forest hover:bg-forest-hover text-white text-sm font-semibold transition-colors shadow-subtle"
            >
              <span>Start Free Trial</span>
              <ArrowRight size={15} />
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 rounded-lg border border-border text-heading hover:bg-surface-secondary"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-border bg-surface px-4 py-4 space-y-3">
            <nav className="flex flex-col space-y-2">
              {navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 rounded-lg text-sm font-medium text-heading hover:bg-surface-secondary"
                >
                  {item.label}
                </NavLink>
              ))}
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 rounded-lg text-sm font-semibold text-heading hover:bg-surface-secondary"
              >
                Login
              </Link>
            </nav>
            <div className="pt-2 border-t border-border flex items-center justify-between">
              <span className="text-xs font-medium text-subtext">Theme</span>
              <ThemeSelector />
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-surface border-t border-border mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="space-y-3">
              <TableFlowLogo variant="auto" size="sm" showSubtitle={true} />
              <p className="text-xs text-subtext leading-relaxed max-w-xs">
                Digital QR menus, contactless table ordering, Kitchen Display System (KDS), and restaurant operations software built for Indian hospitality.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-heading mb-3">
                Product
              </h3>
              <ul className="space-y-2 text-sm text-subtext">
                <li><Link to="/features" className="hover:text-heading">Features</Link></li>
                <li><Link to="/how-it-works" className="hover:text-heading">How It Works</Link></li>
                <li><Link to="/pricing" className="hover:text-heading">Pricing</Link></li>
                <li><Link to="/q/olive-t1-qr-token" className="hover:text-heading">Live Customer Menu Demo</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-heading mb-3">
                Support & Access
              </h3>
              <ul className="space-y-2 text-sm text-subtext">
                <li><Link to="/register" className="hover:text-heading">Start 14-Day Free Trial</Link></li>
                <li><Link to="/login" className="hover:text-heading">Restaurant Login</Link></li>
                <li><Link to="/contact" className="hover:text-heading">Contact Sales</Link></li>
                <li><Link to="/support" className="hover:text-heading">Help & Support</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-heading mb-3">
                Legal & Policies
              </h3>
              <ul className="space-y-2 text-sm text-subtext">
                <li><Link to="/privacy-policy" className="hover:text-heading">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-heading">Terms and Conditions</Link></li>
                <li><Link to="/refund-policy" className="hover:text-heading">Subscription & Refund Policy</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-subtext">
            <span>© {new Date().getFullYear()} TableFlow — By Softrenix Technologies. All rights reserved.</span>
            <span>Currency: INR (₹) • Timezone: Asia/Kolkata</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

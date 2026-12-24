import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { TableFlowLogo } from '../../components/common/TableFlowLogo';
import { Navbar } from '../../components/marketing/Navbar';
import { ScrollProgress } from '../../components/marketing/ScrollProgress';
import { ScrollToTop } from '../../components/marketing/ScrollToTop';
import { CookiePreferencesModal } from '../../components/marketing/CookiePreferencesModal';
import { updateBrowserBranding } from '../../utils/branding';

interface MarketingLayoutProps {
  children: React.ReactNode;
}

const CURRENT_YEAR = new Date().getFullYear();

export const MarketingLayout: React.FC<MarketingLayoutProps> = ({ children }) => {
  const [cookieModalOpen, setCookieModalOpen] = useState(false);

  useEffect(() => {
    updateBrowserBranding({});
  }, []);

  return (
    <div className="min-h-screen bg-canvas text-heading flex flex-col font-sans">
      <ScrollProgress />
      <Navbar />

      <main className="flex-1">{children}</main>

      {/* Deep Cocoa Commercial Footer */}
      <footer className="bg-[#251C16] text-[#FFF5E8] border-t border-white/10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
            {/* Brand Column */}
            <div className="lg:col-span-4 space-y-4">
              <TableFlowLogo variant="dark" size="md" showSubtitle={true} />
              <p className="text-xs sm:text-sm text-[#BEB0A1] leading-relaxed max-w-xs">
                Restaurant ordering, kitchen operations and billing. One connected workspace for your entire team.
              </p>
              <div className="pt-1 flex items-center gap-3">
                <Link
                  to="/contact"
                  aria-label="Contact Softrenix Technologies"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E8AD68] hover:text-[#FFF5E8] transition-colors duration-200"
                >
                  <Mail size={14} />
                  <span>Contact Sales &amp; Support</span>
                </Link>
              </div>
            </div>

            {/* Navigation Columns */}
            <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8">
              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#FFF5E8] mb-3.5">
                  Product
                </h3>
                <ul className="space-y-2.5 text-xs sm:text-sm text-[#BEB0A1]">
                  <li>
                    <Link to="/qr-ordering" className="hover:text-[#FFF5E8] transition-colors duration-200">
                      QR Menu &amp; Ordering
                    </Link>
                  </li>
                  <li>
                    <Link to="/pos" className="hover:text-[#FFF5E8] transition-colors duration-200">
                      POS &amp; Billing
                    </Link>
                  </li>
                  <li>
                    <Link to="/kitchen-management" className="hover:text-[#FFF5E8] transition-colors duration-200">
                      Kitchen Management
                    </Link>
                  </li>
                  <li>
                    <Link to="/pricing" className="hover:text-[#FFF5E8] transition-colors duration-200">
                      Pricing
                    </Link>
                  </li>
                  <li>
                    <Link to="/live-demo" className="hover:text-[#FFF5E8] transition-colors duration-200">
                      Live Demo
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#FFF5E8] mb-3.5">
                  Company
                </h3>
                <ul className="space-y-2.5 text-xs sm:text-sm text-[#BEB0A1]">
                  <li>
                    <Link to="/contact" className="hover:text-[#FFF5E8] transition-colors duration-200">
                      Contact Us
                    </Link>
                  </li>
                  <li>
                    <Link to="/book-demo" className="hover:text-[#FFF5E8] transition-colors duration-200">
                      Book a Demo
                    </Link>
                  </li>
                  <li>
                    <Link to="/login" className="hover:text-[#FFF5E8] transition-colors duration-200">
                      Restaurant Login
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#FFF5E8] mb-3.5">
                  Resources
                </h3>
                <ul className="space-y-2.5 text-xs sm:text-sm text-[#BEB0A1]">
                  <li>
                    <Link to="/#how-it-works" className="hover:text-[#FFF5E8] transition-colors duration-200">
                      How It Works
                    </Link>
                  </li>
                  <li>
                    <Link to="/support" className="hover:text-[#FFF5E8] transition-colors duration-200">
                      Help Centre
                    </Link>
                  </li>
                  <li>
                    <Link to="/#faqs" className="hover:text-[#FFF5E8] transition-colors duration-200">
                      FAQs
                    </Link>
                  </li>
                  <li>
                    <Link to="/support" className="hover:text-[#FFF5E8] transition-colors duration-200">
                      Customer Support
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#FFF5E8] mb-3.5">
                  Legal
                </h3>
                <ul className="space-y-2.5 text-xs sm:text-sm text-[#BEB0A1]">
                  <li>
                    <Link to="/legal" className="hover:text-[#FFF5E8] transition-colors duration-200">
                      Legal Centre
                    </Link>
                  </li>
                  <li>
                    <Link to="/privacy-policy" className="hover:text-[#FFF5E8] transition-colors duration-200">
                      Privacy Policy
                    </Link>
                  </li>
                  <li>
                    <Link to="/terms" className="hover:text-[#FFF5E8] transition-colors duration-200">
                      Terms of Service
                    </Link>
                  </li>
                  <li>
                    <Link to="/refund-policy" className="hover:text-[#FFF5E8] transition-colors duration-200">
                      Cancellation &amp; Refund Policy
                    </Link>
                  </li>
                  <li>
                    <Link to="/security" className="hover:text-[#FFF5E8] transition-colors duration-200">
                      Security &amp; Disclosure
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setCookieModalOpen(true)}
                      className="hover:text-[#FFF5E8] transition-colors duration-200 text-left"
                    >
                      Cookie Preferences
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#BEB0A1]">
            <span>© {CURRENT_YEAR} Softrenix Technologies. All rights reserved.</span>
            <span>Made for Indian restaurants.</span>
          </div>
        </div>
      </footer>

      <ScrollToTop />
      <CookiePreferencesModal isOpen={cookieModalOpen} onClose={() => setCookieModalOpen(false)} />
    </div>
  );
};

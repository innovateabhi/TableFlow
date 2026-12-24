import React, { useEffect, useRef } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ThemeSelector } from '../common/ThemeSelector';
import { trackConversionEvent } from '../../utils/analytics';
import { TRANSITION_NORMAL } from '../../utils/motion';

export interface ProductNavLink {
  label: string;
  desc: string;
  to: string;
  icon: React.ComponentType<{ size?: number }>;
}

interface MobileNavigationProps {
  isOpen: boolean;
  onClose: () => void;
  productLinks: ProductNavLink[];
  onSectionNavigate: (sectionId: string) => void;
}

export const MobileNavigation: React.FC<MobileNavigationProps> = ({
  isOpen,
  onClose,
  productLinks,
  onSectionNavigate,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);

  // Lock body scroll & support Escape + outside-click dismissal while open
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            aria-hidden="true"
            className="lg:hidden fixed inset-0 z-40 bg-black/45"
          />

          <motion.div
            ref={panelRef}
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={TRANSITION_NORMAL}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation"
            className="lg:hidden fixed left-3 right-3 top-[86px] z-50 max-h-[calc(100dvh-104px)] overflow-y-auto rounded-2xl border border-[#E7DCCD] dark:border-[#574334] bg-[#FFFFFF] dark:bg-[#2C241E] text-[#38291F] dark:text-[#FFF9F0] shadow-elevated p-4 space-y-4"
          >
            <nav className="flex flex-col space-y-1">
              <button
                type="button"
                onClick={() => {
                  onSectionNavigate('hero');
                  onClose();
                }}
                className="min-h-[44px] px-3.5 rounded-xl text-left text-sm font-semibold text-heading hover:bg-surface-secondary transition-colors"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => {
                  onSectionNavigate('how-it-works');
                  onClose();
                }}
                className="min-h-[44px] px-3.5 rounded-xl text-left text-sm font-semibold text-heading hover:bg-surface-secondary transition-colors"
              >
                How It Works
              </button>
              <NavLink
                to="/pricing"
                onClick={onClose}
                className="min-h-[44px] px-3.5 rounded-xl flex items-center text-sm font-semibold text-heading hover:bg-surface-secondary transition-colors"
              >
                Pricing
              </NavLink>
              <NavLink
                to="/live-demo"
                onClick={() => {
                  trackConversionEvent('live_demo_clicked', { location: 'mobile_nav' });
                  onClose();
                }}
                className="min-h-[44px] px-3.5 rounded-xl flex items-center text-sm font-semibold text-heading hover:bg-surface-secondary transition-colors"
              >
                Live Demo
              </NavLink>
            </nav>

            <div className="pt-3 border-t border-border space-y-2">
              <span className="px-3.5 text-[11px] font-bold uppercase tracking-wider text-subtext block">
                Product Modules
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                {productLinks.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={onClose}
                    className="min-h-[44px] px-3.5 rounded-xl flex items-center text-sm font-medium text-heading hover:bg-surface-secondary transition-colors"
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-border flex flex-col sm:flex-row gap-2.5">
              <Link
                to="/login"
                onClick={onClose}
                className="min-h-[44px] flex-1 px-4 rounded-xl border border-border bg-canvas hover:bg-surface-secondary text-sm font-semibold text-heading flex items-center justify-center transition-colors"
              >
                Log In
              </Link>
              <Link
                to="/register"
                onClick={() => {
                  trackConversionEvent('start_free_trial_click', { location: 'mobile_nav' });
                  onClose();
                }}
                className="min-h-[44px] flex-1 px-4 rounded-xl bg-forest hover:bg-forest-hover text-white text-sm font-semibold flex items-center justify-center transition-colors"
              >
                Get Started
              </Link>
            </div>

            <div className="pt-2 border-t border-border flex items-center justify-between">
              <span className="text-xs font-medium text-subtext">Appearance</span>
              <ThemeSelector />
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

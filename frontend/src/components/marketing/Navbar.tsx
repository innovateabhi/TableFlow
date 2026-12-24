import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  ChevronDown,
  MonitorSmartphone,
  QrCode,
  ChefHat,
  Boxes,
  BarChart3,
  Building2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { TableFlowLogo } from '../common/TableFlowLogo';
import { ThemeToggle } from './ThemeToggle';
import { MobileNavigation, ProductNavLink } from './MobileNavigation';
import { useScrollProgress } from '../../hooks/useScrollProgress';
import { useScrollSpy } from '../../hooks/useScrollSpy';
import { trackConversionEvent } from '../../utils/analytics';
import { dropdownVariants, TRANSITION_FAST } from '../../utils/motion';

const PRODUCT_LINKS: ProductNavLink[] = [
  {
    label: 'QR Menu & Ordering',
    desc: 'Contactless mobile menu & table ordering',
    to: '/qr-ordering',
    icon: QrCode,
  },
  {
    label: 'Restaurant POS & Billing',
    desc: 'Dine-in sessions, split pay & GST receipts',
    to: '/pos',
    icon: MonitorSmartphone,
  },
  {
    label: 'Kitchen Management',
    desc: 'Live KDS queues, prep timers & waiter sync',
    to: '/kitchen-management',
    icon: ChefHat,
  },
  {
    label: 'Inventory Management',
    desc: 'Recipe-linked stock deductions & alerts',
    to: '/inventory',
    icon: Boxes,
  },
  {
    label: 'Reports & Analytics',
    desc: 'Daily sales, item performance & tax summaries',
    to: '/reports',
    icon: BarChart3,
  },
  {
    label: 'Multi-Outlet Management',
    desc: 'Manage up to 3 branches under one account',
    to: '/multi-outlet',
    icon: Building2,
  },
];

export const Navbar: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);
  const [dropdownPos, setDropdownPos] = useState<{ top: number; left: number }>({ top: 84, left: 0 });
  const location = useLocation();
  const navigate = useNavigate();
  const productsTriggerRef = useRef<HTMLButtonElement>(null);
  const dropdownPanelRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  const { scrollY } = useScrollProgress();
  const isHome = location.pathname === '/';
  const activeSection = useScrollSpy(['hero', 'how-it-works', 'pricing'], isHome);

  const isScrolled = scrollY > 24;
  const isProductRoute = PRODUCT_LINKS.some((p) => p.to === location.pathname);

  const updateDropdownPosition = () => {
    const btn = productsTriggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const width = 460;
    const maxLeft = Math.max(12, window.innerWidth - width - 12);
    const centeredLeft = Math.min(maxLeft, Math.max(12, rect.left + rect.width / 2 - width / 2));
    setDropdownPos({
      top: rect.bottom + 14,
      left: centeredLeft,
    });
  };

  const openProducts = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    updateDropdownPosition();
    setProductsOpen(true);
  };

  const scheduleCloseProducts = () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setProductsOpen(false);
    }, 130);
  };

  useEffect(() => {
    setProductsOpen(false);
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        productsTriggerRef.current &&
        !productsTriggerRef.current.contains(target) &&
        (!dropdownPanelRef.current || !dropdownPanelRef.current.contains(target))
      ) {
        setProductsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProductsOpen(false);
    };
    const handleReposition = () => {
      if (productsOpen) updateDropdownPosition();
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition, { passive: true });
    window.addEventListener('scroll', handleReposition, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition);
    };
  }, [productsOpen]);

  const handleSectionNavigate = (sectionId: string) => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isHome) {
      const target = document.getElementById(sectionId);
      if (target) {
        target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
        window.history.pushState(null, '', `/#${sectionId}`);
      }
    } else {
      navigate(`/#${sectionId}`);
    }
  };

  const activeNavKey = isHome
    ? activeSection === 'how-it-works'
      ? 'how-it-works'
      : activeSection === 'pricing'
      ? 'pricing'
      : 'home'
    : isProductRoute
    ? 'product'
    : location.pathname === '/how-it-works'
    ? 'how-it-works'
    : location.pathname === '/pricing'
    ? 'pricing'
    : location.pathname === '/live-demo'
    ? 'live-demo'
    : null;

  return (
    <>
      <div className="sticky top-3 sm:top-4 z-40 px-3 sm:px-6 lg:px-8 pointer-events-none">
        <header
          className={`pointer-events-auto max-w-[1360px] mx-auto h-16 sm:h-[68px] px-4 sm:px-6 rounded-full border border-[#E7DCCD] dark:border-[#574334] bg-[#FFFFFF] dark:bg-[#2C241E] text-[#38291F] dark:text-[#FFF9F0] transition-[box-shadow,border-color] duration-250 flex items-center justify-between gap-3 ${
            isScrolled ? 'shadow-elevated' : 'shadow-card'
          }`}
        >
          {/* Left: Brand Logo */}
          <Link to="/" className="shrink-0 pl-1 text-[#38291F] dark:text-[#FFF9F0]" aria-label="TableFlow Home">
            <TableFlowLogo variant="auto" size="md" showSubtitle={true} />
          </Link>

          {/* Center: Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-6 xl:gap-7 text-sm font-medium text-[#38291F] dark:text-[#FFF9F0]">
            <button
              type="button"
              onClick={() => handleSectionNavigate('hero')}
              className={`relative py-1.5 transition-colors hover:text-terracotta ${
                activeNavKey === 'home' ? 'text-terracotta font-semibold' : ''
              }`}
            >
              Home
              {activeNavKey === 'home' && (
                <motion.span
                  layoutId="marketing-nav-underline"
                  transition={TRANSITION_FAST}
                  className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-forest rounded-full"
                />
              )}
            </button>

            {/* Product Dropdown (Rendered via Portal with 100% Opaque Background) */}
            <div
              className="relative"
              onMouseEnter={openProducts}
              onMouseLeave={scheduleCloseProducts}
            >
              <button
                ref={productsTriggerRef}
                type="button"
                onClick={() => (productsOpen ? setProductsOpen(false) : openProducts())}
                aria-expanded={productsOpen}
                aria-haspopup="menu"
                className={`relative inline-flex items-center gap-1 py-1.5 rounded-md transition-colors hover:text-terracotta focus:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                  activeNavKey === 'product' ? 'text-terracotta font-semibold' : ''
                }`}
              >
                <span>Product</span>
                <ChevronDown
                  size={14}
                  className={`transition-transform duration-150 ${productsOpen ? 'rotate-180' : ''}`}
                />
                {activeNavKey === 'product' && (
                  <motion.span
                    layoutId="marketing-nav-underline"
                    transition={TRANSITION_FAST}
                    className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-forest rounded-full"
                  />
                )}
              </button>
            </div>

            {typeof document !== 'undefined' &&
              createPortal(
                <AnimatePresence>
                  {productsOpen && (
                    <motion.div
                      ref={dropdownPanelRef}
                      onMouseEnter={openProducts}
                      onMouseLeave={scheduleCloseProducts}
                      variants={dropdownVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      role="menu"
                      style={{ top: dropdownPos.top, left: dropdownPos.left }}
                      className="fixed z-50 w-[460px] max-w-[calc(100vw-24px)] rounded-2xl bg-[#FFFFFF] dark:bg-[#2C241E] text-[#38291F] dark:text-[#FFF9F0] border border-[#E7DCCD] dark:border-[#574334] shadow-elevated p-3 grid grid-cols-2 gap-1.5"
                    >
                      {PRODUCT_LINKS.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.to}
                            to={item.to}
                            role="menuitem"
                            onClick={() => setProductsOpen(false)}
                            className="flex items-start gap-2.5 p-2.5 rounded-xl hover:bg-[#FFF9F0] dark:hover:bg-[#362B23] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-forest"
                          >
                            <div className="w-8 h-8 rounded-lg bg-[#F3E5D3] dark:bg-[#362B23] text-[#C77928] dark:text-[#E8AD68] flex items-center justify-center shrink-0 mt-0.5">
                              <Icon size={15} />
                            </div>
                            <div className="min-w-0">
                              <span className="text-xs font-bold text-[#38291F] dark:text-[#FFF9F0] block">
                                {item.label}
                              </span>
                              <span className="text-[11px] text-[#75695D] dark:text-[#D5C3B2] leading-snug block mt-0.5">
                                {item.desc}
                              </span>
                            </div>
                          </Link>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>,
                document.body
              )}

            <button
              type="button"
              onClick={() => handleSectionNavigate('how-it-works')}
              className={`relative py-1.5 transition-colors hover:text-terracotta ${
                activeNavKey === 'how-it-works' ? 'text-terracotta font-semibold' : ''
              }`}
            >
              How It Works
              {activeNavKey === 'how-it-works' && (
                <motion.span
                  layoutId="marketing-nav-underline"
                  transition={TRANSITION_FAST}
                  className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-forest rounded-full"
                />
              )}
            </button>

            <NavLink
              to="/pricing"
              className={`relative py-1.5 transition-colors hover:text-terracotta ${
                activeNavKey === 'pricing' ? 'text-terracotta font-semibold' : ''
              }`}
            >
              Pricing
              {activeNavKey === 'pricing' && (
                <motion.span
                  layoutId="marketing-nav-underline"
                  transition={TRANSITION_FAST}
                  className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-forest rounded-full"
                />
              )}
            </NavLink>

            <NavLink
              to="/live-demo"
              onClick={() => trackConversionEvent('live_demo_clicked', { location: 'navbar' })}
              className={`relative py-1.5 transition-colors hover:text-terracotta ${
                activeNavKey === 'live-demo' ? 'text-terracotta font-semibold' : ''
              }`}
            >
              Live Demo
              {activeNavKey === 'live-demo' && (
                <motion.span
                  layoutId="marketing-nav-underline"
                  transition={TRANSITION_FAST}
                  className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-forest rounded-full"
                />
              )}
            </NavLink>
          </nav>

          {/* Right: Theme Toggle, Log In, Get Started, Mobile Hamburger */}
          <div className="flex items-center gap-2 sm:gap-2.5 pr-0.5 text-[#38291F] dark:text-[#FFF9F0]">
            <ThemeToggle />
            <span className="hidden sm:block h-5 w-px bg-[#E7DCCD] dark:bg-[#574334]" aria-hidden="true" />
            <Link
              to="/login"
              className="hidden sm:inline-flex px-3 py-2 rounded-full text-sm font-medium text-[#38291F] dark:text-[#FFF9F0] hover:bg-[#FFF9F0] dark:hover:bg-[#362B23] transition-colors"
            >
              Log In
            </Link>
            <Link
              to="/register"
              onClick={() => trackConversionEvent('start_free_trial_click', { location: 'navbar' })}
              className="hidden sm:inline-flex items-center px-5 py-2.5 rounded-full bg-forest hover:bg-forest-hover text-white text-sm font-semibold transition-all duration-150 active:scale-[0.98]"
            >
              Get Started
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden w-10 h-10 rounded-full flex items-center justify-center text-[#38291F] dark:text-[#FFF9F0] hover:bg-[#FFF9F0] dark:hover:bg-[#362B23] transition-colors"
              aria-label="Toggle Menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </header>
      </div>

      <MobileNavigation
        isOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        productLinks={PRODUCT_LINKS}
        onSectionNavigate={handleSectionNavigate}
      />
    </>
  );
};

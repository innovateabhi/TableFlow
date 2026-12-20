import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  UtensilsCrossed,
  QrCode,
  ChefHat,
  BellRing,
  BarChart3,
  CreditCard,
  Settings,
  LifeBuoy,
  X,
  ShieldAlert,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { TableFlowLogo } from './TableFlowLogo';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { user, activeRestaurant } = useAuthStore();
  const isSuperAdmin = user?.is_platform_admin;

  // Single clean list for Restaurant Portal (matching exact reference UI)
  const restaurantNavItems = [
    { name: 'Dashboard', path: '/app/dashboard', icon: LayoutDashboard },
    { name: 'Live Orders', path: '/app/orders', icon: ShoppingBag },
    { name: 'Menu & Items', path: '/app/menu', icon: UtensilsCrossed },
    { name: 'Tables & QR', path: '/app/tables', icon: QrCode },
    { name: 'Kitchen (KDS)', path: '/app/kitchen', icon: ChefHat },
    { name: 'Waiter Calls', path: '/app/waiter', icon: BellRing },
    { name: 'Analytics', path: '/app/reports', icon: BarChart3 },
    { name: 'Subscription', path: '/app/subscription', icon: CreditCard },
    { name: 'Settings', path: '/app/settings', icon: Settings },
    { name: 'Support', path: '/app/support', icon: LifeBuoy },
  ];

  // Clean list for Super Admin Portal
  const adminNavItems = [
    { name: 'Platform Overview', path: '/admin/dashboard', icon: ShieldAlert },
    { name: 'Restaurants', path: '/admin/restaurants', icon: UtensilsCrossed },
    { name: 'Subscriptions', path: '/admin/subscriptions', icon: CreditCard },
    { name: 'Platform Support', path: '/admin/support', icon: LifeBuoy },
  ];

  const navItems = isSuperAdmin ? adminNavItems : restaurantNavItems;

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 lg:hidden transition-opacity duration-300"
          onClick={onClose}
        />
      )}

      {/* Sidebar container with generous top breathing room */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-forest-dark text-white flex flex-col transition-transform duration-300 ease-out border-r border-forest-light/30 shadow-xl lg:shadow-none lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header with Extra Top Gap & TableFlow QR Vector Logo */}
        <div className="pt-6 pb-4 px-4.5 flex items-center justify-between shrink-0">
          <TableFlowLogo variant="dark" size="md" showSubtitle={true} />

          <button
            onClick={onClose}
            aria-label="Close Sidebar"
            className="lg:hidden text-gray-400 hover:text-white p-1.5 rounded-lg hover:bg-forest/50 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Restaurant Profile Card Container */}
        {!isSuperAdmin && activeRestaurant && (
          <div className="px-3.5 pb-3 shrink-0">
            <div className="p-2.5 rounded-xl bg-forest/50 border border-forest-light/40 flex items-center gap-3 shadow-xs">
              {activeRestaurant.logo_url ? (
                <img
                  src={activeRestaurant.logo_url}
                  alt={activeRestaurant.name}
                  className="w-9 h-9 rounded-lg object-contain bg-white border border-white/20 p-0.5 shrink-0 shadow-xs"
                />
              ) : (
                <div className="w-9 h-9 rounded-lg bg-forest-light border border-white/20 flex items-center justify-center text-xs font-bold text-white shrink-0 shadow-xs">
                  {activeRestaurant.name.charAt(0)}
                </div>
              )}
              <div className="overflow-hidden min-w-0 flex-1">
                <span className="text-xs font-bold text-white truncate block tracking-tight">
                  {activeRestaurant.name}
                </span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  <span className="text-[10px] text-emerald-400 font-medium capitalize truncate">
                    {activeRestaurant.status === 'trial' ? 'Free Trial Active' : `${activeRestaurant.status} Mode`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Navigation list: smooth transitions, zero border hover glitch, left indicator bar */}
        <nav className="flex-1 px-3 py-1 space-y-1 overflow-y-auto sidebar-scrollbar">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => onClose()}
              className={({ isActive }) =>
                `sidebar-nav-item group relative flex items-center px-3.5 py-2.5 rounded-xl text-sm font-medium cursor-pointer select-none border-0 outline-none focus:outline-none focus:ring-0 focus-visible:outline-none transition-colors duration-150 ease-out ${
                  isActive
                    ? 'bg-white/[0.08] text-white font-semibold'
                    : 'text-gray-300 hover:text-white hover:bg-white/[0.05]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {/* Left Indicator Pill - Perfectly replicates the reference screenshot */}
                  {isActive && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-md bg-terracotta shadow-xs" />
                  )}

                  <div className="flex items-center gap-3 min-w-0">
                    <item.icon
                      size={18}
                      className={`shrink-0 transition-colors duration-150 ${
                        isActive
                          ? 'text-white'
                          : 'text-gray-400 group-hover:text-gray-200'
                      }`}
                    />
                    <span className="truncate">{item.name}</span>
                  </div>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Footer Brand Attribution (Strict Requirement: "By Softrenix Technologies") */}
        <div className="p-3 mx-3 mb-3 border-t border-forest-light/20 text-center shrink-0">
          <p className="text-[11px] font-semibold text-gray-300">
            TableFlow QR <span className="text-[10px] text-gray-400 font-normal">v1.0</span>
          </p>
          <p className="text-[10px] text-gray-400 mt-0.5 font-medium tracking-wide">
            By Softrenix Technologies
          </p>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

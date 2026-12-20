import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  UtensilsCrossed,
  QrCode,
  ChefHat,
  BellRing,
  Receipt,
  BarChart3,
  CreditCard,
  Settings,
  LifeBuoy,
  X,
  ShieldAlert,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { TableFlowLogo, TableFlowIcon } from './TableFlowLogo';

interface SidebarProps {
  isOpen: boolean;
  isCollapsed?: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  isCollapsed = false,
  onClose,
}) => {
  const { user, role, activeRestaurant } = useAuthStore();
  const isSuperAdmin = user?.is_platform_admin;

  // Role-filtered navigation items (only show implemented & authorized portals)
  const allRestaurantNavItems = [
    { name: 'Dashboard', path: '/app/dashboard', icon: LayoutDashboard, roles: ['owner', 'manager', 'cashier'] },
    { name: 'Orders', path: '/app/orders', icon: ShoppingBag, roles: ['owner', 'manager', 'cashier'] },
    { name: 'Tables & QR Codes', path: '/app/tables', icon: QrCode, roles: ['owner', 'manager', 'cashier'] },
    { name: 'Menu Management', path: '/app/menu', icon: UtensilsCrossed, roles: ['owner', 'manager'] },
    { name: 'Kitchen', path: '/app/kitchen', icon: ChefHat, roles: ['owner', 'manager', 'kitchen'] },
    { name: 'Waiter Station', path: '/app/waiter', icon: BellRing, roles: ['owner', 'manager', 'waiter'] },
    { name: 'Billing', path: '/app/billing', icon: Receipt, roles: ['owner', 'manager', 'cashier'] },
    { name: 'Reports', path: '/app/reports', icon: BarChart3, roles: ['owner', 'manager'] },
    { name: 'Subscription', path: '/app/subscription', icon: CreditCard, roles: ['owner'] },
    { name: 'Settings & Staff', path: '/app/settings', icon: Settings, roles: ['owner', 'manager'] },
    { name: 'Help & Support', path: '/app/support', icon: LifeBuoy, roles: ['owner', 'manager'] },
  ];

  const adminNavItems = [
    { name: 'Platform Overview', path: '/admin/dashboard', icon: ShieldAlert },
    { name: 'Restaurants', path: '/admin/restaurants', icon: UtensilsCrossed },
    { name: 'Plans & Billing', path: '/admin/subscriptions', icon: CreditCard },
    { name: 'Support & Audit', path: '/admin/support', icon: LifeBuoy },
  ];

  const navItems = isSuperAdmin
    ? adminNavItems
    : allRestaurantNavItems.filter((item) => !role || item.roles.includes(role));

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 lg:hidden transition-opacity duration-200"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 bg-[#233228] dark:bg-[#141916] text-white flex flex-col transition-all duration-200 ease-out border-r border-white/10 shadow-xl lg:shadow-none lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } ${isCollapsed ? 'lg:w-20' : 'w-64'}`}
      >
        <div className={`pt-5 pb-4 px-4 flex items-center shrink-0 ${isCollapsed ? 'lg:justify-center' : 'justify-between'}`}>
          {isCollapsed ? (
            <div className="hidden lg:block">
              <TableFlowIcon size={36} />
            </div>
          ) : null}
          <div className={isCollapsed ? 'lg:hidden' : ''}>
            <TableFlowLogo variant="dark" size="md" showSubtitle={true} />
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Sidebar"
            className="lg:hidden text-gray-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {!isSuperAdmin && activeRestaurant && !isCollapsed && (
          <div className="px-3.5 pb-3 shrink-0">
            <div className="p-2.5 rounded-xl bg-white/[0.06] border border-white/10 flex items-center gap-3">
              {activeRestaurant.logo_url ? (
                <img
                  src={activeRestaurant.logo_url}
                  alt={activeRestaurant.name}
                  className="w-9 h-9 rounded-lg object-contain bg-white border border-white/20 p-0.5 shrink-0"
                />
              ) : (
                <div className="w-9 h-9 rounded-lg bg-[#34483B] border border-white/20 flex items-center justify-center text-xs font-bold text-white shrink-0">
                  {activeRestaurant.name.charAt(0)}
                </div>
              )}
              <div className="overflow-hidden min-w-0 flex-1">
                <span className="text-xs font-bold text-white truncate block">
                  {activeRestaurant.name}
                </span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      activeRestaurant.status === 'expired' ? 'bg-amber-400' : 'bg-[#91AA87]'
                    }`}
                  />
                  <span className="text-[11px] text-[#91AA87] font-medium capitalize truncate">
                    {activeRestaurant.status === 'trial'
                      ? '14-Day Free Trial'
                      : `${activeRestaurant.status} Mode`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        <nav className="flex-1 px-3 py-1 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              title={isCollapsed ? item.name : undefined}
              onClick={() => onClose()}
              className={({ isActive }) =>
                `sidebar-nav-item group relative flex items-center px-3 py-2.5 rounded-xl text-sm font-medium cursor-pointer select-none transition-colors duration-150 ${
                  isCollapsed ? 'lg:justify-center' : ''
                } ${
                  isActive
                    ? 'bg-white/[0.11] text-white font-semibold'
                    : 'text-gray-300 hover:text-white hover:bg-white/[0.06]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-md bg-[#B87A56]" />
                  )}

                  <div className="flex items-center gap-3 min-w-0">
                    <item.icon
                      size={18}
                      className={`shrink-0 transition-colors duration-150 ${
                        isActive ? 'text-white' : 'text-gray-400 group-hover:text-gray-200'
                      }`}
                    />
                    <span className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>{item.name}</span>
                  </div>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className={`p-3 mx-3 mb-3 border-t border-white/10 text-center shrink-0 ${isCollapsed ? 'lg:hidden' : ''}`}>
          <p className="text-[11px] font-semibold text-gray-300">TableFlow</p>
          <p className="text-[10px] text-gray-400 mt-0.5 font-medium">
            By Softrenix Technologies
          </p>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { resolveActiveNavId } from '../../utils/navigation';
import {
  LayoutDashboard,
  ShoppingBag,
  UtensilsCrossed,
  QrCode,
  ChefHat,
  BellRing,
  Receipt,
  Boxes,
  Tag,
  BarChart3,
  CreditCard,
  Settings,
  LifeBuoy,
  X,
  ShieldAlert,
  ChevronDown,
  Users,
  Megaphone,
  Activity,
  FileText,
  UserCog,
  Clock,
  Sparkles,
  FileSpreadsheet,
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
  const location = useLocation();
  const isSuperAdmin = user?.is_platform_admin;
  const [collapsedGroups, setCollapsedGroups] = React.useState<Record<string, boolean>>({});

  const toggleGroup = (group: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  // Role-filtered navigation items (only show implemented & authorized portals)
  const allRestaurantNavItems = [
    { id: 'app-dashboard', name: 'Dashboard', path: '/app/dashboard', icon: LayoutDashboard, roles: ['owner', 'manager', 'cashier'] },
    { id: 'app-orders', name: 'Orders', path: '/app/orders', icon: ShoppingBag, roles: ['owner', 'manager', 'cashier'] },
    { id: 'app-tables', name: 'Tables & QR Codes', path: '/app/tables', icon: QrCode, roles: ['owner', 'manager', 'cashier'] },
    { id: 'app-menu', name: 'Menu Management', path: '/app/menu', icon: UtensilsCrossed, roles: ['owner', 'manager'] },
    { id: 'app-kitchen', name: 'Kitchen', path: '/app/kitchen', icon: ChefHat, roles: ['owner', 'manager', 'kitchen'] },
    { id: 'app-waiter', name: 'Waiter Station', path: '/app/waiter', icon: BellRing, roles: ['owner', 'manager', 'waiter'] },
    { id: 'app-billing', name: 'Billing', path: '/app/billing', icon: Receipt, roles: ['owner', 'manager', 'cashier'] },
    { id: 'app-inventory', name: 'Inventory', path: '/app/inventory', icon: Boxes, roles: ['owner', 'manager'] },
    { id: 'app-offers', name: 'Offers', path: '/app/offers', icon: Tag, roles: ['owner', 'manager'] },
    { id: 'app-reports', name: 'Reports', path: '/app/reports', icon: BarChart3, roles: ['owner', 'manager'] },
    { id: 'app-subscription', name: 'Subscription', path: '/app/subscription', icon: CreditCard, roles: ['owner'] },
    { id: 'app-settings', name: 'Settings & Staff', path: '/app/settings', icon: Settings, roles: ['owner', 'manager'] },
    { id: 'app-support', name: 'Help & Support', path: '/app/support', icon: LifeBuoy, roles: ['owner', 'manager'] },
  ];

  const adminNavGroups = [
    {
      label: 'OVERVIEW',
      items: [
        { id: 'admin-overview', name: 'Platform Overview', path: '/admin/dashboard', icon: ShieldAlert },
        { id: 'admin-analytics', name: 'Business Analytics', path: '/admin/analytics', icon: BarChart3 },
      ],
    },
    {
      label: 'CUSTOMER MANAGEMENT',
      items: [
        { id: 'admin-restaurants', name: 'Restaurants', path: '/admin/restaurants', icon: UtensilsCrossed },
        { id: 'admin-trials', name: 'Free Trials', path: '/admin/restaurants?status=trial', icon: Clock },
        { id: 'admin-leads', name: 'Leads & Enquiries', path: '/admin/leads', icon: Users },
        { id: 'admin-onboarding', name: 'Onboarding', path: '/admin/restaurants?view=onboarding', icon: Sparkles },
      ],
    },
    {
      label: 'FINANCE & SUBSCRIPTIONS',
      items: [
        { id: 'admin-plans', name: 'Subscription Plans', path: '/admin/subscriptions?tab=plans', icon: CreditCard },
        { id: 'admin-payments', name: 'Payments & Verification', path: '/admin/subscriptions?tab=payments', icon: Receipt },
        { id: 'admin-invoices', name: 'Invoices & Refunds', path: '/admin/analytics?tab=invoices', icon: FileSpreadsheet },
        { id: 'admin-coupons', name: 'Coupons & Offers', path: '/admin/subscriptions?tab=coupons', icon: Tag },
      ],
    },
    {
      label: 'OPERATIONS',
      items: [
        { id: 'admin-support', name: 'Support Tickets', path: '/admin/support', icon: LifeBuoy },
        { id: 'admin-announcements', name: 'Announcements', path: '/admin/announcements', icon: Megaphone },
        { id: 'admin-health', name: 'System Health', path: '/admin/health', icon: Activity },
        { id: 'admin-audit', name: 'Security & Audit Logs', path: '/admin/audit-logs', icon: FileText },
      ],
    },
    {
      label: 'CONFIGURATION',
      items: [
        { id: 'admin-legal', name: 'Legal & Compliance', path: '/admin/support?tab=legal', icon: FileText },
        { id: 'admin-admins', name: 'Administrator Management', path: '/admin/admins', icon: UserCog },
        { id: 'admin-settings', name: 'Platform Settings', path: '/admin/settings', icon: Settings },
      ],
    },
  ];

  const navItems = allRestaurantNavItems.filter((item) => !role || item.roles.includes(role));
  const flatLeafItems = isSuperAdmin
    ? adminNavGroups.flatMap((g) => g.items)
    : navItems;
  const activeNavId = resolveActiveNavId(location.pathname, location.search, flatLeafItems);

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 lg:hidden transition-opacity duration-200"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 bg-[#2C241E] dark:bg-[#1E1915] text-[#FFF5E8] flex flex-col transition-all duration-200 ease-out border-r border-white/10 shadow-xl lg:shadow-none lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } ${isCollapsed ? 'lg:w-20' : 'w-64'}`}
      >
        <div className={`pt-5 pb-4 px-4 flex items-center shrink-0 ${isCollapsed ? 'lg:justify-center' : 'justify-between'}`}>
          {!isSuperAdmin && activeRestaurant ? (
            <>
              <div className="flex items-center gap-3 min-w-0">
                {activeRestaurant.logo_url ? (
                  <img
                    src={activeRestaurant.logo_url}
                    alt={activeRestaurant.name}
                    className="w-9 h-9 rounded-xl object-contain bg-white border border-white/20 p-0.5 shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-xl bg-[#C77928] border border-white/20 flex items-center justify-center text-sm font-extrabold text-white shrink-0">
                    {activeRestaurant.name.charAt(0).toUpperCase()}
                  </div>
                )}
                {!isCollapsed && (
                  <div className="overflow-hidden min-w-0">
                    <span className="text-sm font-bold text-white truncate block">
                      {activeRestaurant.name}
                    </span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          activeRestaurant.status === 'expired' ? 'bg-amber-400' : 'bg-[#E8AD68]'
                        }`}
                      />
                      <span className="text-[11px] text-[#E8AD68] font-medium capitalize truncate">
                        {activeRestaurant.status === 'trial'
                          ? '14-Day Free Trial'
                          : `${activeRestaurant.status} Mode`}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {isCollapsed ? (
                <div className="hidden lg:block">
                  <TableFlowIcon size={36} />
                </div>
              ) : null}
              <div className={isCollapsed ? 'lg:hidden' : ''}>
                <TableFlowLogo variant="dark" size="md" showSubtitle={true} />
              </div>
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Sidebar"
            className="lg:hidden text-gray-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 px-3 py-1 space-y-2 overflow-y-auto">
          {isSuperAdmin ? (
            adminNavGroups.map((grp) => {
              const isGrpCollapsed = Boolean(collapsedGroups[grp.label]);
              return (
                <div key={grp.label} className="space-y-0.5">
                  {!isCollapsed && (
                    <button
                      type="button"
                      onClick={() => toggleGroup(grp.label)}
                      className="w-full px-3 py-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#E4D3C1]/70 hover:text-white transition-colors"
                    >
                      <span>{grp.label}</span>
                      <ChevronDown
                        size={12}
                        className={`transition-transform duration-150 ${isGrpCollapsed ? '-rotate-90' : ''}`}
                      />
                    </button>
                  )}
                  {(!isGrpCollapsed || isCollapsed) &&
                    grp.items.map((item) => {
                      const isActive = item.id === activeNavId;
                      return (
                        <Link
                          key={item.id}
                          to={item.path}
                          title={isCollapsed ? item.name : undefined}
                          aria-current={isActive ? 'page' : undefined}
                          onClick={() => onClose()}
                          className={`sidebar-nav-item group relative flex items-center px-3 py-2 rounded-xl text-[13px] font-medium cursor-pointer select-none transition-colors duration-150 ${
                            isCollapsed ? 'lg:justify-center' : ''
                          } ${
                            isActive
                              ? 'bg-white/[0.11] text-white font-semibold'
                              : 'text-gray-300 hover:text-white hover:bg-white/[0.06]'
                          }`}
                        >
                          {isActive && (
                            <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-md bg-[#E8AD68]" />
                          )}
                          <div className="flex items-center gap-3 min-w-0">
                            <item.icon
                              size={17}
                              className={`shrink-0 transition-colors duration-150 ${
                                isActive ? 'text-white' : 'text-gray-400 group-hover:text-gray-200'
                              }`}
                            />
                            <span className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>{item.name}</span>
                          </div>
                        </Link>
                      );
                    })}
                </div>
              );
            })
          ) : (
            navItems.map((item) => {
              const isActive = item.id === activeNavId;
              return (
                <Link
                  key={item.id}
                  to={item.path}
                  title={isCollapsed ? item.name : undefined}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onClose()}
                  className={`sidebar-nav-item group relative flex items-center px-3 py-2.5 rounded-xl text-sm font-medium cursor-pointer select-none transition-colors duration-150 ${
                    isCollapsed ? 'lg:justify-center' : ''
                  } ${
                    isActive
                      ? 'bg-white/[0.11] text-white font-semibold'
                      : 'text-gray-300 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  {isActive && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-md bg-[#E8AD68]" />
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
                </Link>
              );
            })
          )}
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

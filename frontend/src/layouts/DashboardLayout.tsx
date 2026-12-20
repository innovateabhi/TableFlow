import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '../components/common/Sidebar';
import { Header } from '../components/common/Header';
import { useAuthStore } from '../stores/authStore';
import { updateBrowserBranding } from '../utils/branding';

export const DashboardLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { activeRestaurant, user } = useAuthStore();
  const location = useLocation();

  useEffect(() => {
    const path = location.pathname.replace(/^\/(app|admin)\//, '');
    const titleMap: Record<string, string> = {
      dashboard: 'Dashboard',
      orders: 'Orders',
      menu: 'Menu Management',
      tables: 'Tables & QR Codes',
      kitchen: 'Kitchen Display',
      waiter: 'Waiter Station',
      billing: 'Cashier & Billing',
      reports: 'Reports',
      subscription: 'Subscription & Billing',
      settings: 'Settings & Staff',
      support: 'Help & Support',
      restaurants: 'Restaurants',
      subscriptions: 'Plans & Billing',
    };

    const pageTitle = titleMap[path] || 'Operations';

    if (user?.is_platform_admin) {
      updateBrowserBranding({
        restaurantName: 'Super Admin',
        pageTitle,
      });
    } else {
      updateBrowserBranding({
        restaurantName: activeRestaurant?.name,
        pageTitle,
        logoUrl: activeRestaurant?.logo_url,
      });
    }
  }, [activeRestaurant, location.pathname, user?.is_platform_admin]);

  return (
    <div className="h-screen overflow-hidden bg-canvas flex flex-col">
      <Sidebar
        isOpen={sidebarOpen}
        isCollapsed={sidebarCollapsed}
        onClose={() => setSidebarOpen(false)}
      />

      <div
        className={`flex-1 flex flex-col min-w-0 h-screen overflow-hidden transition-all duration-200 ${
          sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        <Header
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          isCollapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl w-full mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

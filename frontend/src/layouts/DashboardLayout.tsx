import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '../components/common/Sidebar';
import { Header } from '../components/common/Header';
import { useAuthStore } from '../stores/authStore';
import { updateBrowserBranding } from '../utils/branding';

export const DashboardLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { activeRestaurant, user } = useAuthStore();
  const location = useLocation();

  useEffect(() => {
    // Map pathname to friendly title
    const path = location.pathname.replace('/app/', '');
    const titleMap: Record<string, string> = {
      dashboard: 'Dashboard',
      orders: 'Live Orders',
      menu: 'Menu & Categories',
      tables: 'Tables & QR Codes',
      kitchen: 'Kitchen Display (KDS)',
      waiter: 'Waiter Station',
      reports: 'Analytics & Reports',
      subscription: 'Subscription & Billing',
      settings: 'Settings & Branding',
      support: 'Help & Support',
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
    <div className="min-h-screen bg-canvas flex flex-col">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="lg:pl-64 flex-1 flex flex-col min-w-0">
        <Header onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

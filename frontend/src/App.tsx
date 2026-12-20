import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Stores
import { useAuthStore } from './stores/authStore';

// Layouts
import { DashboardLayout } from './layouts/DashboardLayout';

// Marketing Pages
import { HomePage } from './features/marketing/HomePage';
import { FeaturesPage } from './features/marketing/FeaturesPage';
import { PricingPage } from './features/marketing/PricingPage';
import { ContactPage } from './features/marketing/ContactPage';

// Auth & Onboarding
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { OnboardingWizardPage } from './features/onboarding/OnboardingWizardPage';

// Customer QR App
import { CustomerQrPage } from './features/customer/CustomerQrPage';
import { CustomerOrderTrackingPage } from './features/customer/CustomerOrderTrackingPage';

// Restaurant Operations Pages
import { DashboardPage } from './features/restaurant/DashboardPage';
import { OrdersPage } from './features/restaurant/OrdersPage';
import { MenuPage } from './features/restaurant/MenuPage';
import { TablesPage } from './features/restaurant/TablesPage';
import { KitchenPage } from './features/restaurant/KitchenPage';
import { WaiterPage } from './features/restaurant/WaiterPage';
import { ReportsPage } from './features/restaurant/ReportsPage';
import { SubscriptionPage } from './features/restaurant/SubscriptionPage';
import { SettingsPage } from './features/restaurant/SettingsPage';
import { SupportPage } from './features/restaurant/SupportPage';

// Super Admin Pages
import { SuperAdminDashboard } from './features/super-admin/SuperAdminDashboard';
import { SuperAdminRestaurants } from './features/super-admin/SuperAdminRestaurants';
import { SuperAdminSubscriptions } from './features/super-admin/SuperAdminSubscriptions';
import { SuperAdminSupport } from './features/super-admin/SuperAdminSupport';

const queryClient = new QueryClient();

// Route Protection Guard
const ProtectedRoute: React.FC<{ children: React.ReactNode; requireAdmin?: boolean }> = ({
  children,
  requireAdmin = false,
}) => {
  const { user, token, isLoading } = useAuthStore();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <div className="w-10 h-10 border-3 border-forest border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (requireAdmin && !user?.is_platform_admin) {
    return <Navigate to="/app/dashboard" replace />;
  }

  return <>{children}</>;
};

export const App: React.FC = () => {
  const { checkAuth } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public Marketing */}
          <Route path="/" element={<HomePage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/contact" element={<ContactPage />} />

          {/* Auth */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/onboarding"
            element={
              <ProtectedRoute>
                <OnboardingWizardPage />
              </ProtectedRoute>
            }
          />

          {/* Customer Mobile QR Ordering */}
          <Route path="/q/:token" element={<CustomerQrPage />} />
          <Route path="/r/:slug/order/:orderReference" element={<CustomerOrderTrackingPage />} />

          {/* Restaurant Backoffice Portal */}
          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/app/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="menu" element={<MenuPage />} />
            <Route path="tables" element={<TablesPage />} />
            <Route path="kitchen" element={<KitchenPage />} />
            <Route path="waiter" element={<WaiterPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="subscription" element={<SubscriptionPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="support" element={<SupportPage />} />
          </Route>

          {/* Softrenix Platform Super Admin */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute requireAdmin={true}>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<SuperAdminDashboard />} />
            <Route path="restaurants" element={<SuperAdminRestaurants />} />
            <Route path="subscriptions" element={<SuperAdminSubscriptions />} />
            <Route path="support" element={<SuperAdminSupport />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

export default App;

import React, { useEffect, Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useAuthStore } from './stores/authStore';
import { useThemeStore } from './stores/themeStore';
import { DashboardLayout } from './layouts/DashboardLayout';
import { ToastContainer } from './components/common/Toast';

// Eager public/customer entry for snappy first paint
import { HomePage } from './features/marketing/HomePage';
import { CustomerQrPage } from './features/customer/CustomerQrPage';

// Lazy-loaded routes for bundle optimization
const FeaturesPage = lazy(() => import('./features/marketing/FeaturesPage').then((m) => ({ default: m.FeaturesPage })));
const PricingPage = lazy(() => import('./features/marketing/PricingPage').then((m) => ({ default: m.PricingPage })));
const ContactPage = lazy(() => import('./features/marketing/ContactPage').then((m) => ({ default: m.ContactPage })));
const HowItWorksPage = lazy(() => import('./features/marketing/HowItWorksPage').then((m) => ({ default: m.HowItWorksPage })));
const LegalPolicyPage = lazy(() => import('./features/marketing/LegalPolicyPage').then((m) => ({ default: m.LegalPolicyPage })));
const PublicSupportPage = lazy(() => import('./features/marketing/PublicSupportPage').then((m) => ({ default: m.PublicSupportPage })));

const LoginPage = lazy(() => import('./features/auth/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./features/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const OnboardingWizardPage = lazy(() => import('./features/onboarding/OnboardingWizardPage').then((m) => ({ default: m.OnboardingWizardPage })));

const CustomerOrderTrackingPage = lazy(() => import('./features/customer/CustomerOrderTrackingPage').then((m) => ({ default: m.CustomerOrderTrackingPage })));

const DashboardPage = lazy(() => import('./features/restaurant/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const OrdersPage = lazy(() => import('./features/restaurant/OrdersPage').then((m) => ({ default: m.OrdersPage })));
const MenuPage = lazy(() => import('./features/restaurant/MenuPage').then((m) => ({ default: m.MenuPage })));
const TablesPage = lazy(() => import('./features/restaurant/TablesPage').then((m) => ({ default: m.TablesPage })));
const KitchenPage = lazy(() => import('./features/restaurant/KitchenPage').then((m) => ({ default: m.KitchenPage })));
const WaiterPage = lazy(() => import('./features/restaurant/WaiterPage').then((m) => ({ default: m.WaiterPage })));
const BillingPage = lazy(() => import('./features/restaurant/BillingPage').then((m) => ({ default: m.BillingPage })));
const ReportsPage = lazy(() => import('./features/restaurant/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const SubscriptionPage = lazy(() => import('./features/restaurant/SubscriptionPage').then((m) => ({ default: m.SubscriptionPage })));
const SettingsPage = lazy(() => import('./features/restaurant/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const SupportPage = lazy(() => import('./features/restaurant/SupportPage').then((m) => ({ default: m.SupportPage })));

const SuperAdminDashboard = lazy(() => import('./features/super-admin/SuperAdminDashboard').then((m) => ({ default: m.SuperAdminDashboard })));
const SuperAdminRestaurants = lazy(() => import('./features/super-admin/SuperAdminRestaurants').then((m) => ({ default: m.SuperAdminRestaurants })));
const SuperAdminSubscriptions = lazy(() => import('./features/super-admin/SuperAdminSubscriptions').then((m) => ({ default: m.SuperAdminSubscriptions })));
const SuperAdminSupport = lazy(() => import('./features/super-admin/SuperAdminSupport').then((m) => ({ default: m.SuperAdminSupport })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10000,
      retry: 1,
      refetchOnWindowFocus: true,
    },
  },
});

const RouteLoader = () => (
  <div className="min-h-screen bg-canvas flex items-center justify-center">
    <div className="w-9 h-9 border-2 border-forest dark:border-sage border-t-transparent rounded-full animate-spin" />
  </div>
);

const ProtectedRoute: React.FC<{ children: React.ReactNode; requireAdmin?: boolean }> = ({
  children,
  requireAdmin = false,
}) => {
  const { user, token, isLoading } = useAuthStore();

  if (isLoading) {
    return <RouteLoader />;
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
  const { initTheme } = useThemeStore();

  useEffect(() => {
    initTheme();
    checkAuth();
  }, [checkAuth, initTheme]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ToastContainer />
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            {/* Public Marketing */}
            <Route path="/" element={<HomePage />} />
            <Route path="/features" element={<FeaturesPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/support" element={<PublicSupportPage />} />
            <Route path="/privacy-policy" element={<LegalPolicyPage policyType="privacy" />} />
            <Route path="/terms" element={<LegalPolicyPage policyType="terms" />} />
            <Route path="/refund-policy" element={<LegalPolicyPage policyType="refund" />} />

            {/* Auth & Onboarding */}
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
              <Route path="billing" element={<BillingPage />} />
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
        </Suspense>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

export default App;

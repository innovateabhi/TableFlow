import React, { useEffect, Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';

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
const NotFoundPage = lazy(() => import('./features/marketing/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));
const PublicSupportPage = lazy(() => import('./features/marketing/PublicSupportPage').then((m) => ({ default: m.PublicSupportPage })));
const BookDemoPage = lazy(() => import('./features/marketing/BookDemoPage').then((m) => ({ default: m.BookDemoPage })));
const LiveDemoPage = lazy(() => import('./features/marketing/LiveDemoPage').then((m) => ({ default: m.LiveDemoPage })));
const PosPage = lazy(() => import('./features/marketing/ProductFeaturePages').then((m) => ({ default: m.PosPage })));
const QrOrderingPage = lazy(() => import('./features/marketing/ProductFeaturePages').then((m) => ({ default: m.QrOrderingPage })));
const KitchenManagementPage = lazy(() => import('./features/marketing/ProductFeaturePages').then((m) => ({ default: m.KitchenManagementPage })));
const BillingFeaturePage = lazy(() => import('./features/marketing/ProductFeaturePages').then((m) => ({ default: m.BillingFeaturePage })));
const InventoryFeaturePage = lazy(() => import('./features/marketing/ProductFeaturePages').then((m) => ({ default: m.InventoryFeaturePage })));
const ReportsFeaturePage = lazy(() => import('./features/marketing/ProductFeaturePages').then((m) => ({ default: m.ReportsFeaturePage })));
const MultiOutletPage = lazy(() => import('./features/marketing/ProductFeaturePages').then((m) => ({ default: m.MultiOutletPage })));

const LoginPage = lazy(() => import('./features/auth/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./features/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() => import('./features/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('./features/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })));
const OnboardingWizardPage = lazy(() => import('./features/onboarding/OnboardingWizardPage').then((m) => ({ default: m.OnboardingWizardPage })));

const CustomerOrderTrackingPage = lazy(() => import('./features/customer/CustomerOrderTrackingPage').then((m) => ({ default: m.CustomerOrderTrackingPage })));

const DashboardPage = lazy(() => import('./features/restaurant/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const OrdersPage = lazy(() => import('./features/restaurant/OrdersPage').then((m) => ({ default: m.OrdersPage })));
const MenuPage = lazy(() => import('./features/restaurant/MenuPage').then((m) => ({ default: m.MenuPage })));
const TablesPage = lazy(() => import('./features/restaurant/TablesPage').then((m) => ({ default: m.TablesPage })));
const KitchenPage = lazy(() => import('./features/restaurant/KitchenPage').then((m) => ({ default: m.KitchenPage })));
const WaiterPage = lazy(() => import('./features/restaurant/WaiterPage').then((m) => ({ default: m.WaiterPage })));
const BillingPage = lazy(() => import('./features/restaurant/BillingPage').then((m) => ({ default: m.BillingPage })));
const InventoryPage = lazy(() => import('./features/restaurant/InventoryPage').then((m) => ({ default: m.InventoryPage })));
const OffersPage = lazy(() => import('./features/restaurant/OffersPage').then((m) => ({ default: m.OffersPage })));
const ReportsPage = lazy(() => import('./features/restaurant/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const SubscriptionPage = lazy(() => import('./features/restaurant/SubscriptionPage').then((m) => ({ default: m.SubscriptionPage })));
const CheckoutPage = lazy(() => import('./features/restaurant/CheckoutPage').then((m) => ({ default: m.CheckoutPage })));
const SubscriptionStatusPage = lazy(() => import('./features/restaurant/SubscriptionStatusPage').then((m) => ({ default: m.SubscriptionStatusPage })));
const SettingsPage = lazy(() => import('./features/restaurant/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const SupportPage = lazy(() => import('./features/restaurant/SupportPage').then((m) => ({ default: m.SupportPage })));

const SuperAdminDashboard = lazy(() => import('./features/super-admin/SuperAdminDashboard').then((m) => ({ default: m.SuperAdminDashboard })));
const SuperAdminAnalytics = lazy(() => import('./features/super-admin/SuperAdminAnalytics').then((m) => ({ default: m.SuperAdminAnalytics })));
const SuperAdminRestaurants = lazy(() => import('./features/super-admin/SuperAdminRestaurants').then((m) => ({ default: m.SuperAdminRestaurants })));
const SuperAdminLeadsCrm = lazy(() => import('./features/super-admin/SuperAdminLeadsCrm').then((m) => ({ default: m.SuperAdminLeadsCrm })));
const SuperAdminSubscriptions = lazy(() => import('./features/super-admin/SuperAdminSubscriptions').then((m) => ({ default: m.SuperAdminSubscriptions })));
const SuperAdminSupport = lazy(() => import('./features/super-admin/SuperAdminSupport').then((m) => ({ default: m.SuperAdminSupport })));
const SuperAdminAnnouncements = lazy(() => import('./features/super-admin/SuperAdminOperations').then((m) => ({ default: m.SuperAdminAnnouncements })));
const SuperAdminHealth = lazy(() => import('./features/super-admin/SuperAdminOperations').then((m) => ({ default: m.SuperAdminHealth })));
const SuperAdminAuditLogs = lazy(() => import('./features/super-admin/SuperAdminOperations').then((m) => ({ default: m.SuperAdminAuditLogs })));
const SuperAdminAdmins = lazy(() => import('./features/super-admin/SuperAdminOperations').then((m) => ({ default: m.SuperAdminAdmins })));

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
  const { checkAuth, clearSession } = useAuthStore();
  const { initTheme } = useThemeStore();

  useEffect(() => {
    initTheme();
    checkAuth();
    const onUnauthorized = () => {
      clearSession();
      queryClient.clear();
    };
    window.addEventListener('tableflow:unauthorized', onUnauthorized);
    return () => window.removeEventListener('tableflow:unauthorized', onUnauthorized);
  }, [checkAuth, clearSession, initTheme]);

  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
        <ToastContainer />
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            {/* Public Marketing */}
            <Route path="/" element={<HomePage />} />
            <Route path="/features" element={<FeaturesPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/pos" element={<PosPage />} />
            <Route path="/qr-ordering" element={<QrOrderingPage />} />
            <Route path="/kitchen-management" element={<KitchenManagementPage />} />
            <Route path="/billing" element={<BillingFeaturePage />} />
            <Route path="/inventory" element={<InventoryFeaturePage />} />
            <Route path="/reports" element={<ReportsFeaturePage />} />
            <Route path="/multi-outlet" element={<MultiOutletPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/live-demo" element={<LiveDemoPage />} />
            <Route path="/book-demo" element={<BookDemoPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/support" element={<PublicSupportPage />} />
            <Route path="/legal" element={<LegalPolicyPage policyType="index" />} />
            <Route path="/privacy-policy" element={<LegalPolicyPage policyType="privacy" />} />
            <Route path="/privacy" element={<LegalPolicyPage policyType="privacy" />} />
            <Route path="/terms" element={<LegalPolicyPage policyType="terms" />} />
            <Route path="/refund-policy" element={<LegalPolicyPage policyType="refund-policy" />} />
            <Route path="/subscription-policy" element={<LegalPolicyPage policyType="subscription-policy" />} />
            <Route path="/cookie-policy" element={<LegalPolicyPage policyType="cookie-policy" />} />
            <Route path="/acceptable-use" element={<LegalPolicyPage policyType="acceptable-use" />} />
            <Route path="/customer-ordering-terms" element={<LegalPolicyPage policyType="customer-ordering-terms" />} />
            <Route path="/data-processing-agreement" element={<LegalPolicyPage policyType="data-processing-agreement" />} />
            <Route path="/data-retention" element={<LegalPolicyPage policyType="data-retention" />} />
            <Route path="/support-policy" element={<LegalPolicyPage policyType="support-policy" />} />
            <Route path="/security" element={<LegalPolicyPage policyType="security" />} />
            <Route path="/grievance" element={<LegalPolicyPage policyType="grievance" />} />

            {/* Auth & Onboarding */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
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
              <Route path="inventory" element={<InventoryPage />} />
              <Route path="offers" element={<OffersPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="subscription" element={<SubscriptionPage />} />
              <Route path="subscription/status" element={<SubscriptionStatusPage />} />
              <Route path="subscription/checkout" element={<CheckoutPage />} />
              <Route path="checkout" element={<CheckoutPage />} />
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
              <Route path="analytics" element={<SuperAdminAnalytics />} />
              <Route path="restaurants" element={<SuperAdminRestaurants />} />
              <Route path="leads" element={<SuperAdminLeadsCrm />} />
              <Route path="subscriptions" element={<SuperAdminSubscriptions />} />
              <Route path="support" element={<SuperAdminSupport />} />
              <Route path="announcements" element={<SuperAdminAnnouncements />} />
              <Route path="health" element={<SuperAdminHealth />} />
              <Route path="audit-logs" element={<SuperAdminAuditLogs />} />
              <Route path="admins" element={<SuperAdminAdmins />} />
              <Route path="settings" element={<SuperAdminSubscriptions />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
            {/* 404 Not Found */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </QueryClientProvider>
    </MotionConfig>
  );
};

export default App;

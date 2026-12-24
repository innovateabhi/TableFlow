import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, X } from 'lucide-react';
import api from '../../services/api';
import { trackConversionEvent } from '../../utils/analytics';
import { useDemoStore } from '../../stores/demoStore';
import { DemoMenuOrdering } from '../demo/DemoMenuOrdering';
import { DemoLayout, DemoModule } from '../../layouts/DemoLayout';
import { toast } from '../../components/common/Toast';

const DemoKitchenWorkflow = lazy(() =>
  import('../demo/DemoKitchenWorkflow').then((m) => ({ default: m.DemoKitchenWorkflow }))
);
const DemoPosBilling = lazy(() =>
  import('../demo/DemoPosBilling').then((m) => ({ default: m.DemoPosBilling }))
);
const DemoRestaurantDashboard = lazy(() =>
  import('../demo/DemoRestaurantDashboard').then((m) => ({ default: m.DemoRestaurantDashboard }))
);

export const LiveDemoPage: React.FC = () => {
  const [module, setModule] = useState<DemoModule>('menu');
  const [dismissedSuccessBanner, setDismissedSuccessBanner] = useState(false);
  const { orders, workflowCompleted, resetDemo } = useDemoStore();

  useEffect(() => {
    trackConversionEvent('live_demo_clicked', { location: 'live_demo_page' });
    api.post('/public/acquisition-event', { event_type: 'live_demo_visit' }).catch(() => {});
  }, []);

  const pendingKitchenCount = orders.filter(
    (o) => o.status === 'new' || o.status === 'preparing'
  ).length;

  const handleReset = () => {
    resetDemo();
    setDismissedSuccessBanner(false);
    toast.info('Demonstration data reset to initial state.');
  };

  return (
    <DemoLayout
      activeModule={module}
      onSelectModule={setModule}
      pendingKitchenCount={pendingKitchenCount}
      onResetDemo={handleReset}
    >
      {/* Subtle Workflow Completion Banner (shown only after simulated bill settlement) */}
      {workflowCompleted && !dismissedSuccessBanner && (
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-4">
          <div className="bg-[#38291F] dark:bg-[#2C241E] text-[#FFF5E8] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-[#C77928]">
            <div className="flex items-start gap-3">
              <CheckCircle2 size={18} className="text-[#E8AD68] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-xs sm:text-sm font-bold">
                  You&apos;ve just completed a restaurant order with TableFlow.
                </h3>
                <p className="text-[11px] sm:text-xs text-[#BEB0A1] mt-0.5">
                  Ready to use it in your own restaurant? Start a 14-day free trial or view plans.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                to="/register"
                className="px-3.5 py-1.5 rounded-lg bg-[#C77928] hover:bg-[#AE6420] text-white text-xs font-semibold"
              >
                Start 14-Day Free Trial
              </Link>
              <Link
                to="/pricing"
                className="px-3.5 py-1.5 rounded-lg border border-white/25 text-[#FFF5E8] hover:bg-white/10 text-xs font-semibold"
              >
                View Pricing
              </Link>
              <button
                type="button"
                onClick={() => setDismissedSuccessBanner(true)}
                className="p-1 text-[#BEB0A1] hover:text-white"
                aria-label="Continue Exploring"
              >
                <X size={15} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full-Application Module Workspace */}
      {module === 'menu' ? (
        <DemoMenuOrdering />
      ) : (
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-5">
          <Suspense
            fallback={
              <div className="py-16 text-center text-xs text-subtext">
                Loading demonstration module...
              </div>
            }
          >
            {module === 'kitchen' && <DemoKitchenWorkflow />}
            {module === 'pos' && <DemoPosBilling />}
            {module === 'dashboard' && <DemoRestaurantDashboard onNavigateModule={setModule} />}
          </Suspense>
        </div>
      )}
    </DemoLayout>
  );
};

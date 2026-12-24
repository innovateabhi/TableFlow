import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle2, Clock, ChefHat, Sparkles, AlertCircle, ArrowLeft, RefreshCw } from 'lucide-react';
import api from '../../services/api';
import { Order } from '../../types';
import { formatCurrency, formatDateTime } from '../../utils/format';
import { updateBrowserBranding } from '../../utils/branding';

export const CustomerOrderTrackingPage: React.FC = () => {
  const { orderReference } = useParams<{ orderReference: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStatus = async () => {
    if (!orderReference) return;
    try {
      const res = await api.get(`/public/orders/${orderReference}`);
      setOrder(res.data.order);
      if (res.data.order) {
        updateBrowserBranding({
          restaurantName: res.data.order.restaurant?.name,
          pageTitle: `Order #${res.data.order.order_number} Status`,
          logoUrl: res.data.order.restaurant?.logo_url,
        });
      }
    } catch {
      setError('Order details could not be found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    // Centralized 10s poll for order status updates
    const interval = setInterval(fetchStatus, 10000);
    return () => clearInterval(interval);
  }, [orderReference]);

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col items-center justify-center p-4">
        <div className="w-10 h-10 rounded-full border-3 border-terracotta border-t-transparent animate-spin mb-3" />
        <p className="text-xs font-semibold text-heading">Checking live order status...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col items-center justify-center p-6 text-center">
        <AlertCircle size={36} className="text-status-error mb-2" />
        <h2 className="text-base font-bold text-heading">Order Not Found</h2>
        <p className="text-xs text-subtext mb-4">{error}</p>
        <Link to="/" className="text-xs text-terracotta font-bold underline">
          Return to Home
        </Link>
      </div>
    );
  }

  const steps = [
    { key: 'placed', label: 'Order Placed', desc: 'Received by restaurant' },
    { key: 'accepted', label: 'Accepted', desc: 'Sent to kitchen display' },
    { key: 'preparing', label: 'Cooking in Kitchen', desc: 'Chef is preparing your food' },
    { key: 'ready', label: 'Ready to Serve', desc: 'Food is plated and hot' },
    { key: 'served', label: 'Served to Table', desc: 'Enjoy your meal!' },
  ];

  const statusIndexMap: Record<string, number> = {
    placed: 0,
    accepted: 1,
    preparing: 2,
    ready: 3,
    served: 4,
    cancelled: -1,
  };

  const currentStep = statusIndexMap[order.fulfillment_status] ?? 0;

  return (
    <div className="min-h-screen bg-canvas py-6 px-4">
      <div className="max-w-md mx-auto space-y-4">
        {/* Navigation back */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => window.history.back()}
            className="flex items-center gap-1.5 text-xs font-semibold text-subtext hover:text-heading transition-colors"
          >
            <ArrowLeft size={16} />
            <span>Back to Menu</span>
          </button>
          <button
            onClick={fetchStatus}
            className="flex items-center gap-1 text-[11px] font-semibold text-forest hover:text-forest-light bg-surface px-2.5 py-1 rounded-lg border border-border"
          >
            <RefreshCw size={12} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Status Card */}
        <div className="bg-surface rounded-2xl border border-border p-5 shadow-card text-center">
          <div className="w-14 h-14 rounded-2xl bg-forest text-white mx-auto flex items-center justify-center mb-3 shadow-sm">
            {order.fulfillment_status === 'preparing' ? (
              <ChefHat size={28} className="animate-pulse text-amber-300" />
            ) : order.fulfillment_status === 'served' ? (
              <CheckCircle2 size={28} className="text-emerald-400" />
            ) : (
              <Clock size={28} className="text-gray-200" />
            )}
          </div>

          <span className="text-[10px] font-bold uppercase tracking-wider text-terracotta bg-terracotta-light px-2.5 py-0.5 rounded-full inline-block mb-1">
            Order #{order.order_number}
          </span>
          <h1 className="text-lg font-bold text-heading capitalize">
            {order.fulfillment_status === 'preparing'
              ? 'Food Cooking in Kitchen'
              : order.fulfillment_status === 'ready'
              ? 'Ready & Heading to Table!'
              : order.fulfillment_status === 'served'
              ? 'Served! Bon Appétit'
              : 'Order Placed Successfully'}
          </h1>
          <p className="text-xs text-subtext mt-1">
            Placed at {formatDateTime(order.created_at)}
          </p>

          {/* Stepper */}
          <div className="mt-6 text-left space-y-4 px-2">
            {steps.map((st, idx) => {
              const isDone = currentStep >= idx;
              const isCurrent = currentStep === idx;
              return (
                <div key={st.key} className="flex gap-3 relative">
                  {idx < steps.length - 1 && (
                    <div
                      className={`absolute left-3 top-6 w-0.5 h-8 -ml-[1px] ${
                        isDone ? 'bg-forest' : 'bg-gray-200'
                      }`}
                    />
                  )}
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 z-10 transition-colors ${
                      isDone
                        ? 'bg-forest text-white'
                        : 'bg-gray-100 text-subtext border border-border'
                    }`}
                  >
                    {isDone ? '✓' : idx + 1}
                  </div>
                  <div>
                    <h4
                      className={`text-xs font-bold leading-tight ${
                        isCurrent ? 'text-forest' : isDone ? 'text-heading' : 'text-subtext'
                      }`}
                    >
                      {st.label}
                    </h4>
                    <p className="text-[11px] text-subtext">{st.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Order Details Accordion */}
        <div className="bg-surface rounded-2xl border border-border p-4 shadow-card">
          <h3 className="text-xs font-bold text-heading uppercase tracking-wider mb-3">
            Ordered Items
          </h3>
          <div className="space-y-2.5">
            {order.items?.map((item) => (
              <div key={item.id} className="flex justify-between items-start text-xs">
                <div>
                  <span className="font-semibold text-heading">
                    {item.quantity}x {item.item_name}
                  </span>
                  {item.variant_name && (
                    <span className="text-[10px] text-subtext block">
                      {item.variant_name}
                    </span>
                  )}
                </div>
                <span className="font-semibold text-heading">
                  {formatCurrency(item.subtotal)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 mt-3 border-t border-border space-y-1.5 text-xs">
            <div className="flex justify-between text-subtext">
              <span>Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-subtext">
              <span>Taxes</span>
              <span>{formatCurrency(order.tax_amount)}</span>
            </div>
            <div className="flex justify-between font-bold text-heading text-sm pt-1 border-t border-border">
              <span>Total Payable</span>
              <span className="text-terracotta">{formatCurrency(order.total_amount)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

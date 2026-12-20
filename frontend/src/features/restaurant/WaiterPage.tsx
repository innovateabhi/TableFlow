import React, { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Droplets,
  Receipt,
  HelpCircle,
  CheckCircle,
  Clock,
  UtensilsCrossed,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import api from '../../services/api';
import { WaiterRequest, Order } from '../../types';
import { Card } from '../../components/common/Card';
import { formatTimeAgo } from '../../utils/format';
import { useAuthStore } from '../../stores/authStore';
import { playNotificationChime, unlockAudio } from '../../utils/sound';
import { toast } from '../../components/common/Toast';

export const WaiterPage: React.FC = () => {
  const { activeRestaurant } = useAuthStore();
  const queryClient = useQueryClient();
  const [soundEnabled, setSoundEnabled] = useState(true);
  const seenReqIdsRef = useRef<Set<number> | null>(null);

  const { data, isFetching, refetch } = useQuery({
    queryKey: ['waiter-dashboard', activeRestaurant?.id],
    queryFn: async () => {
      const res = await api.get('/waiter/dashboard');
      return res.data;
    },
    refetchInterval: 8000,
    refetchIntervalInBackground: false,
  });

  const requests: WaiterRequest[] = data?.requests || [];
  const readyOrders: Order[] = data?.ready_orders || [];

  useEffect(() => {
    if (!data?.requests) return;
    const pendingIds = requests.filter((r) => r.status === 'pending').map((r) => r.id);
    if (seenReqIdsRef.current === null) {
      seenReqIdsRef.current = new Set(pendingIds);
      return;
    }
    let hasNew = false;
    for (const id of pendingIds) {
      if (!seenReqIdsRef.current.has(id)) {
        hasNew = true;
        seenReqIdsRef.current.add(id);
      }
    }
    if (hasNew && soundEnabled) {
      playNotificationChime();
    }
  }, [data, requests, soundEnabled]);

  const handleAcknowledge = async (id: number) => {
    unlockAudio();
    try {
      await api.patch(`/waiter/requests/${id}/acknowledge`);
      queryClient.invalidateQueries({ queryKey: ['waiter-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['pulse'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const handleResolve = async (id: number) => {
    unlockAudio();
    try {
      await api.patch(`/waiter/requests/${id}/resolve`);
      toast.success('Request resolved.');
      queryClient.invalidateQueries({ queryKey: ['waiter-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['pulse'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const handleServeOrder = async (orderId: number) => {
    unlockAudio();
    try {
      await api.patch(`/waiter/orders/${orderId}/serve`);
      toast.success('Order marked as served.');
      queryClient.invalidateQueries({ queryKey: ['waiter-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const getRequestIcon = (type: string) => {
    switch (type) {
      case 'request_water':
        return <Droplets size={18} className="text-blue-500" />;
      case 'request_bill':
        return <Receipt size={18} className="text-emerald-500" />;
      case 'call_waiter':
        return <Bell size={18} className="text-amber-500" />;
      default:
        return <HelpCircle size={18} className="text-subtext" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-heading">Waiter Service Station</h1>
          <p className="text-xs text-subtext mt-0.5">
            Table assistance requests and ready-to-serve orders
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              unlockAudio();
              setSoundEnabled(!soundEnabled);
            }}
            className="inline-flex items-center gap-1.5 px-3 h-9 bg-surface border border-border text-heading rounded-lg text-xs font-semibold hover:bg-surface-secondary"
          >
            {soundEnabled ? <Volume2 size={14} className="text-status-success" /> : <VolumeX size={14} />}
            <span>Alerts {soundEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              unlockAudio();
              refetch();
            }}
            className="inline-flex items-center gap-1.5 px-3 h-9 bg-surface border border-border text-heading rounded-lg text-xs font-semibold hover:bg-surface-secondary"
          >
            <RefreshCw size={13} className={isFetching ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Pending Customer Requests */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-heading flex items-center gap-2">
              <Bell size={16} className="text-terracotta" />
              <span>Table Assistance Calls</span>
            </h2>
            <span className="text-xs font-bold bg-terracotta-light text-terracotta-dark px-2.5 py-0.5 rounded-full tabular-nums">
              {requests.length} Active
            </span>
          </div>

          {requests.length === 0 ? (
            <Card className="py-12 text-center text-xs text-subtext">
              <CheckCircle size={30} className="mx-auto text-status-success/40 mb-2" />
              <p className="font-semibold text-heading">All tables serviced</p>
              <p className="mt-0.5">Customer requests via QR code appear here automatically.</p>
            </Card>
          ) : (
            requests.map((req) => (
              <Card key={req.id} className="p-4 border-l-4 border-l-terracotta flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-canvas border border-border flex items-center justify-center shrink-0">
                    {getRequestIcon(req.request_type)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-heading">
                        Table {req.table?.table_number}
                      </span>
                      <span className="text-[11px] text-subtext">
                        ({req.table?.area?.name || 'Hall'})
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-forest dark:text-sage capitalize block mt-0.5">
                      {req.request_type.replace('_', ' ')}
                    </span>
                    {req.notes && <p className="text-xs text-subtext mt-1 italic">"{req.notes}"</p>}
                    <span className="text-[11px] text-subtext mt-1 block">{formatTimeAgo(req.created_at)}</span>
                  </div>
                </div>

                <div className="flex sm:flex-col gap-2 shrink-0">
                  {req.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => handleAcknowledge(req.id)}
                      className="flex-1 h-10 px-3.5 bg-forest hover:bg-forest-hover text-white rounded-lg text-xs font-semibold"
                    >
                      Acknowledge
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleResolve(req.id)}
                    className="flex-1 h-10 px-3.5 bg-terracotta hover:bg-terracotta-hover text-white rounded-lg text-xs font-semibold"
                  >
                    Mark Resolved
                  </button>
                </div>
              </Card>
            ))
          )}
        </div>

        {/* Orders Ready for Pickup */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-heading flex items-center gap-2">
              <UtensilsCrossed size={16} className="text-status-success" />
              <span>Ready to Serve</span>
            </h2>
            <span className="text-xs font-bold bg-emerald-500/15 text-status-success px-2.5 py-0.5 rounded-full tabular-nums">
              {readyOrders.length} Ready
            </span>
          </div>

          {readyOrders.length === 0 ? (
            <Card className="py-12 text-center text-xs text-subtext">
              <Clock size={30} className="mx-auto opacity-30 mb-2" />
              <p className="font-semibold text-heading">No food pending pickup</p>
              <p className="mt-0.5">Orders marked Ready in Kitchen appear here.</p>
            </Card>
          ) : (
            readyOrders.map((ord) => (
              <Card key={ord.id} className="p-4 border-l-4 border-l-emerald-600 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-heading">
                      Table {ord.table?.table_number}
                    </span>
                    <span className="text-xs font-medium text-subtext">#{ord.order_number}</span>
                  </div>
                  <div className="mt-2 space-y-1">
                    {ord.items?.map((it) => (
                      <div key={it.id} className="text-xs font-medium text-heading">
                        <span className="font-bold text-forest dark:text-sage">{it.quantity}x</span> {it.item_name}
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleServeOrder(ord.id)}
                  className="h-10 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shrink-0"
                >
                  Mark Served
                </button>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

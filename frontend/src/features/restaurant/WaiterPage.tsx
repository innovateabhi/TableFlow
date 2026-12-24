import React, { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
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
  History,
  UserCheck,
} from 'lucide-react';
import api from '../../services/api';
import { WaiterRequest, Order } from '../../types';
import { Card } from '../../components/common/Card';
import { formatTimeAgo } from '../../utils/format';
import { useAuthStore } from '../../stores/authStore';
import { playNotificationChime, playUrgentAlertChime, unlockAudio } from '../../utils/sound';
import { toast } from '../../components/common/Toast';
import { listItemVariants } from '../../utils/motion';

const formatTypeLabel = (type: string): string => {
  switch (type) {
    case 'call_waiter':
      return 'Call Waiter';
    case 'request_water':
      return 'Request Water';
    case 'request_bill':
      return 'Request Bill';
    case 'urgent_assistance':
      return 'Urgent Assistance';
    default:
      return type.replace('_', ' ');
  }
};

export const WaiterPage: React.FC = () => {
  const { activeRestaurant } = useAuthStore();
  const queryClient = useQueryClient();
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [requestsTab, setRequestsTab] = useState<'active' | 'history'>('active');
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
  const completedRequests: WaiterRequest[] = data?.completed_requests || [];
  const readyOrders: Order[] = data?.ready_orders || [];

  useEffect(() => {
    if (!data?.requests) return;
    const pendingReqs = requests.filter((r) => r.status === 'pending');
    if (seenReqIdsRef.current === null) {
      seenReqIdsRef.current = new Set(pendingReqs.map((r) => r.id));
      return;
    }
    let hasNew = false;
    let hasUrgent = false;
    for (const req of pendingReqs) {
      if (!seenReqIdsRef.current.has(req.id)) {
        hasNew = true;
        if (req.priority === 'critical' || req.request_type === 'urgent_assistance') {
          hasUrgent = true;
        }
        seenReqIdsRef.current.add(req.id);
      }
    }
    if (hasNew && soundEnabled) {
      if (hasUrgent) {
        playUrgentAlertChime();
      } else {
        playNotificationChime();
      }
    }
  }, [data, requests, soundEnabled]);

  const handleAcknowledge = async (id: number) => {
    unlockAudio();
    try {
      await api.patch(`/waiter/requests/${id}/acknowledge`);
      toast.success('Request acknowledged.');
      queryClient.invalidateQueries({ queryKey: ['waiter-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['pulse'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not acknowledge request.');
      queryClient.invalidateQueries({ queryKey: ['waiter-dashboard'] });
    }
  };

  const handleResolve = async (id: number) => {
    unlockAudio();
    try {
      await api.patch(`/waiter/requests/${id}/resolve`);
      toast.success('Request marked as completed.');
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
        return <Droplets size={18} className="text-sky-500" />;
      case 'request_bill':
        return <Receipt size={18} className="text-emerald-500" />;
      case 'urgent_assistance':
        return <AlertTriangle size={18} className="text-red-500" />;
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
        {/* Assistance Requests */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-heading flex items-center gap-2">
              <Bell size={16} className="text-terracotta" />
              <span>Assistance Requests</span>
            </h2>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRequestsTab('active')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  requestsTab === 'active'
                    ? 'bg-terracotta text-white'
                    : 'bg-surface border border-border text-subtext hover:text-heading'
                }`}
              >
                Active ({requests.length})
              </button>
              <button
                type="button"
                onClick={() => setRequestsTab('history')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  requestsTab === 'history'
                    ? 'bg-forest text-white'
                    : 'bg-surface border border-border text-subtext hover:text-heading'
                }`}
              >
                <History size={12} />
                History ({completedRequests.length})
              </button>
            </div>
          </div>

          {requestsTab === 'active' ? (
            requests.length === 0 ? (
              <Card className="py-12 text-center text-xs text-subtext">
                <CheckCircle size={30} className="mx-auto text-status-success/40 mb-2" />
                <p className="font-semibold text-heading">All tables serviced</p>
                <p className="mt-0.5">Customer requests via QR code appear here automatically.</p>
              </Card>
            ) : (
              <AnimatePresence initial={false}>
                {requests.map((req) => {
                  const isUrgent = req.priority === 'critical' || req.request_type === 'urgent_assistance';
                  const staffName = req.acknowledger?.name || req.assignee?.name;
                  return (
                    <motion.div
                      key={req.id}
                      layout
                      variants={listItemVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                    >
                      <Card
                        className={`p-4 border-l-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                          isUrgent ? 'border-l-red-600 bg-red-500/[0.03]' : 'border-l-terracotta'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                              isUrgent ? 'bg-red-500/10 border-red-500/30' : 'bg-canvas border-border'
                            }`}
                          >
                            {getRequestIcon(req.request_type)}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-sm text-heading">
                                Table {req.table?.table_number}
                              </span>
                              <span className="text-[11px] text-subtext">
                                ({req.table?.area?.name || 'Hall'})
                              </span>
                              {isUrgent && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-red-600 text-white">
                                  Urgent
                                </span>
                              )}
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize ${
                                  req.status === 'acknowledged'
                                    ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                                    : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                }`}
                              >
                                {req.status}
                              </span>
                            </div>

                            <span className="text-xs font-semibold text-forest dark:text-sage block mt-0.5">
                              {formatTypeLabel(req.request_type)}
                            </span>
                            {req.notes && <p className="text-xs text-subtext mt-1 italic">"{req.notes}"</p>}

                            <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] text-subtext">
                              <span className="inline-flex items-center gap-1">
                                <Clock size={11} />
                                {formatTimeAgo(req.created_at)}
                              </span>
                              {staffName && (
                                <span className="inline-flex items-center gap-1 text-heading font-medium">
                                  <UserCheck size={11} className="text-sky-500" />
                                  {staffName}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex sm:flex-col gap-2 shrink-0">
                          {req.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => handleAcknowledge(req.id)}
                              className="flex-1 h-10 px-3.5 bg-forest hover:bg-forest-hover text-white rounded-lg text-xs font-semibold transition-all duration-150 active:scale-[0.98]"
                            >
                              Acknowledge Request
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleResolve(req.id)}
                            className="flex-1 h-10 px-3.5 bg-terracotta hover:bg-terracotta-hover text-white rounded-lg text-xs font-semibold transition-all duration-150 active:scale-[0.98]"
                          >
                            Mark Completed
                          </button>
                        </div>
                      </Card>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            )
          ) : completedRequests.length === 0 ? (
            <Card className="py-12 text-center text-xs text-subtext">
              <History size={28} className="mx-auto opacity-30 mb-2" />
              <p className="font-semibold text-heading">No completed requests yet</p>
            </Card>
          ) : (
            <div className="space-y-2.5">
              {completedRequests.map((req) => (
                <Card key={req.id} className="p-3.5 flex items-center justify-between gap-3 opacity-85">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-canvas border border-border flex items-center justify-center shrink-0">
                      {getRequestIcon(req.request_type)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-heading">Table {req.table?.table_number}</span>
                        <span className="text-subtext truncate">{formatTypeLabel(req.request_type)}</span>
                      </div>
                      <p className="text-[11px] text-subtext">
                        {req.acknowledger?.name ? `Handled by ${req.acknowledger.name} · ` : ''}
                        {formatTimeAgo(req.completed_at || req.created_at)}
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                    {req.status === 'cancelled' ? 'Cancelled' : 'Completed'}
                  </span>
                </Card>
              ))}
            </div>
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
            <AnimatePresence initial={false}>
              {readyOrders.map((ord) => (
                <motion.div
                  key={ord.id}
                  layout
                  variants={listItemVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                >
                  <Card className="p-4 border-l-4 border-l-emerald-600 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
                      className="h-10 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shrink-0 transition-all duration-150 active:scale-[0.98]"
                    >
                      Mark Served
                    </button>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>
      </div>
    </div>
  );
};

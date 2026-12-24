import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChefHat, Clock, Volume2, VolumeX, Plus, CheckCircle2, History } from 'lucide-react';
import { DemoOrder, useDemoStore } from '../../stores/demoStore';
import { playNotificationChime, unlockAudio } from '../../utils/sound';
import { listItemVariants } from '../../utils/motion';
import { toast } from '../../components/common/Toast';

export const DemoKitchenWorkflow: React.FC = () => {
  const {
    orders,
    simulateIncomingOrder,
    acceptOrder,
    toggleItemReady,
    markOrderReady,
    markOrderServed,
  } = useDemoStore();

  const [soundEnabled, setSoundEnabled] = useState(false);
  const [mobileCol, setMobileCol] = useState<'new' | 'preparing' | 'ready'>('new');
  const [showServedHistory, setShowServedHistory] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const seenOrderIdsRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const newIds = orders.filter((o) => o.status === 'new').map((o) => o.id);
    if (seenOrderIdsRef.current === null) {
      seenOrderIdsRef.current = new Set(newIds);
      return;
    }
    let hasUnseen = false;
    for (const oid of newIds) {
      if (!seenOrderIdsRef.current.has(oid)) {
        hasUnseen = true;
        seenOrderIdsRef.current.add(oid);
      }
    }
    if (hasUnseen && soundEnabled) {
      playNotificationChime();
    }
  }, [orders, soundEnabled]);

  const newOrders = orders.filter((o) => o.status === 'new');
  const preparingOrders = orders.filter((o) => o.status === 'preparing');
  const readyOrders = orders.filter((o) => o.status === 'ready');
  const servedOrders = orders.filter((o) => o.status === 'served');

  const handleToggleSound = () => {
    unlockAudio();
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (next) playNotificationChime();
  };

  const handleSimulateOrder = () => {
    unlockAudio();
    const created = simulateIncomingOrder();
    if (soundEnabled) playNotificationChime();
    toast.info(`New ticket ${created.orderNumber} arrived for ${created.tableNumber}.`);
  };

  const renderTicket = (order: DemoOrder) => {
    const elapsedMin = Math.max(1, Math.floor((nowTick - order.createdAt) / 60000));
    const isDelayed = elapsedMin >= 15 && order.status !== 'ready';
    const statusBorder =
      isDelayed
        ? 'border-rose-500 ring-1 ring-rose-500/30'
        : order.status === 'new'
        ? 'border-amber-500/60'
        : order.status === 'preparing'
        ? 'border-blue-500/60'
        : 'border-emerald-500/60';

    const statusBadge =
      isDelayed
        ? 'bg-rose-500/15 text-status-error'
        : order.status === 'new'
        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
        : order.status === 'preparing'
        ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300'
        : 'bg-emerald-500/15 text-status-success';

    return (
      <motion.div
        key={order.id}
        layout
        variants={listItemVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className={`bg-surface rounded-xl border p-4 shadow-subtle space-y-3 ${statusBorder}`}
      >
        <div className="flex items-center justify-between border-b border-border pb-2.5">
          <div>
            <span className="text-sm font-bold text-heading block">
              Table {order.tableNumber}
            </span>
            <span className="text-[11px] text-subtext">
              {order.orderNumber} • {new Date(order.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold tabular-nums ${statusBadge}`}>
            <Clock size={12} />
            <span>{elapsedMin}m</span>
          </span>
        </div>

        <div className="space-y-2">
          {order.items.map((it) => (
            <div key={it.lineId} className="flex items-start justify-between gap-2 text-xs">
              <div>
                <span className={`font-semibold ${it.itemReady ? 'line-through text-subtext' : 'text-heading'}`}>
                  {it.qty}× {it.name} {it.variant ? `(${it.variant})` : ''}
                </span>
                {it.addons && it.addons.length > 0 && (
                  <p className="text-[11px] text-terracotta">+ {it.addons.join(', ')}</p>
                )}
                {it.notes && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300 italic">
                    Note: {it.notes}
                  </p>
                )}
              </div>
              {order.status === 'preparing' && (
                <button
                  type="button"
                  onClick={() => toggleItemReady(order.id, it.lineId)}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold border transition-colors ${
                    it.itemReady
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-status-success'
                      : 'bg-canvas border-border text-heading hover:bg-surface-secondary'
                  }`}
                >
                  {it.itemReady ? 'Ready' : 'Mark Item Ready'}
                </button>
              )}
            </div>
          ))}
        </div>

        {order.status === 'new' && (
          <button
            type="button"
            onClick={() => acceptOrder(order.id)}
            className="w-full h-9 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors"
          >
            Accept Order
          </button>
        )}

        {order.status === 'preparing' && (
          <button
            type="button"
            onClick={() => markOrderReady(order.id)}
            className="w-full h-9 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
          >
            Mark Entire Order Ready
          </button>
        )}

        {order.status === 'ready' && (
          <button
            type="button"
            onClick={() => {
              markOrderServed(order.id);
              toast.success(`${order.orderNumber} marked served. Ready for POS billing.`);
            }}
            className="w-full h-9 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
          >
            Mark Served
          </button>
        )}
      </motion.div>
    );
  };

  return (
    <div className="space-y-4">
      {/* KDS Top Bar */}
      <div className="bg-[#38291F] dark:bg-[#2C241E] text-[#FFF5E8] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#C77928] flex items-center justify-center shrink-0">
            <ChefHat size={18} className="text-white" />
          </div>
          <div>
            <h2 className="text-sm font-bold">Kitchen Display System (KDS) — The Olive Bistro</h2>
            <p className="text-[11px] text-[#BEB0A1]">
              Live incoming tickets from Menu Ordering &amp; POS
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSimulateOrder}
            className="px-3.5 h-9 rounded-lg bg-[#C77928] hover:bg-[#AE6420] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus size={14} />
            <span>Simulate New Order</span>
          </button>
          <button
            type="button"
            onClick={handleToggleSound}
            className="px-3 h-9 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
            <span>{soundEnabled ? 'Sound On' : 'Enable Sound'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowServedHistory((prev) => !prev)}
            className="px-3 h-9 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <History size={14} />
            <span>Served ({servedOrders.length})</span>
          </button>
        </div>
      </div>

      {/* Mobile Tab Selector */}
      <div className="grid grid-cols-3 gap-2 md:hidden">
        {[
          { id: 'new' as const, label: `New (${newOrders.length})` },
          { id: 'preparing' as const, label: `Preparing (${preparingOrders.length})` },
          { id: 'ready' as const, label: `Ready (${readyOrders.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMobileCol(tab.id)}
            className={`py-2 rounded-lg text-xs font-semibold border ${
              mobileCol === tab.id
                ? 'bg-forest text-white border-forest'
                : 'bg-surface text-heading border-border'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 3-Column Kitchen Board */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
        <div className={`bg-surface-secondary border border-border rounded-xl p-3.5 space-y-3 ${mobileCol !== 'new' ? 'hidden md:block' : ''}`}>
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-heading uppercase tracking-wider">New Orders</span>
            <span className="text-xs font-bold bg-amber-500/20 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-full tabular-nums">
              {newOrders.length}
            </span>
          </div>
          <div className="space-y-3">
            <AnimatePresence initial={false}>{newOrders.map(renderTicket)}</AnimatePresence>
            {newOrders.length === 0 && (
              <p className="text-center py-8 text-xs text-subtext">No new orders waiting</p>
            )}
          </div>
        </div>

        <div className={`bg-surface-secondary border border-border rounded-xl p-3.5 space-y-3 ${mobileCol !== 'preparing' ? 'hidden md:block' : ''}`}>
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-heading uppercase tracking-wider">Preparing</span>
            <span className="text-xs font-bold bg-blue-500/20 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-full tabular-nums">
              {preparingOrders.length}
            </span>
          </div>
          <div className="space-y-3">
            <AnimatePresence initial={false}>{preparingOrders.map(renderTicket)}</AnimatePresence>
            {preparingOrders.length === 0 && (
              <p className="text-center py-8 text-xs text-subtext">No dishes currently cooking</p>
            )}
          </div>
        </div>

        <div className={`bg-surface-secondary border border-border rounded-xl p-3.5 space-y-3 ${mobileCol !== 'ready' ? 'hidden md:block' : ''}`}>
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-heading uppercase tracking-wider">Ready to Serve</span>
            <span className="text-xs font-bold bg-emerald-500/20 text-status-success px-2 py-0.5 rounded-full tabular-nums">
              {readyOrders.length}
            </span>
          </div>
          <div className="space-y-3">
            <AnimatePresence initial={false}>{readyOrders.map(renderTicket)}</AnimatePresence>
            {readyOrders.length === 0 && (
              <p className="text-center py-8 text-xs text-subtext">No dishes waiting on pass</p>
            )}
          </div>
        </div>
      </div>

      {/* Served Order History */}
      {showServedHistory && (
        <div className="bg-surface border border-border rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-bold text-heading uppercase tracking-wider">
            Served Order History
          </h3>
          {servedOrders.length === 0 ? (
            <p className="text-xs text-subtext">No served orders yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {servedOrders.map((o) => (
                <div key={o.id} className="p-3 rounded-lg bg-canvas border border-border space-y-1">
                  <div className="flex justify-between font-bold text-heading">
                    <span>{o.orderNumber} • {o.tableNumber}</span>
                    <span className="text-status-success inline-flex items-center gap-1">
                      <CheckCircle2 size={12} /> Served
                    </span>
                  </div>
                  <p className="text-subtext">{o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

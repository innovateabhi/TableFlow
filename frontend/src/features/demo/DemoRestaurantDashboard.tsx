import React, { useState } from 'react';
import {
  LayoutDashboard,
  ShoppingBag,
  ChefHat,
  Receipt,
  IndianRupee,
  UtensilsCrossed,
  Clock,
  TrendingUp,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { DemoOrder, calculateDemoOrderTotals, useDemoStore } from '../../stores/demoStore';
import { formatCurrency } from '../../utils/format';

interface DemoRestaurantDashboardProps {
  onNavigateModule: (mod: 'menu' | 'kitchen' | 'pos' | 'dashboard') => void;
}

export const DemoRestaurantDashboard: React.FC<DemoRestaurantDashboardProps> = ({
  onNavigateModule,
}) => {
  const { tables, orders } = useDemoStore();
  const [dateRange, setDateRange] = useState<'today' | 'yesterday' | '7days'>('today');
  const [selectedOrder, setSelectedOrder] = useState<DemoOrder | null>(null);

  const paidOrders = orders.filter((o) => o.paid);
  const liveCollectedRevenue = paidOrders.reduce(
    (sum, o) => sum + calculateDemoOrderTotals([o]).totalPayable,
    0
  );

  // Consistent historical baseline for Yesterday / 7 Days, while Today reflects live demo state strictly
  const multiplier = dateRange === 'today' ? 1 : dateRange === 'yesterday' ? 14 : 92;
  const displayedRevenue =
    dateRange === 'today'
      ? liveCollectedRevenue
      : Math.round((8400 * multiplier + liveCollectedRevenue) * 100) / 100;
  const displayedOrders =
    dateRange === 'today' ? orders.length : orders.length + multiplier * 4;

  const occupiedCount = tables.filter((t) => t.status !== 'available').length;
  const pendingKitchenCount = orders.filter(
    (o) => o.status === 'new' || o.status === 'preparing'
  ).length;
  const avgOrderValue =
    paidOrders.length > 0 ? Math.round((liveCollectedRevenue / paidOrders.length) * 100) / 100 : 0;

  // Popular items computed from live demo orders
  const itemCounts = new Map<string, { name: string; qty: number; rev: number }>();
  for (const o of orders) {
    for (const it of o.items) {
      const prev = itemCounts.get(it.name) || { name: it.name, qty: 0, rev: 0 };
      itemCounts.set(it.name, {
        name: it.name,
        qty: prev.qty + it.qty,
        rev: prev.rev + it.price * it.qty,
      });
    }
  }
  const popularItems = Array.from(itemCounts.values())
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 4);

  // Payment method breakdown from paid demo orders
  const methodTotals = { UPI: 0, Cash: 0, Card: 0 };
  for (const o of paidOrders) {
    const amt = calculateDemoOrderTotals([o]).totalPayable;
    const m = o.paymentMethod || 'UPI';
    methodTotals[m] = Math.round((methodTotals[m] + amt) * 100) / 100;
  }

  const chartData =
    dateRange === '7days'
      ? [
          { label: 'Mon', sales: 14200 },
          { label: 'Tue', sales: 12800 },
          { label: 'Wed', sales: 15900 },
          { label: 'Thu', sales: 17100 },
          { label: 'Fri', sales: 22400 },
          { label: 'Sat', sales: 26800 },
          { label: 'Today', sales: Math.max(850, liveCollectedRevenue) },
        ]
      : [
          { label: '12 PM', sales: 1450 },
          { label: '2 PM', sales: 2180 },
          { label: '4 PM', sales: 920 },
          { label: '6 PM', sales: 1840 },
          { label: '8 PM', sales: Math.max(920, liveCollectedRevenue) },
        ];

  return (
    <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-card grid grid-cols-1 lg:grid-cols-12">
      {/* Compact Portal Sidebar */}
      <aside className="lg:col-span-3 bg-[#38291F] dark:bg-[#1E1915] text-[#FFF5E8] p-4 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-white/10 border border-white/10">
            <span className="text-xs font-bold block">The Olive Bistro</span>
            <span className="text-[11px] text-[#E8AD68] block mt-0.5">
              Open • Demonstration Data
            </span>
          </div>

          <nav className="grid grid-cols-2 lg:grid-cols-1 gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => onNavigateModule('dashboard')}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-white/15 text-white font-semibold text-left"
            >
              <LayoutDashboard size={15} />
              <span>Owner Dashboard</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateModule('menu')}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#BEB0A1] hover:text-white hover:bg-white/10 text-left"
            >
              <ShoppingBag size={15} />
              <span>Customer QR Menu</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateModule('kitchen')}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#BEB0A1] hover:text-white hover:bg-white/10 text-left"
            >
              <ChefHat size={15} />
              <span>Kitchen Display ({pendingKitchenCount})</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateModule('pos')}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#BEB0A1] hover:text-white hover:bg-white/10 text-left"
            >
              <Receipt size={15} />
              <span>Cashier POS &amp; Billing</span>
            </button>
          </nav>
        </div>

        <p className="text-[11px] text-[#BEB0A1] hidden lg:block">
          Revenue updates strictly when simulated bills are settled in POS.
        </p>
      </aside>

      {/* Main Dashboard Workspace */}
      <div className="lg:col-span-9 p-5 sm:p-6 space-y-5 bg-canvas">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-heading">Restaurant Overview</h2>
            <p className="text-xs text-subtext">
              Simulated live metrics for The Olive Bistro
            </p>
          </div>

          <div className="inline-flex p-1 rounded-lg bg-surface border border-border text-xs">
            {(
              [
                { id: 'today', label: 'Today' },
                { id: 'yesterday', label: 'Yesterday' },
                { id: '7days', label: 'Last 7 Days' },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setDateRange(r.id)}
                className={`px-3 py-1 rounded-md font-semibold transition-colors ${
                  dateRange === r.id ? 'bg-forest text-white' : 'text-subtext hover:text-heading'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
          <div className="bg-surface border border-border rounded-xl p-3.5">
            <span className="text-subtext flex items-center justify-between">
              <span>Collected Revenue</span>
              <IndianRupee size={13} className="text-status-success" />
            </span>
            <strong className="text-lg font-bold text-heading tabular-nums block mt-1.5">
              {formatCurrency(displayedRevenue)}
            </strong>
          </div>
          <div className="bg-surface border border-border rounded-xl p-3.5">
            <span className="text-subtext flex items-center justify-between">
              <span>Total Orders</span>
              <ShoppingBag size={13} className="text-terracotta" />
            </span>
            <strong className="text-lg font-bold text-heading tabular-nums block mt-1.5">
              {displayedOrders}
            </strong>
          </div>
          <button
            type="button"
            onClick={() => onNavigateModule('pos')}
            className="bg-surface border border-border hover:border-forest rounded-xl p-3.5 text-left transition-colors"
          >
            <span className="text-subtext flex items-center justify-between">
              <span>Occupied Tables</span>
              <UtensilsCrossed size={13} className="text-terracotta" />
            </span>
            <strong className="text-lg font-bold text-heading tabular-nums block mt-1.5">
              {occupiedCount} / {tables.length}
            </strong>
          </button>
          <button
            type="button"
            onClick={() => onNavigateModule('kitchen')}
            className="bg-surface border border-border hover:border-forest rounded-xl p-3.5 text-left transition-colors"
          >
            <span className="text-subtext flex items-center justify-between">
              <span>Pending Kitchen</span>
              <Clock size={13} className="text-amber-600" />
            </span>
            <strong className="text-lg font-bold text-terracotta tabular-nums block mt-1.5">
              {pendingKitchenCount}
            </strong>
          </button>
          <div className="bg-surface border border-border rounded-xl p-3.5 col-span-2 sm:col-span-1">
            <span className="text-subtext flex items-center justify-between">
              <span>Avg Order Value</span>
              <TrendingUp size={13} className="text-status-success" />
            </span>
            <strong className="text-lg font-bold text-heading tabular-nums block mt-1.5">
              {formatCurrency(avgOrderValue)}
            </strong>
          </div>
        </div>

        {/* Chart + Payment Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 bg-surface border border-border rounded-xl p-4">
            <h3 className="text-xs font-bold text-heading mb-3">Sales Performance (INR)</h3>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    stroke="#C77928"
                    fill="#C77928"
                    fillOpacity={0.18}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-4 bg-surface border border-border rounded-xl p-4 space-y-3 text-xs">
            <h3 className="text-xs font-bold text-heading">Payment Breakdown</h3>
            <div className="space-y-2">
              {(['UPI', 'Cash', 'Card'] as const).map((m) => (
                <div key={m} className="flex justify-between p-2 rounded-lg bg-canvas border border-border">
                  <span className="font-semibold text-heading">{m}</span>
                  <span className="tabular-nums font-bold text-heading">{formatCurrency(methodTotals[m])}</span>
                </div>
              ))}
            </div>
            <h3 className="text-xs font-bold text-heading pt-2 border-t border-border">Popular Dishes</h3>
            <div className="space-y-1.5">
              {popularItems.map((it) => (
                <div key={it.name} className="flex justify-between">
                  <span className="text-heading truncate">{it.name}</span>
                  <span className="text-subtext tabular-nums shrink-0">{it.qty} sold</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Orders & Table Occupancy */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-surface border border-border rounded-xl p-4 space-y-2.5 text-xs">
            <h3 className="text-xs font-bold text-heading">Recent Demo Orders (Click to inspect)</h3>
            <div className="divide-y divide-border">
              {orders.slice(0, 5).map((o) => {
                const tot = calculateDemoOrderTotals([o]).totalPayable;
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setSelectedOrder(o)}
                    className="w-full py-2 flex items-center justify-between text-left hover:bg-canvas px-2 rounded-lg transition-colors"
                  >
                    <div>
                      <span className="font-bold text-heading">{o.orderNumber}</span>
                      <span className="text-subtext ml-2">Table {o.tableNumber}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="capitalize text-[11px] font-semibold text-terracotta">
                        {o.paid ? 'Paid' : o.status}
                      </span>
                      <span className="font-bold text-heading tabular-nums">{formatCurrency(tot)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 bg-surface border border-border rounded-xl p-4 space-y-2.5 text-xs">
            <h3 className="text-xs font-bold text-heading">
              {selectedOrder ? `Order ${selectedOrder.orderNumber} Details` : 'Table Occupancy'}
            </h3>
            {selectedOrder ? (
              <div className="space-y-2">
                <div className="text-subtext">
                  Table {selectedOrder.tableNumber} • Status:{' '}
                  <strong className="text-heading capitalize">
                    {selectedOrder.paid ? `Paid (${selectedOrder.paymentMethod})` : selectedOrder.status}
                  </strong>
                </div>
                <ul className="space-y-1 text-heading">
                  {selectedOrder.items.map((it) => (
                    <li key={it.lineId} className="flex justify-between">
                      <span>{it.qty}× {it.name}</span>
                      <span className="tabular-nums">{formatCurrency(it.price * it.qty)}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="text-terracotta font-semibold hover:underline pt-1"
                >
                  ← Back to Table Occupancy
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {tables.map((t) => (
                  <div key={t.id} className="p-2 rounded-lg bg-canvas border border-border text-center">
                    <span className="font-bold text-heading block">{t.number}</span>
                    <span className="text-[10px] text-subtext capitalize">{t.status.replace(/_/g, ' ')}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

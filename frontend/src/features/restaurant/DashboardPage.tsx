import React, { useEffect, useState } from 'react';
import {
  ShoppingBag,
  IndianRupee,
  UtensilsCrossed,
  ChefHat,
  BellRing,
  Sparkles,
  ArrowUpRight,
  TrendingUp,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import api from '../../services/api';
import { Card } from '../../components/common/Card';
import { formatCurrency, formatDateTime, getOrderStatusBadge } from '../../utils/format';
import { Link } from 'react-router-dom';

export const DashboardPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = async () => {
    try {
      const res = await api.get('/dashboard');
      setData(res.data);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
    const interval = setInterval(fetchDashboard, 15000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="py-20 text-center">
        <div className="w-10 h-10 border-3 border-forest border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs text-subtext font-semibold">Loading restaurant metrics...</p>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const subscription = data?.subscription || {};
  const recentOrders = data?.recent_orders || [];
  const popularItems = data?.popular_items || [];
  const hourlySales = (data?.hourly_sales || []).map((h: any) => ({
    time: `${h.hour}:00`,
    sales: Number(h.sales_amount),
    orders: Number(h.order_count),
  }));

  return (
    <div className="space-y-6">
      {/* Trial Countdown Alert Banner if active */}
      {subscription.status === 'trial' && (
        <div className="bg-forest text-white rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm border border-forest-light">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-terracotta flex items-center justify-center shrink-0">
              <Sparkles size={20} className="text-white" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white">
                30-Day Free Trial Active ({subscription.trial_days_remaining} Days Remaining)
              </h3>
              <p className="text-xs text-gray-300 mt-0.5">
                Enjoy full table ordering, kitchen KDS, and digital menus. Annual renewal is just ₹3,999 + 18% GST.
              </p>
            </div>
          </div>
          <Link
            to="/app/subscription"
            className="px-4 py-2 bg-terracotta hover:bg-terracotta-hover text-white rounded-xl text-xs font-bold transition-all shadow-xs shrink-0"
          >
            Upgrade Plan
          </Link>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Today's Orders */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-subtext uppercase tracking-wider">
              Today's Orders
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <ShoppingBag size={16} />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-heading">
              {kpis.today_orders_count || 0}
            </span>
            <span className="text-[11px] text-subtext block mt-0.5">
              Live orders received
            </span>
          </div>
        </Card>

        {/* Today's Order Value */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-subtext uppercase tracking-wider">
              Order Value (Today)
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <IndianRupee size={16} />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-heading">
              {formatCurrency(kpis.today_order_value || 0)}
            </span>
            <span className="text-[11px] text-subtext block mt-0.5">
              Collected: {formatCurrency(kpis.collected_revenue || 0)}
            </span>
          </div>
        </Card>

        {/* Active Tables */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-subtext uppercase tracking-wider">
              Occupied Tables
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <UtensilsCrossed size={16} />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-heading">
              {kpis.active_tables || 0} <span className="text-sm font-normal text-subtext">/ {kpis.total_tables || 0}</span>
            </span>
            <span className="text-[11px] text-subtext block mt-0.5">
              {kpis.awaiting_service_tables || 0} awaiting service
            </span>
          </div>
        </Card>

        {/* Kitchen Workload */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-subtext uppercase tracking-wider">
              Kitchen Tickets
            </span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <ChefHat size={16} />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-heading">
              {kpis.active_kitchen_tickets || 0}
            </span>
            <span className="text-[11px] text-subtext block mt-0.5">
              {kpis.pending_waiter_calls || 0} waiter calls pending
            </span>
          </div>
        </Card>
      </div>

      {/* Main Charts & Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales Trend Recharts */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-heading">Today's Sales Progression</h3>
              <p className="text-xs text-subtext">Hourly order values in Indian Rupees</p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-forest font-semibold bg-forest/5 px-2.5 py-1 rounded-lg">
              <TrendingUp size={14} />
              <span>Live Today</span>
            </div>
          </div>

          <div className="h-64 w-full">
            {hourlySales.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={hourlySales}>
                  <defs>
                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#B96339" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#B96339" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="time" stroke="#888888" fontSize={11} tickLine={false} />
                  <YAxis stroke="#888888" fontSize={11} tickLine={false} />
                  <Tooltip
                    formatter={(val: any) => [formatCurrency(val), 'Sales']}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #E5E7E4', fontSize: '12px' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    stroke="#B96339"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorSales)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-subtext text-xs">
                <ShoppingBag size={32} className="opacity-30 mb-2" />
                <p>No orders placed yet today</p>
              </div>
            )}
          </div>
        </Card>

        {/* Popular Dishes */}
        <Card>
          <h3 className="text-sm font-bold text-heading mb-1">Popular Dishes Today</h3>
          <p className="text-xs text-subtext mb-4">Top trending items ordered via QR</p>

          <div className="space-y-3">
            {popularItems.length > 0 ? (
              popularItems.map((item: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between pb-2 border-b border-border last:border-0 last:pb-0">
                  <div className="flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-forest/10 text-forest text-[10px] font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <div>
                      <h4 className="text-xs font-semibold text-heading truncate max-w-[140px]">
                        {item.item_name}
                      </h4>
                      <span className="text-[10px] text-subtext">{item.total_qty} orders</span>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-heading">
                    {formatCurrency(item.total_sales)}
                  </span>
                </div>
              ))
            ) : (
              <div className="py-12 text-center text-xs text-subtext">
                <UtensilsCrossed size={28} className="mx-auto opacity-30 mb-2" />
                <span>No order data recorded yet</span>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Recent Orders Table */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-heading">Recent Table Orders</h3>
            <p className="text-xs text-subtext">Latest dining activity and customer submissions</p>
          </div>
          <Link
            to="/app/orders"
            className="flex items-center gap-1 text-xs font-semibold text-terracotta hover:underline"
          >
            <span>View All Orders</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-subtext uppercase font-semibold text-[10px]">
                <th className="pb-2.5">Order #</th>
                <th className="pb-2.5">Table</th>
                <th className="pb-2.5">Time</th>
                <th className="pb-2.5">Items</th>
                <th className="pb-2.5">Total</th>
                <th className="pb-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {recentOrders.map((ord: any) => {
                const statusInfo = getOrderStatusBadge(ord.fulfillment_status);
                return (
                  <tr key={ord.id} className="hover:bg-canvas/50 transition-colors">
                    <td className="py-3 font-semibold text-heading">{ord.order_number}</td>
                    <td className="py-3">
                      <span className="font-medium text-heading">
                        Table {ord.table ? ord.table.table_number : 'N/A'}
                      </span>
                    </td>
                    <td className="py-3 text-subtext">{formatDateTime(ord.created_at)}</td>
                    <td className="py-3 text-subtext">
                      {ord.items?.length || 0} items
                    </td>
                    <td className="py-3 font-bold text-heading">
                      {formatCurrency(ord.total_amount)}
                    </td>
                    <td className="py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusInfo.bg} ${statusInfo.text} ${statusInfo.border}`}
                      >
                        {statusInfo.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

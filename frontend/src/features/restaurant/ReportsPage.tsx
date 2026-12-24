import React, { useEffect, useState } from 'react';
import { BarChart3, Download, TrendingUp, Calendar, CreditCard } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import api, { API_BASE_URL } from '../../services/api';
import { Card } from '../../components/common/Card';
import { formatCurrency } from '../../utils/format';

export const ReportsPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState('7days');

  const fetchReports = async () => {
    try {
      setLoading(true);
      const res = await api.get('/reports', { params: { range } });
      setData(res.data);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [range]);

  const summary = data?.summary || {};
  const dailyTrend = (data?.daily_trend || []).map((d: any) => ({
    date: d.date.substring(5), // MM-DD
    revenue: Number(d.revenue),
    orders: Number(d.orders_count),
  }));
  const topDishes = data?.top_dishes || [];
  const paymentBreakdown = data?.payment_breakdown || [];

  const handleExportCsv = () => {
    window.open(`${API_BASE_URL}/reports/export/orders`, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-heading">Analytics & Reports</h1>
          <p className="text-xs text-subtext mt-0.5">
            Operational sales metrics, popular item demand, and accounting exports
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Date range pills */}
          <div className="flex items-center bg-surface border border-border rounded-lg p-0.5 shadow-xs">
            {(['today', '7days', '30days'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-3 py-1 rounded-md text-xs font-semibold capitalize transition-all ${
                  range === r
                    ? 'bg-forest text-white'
                    : 'text-subtext hover:text-heading'
                }`}
              >
                {r === '7days' ? 'Last 7 Days' : r === '30days' ? 'Last 30 Days' : 'Today'}
              </button>
            ))}
          </div>

          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-surface border border-border text-heading hover:bg-canvas rounded-lg text-xs font-semibold shadow-xs"
          >
            <Download size={14} className="text-forest" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <span className="text-[10px] font-bold text-subtext uppercase tracking-wider block">
            Total Orders
          </span>
          <span className="text-2xl font-bold text-heading mt-2 block">
            {summary.total_orders || 0}
          </span>
        </Card>

        <Card>
          <span className="text-[10px] font-bold text-subtext uppercase tracking-wider block">
            Total Order Value
          </span>
          <span className="text-2xl font-bold text-heading mt-2 block">
            {formatCurrency(summary.total_order_value || 0)}
          </span>
        </Card>

        <Card>
          <span className="text-[10px] font-bold text-subtext uppercase tracking-wider block">
            Collected Revenue
          </span>
          <span className="text-2xl font-bold text-status-success mt-2 block">
            {formatCurrency(summary.collected_revenue || 0)}
          </span>
        </Card>

        <Card>
          <span className="text-[10px] font-bold text-subtext uppercase tracking-wider block">
            Average Order Value
          </span>
          <span className="text-2xl font-bold text-heading mt-2 block">
            {formatCurrency(summary.average_order_value || 0)}
          </span>
        </Card>
      </div>

      {/* Revenue Trend Chart */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-heading">Revenue Over Selected Period</h3>
            <p className="text-xs text-subtext">Daily sales volume in INR</p>
          </div>
          <div className="flex items-center gap-1 text-xs text-forest font-semibold bg-forest/5 px-2.5 py-1 rounded-lg">
            <TrendingUp size={14} />
            <span>Sales Trends</span>
          </div>
        </div>

        <div className="h-64 w-full">
          {dailyTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyTrend}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F0F0F0" />
                <XAxis dataKey="date" stroke="#888888" fontSize={11} tickLine={false} />
                <YAxis stroke="#888888" fontSize={11} tickLine={false} />
                <Tooltip
                  formatter={(val: any) => [formatCurrency(val), 'Revenue']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #E5E7E4', fontSize: '12px' }}
                />
                <Bar dataKey="revenue" fill="#203829" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-xs text-subtext">
              <BarChart3 size={32} className="opacity-30 mb-2" />
              <p>No sales activity during this window</p>
            </div>
          )}
        </div>
      </Card>

      {/* Top Dishes & Payment breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top 10 Selling Dishes */}
        <Card>
          <h3 className="text-sm font-bold text-heading mb-1">Top Selling Items</h3>
          <p className="text-xs text-subtext mb-4">Volume and gross revenue generated</p>

          <div className="space-y-3">
            {topDishes.map((d: any, idx: number) => (
              <div key={idx} className="flex items-center justify-between pb-2 border-b border-border last:border-0 last:pb-0">
                <div className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-forest/10 text-forest text-[10px] font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <div>
                    <h4 className="text-xs font-semibold text-heading truncate max-w-[200px]">
                      {d.item_name}
                    </h4>
                    <span className="text-[10px] text-subtext">{d.quantity_sold} portions ordered</span>
                  </div>
                </div>
                <span className="text-xs font-bold text-heading">
                  {formatCurrency(d.total_revenue)}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Payment Methods */}
        <Card>
          <h3 className="text-sm font-bold text-heading mb-1">Settlement Method Breakdown</h3>
          <p className="text-xs text-subtext mb-4">Distribution by UPI, Cash, and Card</p>

          <div className="space-y-3">
            {paymentBreakdown.map((pm: any, idx: number) => (
              <div key={idx} className="p-3 rounded-xl border border-border bg-canvas flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-surface border border-border flex items-center justify-center text-heading font-bold uppercase text-xs">
                    {pm.payment_method.charAt(0)}
                  </div>
                  <div>
                    <span className="text-xs font-bold text-heading uppercase block">
                      {pm.payment_method}
                    </span>
                    <span className="text-[10px] text-subtext">{pm.count} transactions</span>
                  </div>
                </div>
                <span className="text-xs font-bold text-forest">
                  {formatCurrency(pm.total_amount)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LineChart, Line } from 'recharts';
import { Download } from 'lucide-react';
import api from '../../services/api';
import { Card } from '../../components/common/Card';
import { formatCurrency } from '../../utils/format';

export const SuperAdminAnalytics: React.FC = () => {
  const [range, setRange] = useState<'30d' | '90d' | '365d' | 'all'>('365d');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-analytics', range],
    queryFn: async () => (await api.get('/admin/analytics', { params: { range } })).data,
  });

  const s = data?.summary || {};
  const planDist: any[] = data?.plan_distribution || [];
  const revTrend: any[] = data?.revenue_trend || [];
  const acqTrend: any[] = data?.acquisition_trend || [];

  const handleExportCsv = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Verified Collections (INR)', String(s.verified_collections || 0)],
      ['Annual Recurring Revenue (excl. setup & GST)', String(s.arr || 0)],
      ['MRR Equivalent', String(s.mrr_equivalent || 0)],
      ['One-Time Setup Revenue', String(s.setup_revenue || 0)],
      ['Taxes Collected (GST)', String(s.taxes_collected || 0)],
      ['Coupon Discounts', String(s.coupon_discounts || 0)],
      ['Incomplete Checkout Value (Uncollected)', String(s.incomplete_checkout_value || 0)],
      ['Trial Conversion Rate (%)', String(s.trial_conversion_rate || 0)],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tableflow-financial-analytics-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-heading">Business &amp; Financial Analytics</h1>
          <p className="text-xs text-subtext mt-0.5">
            Verified subscription collections, ARR/MRR (excluding setup &amp; GST), and cohort conversion metrics
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={range}
            onChange={(e) => setRange(e.target.value as any)}
            className="h-9 px-3 rounded-lg border border-border bg-surface text-xs font-semibold text-heading"
          >
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="365d">Last 12 Months</option>
            <option value="all">All Time</option>
          </select>
          <button
            type="button"
            onClick={handleExportCsv}
            className="h-9 px-3 rounded-lg border border-border bg-surface text-xs font-semibold text-heading hover:bg-surface-secondary inline-flex items-center gap-1.5"
          >
            <Download size={13} /> Export CSV
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="py-16 text-center text-xs text-subtext">Calculating financial analytics...</div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <span className="text-[10px] font-bold uppercase text-subtext">Verified Collections</span>
              <span className="text-2xl font-bold text-heading mt-1.5 block tabular-nums">
                {formatCurrency(s.verified_collections || 0)}
              </span>
              <span className="text-[11px] text-subtext">Incl. setup &amp; GST</span>
            </Card>
            <Card>
              <span className="text-[10px] font-bold uppercase text-subtext">ARR (Recurring Only)</span>
              <span className="text-2xl font-bold text-status-success mt-1.5 block tabular-nums">
                {formatCurrency(s.arr || 0)}
              </span>
              <span className="text-[11px] text-subtext tabular-nums">
                MRR equiv: {formatCurrency(s.mrr_equivalent || 0)}
              </span>
            </Card>
            <Card>
              <span className="text-[10px] font-bold uppercase text-subtext">Setup &amp; GST</span>
              <span className="text-2xl font-bold text-heading mt-1.5 block tabular-nums">
                {formatCurrency(s.setup_revenue || 0)}
              </span>
              <span className="text-[11px] text-subtext tabular-nums">
                GST: {formatCurrency(s.taxes_collected || 0)} · Discounts: {formatCurrency(s.coupon_discounts || 0)}
              </span>
            </Card>
            <Card>
              <span className="text-[10px] font-bold uppercase text-subtext">Trial Conversion Rate</span>
              <span className="text-2xl font-bold text-terracotta mt-1.5 block tabular-nums">
                {s.trial_conversion_rate ?? 0}%
              </span>
              <span className="text-[11px] text-subtext tabular-nums">
                {s.active_paid_restaurants || 0} / {s.total_restaurants || 0} tenants · Incomplete: {formatCurrency(s.incomplete_checkout_value || 0)}
              </span>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <h2 className="text-sm font-bold text-heading mb-4">Verified Revenue Trend (INR)</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revTrend}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="arr" name="Recurring (ARR)" fill="#C77928" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="setup" name="Setup Fees" fill="#38291F" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <h2 className="text-sm font-bold text-heading mb-4">Restaurant Acquisition Trend</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={acqTrend}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="signups" name="New Restaurants" stroke="#C77928" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <Card>
            <h2 className="text-sm font-bold text-heading mb-3">Subscription Plan Performance</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-subtext text-[10px] uppercase">
                    <th className="pb-2">Plan</th>
                    <th className="pb-2">Active / Trial Tenants</th>
                    <th className="pb-2 text-right">Verified Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {planDist.map((p) => (
                    <tr key={p.code}>
                      <td className="py-2.5 font-bold text-heading">{p.name}</td>
                      <td className="py-2.5 text-heading tabular-nums">{p.active_count}</td>
                      <td className="py-2.5 text-right font-semibold text-terracotta tabular-nums">
                        {formatCurrency(p.verified_revenue || 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
};

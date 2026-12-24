import React, { useEffect, useState } from 'react';
import { ShieldAlert, Building, CreditCard, Sparkles, AlertTriangle, CheckCircle, ArrowUpRight } from 'lucide-react';
import api from '../../services/api';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { formatCurrency, formatDateTime } from '../../utils/format';
import { Link } from 'react-router-dom';

export const SuperAdminDashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Payment Verification Modal
  const [verifyingPayment, setVerifyingPayment] = useState<any | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/dashboard');
      setData(res.data);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleVerifyPayment = async (action: 'verify' | 'reject') => {
    if (!verifyingPayment) return;
    try {
      setSubmitting(true);
      await api.post(`/admin/payments/${verifyingPayment.id}/verify`, {
        action,
        notes: adminNotes.trim() || undefined,
      });
      setVerifyingPayment(null);
      fetchDashboard();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Verification action failed');
    } finally {
      setSubmitting(false);
    }
  };

  const kpis = data?.kpis || {};
  const funnel = data?.acquisition_funnel || {};
  const incompleteCheckouts = funnel?.incomplete_checkouts || [];
  const recentRestaurants = data?.recent_restaurants || [];
  const pendingPayments = data?.pending_payments || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[10px] font-bold text-terracotta uppercase tracking-widest bg-terracotta-light px-2.5 py-0.5 rounded-full inline-block mb-1">
            Softrenix Platform Console
          </span>
          <h1 className="text-xl font-bold text-heading">Super Admin Command Center</h1>
          <p className="text-xs text-subtext">Centrally monitor all restaurant tenants, trial conversions, and subscriptions</p>
        </div>
      </div>

      {/* Platform KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <span className="text-[10px] font-bold text-subtext uppercase tracking-wider block">
            Total Tenants
          </span>
          <span className="text-2xl font-bold text-heading mt-2 block">
            {kpis.total_restaurants || 0}
          </span>
          <span className="text-[11px] text-forest font-semibold block mt-0.5">
            {kpis.active_trials || 0} active trials
          </span>
        </Card>

        <Card>
          <span className="text-[10px] font-bold text-subtext uppercase tracking-wider block">
            Paid Subscriptions
          </span>
          <span className="text-2xl font-bold text-status-success mt-2 block">
            {kpis.active_subscriptions || 0}
          </span>
          <span className="text-[11px] text-subtext block mt-0.5">
            {kpis.expired_trials || 0} expired trials
          </span>
        </Card>

        <Card>
          <span className="text-[10px] font-bold text-subtext uppercase tracking-wider block">
            Platform SaaS Revenue
          </span>
          <span className="text-2xl font-bold text-heading mt-2 block tabular-nums">
            {formatCurrency(kpis.total_saas_revenue || 0)}
          </span>
          <span className="text-[11px] text-terracotta font-semibold block mt-0.5">
            {kpis.pending_verifications || 0} pending · {kpis.verified_payments_count || 0} verified · GST {formatCurrency(kpis.taxes_collected || 0)}
          </span>
        </Card>

        <Card>
          <span className="text-[10px] font-bold text-subtext uppercase tracking-wider block">
            Trials &amp; Renewals
          </span>
          <span className="text-2xl font-bold text-heading mt-2 block tabular-nums">
            {kpis.platform_orders_count || 0} orders
          </span>
          <span className="text-[11px] text-subtext block mt-0.5">
            {kpis.expiring_trials || 0} expiring trials · {kpis.upcoming_renewals || 0} renewals · {kpis.open_support_tickets || 0} tickets
          </span>
        </Card>
      </div>

      {/* Customer Acquisition Funnel & Incomplete Checkouts */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-heading">Customer Acquisition & Checkout Funnel</h3>
            <p className="text-xs text-subtext">
              Live funnel metrics & incomplete checkouts (separate from qualified demo enquiries)
            </p>
          </div>
          <Link to="/admin/support" className="text-xs font-semibold text-terracotta hover:underline">
            View Demo Enquiries ({funnel.demo_enquiries || 0}) →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs mb-4">
          <div className="p-3 rounded-lg bg-canvas border border-border">
            <span className="text-subtext block">Pricing Visits</span>
            <strong className="text-lg font-bold text-heading tabular-nums">{funnel.pricing_visits || 0}</strong>
          </div>
          <div className="p-3 rounded-lg bg-canvas border border-border">
            <span className="text-subtext block">Live Demo Visits</span>
            <strong className="text-lg font-bold text-heading tabular-nums">{funnel.live_demo_visits || 0}</strong>
          </div>
          <div className="p-3 rounded-lg bg-canvas border border-border">
            <span className="text-subtext block">Registrations</span>
            <strong className="text-lg font-bold text-heading tabular-nums">{funnel.registrations || 0}</strong>
          </div>
          <div className="p-3 rounded-lg bg-canvas border border-border">
            <span className="text-subtext block">Checkout Starts</span>
            <strong className="text-lg font-bold text-heading tabular-nums">{funnel.checkout_initiations || 0}</strong>
          </div>
          <div className="p-3 rounded-lg bg-canvas border border-border">
            <span className="text-subtext block">Verified Payments</span>
            <strong className="text-lg font-bold text-status-success tabular-nums">{funnel.verified_payments || 0}</strong>
          </div>
          <div className="p-3 rounded-lg bg-canvas border border-border">
            <span className="text-subtext block">Incomplete Checkouts</span>
            <strong className="text-lg font-bold text-terracotta tabular-nums">{incompleteCheckouts.length}</strong>
          </div>
        </div>

        {incompleteCheckouts.length > 0 && (
          <div className="overflow-x-auto border-t border-border pt-3">
            <h4 className="text-xs font-bold text-heading mb-2">Incomplete Checkouts (Follow-up)</h4>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-subtext text-[10px] uppercase">
                  <th className="pb-2">Restaurant</th>
                  <th className="pb-2">Plan</th>
                  <th className="pb-2">Owner Contact</th>
                  <th className="pb-2">Initiated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {incompleteCheckouts.map((ic: any) => (
                  <tr key={`${ic.restaurant_id}-${ic.initiated_at}`}>
                    <td className="py-2 font-semibold text-heading">{ic.restaurant_name}</td>
                    <td className="py-2 uppercase text-terracotta font-semibold">{ic.plan_code}</td>
                    <td className="py-2 text-subtext">
                      {ic.owner_email || '—'} {ic.owner_phone ? `• ${ic.owner_phone}` : ''}
                    </td>
                    <td className="py-2 text-subtext">{formatDateTime(ic.initiated_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Pending Payment Verification Queue */}
      {pendingPayments.length > 0 && (
        <Card className="border-l-4 border-l-amber-500">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-heading flex items-center gap-2">
              <CreditCard size={16} className="text-amber-500" />
              <span>Pending Subscription Payments Awaiting Verification</span>
            </h3>
            <span className="text-xs font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
              {pendingPayments.length} Pending
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-subtext text-[10px] uppercase font-semibold">
                  <th className="pb-2">Restaurant</th>
                  <th className="pb-2">Plan</th>
                  <th className="pb-2">Total (with GST)</th>
                  <th className="pb-2">Payment Ref / UTR</th>
                  <th className="pb-2">Submitted</th>
                  <th className="pb-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pendingPayments.map((p: any) => (
                  <tr key={p.id}>
                    <td className="py-2.5 font-bold text-heading">{p.restaurant?.name}</td>
                    <td className="py-2.5">{p.subscription?.plan?.name || 'TableFlow QR'}</td>
                    <td className="py-2.5 font-bold text-forest">{formatCurrency(p.total_amount)}</td>
                    <td className="py-2.5 font-mono text-heading">{p.transaction_reference}</td>
                    <td className="py-2.5 text-subtext">{formatDateTime(p.created_at)}</td>
                    <td className="py-2.5 text-right">
                      <button
                        onClick={() => setVerifyingPayment(p)}
                        className="px-3 py-1 bg-forest text-white rounded-lg text-xs font-bold hover:bg-forest-light transition-colors"
                      >
                        Verify & Activate
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Recent Restaurants */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-heading">Registered Restaurant Tenants</h3>
            <p className="text-xs text-subtext">Active dining establishments across India</p>
          </div>
          <Link
            to="/admin/restaurants"
            className="flex items-center gap-1 text-xs font-semibold text-terracotta hover:underline"
          >
            <span>View Full Directory</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-subtext text-[10px] uppercase font-semibold">
                <th className="pb-2.5">Restaurant</th>
                <th className="pb-2.5">Owner</th>
                <th className="pb-2.5">City / State</th>
                <th className="pb-2.5">Status</th>
                <th className="pb-2.5">Trial Ends</th>
                <th className="pb-2.5">Registered</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {recentRestaurants.map((r: any) => (
                <tr key={r.id}>
                  <td className="py-3">
                    <span className="font-bold text-heading block">{r.name}</span>
                    <span className="text-[10px] text-subtext">{r.slug}</span>
                  </td>
                  <td className="py-3">
                    <span className="font-medium text-heading block">{r.owner?.name}</span>
                    <span className="text-[10px] text-subtext">{r.email}</span>
                  </td>
                  <td className="py-3 text-subtext">{r.city || 'N/A'}, {r.state || 'India'}</td>
                  <td className="py-3">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${
                      r.status === 'active'
                        ? 'bg-emerald-50 text-status-success'
                        : r.status === 'trial'
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-rose-50 text-status-error'
                    }`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="py-3 text-subtext">{r.trial_ends_at ? r.trial_ends_at.substring(0, 10) : 'N/A'}</td>
                  <td className="py-3 text-subtext">{formatDateTime(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Verify Payment Modal */}
      {verifyingPayment && (
        <Modal
          isOpen={true}
          onClose={() => setVerifyingPayment(null)}
          title="Verify Payment & Activate 1-Year Subscription"
          description={`Restaurant: ${verifyingPayment.restaurant?.name}`}
        >
          <div className="space-y-4 pt-2">
            <div className="p-3.5 bg-canvas rounded-xl border border-border text-xs space-y-1">
              <p>Amount: <span className="font-bold text-heading">{formatCurrency(verifyingPayment.total_amount)}</span> (Incl. 18% GST)</p>
              <p>Reference / UTR: <span className="font-mono font-bold text-heading">{verifyingPayment.transaction_reference}</span></p>
              <p>Payment Method: <span className="uppercase font-semibold">{verifyingPayment.payment_method}</span></p>
            </div>

            <div>
              <label className="text-xs font-semibold text-heading block mb-1">
                Admin Approval Notes (Optional)
              </label>
              <textarea
                rows={2}
                placeholder="Verified against ICICI bank statement ref..."
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                className="w-full text-xs p-2 bg-canvas border border-border rounded-xl"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                disabled={submitting}
                onClick={() => handleVerifyPayment('reject')}
                className="flex-1 py-2.5 bg-rose-50 text-status-error hover:bg-rose-100 rounded-xl text-xs font-bold transition-colors"
              >
                Reject Payment
              </button>
              <button
                disabled={submitting}
                onClick={() => handleVerifyPayment('verify')}
                className="flex-1 py-2.5 bg-forest hover:bg-forest-light text-white rounded-xl text-xs font-bold transition-colors shadow-xs"
              >
                {submitting ? 'Activating...' : 'Approve & Activate (1 Year)'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

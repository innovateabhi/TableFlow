import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Download, Eye, KeyRound, Edit2, RefreshCw } from 'lucide-react';
import api from '../../services/api';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { toast } from '../../components/common/Toast';
import { formatCurrency, formatDateTime } from '../../utils/format';

export const SuperAdminRestaurants: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all');
  const [planFilter, setPlanFilter] = useState('all');

  useEffect(() => {
    const s = searchParams.get('status');
    const q = searchParams.get('search');
    const v = searchParams.get('view');
    if (s !== null) {
      setStatusFilter(s);
    } else if (v === 'onboarding') {
      setStatusFilter('trial');
    } else {
      setStatusFilter('all');
    }
    if (q !== null) setSearch(q);
  }, [searchParams]);

  const [selectedResto, setSelectedResto] = useState<any | null>(null);
  const [extendDays, setExtendDays] = useState('14');
  const [submitting, setSubmitting] = useState(false);

  // Detail modal state
  const [detailData, setDetailData] = useState<any | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', email: '', phone: '', city: '', reason: '' });
  const [newPlanId, setNewPlanId] = useState('');
  const [planReason, setPlanReason] = useState('');

  const fetchRestaurants = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/restaurants', {
        params: {
          search: search.trim() || undefined,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          plan_code: planFilter !== 'all' ? planFilter : undefined,
        },
      });
      setRestaurants(res.data.data || res.data || []);
    } catch {
      toast.error('Failed to load restaurants.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.get('/admin/plans').then((r) => setPlans(r.data?.plans || [])).catch(() => {});
  }, []);

  useEffect(() => {
    fetchRestaurants();
  }, [search, statusFilter, planFilter]);

  const openDetailModal = async (id: number) => {
    try {
      const res = await api.get(`/admin/restaurants/${id}`);
      setDetailData(res.data);
      const r = res.data.restaurant;
      setEditForm({
        name: r.name || '',
        email: r.email || '',
        phone: r.phone || '',
        city: r.city || '',
        reason: '',
      });
      setNewPlanId(String(r.current_subscription?.plan_id || ''));
      setPlanReason('');
      setEditMode(false);
    } catch {
      toast.error('Could not load restaurant details.');
    }
  };

  const handleExtendTrial = async () => {
    if (!selectedResto) return;
    try {
      setSubmitting(true);
      await api.post(`/admin/restaurants/${selectedResto.id}/trial`, {
        days: parseInt(extendDays, 10) || 14,
      });
      toast.success(`Trial extended by ${extendDays} days.`);
      setSelectedResto(null);
      fetchRestaurants();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to extend trial');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (resto: any, newStatus: string) => {
    if (!confirm(`Change ${resto.name} status to ${newStatus}?`)) return;
    try {
      await api.post(`/admin/restaurants/${resto.id}/status`, { status: newStatus });
      toast.success(`Restaurant status updated to ${newStatus}.`);
      fetchRestaurants();
      if (detailData?.restaurant?.id === resto.id) openDetailModal(resto.id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Status update failed');
    }
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailData?.restaurant || !editForm.reason.trim()) {
      toast.error('Audit reason is required.');
      return;
    }
    try {
      setSubmitting(true);
      await api.put(`/admin/restaurants/${detailData.restaurant.id}`, editForm);
      toast.success('Restaurant details updated.');
      setEditMode(false);
      fetchRestaurants();
      openDetailModal(detailData.restaurant.id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangePlan = async () => {
    if (!detailData?.restaurant || !newPlanId || !planReason.trim()) {
      toast.error('Select a plan and provide an audit reason.');
      return;
    }
    try {
      setSubmitting(true);
      await api.post(`/admin/restaurants/${detailData.restaurant.id}/plan`, {
        plan_id: Number(newPlanId),
        reason: planReason.trim(),
      });
      toast.success('Subscription plan updated.');
      setPlanReason('');
      fetchRestaurants();
      openDetailModal(detailData.restaurant.id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Plan update failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTriggerPasswordReset = async (id: number) => {
    if (!confirm('Generate a password reset token for this restaurant owner?')) return;
    try {
      const res = await api.post(`/admin/restaurants/${id}/password-reset`);
      toast.success(res.data?.message || 'Password reset initiated.');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to initiate password reset.');
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await api.get('/admin/restaurants/export', { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'tableflow-restaurants.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('CSV export failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-heading">Tenant Restaurant Directory</h1>
          <p className="text-xs text-subtext mt-0.5">
            Manage registered restaurants, trials, paid subscriptions, and audit trails
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtext" />
            <input
              type="text"
              placeholder="Search name, slug, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 pl-8 pr-3 bg-surface border border-border rounded-lg text-xs text-heading focus:outline-none focus:ring-2 focus:ring-forest"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-2.5 bg-surface border border-border rounded-lg text-xs text-heading"
          >
            <option value="all">All Statuses</option>
            <option value="trial">Active Trial</option>
            <option value="active">Active Paid</option>
            <option value="expired">Expired</option>
            <option value="suspended">Suspended</option>
          </select>

          <select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            className="h-9 px-2.5 bg-surface border border-border rounded-lg text-xs text-heading"
          >
            <option value="all">All Plans</option>
            {plans.map((p) => (
              <option key={p.code} value={p.code}>{p.name}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            className="h-9 px-3 bg-surface border border-border rounded-lg text-xs font-semibold text-heading hover:bg-surface-secondary inline-flex items-center gap-1.5"
          >
            <Download size={13} /> Export CSV
          </button>

          <button
            type="button"
            onClick={fetchRestaurants}
            className="h-9 px-2.5 bg-surface border border-border rounded-lg text-xs text-heading hover:bg-surface-secondary"
            aria-label="Refresh"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-subtext text-[10px] uppercase font-semibold">
                <th className="pb-2.5">Restaurant</th>
                <th className="pb-2.5">Owner &amp; Contact</th>
                <th className="pb-2.5">Plan</th>
                <th className="pb-2.5">Tables / Orders</th>
                <th className="pb-2.5">Trial / Renewal</th>
                <th className="pb-2.5">Status</th>
                <th className="pb-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {restaurants.map((r) => (
                <tr key={r.id} className="hover:bg-canvas/50 transition-colors">
                  <td className="py-3">
                    <span className="font-bold text-heading block">{r.name}</span>
                    <span className="text-[10px] text-subtext">/{r.slug}</span>
                  </td>
                  <td className="py-3">
                    <span className="font-medium text-heading block">{r.owner?.name}</span>
                    <span className="text-[10px] text-subtext">{r.email} · {r.phone}</span>
                  </td>
                  <td className="py-3 font-semibold text-heading">
                    {r.current_subscription?.plan?.name || 'Trial'}
                  </td>
                  <td className="py-3 text-subtext tabular-nums">
                    {r.tables_count ?? 0} tables · {r.orders_count ?? 0} orders
                  </td>
                  <td className="py-3 text-subtext tabular-nums">
                    {r.status === 'active' && r.current_subscription?.current_period_end
                      ? r.current_subscription.current_period_end.substring(0, 10)
                      : r.trial_ends_at
                      ? r.trial_ends_at.substring(0, 10)
                      : 'N/A'}
                  </td>
                  <td className="py-3">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${
                        r.status === 'active'
                          ? 'bg-emerald-500/15 text-status-success'
                          : r.status === 'trial'
                          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                          : 'bg-rose-500/15 text-status-error'
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openDetailModal(r.id)}
                      className="px-2.5 py-1 bg-forest text-white rounded-md text-[11px] font-semibold hover:bg-forest-hover inline-flex items-center gap-1"
                    >
                      <Eye size={11} /> Details
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedResto(r)}
                      className="px-2.5 py-1 bg-surface border border-border text-heading rounded-md text-[11px] font-semibold hover:bg-canvas"
                    >
                      Extend Trial
                    </button>
                    {r.status === 'suspended' ? (
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(r, 'active')}
                        className="px-2.5 py-1 bg-emerald-600 text-white rounded-md text-[11px] font-semibold hover:bg-emerald-700"
                      >
                        Reactivate
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(r, 'suspended')}
                        className="px-2.5 py-1 bg-rose-500/15 text-status-error rounded-md text-[11px] font-semibold hover:bg-rose-500/25"
                      >
                        Suspend
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {selectedResto && (
        <Modal
          isOpen={true}
          onClose={() => setSelectedResto(null)}
          title={`Extend Trial — ${selectedResto.name}`}
        >
          <div className="space-y-4 text-xs">
            <div>
              <label className="font-semibold text-heading block mb-1">Days to Add (1–90)</label>
              <input
                type="number"
                min={1}
                max={90}
                value={extendDays}
                onChange={(e) => setExtendDays(e.target.value)}
                className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
              />
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={handleExtendTrial}
              className="w-full h-9 bg-forest text-white font-semibold rounded-lg"
            >
              {submitting ? 'Extending...' : 'Confirm Extension'}
            </button>
          </div>
        </Modal>
      )}

      {detailData && (
        <Modal
          isOpen={true}
          onClose={() => setDetailData(null)}
          title={`${detailData.restaurant.name} — Tenant Profile`}
          description={`Registered ${formatDateTime(detailData.restaurant.created_at)} · Status: ${detailData.restaurant.status}`}
        >
          <div className="space-y-4 text-xs max-h-[75vh] overflow-y-auto pr-1">
            <div className="p-3 rounded-xl bg-canvas border border-border space-y-1.5">
              <div className="flex justify-between">
                <span className="text-subtext">Owner:</span>
                <span className="font-semibold text-heading">{detailData.restaurant.owner?.name} ({detailData.restaurant.owner?.email})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-subtext">Phone / City:</span>
                <span className="text-heading">{detailData.restaurant.phone} · {detailData.restaurant.city || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-subtext">Tables / Staff / Orders:</span>
                <span className="font-semibold text-heading tabular-nums">
                  {detailData.restaurant.tables_count} tables · {detailData.staff?.length || 0} staff · {detailData.restaurant.orders_count} orders
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-subtext">Current Plan:</span>
                <span className="font-semibold text-terracotta">
                  {detailData.restaurant.current_subscription?.plan?.name || 'None'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setEditMode(!editMode)}
                className="px-3 py-1.5 rounded-lg border border-border bg-surface text-heading font-semibold inline-flex items-center gap-1"
              >
                <Edit2 size={12} /> {editMode ? 'Close Editor' : 'Edit Business Info'}
              </button>
              <button
                type="button"
                onClick={() => handleTriggerPasswordReset(detailData.restaurant.id)}
                className="px-3 py-1.5 rounded-lg border border-border bg-surface text-heading font-semibold inline-flex items-center gap-1"
              >
                <KeyRound size={12} /> Reset Owner Password
              </button>
            </div>

            {editMode && (
              <form onSubmit={handleSaveDetails} className="p-3 rounded-xl border border-border bg-canvas space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    placeholder="Restaurant name"
                    className="h-8 px-2.5 rounded border border-border bg-surface text-heading"
                  />
                  <input
                    type="email"
                    required
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    placeholder="Email"
                    className="h-8 px-2.5 rounded border border-border bg-surface text-heading"
                  />
                  <input
                    type="text"
                    required
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    placeholder="Phone"
                    className="h-8 px-2.5 rounded border border-border bg-surface text-heading"
                  />
                  <input
                    type="text"
                    value={editForm.city}
                    onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                    placeholder="City"
                    className="h-8 px-2.5 rounded border border-border bg-surface text-heading"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={editForm.reason}
                  onChange={(e) => setEditForm({ ...editForm, reason: e.target.value })}
                  placeholder="Audit reason for change *"
                  className="w-full h-8 px-2.5 rounded border border-border bg-surface text-heading"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-3 py-1.5 bg-forest text-white rounded-lg font-semibold"
                >
                  Save Business Info
                </button>
              </form>
            )}

            <div className="p-3 rounded-xl border border-border bg-canvas space-y-2">
              <span className="font-bold text-heading block">Change Subscription Plan</span>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={newPlanId}
                  onChange={(e) => setNewPlanId(e.target.value)}
                  className="h-8 px-2.5 rounded border border-border bg-surface text-heading"
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={planReason}
                  onChange={(e) => setPlanReason(e.target.value)}
                  placeholder="Audit reason *"
                  className="flex-1 h-8 px-2.5 rounded border border-border bg-surface text-heading"
                />
                <button
                  type="button"
                  onClick={handleChangePlan}
                  disabled={submitting}
                  className="px-3 h-8 bg-terracotta text-white rounded font-semibold shrink-0"
                >
                  Apply Plan
                </button>
              </div>
            </div>

            {detailData.payments?.length > 0 && (
              <div>
                <span className="font-bold text-heading block mb-1.5">Payment History</span>
                <div className="space-y-1.5">
                  {detailData.payments.slice(0, 5).map((p: any) => (
                    <div key={p.id} className="p-2 rounded bg-canvas border border-border flex justify-between">
                      <span>{p.order_reference || `#${p.id}`} · {p.status}</span>
                      <span className="font-semibold tabular-nums">{formatCurrency(p.total_amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {detailData.audit_logs?.length > 0 && (
              <div>
                <span className="font-bold text-heading block mb-1.5">Recent Audit Logs</span>
                <div className="space-y-1">
                  {detailData.audit_logs.slice(0, 6).map((l: any) => (
                    <div key={l.id} className="p-2 rounded bg-canvas border border-border flex justify-between text-[11px]">
                      <span className="font-mono text-heading">{l.action}</span>
                      <span className="text-subtext">{formatDateTime(l.created_at)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, RefreshCw, Edit2, Settings } from 'lucide-react';
import api from '../../services/api';
import { Plan } from '../../types';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { toast } from '../../components/common/Toast';
import { formatCurrency, formatDateTime } from '../../utils/format';

export const SuperAdminSubscriptions: React.FC = () => {
  const queryClient = useQueryClient();
  const [verifyingPayment, setVerifyingPayment] = useState<any | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Plan editor state
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [planForm, setPlanForm] = useState<any>({});

  // Platform settings state
  const [settingsForm, setSettingsForm] = useState<any>(null);

  const { data: dashData, isFetching, refetch } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => (await api.get('/admin/dashboard')).data,
  });

  const { data: plansData } = useQuery({
    queryKey: ['admin-plans'],
    queryFn: async () => (await api.get('/admin/plans')).data,
  });

  const { data: settingsData } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: async () => {
      const d = (await api.get('/admin/settings')).data;
      setSettingsForm(d);
      return d;
    },
  });

  const payments = dashData?.pending_payments || [];
  const plans: Plan[] = plansData?.plans || [];

  const handleVerify = async (action: 'verify' | 'reject') => {
    if (!verifyingPayment) return;
    try {
      setSubmitting(true);
      await api.post(`/admin/payments/${verifyingPayment.id}/verify`, {
        action,
        notes: adminNotes.trim() || undefined,
      });
      toast.success(action === 'verify' ? 'Subscription activated!' : 'Payment rejected.');
      setVerifyingPayment(null);
      setAdminNotes('');
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Verification failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan) return;
    try {
      setSubmitting(true);
      await api.put(`/admin/plans/${editingPlan.id}`, {
        name: planForm.name,
        annual_price: Number(planForm.annual_price),
        onboarding_fee: Number(planForm.onboarding_fee),
        gst_rate: Number(planForm.gst_rate),
        max_outlets: Number(planForm.max_outlets),
        max_tables: planForm.max_tables === '' ? null : Number(planForm.max_tables),
        max_staff: Number(planForm.max_staff),
        is_active: Boolean(planForm.is_active),
        is_recommended: Boolean(planForm.is_recommended),
      });
      toast.success('Plan updated.');
      setEditingPlan(null);
      queryClient.invalidateQueries({ queryKey: ['admin-plans'] });
      queryClient.invalidateQueries({ queryKey: ['public-plans'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update plan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    try {
      setSubmitting(true);
      await api.put('/admin/settings', settingsForm);
      toast.success('Platform billing & trial settings updated.');
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save settings.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-heading">Plans, Trials & Payment Verification</h1>
          <p className="text-xs text-subtext mt-0.5">
            Verify subscription payments, configure 3-tier plan limits, and manage trial defaults
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-surface border border-border text-heading rounded-lg text-xs font-semibold hover:bg-surface-secondary"
        >
          <RefreshCw size={13} className={isFetching ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Pending Payments */}
      <Card>
        <h2 className="text-sm font-bold text-heading mb-3">Pending Subscription Payments</h2>
        {payments.length === 0 ? (
          <div className="py-10 text-center text-xs text-subtext">
            <CheckCircle size={28} className="mx-auto text-status-success/40 mb-2" />
            <p className="font-semibold text-heading">No pending verifications</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-subtext text-[10px] uppercase">
                  <th className="pb-2">Restaurant</th>
                  <th className="pb-2">Plan</th>
                  <th className="pb-2">Total (INR)</th>
                  <th className="pb-2">Ref / UTR</th>
                  <th className="pb-2">Submitted</th>
                  <th className="pb-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payments.map((p: any) => (
                  <tr key={p.id}>
                    <td className="py-3 font-bold text-heading">{p.restaurant?.name}</td>
                    <td className="py-3">{p.plan?.name || p.subscription?.plan?.name}</td>
                    <td className="py-3 font-bold text-forest dark:text-sage tabular-nums">{formatCurrency(p.total_amount)}</td>
                    <td className="py-3 font-mono text-heading">{p.transaction_reference}</td>
                    <td className="py-3 text-subtext">{formatDateTime(p.created_at)}</td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setVerifyingPayment(p)}
                        className="px-3 py-1.5 bg-forest text-white rounded-lg text-xs font-semibold hover:bg-forest-hover"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Database-Backed Plan Configuration */}
      <Card>
        <h2 className="text-sm font-bold text-heading mb-3">Subscription Plans & Entitlements</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {plans.map((p) => (
            <div key={p.id} className="p-4 rounded-xl bg-canvas border border-border space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-heading">{p.name}</span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingPlan(p);
                    setPlanForm({
                      name: p.name,
                      annual_price: p.annual_price,
                      onboarding_fee: p.onboarding_fee,
                      gst_rate: p.gst_rate,
                      max_outlets: p.max_outlets,
                      max_tables: p.max_tables ?? '',
                      max_staff: p.max_staff,
                      is_active: p.is_active,
                      is_recommended: p.is_recommended,
                    });
                  }}
                  className="p-1.5 rounded-lg border border-border bg-surface hover:bg-surface-secondary text-heading"
                  aria-label={`Edit ${p.name}`}
                >
                  <Edit2 size={13} />
                </button>
              </div>
              <div className="text-subtext space-y-0.5 tabular-nums">
                <div>Setup: {formatCurrency(p.onboarding_fee)}</div>
                <div>Annual: {formatCurrency(p.annual_price)}</div>
                <div>First Year: <strong>{formatCurrency(p.first_year_package_price)}</strong></div>
                <div>Limits: {p.max_outlets} outlet(s), {p.max_tables ?? 'Unlimited'} tables, {p.max_staff} staff</div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Platform Trial & Billing Settings */}
      {(settingsForm || settingsData) && (
        <Card>
          <div className="flex items-center gap-2 mb-3">
            <Settings size={16} className="text-terracotta" />
            <h2 className="text-sm font-bold text-heading">Trial & Billing Configuration</h2>
          </div>
          <form onSubmit={handleSaveSettings} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="font-semibold text-heading block mb-1">Trial Duration (Days)</label>
              <input
                type="number"
                min={1}
                max={90}
                value={settingsForm?.trial_days ?? 14}
                onChange={(e) => setSettingsForm({ ...settingsForm, trial_days: Number(e.target.value) })}
                className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
              />
            </div>
            <div>
              <label className="font-semibold text-heading block mb-1">Default Trial Plan</label>
              <select
                value={settingsForm?.trial_plan_code ?? 'professional'}
                onChange={(e) => setSettingsForm({ ...settingsForm, trial_plan_code: e.target.value })}
                className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
              >
                {plans.map((p) => (
                  <option key={p.code} value={p.code}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-heading block mb-1">Softrenix UPI ID</label>
              <input
                type="text"
                value={settingsForm?.upi_id ?? ''}
                onChange={(e) => setSettingsForm({ ...settingsForm, upi_id: e.target.value })}
                placeholder="merchant@upi"
                className="w-full h-9 px-3 bg-canvas border border-border rounded-lg font-mono text-heading"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-9 bg-forest hover:bg-forest-hover text-white font-semibold rounded-lg"
              >
                Save Platform Settings
              </button>
            </div>
          </form>
        </Card>
      )}

      {verifyingPayment && (
        <Modal
          isOpen={true}
          onClose={() => setVerifyingPayment(null)}
          title={`Verify Payment • ${verifyingPayment.restaurant?.name}`}
          description={`Payable: ${formatCurrency(verifyingPayment.total_amount)}`}
        >
          <div className="space-y-4">
            <p className="text-xs text-heading">
              UTR Reference: <strong className="font-mono">{verifyingPayment.transaction_reference}</strong>
            </p>
            <textarea
              rows={2}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Verification notes..."
              className="w-full p-2.5 text-xs bg-canvas border border-border rounded-lg text-heading"
            />
            <div className="flex gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleVerify('reject')}
                className="flex-1 h-9 bg-rose-500/15 text-status-error rounded-lg text-xs font-semibold"
              >
                Reject
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleVerify('verify')}
                className="flex-1 h-9 bg-forest text-white rounded-lg text-xs font-semibold"
              >
                Approve & Activate (1 Year)
              </button>
            </div>
          </div>
        </Modal>
      )}

      {editingPlan && (
        <Modal
          isOpen={true}
          onClose={() => setEditingPlan(null)}
          title={`Edit Plan — ${editingPlan.name}`}
        >
          <form onSubmit={handleSavePlan} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-heading block mb-1">Plan Name</label>
                <input
                  type="text"
                  value={planForm.name}
                  onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
                  className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
                />
              </div>
              <div>
                <label className="font-semibold text-heading block mb-1">GST Rate (%)</label>
                <input
                  type="number"
                  value={planForm.gst_rate}
                  onChange={(e) => setPlanForm({ ...planForm, gst_rate: e.target.value })}
                  className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
                />
              </div>
              <div>
                <label className="font-semibold text-heading block mb-1">One-Time Setup (₹)</label>
                <input
                  type="number"
                  value={planForm.onboarding_fee}
                  onChange={(e) => setPlanForm({ ...planForm, onboarding_fee: e.target.value })}
                  className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
                />
              </div>
              <div>
                <label className="font-semibold text-heading block mb-1">Annual Price (₹)</label>
                <input
                  type="number"
                  value={planForm.annual_price}
                  onChange={(e) => setPlanForm({ ...planForm, annual_price: e.target.value })}
                  className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
                />
              </div>
              <div>
                <label className="font-semibold text-heading block mb-1">Max Outlets</label>
                <input
                  type="number"
                  value={planForm.max_outlets}
                  onChange={(e) => setPlanForm({ ...planForm, max_outlets: e.target.value })}
                  className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
                />
              </div>
              <div>
                <label className="font-semibold text-heading block mb-1">Max Tables (blank = Unlimited)</label>
                <input
                  type="number"
                  value={planForm.max_tables}
                  onChange={(e) => setPlanForm({ ...planForm, max_tables: e.target.value })}
                  className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
                />
              </div>
              <div>
                <label className="font-semibold text-heading block mb-1">Max Staff</label>
                <input
                  type="number"
                  value={planForm.max_staff}
                  onChange={(e) => setPlanForm({ ...planForm, max_staff: e.target.value })}
                  className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
                />
              </div>
            </div>

            <div className="flex items-center gap-4 pt-1">
              <label className="flex items-center gap-1.5 text-heading">
                <input
                  type="checkbox"
                  checked={planForm.is_recommended}
                  onChange={(e) => setPlanForm({ ...planForm, is_recommended: e.target.checked })}
                />
                <span>Recommended Plan</span>
              </label>
              <label className="flex items-center gap-1.5 text-heading">
                <input
                  type="checkbox"
                  checked={planForm.is_active}
                  onChange={(e) => setPlanForm({ ...planForm, is_active: e.target.checked })}
                />
                <span>Active</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingPlan(null)} className="px-4 py-2 border border-border rounded-lg text-heading">
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="px-4 py-2 bg-forest text-white rounded-lg font-semibold">
                Save Plan
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

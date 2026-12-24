import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, RefreshCw, Edit2, Settings, Tag, Archive, Power, Eye, Plus } from 'lucide-react';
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
  const [verifiedAmount, setVerifiedAmount] = useState('');
  const [verifiedRef, setVerifiedRef] = useState('');
  const [reconciliationStatus, setReconciliationStatus] = useState('matched');
  const [screenshotBlobUrl, setScreenshotBlobUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Plan editor state
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [planForm, setPlanForm] = useState<any>({});

  // Platform settings state
  const [settingsForm, setSettingsForm] = useState<any>(null);
  const [originalUpiId, setOriginalUpiId] = useState('');
  const [settingsPassword, setSettingsPassword] = useState('');

  // Coupons state
  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
  const [couponForm, setCouponForm] = useState<any>({
    campaign_name: '',
    code: '',
    discount_value: '15',
    discount_scope: 'annual_only',
    max_discount_amount: '',
    usage_limit: '',
    max_redemptions_per_restaurant: '1',
    valid_until: '',
    first_year_eligible: true,
    renewal_eligible: true,
    trial_to_paid_eligible: true,
  });
  const [viewingRedemptions, setViewingRedemptions] = useState<{ code: string; rows: any[] } | null>(null);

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
      setOriginalUpiId(d.upi_id || '');
      return d;
    },
  });

  const { data: couponsData } = useQuery({
    queryKey: ['admin-coupons'],
    queryFn: async () => (await api.get('/admin/coupons')).data,
  });

  const payments = dashData?.pending_payments || [];
  const plans: Plan[] = plansData?.plans || [];
  const coupons: any[] = couponsData?.coupons || [];

  const openVerifyModal = async (p: any) => {
    setVerifyingPayment(p);
    setVerifiedAmount(String(p.total_amount ?? ''));
    setVerifiedRef(p.transaction_reference || '');
    setReconciliationStatus(p.reconciliation_status && p.reconciliation_status !== 'none' ? p.reconciliation_status : 'matched');
    setAdminNotes('');
    setScreenshotBlobUrl(null);
    if (p.screenshot_path) {
      try {
        const res = await api.get(`/admin/payments/${p.id}/screenshot`, { responseType: 'blob' });
        setScreenshotBlobUrl(URL.createObjectURL(res.data));
      } catch {
        setScreenshotBlobUrl(null);
      }
    }
  };

  const handleVerify = async (action: 'verify' | 'reject') => {
    if (!verifyingPayment) return;
    try {
      setSubmitting(true);
      await api.post(`/admin/payments/${verifyingPayment.id}/verify`, {
        action,
        notes: adminNotes.trim() || undefined,
        verified_amount: verifiedAmount ? Number(verifiedAmount) : undefined,
        verified_reference: verifiedRef.trim() || undefined,
        reconciliation_status: reconciliationStatus,
      });
      toast.success(action === 'verify' ? 'Subscription activated!' : 'Payment rejected.');
      setVerifyingPayment(null);
      setAdminNotes('');
      setScreenshotBlobUrl(null);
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
        max_waiter_kitchen:
          planForm.max_waiter_kitchen === '' || planForm.max_waiter_kitchen === undefined
            ? null
            : Number(planForm.max_waiter_kitchen),
        max_managers: planForm.max_managers === '' || planForm.max_managers === undefined ? null : Number(planForm.max_managers),
        max_cashiers: planForm.max_cashiers === '' || planForm.max_cashiers === undefined ? null : Number(planForm.max_cashiers),
        max_waiters: planForm.max_waiters === '' || planForm.max_waiters === undefined ? null : Number(planForm.max_waiters),
        max_kitchen: planForm.max_kitchen === '' || planForm.max_kitchen === undefined ? null : Number(planForm.max_kitchen),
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
    const upiChanged = (settingsForm.upi_id || '').trim() !== originalUpiId.trim();
    if (upiChanged && !settingsPassword) {
      toast.error('Enter your current Super Admin password to change the receiving UPI ID.');
      return;
    }
    try {
      setSubmitting(true);
      await api.put('/admin/settings', {
        ...settingsForm,
        current_password: settingsPassword || undefined,
      });
      toast.success('Platform billing & UPI settings updated.');
      setSettingsPassword('');
      setOriginalUpiId((settingsForm.upi_id || '').trim());
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save settings.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await api.post('/admin/coupons', {
        campaign_name: couponForm.campaign_name.trim() || undefined,
        code: couponForm.code.trim().toUpperCase(),
        discount_type: 'percentage',
        discount_value: Number(couponForm.discount_value),
        discount_scope: couponForm.discount_scope,
        max_discount_amount: couponForm.max_discount_amount ? Number(couponForm.max_discount_amount) : undefined,
        usage_limit: couponForm.usage_limit ? Number(couponForm.usage_limit) : undefined,
        max_redemptions_per_restaurant: couponForm.max_redemptions_per_restaurant ? Number(couponForm.max_redemptions_per_restaurant) : undefined,
        valid_until: couponForm.valid_until || undefined,
        first_year_eligible: Boolean(couponForm.first_year_eligible),
        renewal_eligible: Boolean(couponForm.renewal_eligible),
        trial_to_paid_eligible: Boolean(couponForm.trial_to_paid_eligible),
      });
      toast.success('Coupon created.');
      setIsCouponModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not create coupon.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleCoupon = async (id: number) => {
    try {
      await api.patch(`/admin/coupons/${id}/toggle`);
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const handleArchiveCoupon = async (id: number) => {
    if (!confirm('Archive this coupon?')) return;
    try {
      await api.patch(`/admin/coupons/${id}/archive`);
      toast.success('Coupon archived.');
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const handleViewRedemptions = async (c: any) => {
    try {
      const res = await api.get(`/admin/coupons/${c.id}/redemptions`);
      setViewingRedemptions({ code: c.code, rows: res.data?.redemptions || [] });
    } catch {
      toast.error('Could not load redemptions.');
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
                        onClick={() => openVerifyModal(p)}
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
                      max_waiter_kitchen: p.max_waiter_kitchen ?? '',
                      max_managers: p.max_managers ?? '',
                      max_cashiers: p.max_cashiers ?? '',
                      max_waiters: p.max_waiters ?? '',
                      max_kitchen: p.max_kitchen ?? '',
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
                <div>
                  Limits: {p.max_outlets} outlet(s), {p.max_tables ?? 'Unlimited'} tables
                </div>
                <div>
                  Staff: {p.max_waiter_kitchen === null || p.max_waiter_kitchen === undefined ? 'Unlimited' : p.max_waiter_kitchen} waiter/kitchen,{' '}
                  {p.max_cashiers === null || p.max_cashiers === undefined ? 'Unlimited' : p.max_cashiers} cashiers,{' '}
                  {p.max_managers === null || p.max_managers === undefined ? 'Unlimited' : p.max_managers} managers
                </div>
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
            <div>
              <label className="font-semibold text-heading block mb-1">Merchant Display Name</label>
              <input
                type="text"
                value={settingsForm?.upi_merchant_name ?? ''}
                onChange={(e) => setSettingsForm({ ...settingsForm, upi_merchant_name: e.target.value })}
                className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
              />
            </div>
            <div>
              <label className="font-semibold text-heading block mb-1">Verification Mode</label>
              <select
                value={settingsForm?.payment_verification_mode ?? 'manual_upi'}
                onChange={(e) => setSettingsForm({ ...settingsForm, payment_verification_mode: e.target.value })}
                className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
              >
                <option value="manual_upi">Manual UPI Verification (Active)</option>
                <option value="gateway_webhook" disabled>Payment Gateway Webhook (Not Configured)</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-heading block mb-1">Checkout Expiry (mins)</label>
              <input
                type="number"
                min={5}
                max={1440}
                value={settingsForm?.checkout_expiry_minutes ?? 30}
                onChange={(e) => setSettingsForm({ ...settingsForm, checkout_expiry_minutes: Number(e.target.value) })}
                className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
              />
            </div>
            <div>
              <label className="font-semibold text-heading block mb-1">Subscription GST (%)</label>
              <input
                type="number"
                min={0}
                max={28}
                step="0.5"
                value={settingsForm?.subscription_gst_rate ?? 18}
                onChange={(e) => setSettingsForm({ ...settingsForm, subscription_gst_rate: Number(e.target.value) })}
                className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
              />
            </div>
            {(settingsForm?.upi_id || '').trim() !== originalUpiId.trim() && (
              <div>
                <label className="font-semibold text-red-600 dark:text-red-400 block mb-1">
                  Confirm Super Admin Password (UPI Change) *
                </label>
                <input
                  type="password"
                  required
                  value={settingsPassword}
                  onChange={(e) => setSettingsPassword(e.target.value)}
                  placeholder="Required to change UPI ID"
                  className="w-full h-9 px-3 bg-canvas border border-red-500/50 rounded-lg text-heading"
                />
              </div>
            )}
            <div className="sm:col-span-2">
              <label className="font-semibold text-heading block mb-1">Checkout Payment Instructions</label>
              <input
                type="text"
                value={settingsForm?.payment_instructions ?? ''}
                onChange={(e) => setSettingsForm({ ...settingsForm, payment_instructions: e.target.value })}
                className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
              />
            </div>
            <div className="flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="upi_enabled_chk"
                checked={Boolean(settingsForm?.upi_enabled ?? true)}
                onChange={(e) => setSettingsForm({ ...settingsForm, upi_enabled: e.target.checked })}
                className="rounded"
              />
              <label htmlFor="upi_enabled_chk" className="font-semibold text-heading cursor-pointer">
                Enable UPI QR Checkout
              </label>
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

      {/* Coupons & Offers Management */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-bold text-heading flex items-center gap-2">
              <Tag size={15} className="text-terracotta" />
              <span>Coupons &amp; Offers</span>
            </h2>
            <p className="text-xs text-subtext">Percentage discounts with scope, redemption caps, and analytics</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setCouponForm({
                campaign_name: '',
                code: `TF${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
                discount_value: '15',
                discount_scope: 'annual_only',
                max_discount_amount: '',
                usage_limit: '',
                max_redemptions_per_restaurant: '1',
                valid_until: '',
                first_year_eligible: true,
                renewal_eligible: true,
                trial_to_paid_eligible: true,
              });
              setIsCouponModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-terracotta hover:bg-terracotta-hover text-white rounded-lg text-xs font-semibold"
          >
            <Plus size={14} /> Create Coupon
          </button>
        </div>

        {coupons.length === 0 ? (
          <p className="text-xs text-subtext py-6 text-center">No active subscription coupons yet.</p>
        ) : (
          <div className="space-y-2.5">
            {coupons.map((c) => (
              <div key={c.id} className="p-3 rounded-xl border border-border bg-canvas flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-heading bg-surface px-2 py-0.5 rounded border border-border">{c.code}</span>
                    <span className="font-semibold text-heading">{c.campaign_name || 'Campaign'}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-terracotta/15 text-terracotta">
                      {c.discount_value}% OFF ({c.discount_scope || 'annual_only'})
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${c.is_active ? 'bg-emerald-500/15 text-status-success' : 'bg-surface-secondary text-subtext'}`}>
                      {c.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-[11px] text-subtext mt-1">
                    Redeemed: {c.redeemed_count ?? c.used_count ?? 0}{c.usage_limit ? ` / ${c.usage_limit}` : ''}
                    {c.total_discount_given ? ` · Total Discount: ${formatCurrency(Number(c.total_discount_given))}` : ''}
                    {c.valid_until ? ` · Expires: ${formatDateTime(c.valid_until)}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleViewRedemptions(c)}
                    className="px-2.5 py-1.5 rounded-lg border border-border bg-surface text-heading hover:bg-surface-secondary inline-flex items-center gap-1"
                  >
                    <Eye size={12} /> Redemptions
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleCoupon(c.id)}
                    className="px-2.5 py-1.5 rounded-lg border border-border bg-surface text-heading hover:bg-surface-secondary inline-flex items-center gap-1"
                  >
                    <Power size={12} /> {c.is_active ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleArchiveCoupon(c.id)}
                    className="px-2.5 py-1.5 rounded-lg border border-border bg-surface text-subtext hover:text-red-500 inline-flex items-center gap-1"
                  >
                    <Archive size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {verifyingPayment && (
        <Modal
          isOpen={true}
          onClose={() => {
            setVerifyingPayment(null);
            setScreenshotBlobUrl(null);
          }}
          title={`Verify Payment • ${verifyingPayment.restaurant?.name}`}
          description={`Order: ${verifyingPayment.order_reference || `#${verifyingPayment.id}`} • Expected: ${formatCurrency(verifyingPayment.total_amount)}`}
        >
          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-lg bg-canvas border border-border space-y-1">
              <div className="flex justify-between">
                <span className="text-subtext">Submitted UTR:</span>
                <strong className="font-mono text-heading">{verifyingPayment.transaction_reference || 'N/A'}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-subtext">Merchant UPI:</span>
                <span className="font-mono text-heading">{verifyingPayment.merchant_upi_id || 'Configured'}</span>
              </div>
              {verifyingPayment.coupon_code && (
                <div className="flex justify-between">
                  <span className="text-subtext">Coupon Applied:</span>
                  <span className="font-semibold text-terracotta">
                    {verifyingPayment.coupon_code} (-{formatCurrency(verifyingPayment.discount_amount || 0)})
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-subtext">GST Amount:</span>
                <span className="text-heading tabular-nums">{formatCurrency(verifyingPayment.gst_amount || 0)}</span>
              </div>
            </div>

            {screenshotBlobUrl && (
              <div className="border border-border rounded-lg p-2 bg-canvas">
                <span className="text-[11px] font-semibold text-subtext block mb-1">Uploaded Evidence Screenshot</span>
                <img src={screenshotBlobUrl} alt="Payment evidence" className="max-h-44 rounded mx-auto object-contain" />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="font-semibold text-heading block mb-1">Verified Amount (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={verifiedAmount}
                  onChange={(e) => setVerifiedAmount(e.target.value)}
                  className="w-full h-9 px-2.5 bg-canvas border border-border rounded-lg text-heading"
                />
              </div>
              <div>
                <label className="font-semibold text-heading block mb-1">Reconciliation Status</label>
                <select
                  value={reconciliationStatus}
                  onChange={(e) => setReconciliationStatus(e.target.value)}
                  className="w-full h-9 px-2.5 bg-canvas border border-border rounded-lg text-heading"
                >
                  <option value="matched">Matched</option>
                  <option value="partial_payment">Partial Payment</option>
                  <option value="overpayment">Overpayment</option>
                  <option value="late_payment">Late Payment</option>
                  <option value="wrong_destination">Wrong Destination</option>
                  <option value="duplicate_reference">Duplicate Reference</option>
                </select>
              </div>
            </div>

            <div>
              <label className="font-semibold text-heading block mb-1">Confirmed Bank UTR Reference</label>
              <input
                type="text"
                value={verifiedRef}
                onChange={(e) => setVerifiedRef(e.target.value)}
                className="w-full h-9 px-2.5 bg-canvas border border-border rounded-lg font-mono text-heading"
              />
            </div>

            <textarea
              rows={2}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Verification & reconciliation audit notes..."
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

      {isCouponModalOpen && (
        <Modal isOpen={true} onClose={() => setIsCouponModalOpen(false)} title="Create Subscription Coupon">
          <form onSubmit={handleCreateCoupon} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-heading block mb-1">Campaign Name</label>
                <input
                  type="text"
                  value={couponForm.campaign_name}
                  onChange={(e) => setCouponForm({ ...couponForm, campaign_name: e.target.value })}
                  placeholder="Launch Offer"
                  className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
                />
              </div>
              <div>
                <label className="font-semibold text-heading block mb-1">Coupon Code *</label>
                <input
                  type="text"
                  required
                  value={couponForm.code}
                  onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                  className="w-full h-9 px-3 bg-canvas border border-border rounded-lg font-mono uppercase text-heading"
                />
              </div>
              <div>
                <label className="font-semibold text-heading block mb-1">Percentage (%) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  max="100"
                  value={couponForm.discount_value}
                  onChange={(e) => setCouponForm({ ...couponForm, discount_value: e.target.value })}
                  className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
                />
              </div>
              <div>
                <label className="font-semibold text-heading block mb-1">Discount Scope</label>
                <select
                  value={couponForm.discount_scope}
                  onChange={(e) => setCouponForm({ ...couponForm, discount_scope: e.target.value })}
                  className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
                >
                  <option value="annual_only">Annual Subscription Fee Only</option>
                  <option value="setup_only">Setup Fee Only</option>
                  <option value="both">Subscription &amp; Setup Fees</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-heading block mb-1">Max Discount (₹)</label>
                <input
                  type="number"
                  value={couponForm.max_discount_amount}
                  onChange={(e) => setCouponForm({ ...couponForm, max_discount_amount: e.target.value })}
                  placeholder="Optional"
                  className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
                />
              </div>
              <div>
                <label className="font-semibold text-heading block mb-1">Total Usage Limit</label>
                <input
                  type="number"
                  value={couponForm.usage_limit}
                  onChange={(e) => setCouponForm({ ...couponForm, usage_limit: e.target.value })}
                  placeholder="Unlimited"
                  className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
                />
              </div>
              <div>
                <label className="font-semibold text-heading block mb-1">Max Uses / Restaurant</label>
                <input
                  type="number"
                  value={couponForm.max_redemptions_per_restaurant}
                  onChange={(e) => setCouponForm({ ...couponForm, max_redemptions_per_restaurant: e.target.value })}
                  className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
                />
              </div>
              <div>
                <label className="font-semibold text-heading block mb-1">Expiry Date</label>
                <input
                  type="date"
                  value={couponForm.valid_until}
                  onChange={(e) => setCouponForm({ ...couponForm, valid_until: e.target.value })}
                  className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-4 pt-1">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={couponForm.first_year_eligible}
                  onChange={(e) => setCouponForm({ ...couponForm, first_year_eligible: e.target.checked })}
                />
                <span>First-year</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={couponForm.renewal_eligible}
                  onChange={(e) => setCouponForm({ ...couponForm, renewal_eligible: e.target.checked })}
                />
                <span>Renewals</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={couponForm.trial_to_paid_eligible}
                  onChange={(e) => setCouponForm({ ...couponForm, trial_to_paid_eligible: e.target.checked })}
                />
                <span>Trial-to-Paid</span>
              </label>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 bg-forest hover:bg-forest-hover text-white font-semibold rounded-lg"
            >
              {submitting ? 'Creating...' : 'Create Coupon'}
            </button>
          </form>
        </Modal>
      )}

      {viewingRedemptions && (
        <Modal
          isOpen={true}
          onClose={() => setViewingRedemptions(null)}
          title={`Redemption History — ${viewingRedemptions.code}`}
        >
          {viewingRedemptions.rows.length === 0 ? (
            <p className="text-xs text-subtext py-6 text-center">No redemptions recorded yet.</p>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto text-xs">
              {viewingRedemptions.rows.map((r) => (
                <div key={r.id} className="p-2.5 rounded-lg bg-canvas border border-border flex justify-between items-center">
                  <div>
                    <span className="font-semibold text-heading block">{r.restaurant?.name || `Restaurant #${r.restaurant_id}`}</span>
                    <span className="text-[11px] text-subtext">
                      {r.payment?.order_reference || ''} · Status: {r.status}
                    </span>
                  </div>
                  <span className="font-bold text-terracotta tabular-nums">-{formatCurrency(r.discount_amount)}</span>
                </div>
              ))}
            </div>
          )}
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
                <label className="font-semibold text-heading block mb-1">Waiter &amp; Kitchen Combined (blank = Unlimited)</label>
                <input
                  type="number"
                  value={planForm.max_waiter_kitchen ?? ''}
                  onChange={(e) => setPlanForm({ ...planForm, max_waiter_kitchen: e.target.value })}
                  className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
                />
              </div>
              <div>
                <label className="font-semibold text-heading block mb-1">Max Managers (blank = Unlimited)</label>
                <input
                  type="number"
                  value={planForm.max_managers ?? ''}
                  onChange={(e) => setPlanForm({ ...planForm, max_managers: e.target.value })}
                  className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
                />
              </div>
              <div>
                <label className="font-semibold text-heading block mb-1">Max Cashiers (blank = Unlimited)</label>
                <input
                  type="number"
                  value={planForm.max_cashiers ?? ''}
                  onChange={(e) => setPlanForm({ ...planForm, max_cashiers: e.target.value })}
                  className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
                />
              </div>
              <div>
                <label className="font-semibold text-heading block mb-1">Max Waiters (blank = Unlimited)</label>
                <input
                  type="number"
                  value={planForm.max_waiters ?? ''}
                  onChange={(e) => setPlanForm({ ...planForm, max_waiters: e.target.value })}
                  className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
                />
              </div>
              <div>
                <label className="font-semibold text-heading block mb-1">Max Kitchen (blank = Unlimited)</label>
                <input
                  type="number"
                  value={planForm.max_kitchen ?? ''}
                  onChange={(e) => setPlanForm({ ...planForm, max_kitchen: e.target.value })}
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

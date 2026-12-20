import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CreditCard, Check, ArrowRight, Copy, CheckCircle2, AlertCircle } from 'lucide-react';
import QRCode from 'qrcode';
import api from '../../services/api';
import { Plan } from '../../types';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { toast } from '../../components/common/Toast';
import { formatCurrency } from '../../utils/format';

export const SubscriptionPage: React.FC = () => {
  const queryClient = useQueryClient();

  const [isRenewModalOpen, setIsRenewModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [transactionRef, setTransactionRef] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [upiQrDataUrl, setUpiQrDataUrl] = useState<string>('');
  const [copiedUpi, setCopiedUpi] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['subscription'],
    queryFn: async () => {
      const res = await api.get('/subscription');
      return res.data;
    },
  });

  const plans: Plan[] = data?.plans || [];
  const subscription = data?.subscription;
  const invoices = data?.invoices || [];
  const trialDaysRemaining: number = data?.trial_days_remaining || 0;
  const isTrial = data?.restaurant_status === 'trial' || subscription?.status === 'trial';
  const isExpired = data?.restaurant_status === 'expired' || subscription?.status === 'expired';
  const isFirstYear = data?.is_first_year_eligible ?? true;
  const upiId: string = data?.billing_config?.upi_id || '';
  const merchantName: string = data?.billing_config?.upi_merchant_name || 'Softrenix Technologies';

  const modalBasePrice = selectedPlan
    ? isFirstYear
      ? selectedPlan.first_year_package_price
      : selectedPlan.annual_price
    : 0;
  const modalGstRate = selectedPlan?.gst_rate ?? 18;
  const modalGstAmount = Math.round(modalBasePrice * (modalGstRate / 100) * 100) / 100;
  const modalTotalPayable = Math.round((modalBasePrice + modalGstAmount) * 100) / 100;

  useEffect(() => {
    if (!selectedPlan || !upiId) {
      setUpiQrDataUrl('');
      return;
    }
    const upiUrl = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(merchantName)}&am=${modalTotalPayable}&cu=INR&tn=${encodeURIComponent(`TableFlow ${selectedPlan.name}`)}`;
    QRCode.toDataURL(upiUrl, {
      width: 280,
      margin: 2,
      color: { dark: '#233228', light: '#FFFFFF' },
    })
      .then((url) => setUpiQrDataUrl(url))
      .catch(() => setUpiQrDataUrl(''));
  }, [selectedPlan, upiId, merchantName, modalTotalPayable]);

  const handleOpenRenewModal = (plan: Plan) => {
    setSelectedPlan(plan);
    setSuccessMsg(null);
    setIsRenewModalOpen(true);
  };

  const handleCopyUpiId = async () => {
    if (!upiId) return;
    try {
      await navigator.clipboard.writeText(upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      toast.info(`UPI ID: ${upiId}`);
    }
  };

  const handleSubmitRenewal = async () => {
    if (!selectedPlan || !transactionRef.trim()) return;
    try {
      setSubmitting(true);
      await api.post('/subscription/renew', {
        plan_id: selectedPlan.id,
        is_first_year: isFirstYear,
        payment_method: 'upi',
        transaction_reference: transactionRef.trim(),
        notes: notes.trim() || undefined,
      });

      setSuccessMsg(
        'Payment submitted for verification. Softrenix team will verify your reference and activate your subscription.'
      );
      queryClient.invalidateQueries({ queryKey: ['subscription'] });
      setTimeout(() => {
        setIsRenewModalOpen(false);
        setTransactionRef('');
        setNotes('');
      }, 2500);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Payment submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return <div className="py-16 text-center text-xs text-subtext">Loading subscription details...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-heading">Subscription & Billing</h1>
        <p className="text-xs text-subtext mt-0.5">
          Manage your TableFlow plan, 14-day free trial status, and GST tax invoices
        </p>
      </div>

      {/* Status Banner */}
      <div
        className={`rounded-xl p-6 border flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
          isExpired
            ? 'bg-rose-500/10 border-rose-500/30 text-heading'
            : 'bg-[#233228] dark:bg-[#242B26] text-white border-border'
        }`}
      >
        <div className="space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-terracotta text-white inline-block">
            {isExpired
              ? 'Subscription Expired'
              : isTrial
              ? `14-Day Free Trial • ${trialDaysRemaining} Day(s) Remaining`
              : `${subscription?.plan?.name || 'Active'} Plan`}
          </span>
          <h2 className="text-lg font-bold pt-1">
            {isExpired
              ? 'Renew your subscription to restore new orders & menu edits'
              : isTrial
              ? 'Full Professional-tier trial access active'
              : 'Annual software subscription active'}
          </h2>
          <p className={`text-xs max-w-xl ${isExpired ? 'text-subtext' : 'text-gray-300'}`}>
            {isExpired
              ? 'Existing dining sessions can still be settled in Billing. Select a plan below to reactivate full operations.'
              : 'Your restaurant data, tables, and menu configuration are preserved automatically when you convert to an annual plan.'}
          </p>
        </div>

        {plans.length > 0 && (isTrial || isExpired) && (
          <button
            type="button"
            onClick={() => handleOpenRenewModal(plans.find((p) => p.is_recommended) || plans[0])}
            className="px-5 py-2.5 bg-terracotta hover:bg-terracotta-hover text-white rounded-lg text-xs font-semibold shrink-0 flex items-center gap-2"
          >
            <span>Activate Annual Plan</span>
            <ArrowRight size={14} />
          </button>
        )}
      </div>

      {/* 3-Tier Plans Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {plans.map((p) => {
          const basePrice = isFirstYear ? p.first_year_package_price : p.annual_price;
          const gstAmt = Math.round(basePrice * (p.gst_rate / 100) * 100) / 100;
          const totalAmt = Math.round((basePrice + gstAmt) * 100) / 100;

          return (
            <Card
              key={p.id}
              className={`flex flex-col justify-between relative ${
                p.is_recommended ? 'border-2 border-forest dark:border-sage' : ''
              }`}
            >
              {p.is_recommended && (
                <span className="absolute -top-3 right-4 bg-forest text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                  Recommended
                </span>
              )}

              <div>
                <h3 className="text-base font-bold text-heading">{p.name}</h3>
                <p className="text-xs text-subtext mt-1">{p.description}</p>

                <div className="my-4 p-3.5 rounded-xl bg-canvas border border-border space-y-1 text-xs">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-bold text-heading tabular-nums">
                      {formatCurrency(basePrice)}
                    </span>
                    <span className="text-subtext">+ {p.gst_rate}% GST</span>
                  </div>
                  {isFirstYear ? (
                    <div className="text-[11px] text-subtext space-y-0.5 pt-1 border-t border-border">
                      <div>
                        Setup {formatCurrency(p.onboarding_fee)} + Annual {formatCurrency(p.annual_price)}
                      </div>
                      <div className="font-semibold text-heading tabular-nums">
                        Total Payable: {formatCurrency(totalAmt)} • Renewal: {formatCurrency(p.annual_price)} + GST/yr
                      </div>
                    </div>
                  ) : (
                    <div className="text-[11px] text-heading font-semibold pt-1 border-t border-border tabular-nums">
                      Annual Renewal Total: {formatCurrency(totalAmt)}
                    </div>
                  )}
                </div>

                <ul className="space-y-2 text-xs text-heading mb-6">
                  {p.features?.map((f: string, idx: number) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check size={14} className="text-status-success shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => handleOpenRenewModal(p)}
                className={`w-full py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  p.is_recommended
                    ? 'bg-terracotta hover:bg-terracotta-hover text-white'
                    : 'bg-surface border border-border text-heading hover:bg-surface-secondary'
                }`}
              >
                <span>{isFirstYear ? `Select ${p.name} (1st Year)` : `Renew ${p.name}`}</span>
                <ArrowRight size={13} />
              </button>
            </Card>
          );
        })}
      </div>

      {/* Invoices */}
      <Card>
        <h3 className="text-sm font-bold text-heading mb-1">GST Tax Invoices</h3>
        <p className="text-xs text-subtext mb-4">
          Softrenix Technologies software subscription invoices (separate from restaurant customer bills)
        </p>

        {invoices.length === 0 ? (
          <div className="py-8 text-center text-xs text-subtext">
            <CreditCard size={26} className="mx-auto opacity-40 mb-2" />
            <p>No subscription invoices generated yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-subtext uppercase text-[10px]">
                  <th className="pb-2">Invoice #</th>
                  <th className="pb-2">Date</th>
                  <th className="pb-2">Subtotal</th>
                  <th className="pb-2">GST ({invoices[0]?.gst_rate || 18}%)</th>
                  <th className="pb-2">Total</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {invoices.map((inv: any) => (
                  <tr key={inv.id}>
                    <td className="py-2.5 font-bold text-heading">{inv.invoice_number}</td>
                    <td className="py-2.5 text-subtext">{inv.invoice_date}</td>
                    <td className="py-2.5 tabular-nums">{formatCurrency(inv.subtotal)}</td>
                    <td className="py-2.5 tabular-nums">{formatCurrency(inv.gst_amount)}</td>
                    <td className="py-2.5 font-bold text-heading tabular-nums">{formatCurrency(inv.total_amount)}</td>
                    <td className="py-2.5">
                      <span className="text-[10px] font-bold text-status-success bg-emerald-500/15 px-2 py-0.5 rounded-full uppercase">
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {selectedPlan && (
        <Modal
          isOpen={isRenewModalOpen}
          onClose={() => setIsRenewModalOpen(false)}
          title={`Checkout Summary — ${selectedPlan.name}`}
          description="Verify the exact breakdown before submitting your payment reference."
        >
          {successMsg ? (
            <div className="py-8 text-center space-y-2">
              <CheckCircle2 size={42} className="mx-auto text-status-success" />
              <h4 className="text-base font-bold text-heading">Payment Submitted</h4>
              <p className="text-xs text-subtext max-w-sm mx-auto">{successMsg}</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-canvas border border-border space-y-1.5 text-xs">
                {isFirstYear ? (
                  <>
                    <div className="flex justify-between text-subtext">
                      <span>Annual Subscription ({selectedPlan.name}):</span>
                      <span className="font-semibold text-heading tabular-nums">{formatCurrency(selectedPlan.annual_price)}</span>
                    </div>
                    <div className="flex justify-between text-subtext">
                      <span>One-Time Setup & Onboarding:</span>
                      <span className="font-semibold text-heading tabular-nums">{formatCurrency(selectedPlan.onboarding_fee)}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between text-subtext">
                    <span>Annual Renewal ({selectedPlan.name}):</span>
                    <span className="font-semibold text-heading tabular-nums">{formatCurrency(selectedPlan.annual_price)}</span>
                  </div>
                )}
                <div className="flex justify-between text-subtext">
                  <span>GST @ {modalGstRate}%:</span>
                  <span className="font-semibold text-heading tabular-nums">{formatCurrency(modalGstAmount)}</span>
                </div>
                <div className="pt-2 border-t border-border flex justify-between text-sm font-bold text-heading">
                  <span>Total Payable:</span>
                  <span className="text-terracotta tabular-nums">{formatCurrency(modalTotalPayable)}</span>
                </div>
              </div>

              {upiId ? (
                <div className="p-4 bg-canvas border border-border rounded-xl text-center space-y-2">
                  <span className="text-xs font-bold text-heading block">Scan & Pay via UPI</span>
                  {upiQrDataUrl && (
                    <img
                      src={upiQrDataUrl}
                      alt="UPI Payment QR"
                      className="w-44 h-44 mx-auto border border-border p-1.5 rounded-xl bg-white"
                    />
                  )}
                  <div className="inline-flex items-center gap-2 bg-surface border border-border px-3 py-1.5 rounded-lg text-xs">
                    <span className="font-mono text-heading">{upiId}</span>
                    <button type="button" onClick={handleCopyUpiId} aria-label="Copy UPI ID" className="text-forest dark:text-sage">
                      {copiedUpi ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-heading flex items-start gap-2">
                  <AlertCircle size={15} className="text-status-warning shrink-0 mt-0.5" />
                  <span>
                    Configure <span className="font-mono">TABLEFLOW_UPI_ID</span> in platform settings or environment to display the live UPI QR code. You can still submit a bank transfer reference below.
                  </span>
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">
                    UPI / Bank Reference / UTR Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    placeholder="e.g. 438927164928"
                    className="w-full h-10 px-3 text-xs bg-canvas border border-border rounded-lg font-mono text-heading"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Notes (Optional)</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Account holder or payment note"
                    className="w-full h-10 px-3 text-xs bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
                <button
                  type="button"
                  disabled={submitting || !transactionRef.trim()}
                  onClick={handleSubmitRenewal}
                  className="w-full h-10 bg-terracotta hover:bg-terracotta-hover text-white text-xs font-semibold rounded-lg disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Submit Payment Reference'}
                </button>
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
};

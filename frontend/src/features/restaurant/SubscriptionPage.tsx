import React, { useEffect, useState } from 'react';
import {
  CreditCard,
  Sparkles,
  Check,
  Download,
  AlertCircle,
  ArrowRight,
  Copy,
  QrCode,
  CheckCircle2,
  Building,
} from 'lucide-react';
import QRCode from 'qrcode';
import api from '../../services/api';
import { Plan } from '../../types';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { formatCurrency, formatDateTime } from '../../utils/format';
import { useAuthStore } from '../../stores/authStore';

export const SubscriptionPage: React.FC = () => {
  const { activeRestaurant } = useAuthStore();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Payment Modal States
  const [isRenewModalOpen, setIsRenewModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [transactionRef, setTransactionRef] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // QR Code & Copy UPI states
  const [upiQrDataUrl, setUpiQrDataUrl] = useState<string>('');
  const [copiedUpi, setCopiedUpi] = useState(false);

  const officialUpiId = 'softrenixtechnologies@upi';

  // 1st Year Package calculations
  const basePackagePrice = 5499.0;
  const gstRate = 18;
  const gstAmount = Math.round(basePackagePrice * 0.18 * 100) / 100; // 989.82
  const totalPayableAmount = basePackagePrice + gstAmount; // 6488.82

  const fetchSubscription = async () => {
    try {
      setLoading(true);
      const res = await api.get('/subscription');
      setData(res.data);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscription();
  }, []);

  // Generate UPI QR Code
  useEffect(() => {
    async function generateUpiQr() {
      const upiUrl = `upi://pay?pa=${officialUpiId}&pn=Softrenix%20Technologies&am=${totalPayableAmount}&cu=INR&tn=TableFlow%20QR%201st%20Year%20Subscription`;
      try {
        const url = await QRCode.toDataURL(upiUrl, {
          width: 320,
          margin: 2,
          color: {
            dark: '#162B20',
            light: '#FFFFFF',
          },
        });
        setUpiQrDataUrl(url);
      } catch (err) {
        console.error('Failed to generate UPI QR:', err);
      }
    }
    generateUpiQr();
  }, [totalPayableAmount]);

  const handleOpenRenewModal = (plan: Plan) => {
    setSelectedPlan(plan);
    setIsRenewModalOpen(true);
    setSuccessMsg(null);
  };

  const handleCopyUpiId = async () => {
    try {
      await navigator.clipboard.writeText(officialUpiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      prompt('Copy UPI ID:', officialUpiId);
    }
  };

  const handleSubmitRenewal = async () => {
    if (!selectedPlan || !transactionRef.trim()) return;
    try {
      setSubmitting(true);
      await api.post('/subscription/renew', {
        plan_id: selectedPlan.id,
        is_first_year: true, // During free trial, locked to 1st year package
        payment_method: 'upi',
        transaction_reference: transactionRef.trim(),
        notes: notes.trim() || undefined,
      });

      setSuccessMsg(
        'Payment submitted successfully! Softrenix operations desk will verify your UTR and activate your annual subscription.'
      );
      fetchSubscription();
      setTimeout(() => {
        setIsRenewModalOpen(false);
        setTransactionRef('');
        setNotes('');
      }, 3000);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Payment submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  const plans: Plan[] = data?.plans || [];
  const subscription = data?.subscription;
  const invoices = data?.invoices || [];
  const trialDaysRemaining = data?.trial_days_remaining || 0;
  const isTrial = data?.restaurant_status === 'trial' || subscription?.status === 'trial';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-heading">Subscription & Billing Management</h1>
        <p className="text-xs text-subtext mt-0.5">
          Manage your TableFlow software license, trial period, transparent GST invoicing, and UPI renewals
        </p>
      </div>

      {/* Trial Status Highlight Card */}
      <div className="bg-forest text-white rounded-2xl p-6 shadow-card border border-forest-light flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-terracotta bg-terracotta-light px-3 py-0.5 rounded-full inline-block mb-2 shadow-xs">
            Status: {isTrial ? '30-Day Free Trial Active' : 'Annual Software License Active'}
          </span>
          <h2 className="text-lg font-bold text-white">
            {isTrial
              ? `${trialDaysRemaining} Days Remaining in Your Free Restaurant Trial`
              : 'Commercial License Active — All Features Enabled'}
          </h2>
          <p className="text-xs text-gray-300 mt-1 max-w-xl leading-relaxed">
            {isTrial
              ? 'You are enjoying full access to digital menus, customer table ordering, real-time KDS, waiter calls, and daily analytics. Ready to lock in your 1st-year commercial package?'
              : 'Your restaurant has an active commercial TableFlow QR software license. Thank you for partnering with Softrenix Technologies.'}
          </p>
        </div>

        {plans.length > 0 && isTrial && (
          <button
            onClick={() => handleOpenRenewModal(plans[0])}
            className="px-5 py-2.5 bg-terracotta hover:bg-terracotta-hover text-white rounded-xl text-xs font-bold transition-all shadow-sm shrink-0 flex items-center gap-2"
          >
            <span>Activate 1-Year Package</span>
            <ArrowRight size={14} />
          </button>
        )}
      </div>

      {/* Commercial SaaS Plans Section */}
      <div>
        <div className="mb-4">
          <h3 className="text-sm font-bold text-heading">
            {isTrial ? '1st Year Activation Package (INR)' : 'Commercial Software License (INR)'}
          </h3>
          <p className="text-xs text-subtext">
            {isTrial
              ? 'Transparent 1st-year package including full software license, onboarding setup, and print-ready QR standees'
              : 'Commercial pricing engineered by Softrenix Technologies'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map((p) => {
            const isFeatured = p.code === 'tableflow_qr';

            // Exact calculation for 1st year package:
            const cardBasePrice = isTrial ? p.first_year_package_price : p.annual_price;
            const cardGst = Math.round(cardBasePrice * 0.18 * 100) / 100;
            const cardTotal = cardBasePrice + cardGst;

            return (
              <Card
                key={p.id}
                className={`flex flex-col justify-between relative ${
                  isFeatured ? 'border-2 border-forest ring-2 ring-forest/10' : ''
                }`}
              >
                {isFeatured && (
                  <span className="absolute -top-3 right-4 bg-forest text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-xs">
                    {isTrial ? 'Recommended 1st-Year Plan' : 'Current Active Plan'}
                  </span>
                )}

                <div>
                  <h4 className="text-base font-bold text-heading">{p.name}</h4>
                  <p className="text-xs text-subtext mt-1">{p.description}</p>

                  {/* Pricing Box: Under trial, ONLY show the 1st year package (no renewal price) */}
                  <div className="my-4 p-3.5 rounded-xl bg-canvas border border-border space-y-1">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-2xl font-black text-heading">
                        {formatCurrency(cardBasePrice)}
                      </span>
                      <span className="text-xs font-semibold text-subtext">+ 18% GST</span>
                    </div>

                    {isTrial ? (
                      /* STRICT REQUIREMENT: Only show 1st yr package when under free trial */
                      <div className="pt-1 border-t border-border/80">
                        <span className="text-[11px] font-bold text-forest block">
                          1st Year Package (Annual Software + Setup & Onboarding)
                        </span>
                        <div className="flex items-center justify-between text-[11px] font-semibold text-heading mt-1">
                          <span>Total with 18% GST:</span>
                          <span className="text-terracotta font-bold text-xs">
                            {formatCurrency(cardTotal)}
                          </span>
                        </div>
                      </div>
                    ) : (
                      /* If already subscribed, show renewal price */
                      <div className="pt-1 border-t border-border/80">
                        <span className="text-[11px] text-subtext block">
                          Annual Renewal Rate: ₹{p.annual_price} + 18% GST
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Features list */}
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
                  onClick={() => handleOpenRenewModal(p)}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 ${
                    isFeatured
                      ? 'bg-terracotta hover:bg-terracotta-hover text-white'
                      : 'bg-white border border-border text-heading hover:bg-canvas'
                  }`}
                >
                  <span>{isTrial ? 'Pay & Activate 1st Year' : `Renew ${p.name}`}</span>
                  <ArrowRight size={13} />
                </button>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Official Tax Invoices */}
      <Card>
        <h3 className="text-sm font-bold text-heading mb-1">GST Tax Invoices</h3>
        <p className="text-xs text-subtext mb-4">
          Official Softrenix Technologies invoices with GST breakdown for corporate tax filing
        </p>

        {invoices.length === 0 ? (
          <div className="py-8 text-center text-xs text-subtext">
            <CreditCard size={28} className="mx-auto opacity-30 mb-2" />
            <p>No billing invoices generated yet. Invoices appear automatically upon subscription activation.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-subtext uppercase font-semibold text-[10px]">
                  <th className="pb-2">Invoice #</th>
                  <th className="pb-2">Date</th>
                  <th className="pb-2">Subtotal</th>
                  <th className="pb-2">GST (18%)</th>
                  <th className="pb-2">Total Amount</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {invoices.map((inv: any) => (
                  <tr key={inv.id}>
                    <td className="py-2.5 font-bold text-heading">{inv.invoice_number}</td>
                    <td className="py-2.5 text-subtext">{inv.invoice_date}</td>
                    <td className="py-2.5">{formatCurrency(inv.subtotal)}</td>
                    <td className="py-2.5">{formatCurrency(inv.gst_amount)}</td>
                    <td className="py-2.5 font-bold text-heading">{formatCurrency(inv.total_amount)}</td>
                    <td className="py-2.5">
                      <span className="text-[10px] font-bold text-status-success bg-emerald-50 px-2 py-0.5 rounded-full">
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

      {/* Direct UPI Payment Modal with softrenixtechnologies@upi and proper breakdown */}
      {selectedPlan && (
        <Modal
          isOpen={isRenewModalOpen}
          onClose={() => setIsRenewModalOpen(false)}
          title={`Activate ${selectedPlan.name} — 1st Year Package`}
          description="Complete payment via UPI QR code or direct VPA transfer to Softrenix Technologies."
        >
          {successMsg ? (
            <div className="py-8 text-center space-y-2">
              <CheckCircle2 size={44} className="mx-auto text-emerald-600 mb-2" />
              <h4 className="text-base font-bold text-heading">Payment Submitted for Verification</h4>
              <p className="text-xs text-subtext max-w-sm mx-auto">{successMsg}</p>
            </div>
          ) : (
            <div className="space-y-4 pt-1">
              {/* Desired Amount with Proper Breakup (Actual Amt + GST) */}
              <div className="p-4 rounded-xl bg-canvas border border-border space-y-2.5">
                <span className="text-[10px] font-bold text-subtext uppercase tracking-wider block">
                  Official Billing & Tax Breakdown
                </span>

                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-subtext">
                    <span>TableFlow QR 1st Year License & Onboarding:</span>
                    <span className="font-semibold text-heading">{formatCurrency(basePackagePrice)}</span>
                  </div>
                  <div className="flex items-center justify-between text-subtext">
                    <span>Applicable GST @ 18% (CGST 9% + SGST 9%):</span>
                    <span className="font-semibold text-heading">{formatCurrency(gstAmount)}</span>
                  </div>
                  <div className="pt-2 border-t border-border flex items-center justify-between text-sm font-extrabold text-heading">
                    <span>Total Payable Amount:</span>
                    <span className="text-forest text-base">{formatCurrency(totalPayableAmount)}</span>
                  </div>
                </div>
              </div>

              {/* UPI QR Code Container [softrenixtechnologies@upi] */}
              <div className="p-4 bg-white border-2 border-forest/20 rounded-2xl text-center shadow-xs">
                <span className="text-xs font-bold text-heading block">
                  Scan & Pay using any UPI App
                </span>
                <span className="text-[10px] text-subtext block mt-0.5">
                  Google Pay • PhonePe • Paytm • BHIM • Cred • Any Banking UPI App
                </span>

                {upiQrDataUrl && (
                  <div className="my-3 flex justify-center">
                    <img
                      src={upiQrDataUrl}
                      alt="Softrenix Technologies UPI QR Code"
                      className="w-48 h-48 border border-border p-2 rounded-2xl shadow-xs"
                    />
                  </div>
                )}

                {/* Official UPI ID with 1-click Copy */}
                <div className="inline-flex items-center gap-2 bg-canvas border border-border px-3 py-1.5 rounded-lg text-xs">
                  <span className="text-subtext">UPI ID:</span>
                  <strong className="text-heading font-mono">{officialUpiId}</strong>
                  <button
                    type="button"
                    onClick={handleCopyUpiId}
                    className="p-1 text-forest hover:bg-forest/10 rounded transition-colors"
                    title="Copy UPI ID"
                  >
                    {copiedUpi ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                  </button>
                  {copiedUpi && <span className="text-[10px] text-emerald-600 font-bold">Copied!</span>}
                </div>
              </div>

              {/* UTR Input Form */}
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">
                    UPI Transaction ID / 12-Digit Bank UTR Number <span className="text-status-error">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 438927164928"
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-forest font-mono text-heading"
                  />
                  <span className="text-[10px] text-subtext mt-1 block">
                    Available in your UPI app payment receipt details immediately after transfer.
                  </span>
                </div>

                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">
                    Optional Notes / Restaurant Contact
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Paid from HDFC account ending in 4102"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full text-xs p-2 bg-canvas border border-border rounded-xl text-heading"
                  />
                </div>

                <button
                  type="button"
                  disabled={submitting || !transactionRef.trim()}
                  onClick={handleSubmitRenewal}
                  className="w-full py-3 bg-terracotta hover:bg-terracotta-hover text-white text-xs font-bold rounded-xl transition-all shadow-sm disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {submitting ? 'Submitting Payment...' : 'Submit Payment & Request Activation'}
                  <Check size={14} />
                </button>
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
};

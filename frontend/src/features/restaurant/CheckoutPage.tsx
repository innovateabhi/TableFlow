import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import QRCode from 'qrcode';
import { ArrowLeft, CheckCircle2, Copy, Download, ExternalLink, ShieldCheck, Tag, Upload } from 'lucide-react';
import api from '../../services/api';
import { Plan } from '../../types';
import { useAuthStore } from '../../stores/authStore';
import { formatCurrency } from '../../utils/format';
import { toast } from '../../components/common/Toast';
import { TableFlowLogo } from '../../components/common/TableFlowLogo';

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { activeRestaurant } = useAuthStore();

  const { data, isLoading } = useQuery({
    queryKey: ['subscription'],
    queryFn: async () => (await api.get('/subscription')).data,
  });

  const plans: Plan[] = data?.plans || [];
  const isFirstYear: boolean = data?.is_first_year_eligible ?? true;
  const upiId: string = data?.billing_config?.upi_id || '';
  const merchantName: string = data?.billing_config?.upi_merchant_name || 'Softrenix Technologies';

  const planCodeParam = searchParams.get('plan');
  const [selectedPlanCode, setSelectedPlanCode] = useState<string>(planCodeParam || 'professional');
  const selectedPlan =
    plans.find((p) => p.code.toLowerCase() === selectedPlanCode.toLowerCase()) || plans[1] || plans[0] || null;

  // Left-column billing fields
  const [billingAddress, setBillingAddress] = useState(activeRestaurant?.address || '');
  const [gstin, setGstin] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'bank_transfer'>('upi');
  const [acceptTerms, setAcceptTerms] = useState(true);

  // Coupon state
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    coupon_code: string;
    discount_amount: number;
    subtotal_after_discount: number;
    gst_amount: number;
    total_amount: number;
  } | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  // Step 2: Payment instructions + UTR submission
  const [showPaymentStep, setShowPaymentStep] = useState(false);
  const [checkoutOrder, setCheckoutOrder] = useState<any | null>(null);
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [upiQrDataUrl, setUpiQrDataUrl] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [transactionRef, setTransactionRef] = useState('');
  const [paidAtClaimed, setPaidAtClaimed] = useState('');
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Record checkout initiation once when loaded
  useEffect(() => {
    if (selectedPlan?.code) {
      api.post('/subscription/checkout-init', { plan_code: selectedPlan.code }).catch(() => {});
    }
  }, [selectedPlan?.code]);

  const setupFee = selectedPlan && isFirstYear ? Number(selectedPlan.onboarding_fee) : 0;
  const annualPrice = selectedPlan ? Number(selectedPlan.annual_price) : 0;
  const rawSubtotal = setupFee + annualPrice;
  const discountAmount = appliedCoupon ? appliedCoupon.discount_amount : 0;
  const subtotalAfterDiscount = appliedCoupon ? appliedCoupon.subtotal_after_discount : rawSubtotal;
  const gstRate = selectedPlan?.gst_rate ?? 18;
  const gstAmount = appliedCoupon
    ? appliedCoupon.gst_amount
    : Math.round(subtotalAfterDiscount * (gstRate / 100) * 100) / 100;
  const totalPayable = appliedCoupon
    ? appliedCoupon.total_amount
    : Math.round((subtotalAfterDiscount + gstAmount) * 100) / 100;

  useEffect(() => {
    const uri = checkoutOrder?.upi_uri;
    if (!uri || !showPaymentStep) {
      setUpiQrDataUrl('');
      return;
    }
    QRCode.toDataURL(uri, {
      width: 260,
      margin: 2,
      color: { dark: '#38291F', light: '#FFFFFF' },
    })
      .then(setUpiQrDataUrl)
      .catch(() => setUpiQrDataUrl(''));
  }, [checkoutOrder?.upi_uri, showPaymentStep]);

  const handleApplyCoupon = async () => {
    if (!selectedPlan || !couponInput.trim()) return;
    try {
      setApplyingCoupon(true);
      const res = await api.post('/subscription/coupon-preview', {
        plan_id: selectedPlan.id,
        coupon_code: couponInput.trim(),
        is_first_year: isFirstYear,
      });
      setAppliedCoupon(res.data);
      setCheckoutOrder(null);
      setShowPaymentStep(false);
      toast.success(`Coupon ${res.data.coupon_code} applied.`);
    } catch (err: any) {
      setAppliedCoupon(null);
      toast.error(err.response?.data?.message || 'Invalid or expired coupon.');
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleProceedToPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;
    if (!acceptTerms) {
      toast.error('Please accept the Terms & Conditions and Refund Policy to continue.');
      return;
    }
    try {
      setCreatingOrder(true);
      const res = await api.post('/subscription/checkout-order', {
        plan_id: selectedPlan.id,
        is_first_year: isFirstYear,
        payment_method: paymentMethod,
        coupon_code: appliedCoupon?.coupon_code || undefined,
        billing_address: billingAddress.trim() || undefined,
        gstin: gstin.trim() || undefined,
      });
      setCheckoutOrder(res.data.order);
      setShowPaymentStep(true);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not initialize payment order.');
    } finally {
      setCreatingOrder(false);
    }
  };

  const handleSubmitPaymentRef = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan || !checkoutOrder || !transactionRef.trim() || submitting) return;
    try {
      setSubmitting(true);
      const formData = new FormData();
      formData.append('transaction_reference', transactionRef.trim());
      if (paidAtClaimed) formData.append('paid_at_claimed', paidAtClaimed);
      if (notes.trim()) formData.append('notes', notes.trim());
      if (screenshotFile) formData.append('screenshot', screenshotFile);

      const res = await api.post(`/subscription/orders/${checkoutOrder.id}/submit-proof`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Payment reference submitted for verification.');
      navigate(
        `/app/subscription/status?state=pending&ref=${encodeURIComponent(
          res.data?.payment?.transaction_reference || transactionRef.trim()
        )}&plan=${encodeURIComponent(selectedPlan.name)}&amount=${encodeURIComponent(String(checkoutOrder.total_amount || totalPayable))}`
      );
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to submit payment reference.');
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-20 text-center text-xs text-subtext">Loading checkout...</div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Link
            to="/app/subscription"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-subtext hover:text-heading mb-1"
          >
            <ArrowLeft size={14} />
            <span>Back to Subscription Plans</span>
          </Link>
          <h1 className="text-2xl font-bold text-heading">Subscription Checkout</h1>
          <p className="text-xs text-subtext">
            Server-calculated INR pricing with GST invoice generation upon verification.
          </p>
        </div>
        <TableFlowLogo variant="auto" size="sm" showSubtitle={true} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Billing Details & Payment */}
        <div className="lg:col-span-7 bg-surface border border-border rounded-xl p-6 space-y-6">
          {/* Plan Switcher */}
          <div>
            <label className="text-xs font-bold text-heading uppercase tracking-wider block mb-2">
              Selected Plan
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {plans.map((p) => {
                const active = selectedPlan?.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedPlanCode(p.code);
                      setAppliedCoupon(null);
                      setShowPaymentStep(false);
                    }}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      active
                        ? 'border-forest bg-surface-secondary'
                        : 'border-border bg-canvas hover:bg-surface-secondary/50'
                    }`}
                  >
                    <span className="text-xs font-bold text-heading block">{p.name}</span>
                    <span className="text-[11px] text-subtext tabular-nums block">
                      {formatCurrency(p.annual_price)} + GST / year
                    </span>
                    {isFirstYear && (
                      <span className="text-[10px] text-terracotta font-medium tabular-nums block mt-0.5">
                        1st yr: {formatCurrency(p.first_year_package_price)} + GST
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {!showPaymentStep ? (
            <form onSubmit={handleProceedToPayment} className="space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-heading block mb-1">Restaurant Name</label>
                  <input
                    type="text"
                    readOnly
                    value={activeRestaurant?.name || ''}
                    className="w-full h-10 px-3 bg-surface-secondary border border-border rounded-lg text-heading opacity-80"
                  />
                </div>
                <div>
                  <label className="font-semibold text-heading block mb-1">GSTIN (Optional)</label>
                  <input
                    type="text"
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value)}
                    placeholder="e.g. 27ABCDE1234F1Z5"
                    className="w-full h-10 px-3 bg-canvas border border-border rounded-lg text-heading uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-heading block mb-1">Billing Address</label>
                <textarea
                  rows={2}
                  value={billingAddress}
                  onChange={(e) => setBillingAddress(e.target.value)}
                  placeholder="Registered restaurant billing address for GST invoice"
                  className="w-full p-3 bg-canvas border border-border rounded-lg text-heading"
                />
              </div>

              <div>
                <label className="font-semibold text-heading block mb-1.5">Payment Method</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('upi')}
                    className={`p-3 rounded-lg border text-left text-xs font-semibold ${
                      paymentMethod === 'upi'
                        ? 'border-forest bg-surface-secondary text-heading'
                        : 'border-border bg-canvas text-subtext'
                    }`}
                  >
                    UPI QR & Reference
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('bank_transfer')}
                    className={`p-3 rounded-lg border text-left text-xs font-semibold ${
                      paymentMethod === 'bank_transfer'
                        ? 'border-forest bg-surface-secondary text-heading'
                        : 'border-border bg-canvas text-subtext'
                    }`}
                  >
                    NEFT / IMPS Bank Transfer
                  </button>
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-subtext pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  className="mt-0.5 rounded border-border"
                />
                <span>
                  I agree to the Softrenix{' '}
                  <Link to="/terms" target="_blank" className="text-terracotta underline">
                    Terms & Conditions
                  </Link>{' '}
                  and{' '}
                  <Link to="/refund-policy" target="_blank" className="text-terracotta underline">
                    Refund & Cancellation Policy
                  </Link>
                  .
                </span>
              </label>

              <button
                type="submit"
                disabled={creatingOrder}
                className="w-full h-11 rounded-lg bg-forest hover:bg-forest-hover text-white font-semibold transition-colors disabled:opacity-50"
              >
                {creatingOrder ? 'Generating Payment Order...' : 'Proceed to Payment'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmitPaymentRef} className="space-y-5 text-xs sm:text-sm">
              <div className="p-4 rounded-xl bg-canvas border border-border flex flex-col sm:flex-row items-center gap-5">
                {paymentMethod === 'upi' && upiQrDataUrl && (
                  <img
                    src={upiQrDataUrl}
                    alt="Softrenix UPI QR Code"
                    className="w-44 h-44 rounded-lg border border-border bg-white p-1.5 shrink-0"
                  />
                )}
                <div className="space-y-2.5 text-xs flex-1 w-full">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-heading">
                      Pay {formatCurrency(checkoutOrder?.total_amount ?? totalPayable)} to {checkoutOrder?.merchant_name || merchantName}
                    </span>
                    {checkoutOrder?.order_reference && (
                      <span className="px-2 py-0.5 rounded bg-surface border border-border font-mono text-[11px] text-subtext">
                        {checkoutOrder.order_reference}
                      </span>
                    )}
                  </div>
                  {(checkoutOrder?.merchant_upi_id || upiId) && (
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="px-2.5 py-1 rounded bg-surface border border-border text-heading font-mono">
                        {checkoutOrder?.merchant_upi_id || upiId}
                      </code>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(checkoutOrder?.merchant_upi_id || upiId);
                          setCopiedUpi(true);
                          setTimeout(() => setCopiedUpi(false), 1800);
                        }}
                        className="px-2.5 py-1 rounded border border-border bg-surface text-heading hover:bg-surface-secondary inline-flex items-center gap-1"
                      >
                        {copiedUpi ? <CheckCircle2 size={12} className="text-status-success" /> : <Copy size={12} />}
                        <span>{copiedUpi ? 'Copied' : 'Copy UPI ID'}</span>
                      </button>
                      {checkoutOrder?.upi_uri && (
                        <a
                          href={checkoutOrder.upi_uri}
                          className="px-2.5 py-1 rounded bg-terracotta text-white hover:bg-terracotta-hover inline-flex items-center gap-1 font-semibold"
                        >
                          <ExternalLink size={12} />
                          <span>Open UPI App</span>
                        </a>
                      )}
                      {upiQrDataUrl && (
                        <a
                          href={upiQrDataUrl}
                          download={`TableFlow-${checkoutOrder?.order_reference || 'UPI'}.png`}
                          className="px-2.5 py-1 rounded border border-border bg-surface text-heading hover:bg-surface-secondary inline-flex items-center gap-1"
                        >
                          <Download size={12} />
                          <span>Download QR</span>
                        </a>
                      )}
                    </div>
                  )}
                  <p className="text-subtext leading-relaxed">
                    {data?.billing_config?.payment_instructions ||
                      'Scan the QR code with any UPI app and submit your 12-digit UTR / Transaction Reference below. Supporting details are verified manually against bank records before activation.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-heading block mb-1">
                    UTR / Transaction Reference Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    placeholder="Enter 12-digit bank/UPI reference ID"
                    className="w-full h-10 px-3 bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
                <div>
                  <label className="font-semibold text-heading block mb-1">
                    Payment Date &amp; Time (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={paidAtClaimed}
                    onChange={(e) => setPaidAtClaimed(e.target.value)}
                    className="w-full h-10 px-3 bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-heading block mb-1">
                    Payment Screenshot (Optional)
                  </label>
                  <label className="h-10 px-3 bg-canvas border border-border rounded-lg text-xs text-subtext flex items-center gap-2 cursor-pointer hover:bg-surface-secondary">
                    <Upload size={14} className="shrink-0" />
                    <span className="truncate">{screenshotFile ? screenshotFile.name : 'Upload PNG/JPG/WebP (max 4MB)'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => setScreenshotFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                </div>
                <div>
                  <label className="font-semibold text-heading block mb-1">Payment Notes (Optional)</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Paid via HDFC UPI"
                    className="w-full h-10 px-3 bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => setShowPaymentStep(false)}
                  className="sm:w-36 h-11 rounded-lg border border-border bg-canvas text-heading font-semibold"
                >
                  Edit Billing
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 h-11 rounded-lg bg-forest hover:bg-forest-hover text-white font-semibold disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Submit Payment Reference'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Right Column: Order Summary */}
        <div className="lg:col-span-5 bg-surface border border-border rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-heading border-b border-border pb-3">
            Order Summary
          </h2>

          {selectedPlan && (
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-subtext">Plan</span>
                <span className="font-bold text-heading">{selectedPlan.name} (1 Year)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-subtext">Annual Subscription</span>
                <span className="font-medium text-heading tabular-nums">
                  {formatCurrency(annualPrice)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-subtext">
                  {isFirstYear ? 'One-Time Setup & Training (Year 1)' : 'Setup Charges'}
                </span>
                <span className="font-medium text-heading tabular-nums">
                  {formatCurrency(setupFee)}
                </span>
              </div>
              <div className="flex justify-between pt-1 border-t border-border/60">
                <span className="text-subtext font-semibold">Subtotal</span>
                <span className="font-semibold text-heading tabular-nums">
                  {formatCurrency(rawSubtotal)}
                </span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-status-success font-semibold">
                  <span>Coupon Discount ({appliedCoupon?.coupon_code})</span>
                  <span className="tabular-nums">- {formatCurrency(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-subtext">GST ({gstRate}%)</span>
                <span className="font-medium text-heading tabular-nums">
                  {formatCurrency(gstAmount)}
                </span>
              </div>
              <div className="pt-3 border-t border-border flex justify-between text-base font-bold text-heading">
                <span>Total Payable</span>
                <span className="text-terracotta tabular-nums">{formatCurrency(totalPayable)}</span>
              </div>
              <p className="text-[11px] text-subtext pt-1 tabular-nums">
                Subsequent annual renewals: <strong>{formatCurrency(annualPrice)} + {gstRate}% GST / year</strong> (excludes setup charges).
              </p>
            </div>
          )}

          {/* Coupon Input */}
          <div className="pt-3 border-t border-border space-y-2">
            <label className="text-xs font-semibold text-heading flex items-center gap-1.5">
              <Tag size={13} className="text-terracotta" />
              <span>Have a Softrenix Coupon?</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Enter code"
                className="flex-1 h-9 px-3 text-xs bg-canvas border border-border rounded-lg text-heading uppercase"
              />
              <button
                type="button"
                disabled={applyingCoupon || !couponInput.trim()}
                onClick={handleApplyCoupon}
                className="px-3.5 h-9 rounded-lg border border-border bg-surface-secondary hover:bg-border text-xs font-semibold text-heading disabled:opacity-50"
              >
                {applyingCoupon ? '...' : 'Apply'}
              </button>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-canvas border border-border text-[11px] text-subtext flex items-start gap-2">
            <ShieldCheck size={15} className="text-status-success shrink-0 mt-0.5" />
            <span>
              All totals are validated on the backend. Subscriptions activate immediately after payment verification.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

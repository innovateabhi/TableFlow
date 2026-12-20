import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Sparkles,
  AlertCircle,
  Copy,
  Check,
  CheckCircle2,
  Lock,
  ArrowLeft,
  Building,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useAuthStore } from '../../stores/authStore';
import api from '../../services/api';
import { formatCurrency } from '../../utils/format';
import { TableFlowLogo } from '../../components/common/TableFlowLogo';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const [email, setEmail] = useState('owner@theolivebistro.com');
  const [password, setPassword] = useState('password123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Subscription Pending state if trial has expired after 30 days
  const [subscriptionPendingData, setSubscriptionPendingData] = useState<any>(null);
  const [upiQrDataUrl, setUpiQrDataUrl] = useState<string>('');
  const [transactionRef, setTransactionRef] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [paymentSubmitted, setPaymentSubmitted] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const officialUpiId = 'softrenixtechnologies@upi';
  const basePackagePrice = 5499.0;
  const gstAmount = 989.82;
  const totalPayableAmount = 6488.82;

  // Generate UPI QR when trial expired modal is triggered
  useEffect(() => {
    if (subscriptionPendingData) {
      const upiUrl = `upi://pay?pa=${officialUpiId}&pn=Softrenix%20Technologies&am=${totalPayableAmount}&cu=INR&tn=TableFlow%20QR%20Trial%20Activation`;
      QRCode.toDataURL(upiUrl, {
        width: 280,
        margin: 2,
        color: { dark: '#162B20', light: '#FFFFFF' },
      }).then((url) => setUpiQrDataUrl(url));
    }
  }, [subscriptionPendingData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await api.post('/auth/login', { email, password });
      setAuth(res.data);

      if (res.data.user.is_platform_admin) {
        navigate('/admin/dashboard');
      } else {
        navigate('/app/dashboard');
      }
    } catch (err: any) {
      if (err.response?.data?.subscription_pending) {
        setSubscriptionPendingData(err.response.data);
      } else {
        setError(err.response?.data?.message || 'Invalid email or password.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(officialUpiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      prompt('Copy UPI ID:', officialUpiId);
    }
  };

  const handleSubmitTrialPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transactionRef.trim() || !subscriptionPendingData?.restaurant?.id) return;

    try {
      setSubmittingPayment(true);
      await api.post('/public/subscription/submit-trial-payment', {
        restaurant_id: subscriptionPendingData.restaurant.id,
        transaction_reference: transactionRef.trim(),
        payment_method: 'upi',
      });
      setPaymentSubmitted(true);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Payment submission failed. Please verify your reference number.');
    } finally {
      setSubmittingPayment(false);
    }
  };

  const handleQuickLogin = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('password123');
    setSubscriptionPendingData(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex justify-center mb-5">
          <TableFlowLogo variant="light" size="lg" showSubtitle={true} />
        </Link>

        {subscriptionPendingData ? (
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 border border-amber-300 text-amber-900 rounded-full text-xs font-bold mb-2">
              <Lock size={12} className="text-amber-700" />
              <span>Subscription Pending</span>
            </div>
            <h2 className="text-xl font-extrabold text-heading">
              30-Day Free Trial Expired
            </h2>
            <p className="text-xs text-subtext mt-1">
              Please subscribe to the 1st-year package to reactivate your restaurant operations
            </p>
          </div>
        ) : (
          <div>
            <h2 className="text-xl font-bold text-heading">Sign in to your account</h2>
            <p className="text-xs text-subtext mt-1">
              Or{' '}
              <Link to="/register" className="text-terracotta font-semibold hover:underline">
                start your 30-day free restaurant trial
              </Link>
            </p>
          </div>
        )}
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white py-8 px-6 shadow-card rounded-2xl border border-border sm:px-8">
          {/* SUBSCRIPTION PENDING VIEW (AFTER 30 DAYS TRIAL EXPIRATION) */}
          {subscriptionPendingData ? (
            <div>
              {paymentSubmitted ? (
                <div className="text-center py-6 space-y-3">
                  <CheckCircle2 size={48} className="mx-auto text-emerald-600 mb-1" />
                  <h3 className="text-base font-bold text-heading">Payment Submitted Successfully</h3>
                  <p className="text-xs text-subtext leading-relaxed">
                    Thank you! Your UTR reference <strong className="font-mono text-heading">{transactionRef}</strong> has been received by Softrenix Technologies.
                  </p>
                  <p className="text-xs text-forest font-semibold bg-forest/5 p-3 rounded-xl border border-forest/10">
                    Our operations team will verify and activate your restaurant account within 15–30 minutes. You will then be able to log in normally.
                  </p>
                  <button
                    onClick={() => {
                      setSubscriptionPendingData(null);
                      setPaymentSubmitted(false);
                      setTransactionRef('');
                    }}
                    className="w-full mt-4 py-2.5 bg-forest hover:bg-forest-light text-white text-xs font-bold rounded-xl transition-all shadow-xs"
                  >
                    Return to Sign In
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Warning Notice */}
                  <div className="p-3.5 bg-amber-50/80 border border-amber-300 rounded-xl text-xs space-y-1">
                    <div className="flex items-center gap-1.5 text-amber-950 font-bold">
                      <AlertCircle size={15} className="text-amber-700 shrink-0" />
                      <span>{subscriptionPendingData.restaurant?.name || 'Your Restaurant'}</span>
                    </div>
                    <p className="text-amber-900 text-[11px] leading-relaxed">
                      Your 30-day complimentary trial concluded on{' '}
                      <strong>
                        {subscriptionPendingData.restaurant?.trial_ends_at
                          ? new Date(subscriptionPendingData.restaurant.trial_ends_at).toLocaleDateString('en-IN')
                          : 'recently'}
                      </strong>
                      . Access to your live order dashboard and QR menus is currently locked until annual subscription activation.
                    </p>
                  </div>

                  {/* Proper Tax & Pricing Breakup */}
                  <div className="p-3.5 bg-canvas rounded-xl border border-border text-xs space-y-1.5">
                    <span className="text-[10px] font-bold text-subtext uppercase tracking-wider block">
                      1st Year Package Breakdown (INR)
                    </span>
                    <div className="flex items-center justify-between text-subtext">
                      <span>1st Year License & Onboarding Setup:</span>
                      <span className="font-semibold text-heading">{formatCurrency(basePackagePrice)}</span>
                    </div>
                    <div className="flex items-center justify-between text-subtext">
                      <span>Applicable GST @ 18%:</span>
                      <span className="font-semibold text-heading">{formatCurrency(gstAmount)}</span>
                    </div>
                    <div className="pt-2 border-t border-border flex items-center justify-between text-sm font-extrabold text-heading">
                      <span>Total Amount Payable:</span>
                      <span className="text-forest text-base">{formatCurrency(totalPayableAmount)}</span>
                    </div>
                  </div>

                  {/* UPI QR Code Container [softrenixtechnologies@upi] */}
                  <div className="p-4 bg-white border border-border rounded-xl text-center space-y-2">
                    <span className="text-xs font-bold text-heading block">
                      Scan & Pay using any UPI App
                    </span>

                    {upiQrDataUrl && (
                      <div className="flex justify-center my-1">
                        <img
                          src={upiQrDataUrl}
                          alt="Softrenix UPI QR Code"
                          className="w-40 h-40 border border-border p-1.5 rounded-xl shadow-xs"
                        />
                      </div>
                    )}

                    <div className="inline-flex items-center gap-1.5 bg-canvas border border-border px-3 py-1.5 rounded-lg text-xs">
                      <span className="text-subtext">UPI:</span>
                      <strong className="font-mono text-heading">{officialUpiId}</strong>
                      <button
                        type="button"
                        onClick={handleCopyUpi}
                        className="p-0.5 text-forest hover:bg-forest/10 rounded"
                        title="Copy UPI ID"
                      >
                        {copiedUpi ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                      </button>
                      {copiedUpi && <span className="text-[10px] text-emerald-600 font-bold">Copied!</span>}
                    </div>
                  </div>

                  {/* UTR Input Form */}
                  <form onSubmit={handleSubmitTrialPayment} className="space-y-3">
                    <div>
                      <label className="text-xs font-semibold text-heading block mb-1">
                        UPI Reference ID / 12-Digit Bank UTR Number <span className="text-status-error">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. 438927164928"
                        value={transactionRef}
                        onChange={(e) => setTransactionRef(e.target.value)}
                        className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-forest font-mono text-heading"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submittingPayment || !transactionRef.trim()}
                      className="w-full py-2.5 bg-terracotta hover:bg-terracotta-hover text-white text-xs font-bold rounded-xl transition-all shadow-xs disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {submittingPayment ? 'Submitting Reference...' : 'Submit UTR & Activate Account'}
                      <Check size={14} />
                    </button>
                  </form>

                  <button
                    type="button"
                    onClick={() => setSubscriptionPendingData(null)}
                    className="w-full py-2 text-xs text-subtext hover:text-heading flex items-center justify-center gap-1 pt-1"
                  >
                    <ArrowLeft size={13} />
                    <span>Back to Standard Sign In</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* STANDARD LOGIN VIEW */
            <div>
              {error && (
                <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-status-error flex items-center gap-2">
                  <AlertCircle size={16} />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Email address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-forest"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-forest"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 bg-forest hover:bg-forest-light text-white text-xs font-bold rounded-xl transition-all shadow-xs disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? 'Authenticating...' : 'Sign In'}
                  <ArrowRight size={14} />
                </button>
              </form>

              {/* Quick Demo Account Selector */}
              <div className="mt-6 pt-5 border-t border-border">
                <span className="text-[10px] font-bold text-subtext uppercase tracking-wider block mb-2 text-center">
                  Quick 1-Click Demo Logins
                </span>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleQuickLogin('owner@theolivebistro.com')}
                    className="p-2 rounded-lg border border-border bg-canvas hover:bg-white text-left font-medium text-heading"
                  >
                    <span className="block font-bold">Restaurant Owner</span>
                    <span className="text-[10px] text-subtext truncate block">The Olive Bistro</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickLogin('kitchen@theolivebistro.com')}
                    className="p-2 rounded-lg border border-border bg-canvas hover:bg-white text-left font-medium text-heading"
                  >
                    <span className="block font-bold">Kitchen Chef</span>
                    <span className="text-[10px] text-subtext truncate block">KDS Station</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickLogin('waiter@theolivebistro.com')}
                    className="p-2 rounded-lg border border-border bg-canvas hover:bg-white text-left font-medium text-heading"
                  >
                    <span className="block font-bold">Floor Waiter</span>
                    <span className="text-[10px] text-subtext truncate block">Table Assistance</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickLogin('admin@softrenix.com')}
                    className="p-2 rounded-lg border border-terracotta/40 bg-terracotta-light text-left font-medium text-terracotta-dark"
                  >
                    <span className="block font-bold">Super Admin</span>
                    <span className="text-[10px] text-terracotta truncate block">Softrenix Console</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Clock,
  CreditCard,
  Download,
  FileText,
  LifeBuoy,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import api from '../../services/api';
import { Plan } from '../../types';
import { Card } from '../../components/common/Card';
import { formatCurrency, formatDateTime } from '../../utils/format';
import { useAuthStore } from '../../stores/authStore';

export const SubscriptionPage: React.FC = () => {
  const { activeRestaurant, setActiveRestaurant } = useAuthStore();

  const {
    data,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['subscription', activeRestaurant?.id],
    queryFn: async () => (await api.get('/subscription')).data,
  });

  const {
    data: fallbackPlansData,
    isError: plansError,
    refetch: refetchPlans,
  } = useQuery({
    queryKey: ['public-plans'],
    queryFn: async () => (await api.get('/public/plans')).data,
    enabled: !data?.plans || data.plans.length === 0,
  });

  // Synchronize global restaurant status (sidebar/topbar) with authoritative backend
  useEffect(() => {
    if (data?.restaurant_status && activeRestaurant && data.restaurant_status !== activeRestaurant.status) {
      setActiveRestaurant({
        ...activeRestaurant,
        status: data.restaurant_status,
        trial_ends_at: data.trial_ends_at || activeRestaurant.trial_ends_at,
      });
    }
  }, [data?.restaurant_status, data?.trial_ends_at, activeRestaurant, setActiveRestaurant]);

  const plans: Plan[] = (data?.plans?.length ? data.plans : fallbackPlansData?.plans) || [];
  const subscription = data?.subscription;
  const invoices: any[] = data?.invoices || [];
  const payments: any[] = data?.payments || [];
  const usage = data?.entitlement_usage;
  const pendingPayment = data?.pending_payment;

  const effectiveStatus: string = data?.effective_status || 'no_subscription';
  const isFirstYear: boolean = data?.is_first_year_eligible ?? true;
  const trialDaysTotal: number = data?.trial_days_total || 14;
  const trialDaysRemaining: number = data?.trial_days_remaining ?? 0;
  const trialProgressPct = Math.min(
    100,
    Math.max(0, Math.round(((trialDaysTotal - trialDaysRemaining) / trialDaysTotal) * 100))
  );

  const handleDownloadInvoice = async (invoiceId: number, invoiceNumber: string) => {
    try {
      const res = await api.get(`/subscription/invoices/${invoiceId}/pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${invoiceNumber}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // handled silently or toast
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-56 bg-surface-secondary rounded-lg animate-pulse" />
        <div className="h-36 bg-surface border border-border rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 bg-surface border border-border rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold text-heading">Subscription &amp; Billing</h1>
          <p className="text-xs text-subtext mt-0.5">
            Manage your TableFlow plan, free trial status, and GST tax invoices
          </p>
        </div>
        <Card className="p-8 text-center space-y-3 border-rose-500/30 bg-rose-500/5">
          <AlertCircle size={32} className="mx-auto text-status-error" />
          <h2 className="text-base font-bold text-heading">
            Unable to load subscription details. Please try again.
          </h2>
          <p className="text-xs text-subtext max-w-md mx-auto">
            We could not verify your live subscription status from the server. No active plan status is assumed until verified.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 px-4 h-10 rounded-lg bg-forest hover:bg-forest-hover text-white text-xs font-semibold"
          >
            <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
            <span>Retry</span>
          </button>
        </Card>
      </div>
    );
  }

  const formatDate = (val?: string | null) => (val ? val.substring(0, 10) : '—');

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-heading">Subscription &amp; Billing</h1>
          <p className="text-xs text-subtext mt-0.5">
            Manage your TableFlow plan, 14-day free trial status, and GST tax invoices
          </p>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          className="self-start inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border border-border bg-surface text-xs font-semibold text-heading hover:bg-surface-secondary"
        >
          <RefreshCw size={13} className={isFetching ? 'animate-spin' : ''} />
          <span>Refresh Status</span>
        </button>
      </div>

      {/* Authoritative Status Overview Card */}
      {effectiveStatus === 'active_trial' && (
        <Card className="p-6 border-l-4 border-l-terracotta bg-surface space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-terracotta text-white">
                  <Sparkles size={11} /> Active Free Trial
                </span>
                <span className="text-xs font-semibold text-heading">
                  {subscription?.plan?.name || 'Professional'} Tier Trial Access
                </span>
              </div>
              <h2 className="text-lg font-bold text-heading">
                {trialDaysRemaining} {trialDaysRemaining === 1 ? 'day' : 'days'} remaining in your 14-day free trial
              </h2>
              <p className="text-xs text-subtext">
                Trial started: <strong className="text-heading">{formatDate(data.trial_starts_at)}</strong> ·
                Trial expires: <strong className="text-heading">{formatDate(data.trial_ends_at)}</strong> ·
                No automatic charges at expiry.
              </p>
            </div>

            {plans.length > 0 && (
              <Link
                to={`/app/checkout?plan=${encodeURIComponent((plans.find((p) => p.is_recommended) || plans[0]).code)}`}
                className="px-5 h-10 bg-terracotta hover:bg-terracotta-hover text-white rounded-lg text-xs font-semibold inline-flex items-center gap-2 shrink-0 self-start md:self-auto"
              >
                <span>Choose Subscription Plan</span>
                <ArrowRight size={14} />
              </Link>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] text-subtext">
              <span>Trial Timeline</span>
              <span className="tabular-nums font-semibold text-heading">
                {trialDaysTotal - trialDaysRemaining} of {trialDaysTotal} days used
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-surface-secondary overflow-hidden">
              <div
                className="h-full bg-terracotta rounded-full transition-all"
                style={{ width: `${trialProgressPct}%` }}
              />
            </div>
          </div>
        </Card>
      )}

      {effectiveStatus === 'pending_verification' && pendingPayment && (
        <Card className="p-6 border-l-4 border-l-amber-500 bg-surface space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <Clock size={11} /> Payment Awaiting Verification
              </span>
              <h2 className="text-lg font-bold text-heading pt-1">
                {pendingPayment.plan?.name || 'Subscription'} payment is under review
              </h2>
              <p className="text-xs text-subtext">
                Order: <strong className="font-mono text-heading">{pendingPayment.order_reference || `#${pendingPayment.id}`}</strong> ·
                UTR: <strong className="font-mono text-heading">{pendingPayment.transaction_reference}</strong> ·
                Amount: <strong className="text-heading tabular-nums">{formatCurrency(pendingPayment.total_amount)}</strong> ·
                Submitted: <strong className="text-heading">{formatDateTime(pendingPayment.created_at)}</strong>
              </p>
            </div>
            <Link
              to="/app/support"
              className="px-4 h-9 rounded-lg border border-border bg-canvas text-xs font-semibold text-heading inline-flex items-center gap-1.5 shrink-0"
            >
              <LifeBuoy size={14} /> Contact Support
            </Link>
          </div>
        </Card>
      )}

      {(effectiveStatus === 'expired_trial' || effectiveStatus === 'expired_paid') && (
        <Card className="p-6 border-l-4 border-l-rose-600 bg-rose-500/5 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-rose-600 text-white">
                <AlertCircle size={11} /> {effectiveStatus === 'expired_trial' ? 'Free Trial Expired' : 'Subscription Expired'}
              </span>
              <h2 className="text-lg font-bold text-heading pt-1">
                Select a plan to restore full restaurant operations
              </h2>
              <p className="text-xs text-subtext">
                Expired on: <strong className="text-heading">{formatDate(effectiveStatus === 'expired_trial' ? data.trial_ends_at : data.subscription_ends_at)}</strong>.
                Your menu, tables, and historical orders remain preserved, and active dining sessions can still be settled in Billing.
              </p>
            </div>
            <Link
              to="/app/support"
              className="px-4 h-9 rounded-lg border border-border bg-surface text-xs font-semibold text-heading inline-flex items-center gap-1.5 shrink-0"
            >
              <LifeBuoy size={14} /> Contact Support
            </Link>
          </div>
        </Card>
      )}

      {effectiveStatus === 'suspended' && (
        <Card className="p-6 border-l-4 border-l-rose-600 bg-rose-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-rose-600 text-white">
              <ShieldAlert size={11} /> Account Suspended
            </span>
            <h2 className="text-base font-bold text-heading">Your restaurant account is currently suspended</h2>
            <p className="text-xs text-subtext">Please contact Softrenix Support for assistance and reactivation review.</p>
          </div>
          <Link to="/app/support" className="px-4 h-9 rounded-lg bg-forest text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0">
            <LifeBuoy size={14} /> Contact Support
          </Link>
        </Card>
      )}

      {effectiveStatus === 'active_paid' && subscription?.plan && (
        <Card className="p-6 border-l-4 border-l-emerald-600 bg-surface space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-600 text-white">
                <Check size={11} /> Active Subscription
              </span>
              <h2 className="text-lg font-bold text-heading pt-1">
                {subscription.plan.name} Plan — Annual Subscription Active
              </h2>
              <p className="text-xs text-subtext">
                Start: <strong className="text-heading">{formatDate(data.subscription_starts_at)}</strong> ·
                Expiry: <strong className="text-heading">{formatDate(data.subscription_ends_at)}</strong> ·
                Remaining: <strong className="text-heading tabular-nums">{data.subscription_days_remaining} days</strong> ·
                Annual Renewal: <strong className="text-heading tabular-nums">{formatCurrency(subscription.plan.annual_price)} + GST</strong>
              </p>
            </div>
            <Link
              to={`/app/checkout?plan=${encodeURIComponent(subscription.plan.code)}`}
              className="px-4 h-10 rounded-lg bg-forest hover:bg-forest-hover text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
            >
              <CreditCard size={14} /> Renew Subscription
            </Link>
          </div>
        </Card>
      )}

      {effectiveStatus === 'no_subscription' && (
        <Card className="p-6 border-l-4 border-l-amber-500 bg-surface">
          <h2 className="text-base font-bold text-heading">No Active Subscription Found</h2>
          <p className="text-xs text-subtext mt-1">
            Choose a TableFlow plan below to activate QR ordering, kitchen display, and billing for your restaurant.
          </p>
        </Card>
      )}

      {/* Current Entitlement Usage */}
      {usage && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Active Tables', used: usage.tables_used, limit: usage.tables_limit },
            { label: 'Waiter & Kitchen Staff', used: usage.waiter_kitchen_used, limit: usage.waiter_kitchen_limit },
            { label: 'Cashier Accounts', used: usage.cashiers_used, limit: usage.cashiers_limit },
            { label: 'Manager Accounts', used: usage.managers_used, limit: usage.managers_limit },
          ].map((u) => (
            <Card key={u.label} className="p-3.5">
              <span className="text-[11px] text-subtext block">{u.label}</span>
              <span className="text-base font-bold text-heading tabular-nums mt-0.5 block">
                {u.used} / {u.limit === null || u.limit === undefined ? 'Unlimited' : u.limit}
              </span>
            </Card>
          ))}
        </div>
      )}

      {/* Available Subscription Plans */}
      <div className="space-y-3">
        <div>
          <h2 className="text-base font-bold text-heading">
            {effectiveStatus === 'active_paid' ? 'Available Plans & Upgrades' : 'Choose Your Annual Plan'}
          </h2>
          <p className="text-xs text-subtext">
            {isFirstYear
              ? 'First-year subscriptions include a one-time setup & training fee. Subsequent annual renewals exclude setup fees.'
              : 'Annual renewal pricing excludes one-time setup fees.'}
          </p>
        </div>

        {plansError && plans.length === 0 ? (
          <Card className="p-6 text-center space-y-2">
            <p className="text-xs text-status-error font-semibold">Unable to load available subscription plans.</p>
            <button
              type="button"
              onClick={() => refetchPlans()}
              className="px-3 py-1.5 rounded-lg bg-forest text-white text-xs font-semibold inline-flex items-center gap-1"
            >
              <RefreshCw size={12} /> Retry Plans
            </button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {plans.map((p) => {
              const basePrice = isFirstYear ? p.first_year_package_price : p.annual_price;
              const gstAmt = Math.round(basePrice * (p.gst_rate / 100) * 100) / 100;
              const totalAmt = Math.round((basePrice + gstAmt) * 100) / 100;
              const isCurrentPaid = effectiveStatus === 'active_paid' && subscription?.plan?.id === p.id;

              return (
                <Card
                  key={p.id}
                  className={`flex flex-col justify-between relative ${
                    p.is_recommended ? 'border-2 border-terracotta' : ''
                  }`}
                >
                  {p.is_recommended && (
                    <span className="absolute -top-3 right-4 bg-terracotta text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                      Recommended
                    </span>
                  )}

                  <div>
                    <h3 className="text-base font-bold text-heading">{p.name}</h3>
                    <p className="text-xs text-subtext mt-1">{p.description}</p>

                    <div className="my-4 space-y-1">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-3xl font-extrabold text-heading tabular-nums">
                          {formatCurrency(p.annual_price)}
                        </span>
                        <span className="text-xs text-subtext">+ {p.gst_rate}% GST / year</span>
                      </div>
                      <p className="text-[11px] text-subtext tabular-nums">
                        {isFirstYear
                          ? 'Annual recurring charge (setup applies in Year 1 only)'
                          : `Renewal total incl. GST: ${formatCurrency(totalAmt)}`}
                      </p>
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

                  <div className="space-y-3">
                    {isFirstYear && (
                      <div className="p-3 rounded-xl bg-canvas border border-border text-xs space-y-0.5">
                        <div className="font-semibold text-subtext">First-year subscription</div>
                        <div className="font-bold text-heading tabular-nums">
                          {formatCurrency(p.first_year_package_price)} + GST ({formatCurrency(totalAmt)} payable)
                        </div>
                        <div className="text-[11px] text-subtext tabular-nums">
                          Includes {formatCurrency(p.onboarding_fee)} one-time setup &amp; training.
                        </div>
                      </div>
                    )}

                    <Link
                      to={`/app/checkout?plan=${encodeURIComponent(p.code)}`}
                      className={`w-full py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                        p.is_recommended
                          ? 'bg-terracotta hover:bg-terracotta-hover text-white'
                          : 'bg-forest hover:bg-forest-hover text-white'
                      }`}
                    >
                      <span>
                        {isCurrentPaid
                          ? `Renew ${p.name}`
                          : effectiveStatus === 'active_paid'
                          ? `Switch / Upgrade to ${p.name}`
                          : `Choose ${p.name}`}
                      </span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Payment & Invoice History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h2 className="text-sm font-bold text-heading mb-3 flex items-center gap-2">
            <CreditCard size={15} className="text-terracotta" />
            <span>Payment History</span>
          </h2>
          {payments.length === 0 ? (
            <p className="text-xs text-subtext py-6 text-center">No subscription payments recorded yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {payments.map((pay) => (
                <div key={pay.id} className="p-3 rounded-xl bg-canvas border border-border flex items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-heading block">
                      {pay.plan?.name || 'Plan'} · {pay.order_reference || `#${pay.id}`}
                    </span>
                    <span className="text-[11px] text-subtext font-mono">
                      UTR: {pay.transaction_reference || 'N/A'} · {formatDateTime(pay.created_at)}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-bold text-heading tabular-nums block">{formatCurrency(pay.total_amount)}</span>
                    <span className="text-[10px] font-semibold uppercase text-terracotta">{pay.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="text-sm font-bold text-heading mb-3 flex items-center gap-2">
            <FileText size={15} className="text-forest" />
            <span>Tax Invoices</span>
          </h2>
          {invoices.length === 0 ? (
            <p className="text-xs text-subtext py-6 text-center">Official GST invoices appear here after payment verification.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {invoices.map((inv) => (
                <div key={inv.id} className="p-3 rounded-xl bg-canvas border border-border flex items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-heading block">{inv.invoice_number}</span>
                    <span className="text-[11px] text-subtext">{formatDateTime(inv.invoice_date || inv.created_at)}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-bold text-heading tabular-nums">{formatCurrency(inv.total_amount)}</span>
                    <button
                      type="button"
                      onClick={() => handleDownloadInvoice(inv.id, inv.invoice_number)}
                      className="px-2.5 py-1.5 rounded-lg border border-border bg-surface text-heading hover:bg-surface-secondary inline-flex items-center gap-1"
                    >
                      <Download size={12} /> PDF
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

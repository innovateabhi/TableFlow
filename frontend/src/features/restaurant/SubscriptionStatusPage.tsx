import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { CheckCircle2, Clock, Download, ArrowRight } from 'lucide-react';
import api from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import { formatCurrency, formatDateTime } from '../../utils/format';
import { scaleVariants } from '../../utils/motion';
import { TableFlowLogo } from '../../components/common/TableFlowLogo';

export const SubscriptionStatusPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { activeRestaurant } = useAuthStore();

  const stateParam = searchParams.get('state');
  const refParam = searchParams.get('ref');
  const planParam = searchParams.get('plan');
  const amountParam = searchParams.get('amount');

  const { data } = useQuery({
    queryKey: ['subscription'],
    queryFn: async () => (await api.get('/subscription')).data,
  });

  const subscription = data?.subscription;
  const latestInvoice = (data?.invoices || [])[0];
  const latestPayment = (data?.payments || [])[0];

  const isPending =
    stateParam === 'pending' ||
    (subscription?.status !== 'active' && latestPayment?.status === 'pending_verification');

  if (isPending) {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <motion.div
          variants={scaleVariants}
          initial="hidden"
          animate="visible"
          className="bg-surface border border-border rounded-xl p-6 sm:p-8 shadow-card text-center space-y-5"
        >
          <div className="flex justify-center">
            <TableFlowLogo variant="auto" size="sm" showSubtitle={true} />
          </div>
          <div className="w-14 h-14 rounded-full bg-amber-500/15 text-status-warning flex items-center justify-center mx-auto">
            <Clock size={28} />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-status-warning">
              Pending Verification
            </span>
            <h1 className="text-2xl font-bold text-heading">
              Payment Reference Received
            </h1>
            <p className="text-sm text-subtext max-w-md mx-auto">
              Your payment reference has been recorded. Softrenix Technologies will verify the transaction and activate your subscription shortly.
            </p>
          </div>

          <div className="bg-canvas border border-border rounded-xl p-4 text-xs space-y-2 text-left max-w-md mx-auto">
            <div className="flex justify-between">
              <span className="text-subtext">Restaurant</span>
              <span className="font-semibold text-heading">{activeRestaurant?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-subtext">Plan</span>
              <span className="font-semibold text-heading">
                {planParam || subscription?.plan?.name || 'Selected Plan'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-subtext">Transaction Reference</span>
              <span className="font-mono font-semibold text-heading">
                {refParam || latestPayment?.transaction_reference || '—'}
              </span>
            </div>
            {(amountParam || latestPayment?.total_amount) && (
              <div className="flex justify-between">
                <span className="text-subtext">Submitted Amount</span>
                <span className="font-bold text-heading tabular-nums">
                  {formatCurrency(Number(amountParam || latestPayment?.total_amount))}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/onboarding"
              className="px-5 py-2.5 rounded-lg bg-forest hover:bg-forest-hover text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <span>Continue Setup</span>
              <ArrowRight size={14} />
            </Link>
            <Link
              to="/app/dashboard"
              className="px-5 py-2.5 rounded-lg border border-border bg-canvas hover:bg-surface-secondary text-heading text-xs font-semibold"
            >
              Go to Dashboard
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-8">
      <motion.div
        variants={scaleVariants}
        initial="hidden"
        animate="visible"
        className="bg-surface border border-border rounded-xl p-6 sm:p-8 shadow-card text-center space-y-5"
      >
        <div className="flex justify-center">
          <TableFlowLogo variant="auto" size="sm" showSubtitle={true} />
        </div>
        <div className="w-14 h-14 rounded-full bg-emerald-500/15 text-status-success flex items-center justify-center mx-auto">
          <CheckCircle2 size={30} />
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-wider text-status-success">
            Subscription Active
          </span>
          <h1 className="text-2xl font-bold text-heading">
            Welcome to TableFlow {subscription?.plan?.name}
          </h1>
          <p className="text-sm text-subtext">
            Your subscription for <strong>{activeRestaurant?.name}</strong> is verified and active.
          </p>
        </div>

        <div className="bg-canvas border border-border rounded-xl p-4 text-xs space-y-2 text-left max-w-md mx-auto">
          <div className="flex justify-between">
            <span className="text-subtext">Restaurant</span>
            <span className="font-semibold text-heading">{activeRestaurant?.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-subtext">Selected Plan</span>
            <span className="font-semibold text-heading">{subscription?.plan?.name || 'Active'}</span>
          </div>
          {subscription?.starts_at && (
            <div className="flex justify-between">
              <span className="text-subtext">Start Date</span>
              <span className="font-medium text-heading">{formatDateTime(subscription.starts_at)}</span>
            </div>
          )}
          {subscription?.ends_at && (
            <div className="flex justify-between">
              <span className="text-subtext">Renewal Date</span>
              <span className="font-medium text-heading">{formatDateTime(subscription.ends_at)}</span>
            </div>
          )}
          {latestInvoice && (
            <>
              <div className="flex justify-between">
                <span className="text-subtext">Invoice Number</span>
                <span className="font-mono font-semibold text-heading">{latestInvoice.invoice_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-subtext">Amount Paid</span>
                <span className="font-bold text-heading tabular-nums">
                  {formatCurrency(latestInvoice.total_amount)}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          {latestInvoice && (
            <a
              href={`/api/v1/subscription/invoices/${latestInvoice.id}/pdf`}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2.5 rounded-lg border border-border bg-canvas hover:bg-surface-secondary text-heading text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download size={14} />
              <span>Download Invoice</span>
            </a>
          )}
          <Link
            to="/onboarding"
            className="px-5 py-2.5 rounded-lg bg-forest hover:bg-forest-hover text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <span>Continue Setup</span>
            <ArrowRight size={14} />
          </Link>
          <Link
            to="/app/dashboard"
            className="px-4 py-2.5 rounded-lg border border-border bg-surface hover:bg-surface-secondary text-heading text-xs font-semibold"
          >
            Go to Dashboard
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

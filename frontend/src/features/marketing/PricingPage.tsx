import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Check, Sparkles, ArrowRight } from 'lucide-react';
import { MarketingLayout } from './MarketingLayout';
import api from '../../services/api';
import { Plan } from '../../types';
import { formatCurrency } from '../../utils/format';
import { trackConversionEvent } from '../../utils/analytics';
import { staggerContainerVariants, staggerItemVariants, VIEWPORT_ONCE } from '../../utils/motion';
import { useAuthStore } from '../../stores/authStore';

export const PricingPage: React.FC = () => {
  const { token } = useAuthStore();

  useEffect(() => {
    trackConversionEvent('pricing_page_viewed');
    api.post('/public/acquisition-event', { event_type: 'pricing_visit' }).catch(() => {});
  }, []);
  const { data, isLoading } = useQuery({
    queryKey: ['public-plans'],
    queryFn: async () => {
      const res = await api.get('/public/plans');
      return res.data;
    },
  });

  const plans: Plan[] = data?.plans || [];
  const trialDays: number = data?.trial_days || 14;
  const gstRate: number = data?.gst_rate || 18;

  return (
    <MarketingLayout>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-secondary border border-border text-xs font-semibold text-forest dark:text-sage">
            <Sparkles size={13} />
            <span>{trialDays}-Day Free Trial • No Credit Card Required</span>
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-heading">
            Transparent Restaurant SaaS Pricing
          </h1>
          <p className="text-sm sm:text-base text-subtext">
            All plans include unlimited food orders and zero per-order commission. Prices below are in INR and exclude {gstRate}% GST.
          </p>
        </div>

        {isLoading ? (
          <div className="py-16 text-center text-sm text-subtext">Loading subscription plans...</div>
        ) : (
          <motion.div
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
            className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch"
          >
            {plans.map((plan) => {
              const firstYearGst = Math.round(plan.first_year_package_price * (gstRate / 100) * 100) / 100;
              const firstYearTotal = plan.first_year_package_price + firstYearGst;
              const renewalGst = Math.round(plan.annual_price * (gstRate / 100) * 100) / 100;
              const renewalTotal = plan.annual_price + renewalGst;

              return (
                <motion.div
                  key={plan.id}
                  variants={staggerItemVariants}
                  className={`bg-surface rounded-xl p-6 shadow-card flex flex-col justify-between transition-[border-color,box-shadow] duration-200 hover:shadow-elevated ${
                    plan.is_recommended
                      ? 'border-2 border-forest dark:border-sage ring-1 ring-forest/15'
                      : 'border border-border hover:border-terracotta/40'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-xl font-bold text-heading">{plan.name}</h2>
                      {plan.is_recommended && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-forest text-white">
                          Recommended
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-subtext leading-relaxed">{plan.description}</p>

                    {/* Primary Annual Price */}
                    <div className="pt-1">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-3xl font-extrabold text-heading tabular-nums">
                          {formatCurrency(plan.annual_price)}
                        </span>
                        <span className="text-xs font-medium text-subtext">+ {gstRate}% GST / year</span>
                      </div>
                      <p className="text-[11px] text-subtext mt-1 tabular-nums">
                        Subsequent annual renewals: {formatCurrency(plan.annual_price)} + GST ({formatCurrency(renewalTotal)} incl. GST)
                      </p>
                    </div>

                    {/* Explicit Plan Limits */}
                    <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                      <div className="p-2 rounded-lg bg-surface-secondary border border-border">
                        <span className="font-bold text-heading block tabular-nums">{plan.max_outlets}</span>
                        <span className="text-subtext">Outlet{plan.max_outlets > 1 ? 's' : ''}</span>
                      </div>
                      <div className="p-2 rounded-lg bg-surface-secondary border border-border">
                        <span className="font-bold text-heading block tabular-nums">
                          {plan.max_tables === null ? 'Unlimited' : plan.max_tables}
                        </span>
                        <span className="text-subtext">Active Tables</span>
                      </div>
                      <div className="p-2 rounded-lg bg-surface-secondary border border-border">
                        <span className="font-bold text-heading block tabular-nums">
                          {plan.max_waiter_kitchen === null || plan.max_waiter_kitchen === undefined
                            ? 'Unlimited'
                            : plan.max_waiter_kitchen}
                        </span>
                        <span className="text-subtext">Waiter &amp; KDS</span>
                      </div>
                    </div>

                    <ul className="space-y-2 text-xs text-heading pt-1">
                      {plan.features?.map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Check size={14} className="text-status-success shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 space-y-3">
                    {/* Compact First-Year Info Box */}
                    <div className="p-3.5 rounded-xl bg-canvas border border-border text-xs space-y-0.5">
                      <div className="font-semibold text-subtext">First-year subscription</div>
                      <div className="text-sm font-bold text-heading tabular-nums">
                        {formatCurrency(plan.first_year_package_price)} + GST{' '}
                        <span className="text-[11px] font-medium text-subtext">
                          ({formatCurrency(firstYearTotal)} incl. {gstRate}% GST)
                        </span>
                      </div>
                      <div className="text-[11px] text-subtext tabular-nums">
                        Includes {formatCurrency(plan.onboarding_fee)} one-time setup &amp; training.
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Link
                        to={
                          token
                            ? `/app/checkout?plan=${encodeURIComponent(plan.code)}`
                            : `/register?intent=subscribe&plan=${encodeURIComponent(plan.code)}`
                        }
                        className={`w-full py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all duration-150 active:scale-[0.98] ${
                          plan.is_recommended
                            ? 'bg-forest hover:bg-forest-hover text-white'
                            : 'bg-terracotta hover:bg-terracotta-hover text-white'
                        }`}
                      >
                        <span>Choose {plan.name}</span>
                        <ArrowRight size={14} />
                      </Link>
                      <Link
                        to={`/register?plan=${encodeURIComponent(plan.code)}`}
                        onClick={() => trackConversionEvent('start_free_trial_click', { location: `pricing_${plan.code}` })}
                        className="w-full py-2 rounded-lg border border-border bg-canvas hover:bg-surface-secondary text-heading text-xs font-semibold flex items-center justify-center transition-colors"
                      >
                        Start {trialDays}-Day Free Trial
                      </Link>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}

        {/* Feature Comparison Table */}
        {plans.length > 0 && (
          <div className="bg-surface border border-border rounded-xl p-6 shadow-card overflow-x-auto">
            <h2 className="text-lg font-bold text-heading mb-4">Plan Limits Comparison</h2>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-subtext uppercase">
                  <th className="py-2.5 pr-4">Capability</th>
                  {plans.map((p) => (
                    <th key={p.id} className="py-2.5 px-4 font-bold text-heading">{p.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr>
                  <td className="py-3 pr-4 font-medium text-heading">Restaurant Outlets</td>
                  {plans.map((p) => <td key={p.id} className="py-3 px-4 tabular-nums">{p.max_outlets}</td>)}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-heading">Active Tables</td>
                  {plans.map((p) => <td key={p.id} className="py-3 px-4 tabular-nums">{p.max_tables ?? 'Unlimited'}</td>)}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-heading">Waiter &amp; Kitchen (Combined)</td>
                  {plans.map((p) => (
                    <td key={p.id} className="py-3 px-4 tabular-nums">
                      {p.max_waiter_kitchen === null || p.max_waiter_kitchen === undefined
                        ? 'Unlimited'
                        : `Up to ${p.max_waiter_kitchen}`}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-heading">Cashier Accounts</td>
                  {plans.map((p) => (
                    <td key={p.id} className="py-3 px-4 tabular-nums">
                      {p.max_cashiers === null || p.max_cashiers === undefined ? 'Unlimited' : `Up to ${p.max_cashiers}`}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-heading">Manager Accounts</td>
                  {plans.map((p) => (
                    <td key={p.id} className="py-3 px-4 tabular-nums">
                      {p.max_managers === null || p.max_managers === undefined ? 'Unlimited' : `Up to ${p.max_managers}`}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-heading">One-Time Setup Fee</td>
                  {plans.map((p) => <td key={p.id} className="py-3 px-4 tabular-nums">{formatCurrency(p.onboarding_fee)}</td>)}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-heading">Annual Renewal (excl. GST)</td>
                  {plans.map((p) => <td key={p.id} className="py-3 px-4 tabular-nums">{formatCurrency(p.annual_price)}</td>)}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-heading">First-Year Total (excl. GST)</td>
                  {plans.map((p) => <td key={p.id} className="py-3 px-4 font-bold tabular-nums">{formatCurrency(p.first_year_package_price)}</td>)}
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Setup Charge Inclusions */}
        <div className="bg-surface border border-border rounded-xl p-6 sm:p-8 shadow-card space-y-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-terracotta">
              One-Time First-Year Setup
            </span>
            <h2 className="text-lg font-bold text-heading mt-1">
              What is included in the first-year setup & onboarding charge?
            </h2>
            <p className="text-xs text-subtext mt-1">
              The one-time setup fee is charged only during initial subscription activation and is excluded from subsequent annual renewals.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-heading">
            {[
              'Restaurant onboarding',
              'Initial restaurant branding',
              'Digital menu configuration',
              'Table QR code generation',
              'Staff account configuration',
              'Basic staff & owner training',
              'Initial system configuration',
              'Deployment assistance',
            ].map((inc) => (
              <div key={inc} className="p-3 rounded-lg bg-canvas border border-border flex items-center gap-2">
                <Check size={14} className="text-status-success shrink-0" />
                <span>{inc}</span>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-subtext">
            Note: Physical QR table stands, thermal printers, POS hardware, and additional custom development services are not included automatically.
          </p>
        </div>
      </section>
    </MarketingLayout>
  );
};

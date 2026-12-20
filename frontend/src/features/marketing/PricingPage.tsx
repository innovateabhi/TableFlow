import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Check, Sparkles, ArrowRight } from 'lucide-react';
import { MarketingLayout } from './MarketingLayout';
import api from '../../services/api';
import { Plan } from '../../types';
import { formatCurrency } from '../../utils/format';

export const PricingPage: React.FC = () => {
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
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {plans.map((plan) => {
              const firstYearGst = Math.round(plan.first_year_package_price * (gstRate / 100) * 100) / 100;
              const firstYearTotal = plan.first_year_package_price + firstYearGst;
              const renewalGst = Math.round(plan.annual_price * (gstRate / 100) * 100) / 100;
              const renewalTotal = plan.annual_price + renewalGst;

              return (
                <div
                  key={plan.id}
                  className={`bg-surface rounded-xl p-6 shadow-card flex flex-col justify-between ${
                    plan.is_recommended
                      ? 'border-2 border-forest dark:border-sage ring-1 ring-forest/15'
                      : 'border border-border'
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

                    {/* Detailed Price & GST Breakdown */}
                    <div className="p-4 rounded-xl bg-canvas border border-border space-y-2 text-xs">
                      <div className="flex items-baseline justify-between">
                        <span className="text-subtext">First-Year Total (excl. GST)</span>
                        <span className="text-2xl font-bold text-heading tabular-nums">
                          {formatCurrency(plan.first_year_package_price)}
                        </span>
                      </div>
                      <div className="flex justify-between text-subtext">
                        <span>Annual subscription:</span>
                        <span className="font-medium text-heading tabular-nums">{formatCurrency(plan.annual_price)}</span>
                      </div>
                      <div className="flex justify-between text-subtext">
                        <span>One-time setup charge:</span>
                        <span className="font-medium text-heading tabular-nums">{formatCurrency(plan.onboarding_fee)}</span>
                      </div>
                      <div className="flex justify-between text-subtext">
                        <span>GST @ {gstRate}% (1st year):</span>
                        <span className="font-medium text-heading tabular-nums">{formatCurrency(firstYearGst)}</span>
                      </div>
                      <div className="pt-2 border-t border-border flex justify-between font-bold text-heading">
                        <span>1st Year Payable (incl. GST):</span>
                        <span className="text-terracotta tabular-nums">{formatCurrency(firstYearTotal)}</span>
                      </div>
                      <div className="pt-1 text-[11px] text-subtext tabular-nums">
                        Annual renewal from Year 2: <strong>{formatCurrency(plan.annual_price)} + {gstRate}% GST</strong> ({formatCurrency(renewalTotal)} total)
                      </div>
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
                        <span className="font-bold text-heading block tabular-nums">{plan.max_staff}</span>
                        <span className="text-subtext">Staff Accounts</span>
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

                  <Link
                    to="/register"
                    className={`mt-6 w-full py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      plan.is_recommended
                        ? 'bg-forest hover:bg-forest-hover text-white'
                        : 'bg-terracotta hover:bg-terracotta-hover text-white'
                    }`}
                  >
                    <span>Start {trialDays}-Day Free Trial</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              );
            })}
          </div>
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
                  <td className="py-3 pr-4 font-medium text-heading">Staff Accounts (excl. owner)</td>
                  {plans.map((p) => <td key={p.id} className="py-3 px-4 tabular-nums">{p.max_staff}</td>)}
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
      </section>
    </MarketingLayout>
  );
};

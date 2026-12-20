import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { MarketingLayout } from './MarketingLayout';

interface LegalPolicyPageProps {
  policyType: 'privacy' | 'terms' | 'refund';
}

export const LegalPolicyPage: React.FC<LegalPolicyPageProps> = ({ policyType }) => {
  const titles = {
    privacy: 'Privacy Policy',
    terms: 'Terms and Conditions',
    refund: 'Subscription and Refund Information',
  };

  return (
    <MarketingLayout>
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-terracotta">
            TableFlow — By Softrenix Technologies
          </span>
          <h1 className="text-3xl font-bold text-heading mt-1">{titles[policyType]}</h1>
        </div>

        <div className="p-4 rounded-xl border border-amber-500/40 bg-amber-500/10 flex items-start gap-3 text-xs text-heading">
          <AlertTriangle size={18} className="text-status-warning shrink-0 mt-0.5" />
          <div>
            <strong>Draft Notice for Legal Review:</strong> This policy document is a structured placeholder prepared for Softrenix Technologies and must be reviewed and approved by legal counsel prior to commercial publication on{' '}
            <span className="font-mono">https://tableflow.softrenix.com</span>.
          </div>
        </div>

        <div className="bg-surface border border-border rounded-xl p-6 sm:p-8 space-y-5 text-sm text-subtext leading-relaxed">
          {policyType === 'privacy' && (
            <>
              <h2 className="text-base font-bold text-heading">1. Data Collected</h2>
              <p>
                TableFlow collects restaurant business details, authorized staff account credentials, menu catalogs, and dine-in order records required to operate QR menu ordering and restaurant backoffice portals.
              </p>
              <h2 className="text-base font-bold text-heading">2. Tenant Isolation</h2>
              <p>
                Each restaurant tenant's operational data, menus, tables, and orders are logically isolated at the backend and database query layers.
              </p>
              <h2 className="text-base font-bold text-heading">3. Data Retention</h2>
              <p>
                Expired trial or subscription accounts retain their menu, table, and historical order records for a configurable retention window so owners can renew or export historical reports.
              </p>
            </>
          )}

          {policyType === 'terms' && (
            <>
              <h2 className="text-base font-bold text-heading">1. SaaS Platform License</h2>
              <p>
                Softrenix Technologies grants subscribing hospitality businesses a non-exclusive, non-transferable license to use TableFlow in accordance with their active plan limits (outlets, tables, and staff accounts).
              </p>
              <h2 className="text-base font-bold text-heading">2. Restaurant Responsibility</h2>
              <p>
                Restaurants are solely responsible for the accuracy of their menu prices, allergen disclosures, food preparation, and applicable food-service GST billing to dining guests.
              </p>
              <h2 className="text-base font-bold text-heading">3. Acceptable Use</h2>
              <p>
                Attempting cross-tenant access, automated scraping, or misuse of QR tokens is strictly prohibited and may result in account suspension.
              </p>
            </>
          )}

          {policyType === 'refund' && (
            <>
              <h2 className="text-base font-bold text-heading">1. 14-Day Free Trial</h2>
              <p>
                Eligible new restaurants receive a 14-day free trial with no upfront payment or credit card required. No automatic charges occur when a trial ends.
              </p>
              <h2 className="text-base font-bold text-heading">2. Annual Subscriptions & One-Time Setup</h2>
              <p>
                First-year packages include an annual software subscription and a one-time onboarding/setup fee. Subsequent renewals are billed at the annual subscription rate plus applicable 18% GST.
              </p>
              <h2 className="text-base font-bold text-heading">3. Cancellation & Refunds</h2>
              <p>
                Subscription cancellation prevents future annual renewals while preserving access until the end of the paid period. Setup fees are non-refundable once onboarding is delivered; subscription refund requests are evaluated per Softrenix Technologies commercial policy.
              </p>
            </>
          )}
        </div>
      </section>
    </MarketingLayout>
  );
};

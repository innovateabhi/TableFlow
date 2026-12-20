import React from 'react';
import { Link } from 'react-router-dom';
import { UserPlus, Settings, UtensilsCrossed, QrCode, ChefHat, CheckCircle2, ArrowRight } from 'lucide-react';
import { MarketingLayout } from './MarketingLayout';

export const HowItWorksPage: React.FC = () => {
  const steps = [
    {
      num: '01',
      title: 'Register & Start Your 14-Day Free Trial',
      desc: 'Create your restaurant owner account and verify your email. No credit card or setup fee is required to begin your trial.',
      icon: UserPlus,
    },
    {
      num: '02',
      title: 'Configure Restaurant Profile & Branding',
      desc: 'Add your restaurant address, GST percentage, service charge settings, logo, and dining hours.',
      icon: Settings,
    },
    {
      num: '03',
      title: 'Build Categories & Menu Items',
      desc: 'Organize dishes into categories with Veg/Non-Veg/Egg markers, portion variants, add-ons, and preparation times.',
      icon: UtensilsCrossed,
    },
    {
      num: '04',
      title: 'Set Up Dining Areas & Table QR Codes',
      desc: 'Add floor sections, configure table seating capacities, and download print-ready QR standees for each table.',
      icon: QrCode,
    },
    {
      num: '05',
      title: 'Accept Orders & Coordinate Kitchen',
      desc: 'Guests scan the table QR to order from their mobile browser. Orders appear in Live Orders and the Kitchen Display System.',
      icon: ChefHat,
    },
    {
      num: '06',
      title: 'Serve & Settle Table Sessions',
      desc: 'Waiters acknowledge service calls and serve ready dishes. Cashiers record Cash, UPI, or Card settlements and close the table session.',
      icon: CheckCircle2,
    },
  ];

  return (
    <MarketingLayout>
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-terracotta">
            Operational Workflow
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-heading">
            How TableFlow Works for Your Restaurant
          </h1>
          <p className="text-sm sm:text-base text-subtext">
            From self-service onboarding to live kitchen tickets and table settlement, every step is designed for fast, reliable dining room operations.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {steps.map((s) => (
            <div
              key={s.num}
              className="bg-surface border border-border rounded-xl p-6 shadow-card flex gap-4 items-start"
            >
              <div className="w-11 h-11 rounded-lg bg-forest text-white flex items-center justify-center shrink-0">
                <s.icon size={20} />
              </div>
              <div>
                <span className="text-xs font-bold text-terracotta block mb-0.5">
                  Step {s.num}
                </span>
                <h2 className="text-base font-bold text-heading">{s.title}</h2>
                <p className="text-sm text-subtext mt-1.5 leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-surface border border-border rounded-xl p-8 text-center space-y-4">
          <h2 className="text-xl font-bold text-heading">Ready to try it with your own menu?</h2>
          <p className="text-sm text-subtext max-w-xl mx-auto">
            Start a 14-day free trial or explore the live customer QR menu experience right in your browser.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-forest hover:bg-forest-hover text-white text-sm font-semibold transition-colors"
            >
              <span>Start Free Trial</span>
              <ArrowRight size={15} />
            </Link>
            <Link
              to="/pricing"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-border bg-surface hover:bg-surface-secondary text-heading text-sm font-semibold transition-colors"
            >
              <span>View Pricing</span>
            </Link>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
};

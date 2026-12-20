import React from 'react';
import { Link } from 'react-router-dom';
import { LifeBuoy, Mail, BookOpen, ArrowRight } from 'lucide-react';
import { MarketingLayout } from './MarketingLayout';

export const PublicSupportPage: React.FC = () => {
  return (
    <MarketingLayout>
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
        <div className="text-center space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-terracotta">
            Help & Support
          </span>
          <h1 className="text-3xl font-bold text-heading">TableFlow Support Center</h1>
          <p className="text-sm text-subtext max-w-xl mx-auto">
            Guidance for restaurant onboarding, QR standee printing, Kitchen Display setup, and subscription billing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-surface border border-border rounded-xl p-6 shadow-card space-y-3">
            <BookOpen size={22} className="text-forest dark:text-sage" />
            <h2 className="text-base font-bold text-heading">Onboarding Guide</h2>
            <p className="text-xs text-subtext leading-relaxed">
              Step-by-step setup for your restaurant profile, menu categories, tables, and staff accounts.
            </p>
            <Link to="/how-it-works" className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta hover:underline">
              <span>View Workflow</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="bg-surface border border-border rounded-xl p-6 shadow-card space-y-3">
            <LifeBuoy size={22} className="text-forest dark:text-sage" />
            <h2 className="text-base font-bold text-heading">Existing Restaurants</h2>
            <p className="text-xs text-subtext leading-relaxed">
              Sign in to your dashboard and open a priority ticket under Help & Support for tracked resolution.
            </p>
            <Link to="/login" className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta hover:underline">
              <span>Sign In to Portal</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="bg-surface border border-border rounded-xl p-6 shadow-card space-y-3">
            <Mail size={22} className="text-forest dark:text-sage" />
            <h2 className="text-base font-bold text-heading">Direct Contact</h2>
            <p className="text-xs text-subtext leading-relaxed">
              Reach Softrenix Technologies for onboarding assistance, multi-outlet inquiries, or billing help.
            </p>
            <Link to="/contact" className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta hover:underline">
              <span>Contact Softrenix</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
};

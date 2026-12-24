import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Home, Search } from 'lucide-react';
import { MarketingLayout } from './MarketingLayout';

export const NotFoundPage: React.FC = () => {
  useEffect(() => {
    document.title = 'Page Not Found (404) — TableFlow';
  }, []);

  return (
    <MarketingLayout>
      <section className="max-w-xl mx-auto px-4 sm:px-6 py-20 sm:py-28 text-center space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-terracotta/15 text-terracotta flex items-center justify-center mx-auto">
          <Search size={22} />
        </div>
        <span className="text-xs font-bold uppercase tracking-widest text-terracotta block">
          Error 404
        </span>
        <h1 className="text-3xl font-bold text-heading tracking-tight">
          Page not found
        </h1>
        <p className="text-sm text-subtext leading-relaxed">
          The page you requested does not exist or may have been moved. Use the links below to return to TableFlow.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="h-10 px-5 rounded-lg bg-forest hover:bg-forest-hover text-white text-xs font-semibold inline-flex items-center gap-2"
          >
            <Home size={14} /> Go to Home
          </Link>
          <Link
            to="/pricing"
            className="h-10 px-5 rounded-lg border border-border bg-surface text-heading hover:bg-surface-secondary text-xs font-semibold inline-flex items-center gap-2"
          >
            <ArrowLeft size={14} /> View Pricing
          </Link>
        </div>
      </section>
    </MarketingLayout>
  );
};

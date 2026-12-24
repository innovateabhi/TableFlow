import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Moon, Sun } from 'lucide-react';
import { TableFlowBrand } from '../components/common/TableFlowLogo';
import { useThemeStore } from '../stores/themeStore';
import heroCounterImg from '../assets/hero-counter.jpg';

interface AuthLayoutProps {
  children: React.ReactNode;
  asideTitle?: string;
  asideSubtitle?: string;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  children,
  asideTitle = 'QR ordering, kitchen and billing in sync.',
  asideSubtitle = 'Built for Indian restaurants, cafés and multi-outlet dining rooms.',
}) => {
  const { resolved, setPreference } = useThemeStore();
  const isDark = resolved === 'dark';

  return (
    <div className="min-h-screen bg-[#FFFFFF] dark:bg-[#1E1915] text-[#38291F] dark:text-[#FFF9F0] flex flex-col lg:flex-row">
      {/* Desktop Split Visual Panel */}
      <aside className="hidden lg:flex lg:w-[46%] relative overflow-hidden bg-[#1E1915] text-[#FFFFFF] flex-col justify-between p-10">
        {/* Image Layer */}
        <img
          src={heroCounterImg}
          alt="TableFlow restaurant counter with POS and QR table stand"
          className="absolute inset-0 w-full h-full object-cover"
        />
        {/* Subtle Dark Scrim Layer */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(24,19,16,0.78) 0%, rgba(24,19,16,0.36) 48%, rgba(24,19,16,0.90) 100%)',
          }}
        />

        {/* Foreground Branding Layer (always high-contrast light on dark photo) */}
        <div className="relative z-10">
          <Link to="/" className="inline-block">
            <TableFlowBrand variant="dark" size="md" showSubtitle={true} />
          </Link>
        </div>

        <div className="relative z-10 max-w-md space-y-3">
          <h2 className="text-2xl font-bold leading-snug tracking-tight text-[#FFFFFF]">
            {asideTitle}
          </h2>
          <p className="text-sm text-[#E4D3C1] leading-relaxed">
            {asideSubtitle}
          </p>
          <p className="text-xs text-[#E4D3C1]/90 pt-2">
            14-day free trial · Zero order commission
          </p>
        </div>
      </aside>

      {/* Form Panel */}
      <main className="flex-1 flex flex-col min-h-screen bg-[#FFFFFF] dark:bg-[#1E1915]">
        <header className="flex items-center justify-between px-5 sm:px-8 py-4 border-b border-[#E7DCCD] dark:border-[#574334] lg:border-b-0">
          <div className="flex items-center gap-3">
            <Link to="/" className="lg:hidden">
              <TableFlowBrand variant="auto" size="sm" showSubtitle={true} />
            </Link>
            <Link
              to="/"
              className="hidden lg:inline-flex items-center gap-1.5 text-xs font-semibold text-[#75695D] dark:text-[#D5C3B2] hover:text-[#38291F] dark:hover:text-[#FFF9F0] transition-colors"
            >
              <ArrowLeft size={14} />
              <span>Back to Website</span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="lg:hidden inline-flex items-center gap-1 text-xs font-semibold text-[#75695D] dark:text-[#D5C3B2] hover:text-[#38291F] dark:hover:text-[#FFF9F0] px-2 py-1.5"
            >
              <ArrowLeft size={13} />
              <span>Back to Website</span>
            </Link>
            <button
              type="button"
              onClick={() => setPreference(isDark ? 'light' : 'dark')}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-10 h-10 rounded-lg border border-[#E7DCCD] dark:border-[#574334] bg-[#FBF7EF] dark:bg-[#2C241E] hover:bg-[#F3E5D3] dark:hover:bg-[#362B23] flex items-center justify-center text-[#38291F] dark:text-[#FFF9F0] transition-colors"
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </header>

        <div className="flex-1 flex items-center justify-center px-5 sm:px-8 py-8 sm:py-12">
          <div className="w-full max-w-[440px]">{children}</div>
        </div>
      </main>
    </div>
  );
};

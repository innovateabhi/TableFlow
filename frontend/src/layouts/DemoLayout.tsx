import React from 'react';
import { Link } from 'react-router-dom';
import {
  Smartphone,
  ChefHat,
  Receipt,
  LayoutDashboard,
  RotateCcw,
  LogOut,
} from 'lucide-react';
import { TableFlowLogo } from '../components/common/TableFlowLogo';
import { ThemeSelector } from '../components/common/ThemeSelector';

export type DemoModule = 'menu' | 'kitchen' | 'pos' | 'dashboard';

interface DemoLayoutProps {
  activeModule: DemoModule;
  onSelectModule: (mod: DemoModule) => void;
  pendingKitchenCount?: number;
  onResetDemo: () => void;
  children: React.ReactNode;
}

export const DemoLayout: React.FC<DemoLayoutProps> = ({
  activeModule,
  onSelectModule,
  pendingKitchenCount = 0,
  onResetDemo,
  children,
}) => {
  const modules: { id: DemoModule; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'menu', label: 'Menu Ordering', icon: <Smartphone size={14} /> },
    { id: 'kitchen', label: 'Kitchen Workflow', icon: <ChefHat size={14} />, badge: pendingKitchenCount },
    { id: 'pos', label: 'POS & Billing', icon: <Receipt size={14} /> },
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={14} /> },
  ];

  return (
    <div className="min-h-screen bg-canvas text-heading flex flex-col font-sans">
      {/* Compact Application Toolbar — No Public Navbar or Marketing Chrome */}
      <header className="sticky top-0 z-40 bg-surface border-b border-border shrink-0">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 h-14 flex items-center justify-between gap-3">
          {/* Left: TableFlow Logo + Interactive Demo Label */}
          <div className="flex items-center gap-2.5 shrink-0">
            <TableFlowLogo variant="auto" size="sm" showSubtitle={false} />
            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-surface-secondary border border-border text-[11px] font-semibold text-terracotta">
              Interactive Demo
            </span>
          </div>

          {/* Center: Desktop Module Switcher */}
          <nav
            aria-label="Demo Modules"
            className="hidden lg:flex items-center gap-1 p-1 rounded-xl bg-canvas border border-border"
          >
            {modules.map((m) => {
              const active = activeModule === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectModule(m.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    active
                      ? 'bg-forest text-white shadow-subtle'
                      : 'text-subtext hover:text-heading hover:bg-surface'
                  }`}
                >
                  {m.icon}
                  <span>{m.label}</span>
                  {typeof m.badge === 'number' && m.badge > 0 && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold tabular-nums ${
                        active ? 'bg-black/20 text-white' : 'bg-terracotta text-white'
                      }`}
                    >
                      {m.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: Theme Toggle, Reset Demo, Exit Demo */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <ThemeSelector compact={true} />
            <button
              type="button"
              onClick={onResetDemo}
              title="Reset Demo"
              className="h-9 px-2.5 sm:px-3 rounded-lg border border-border bg-canvas hover:bg-surface-secondary text-xs font-semibold text-heading inline-flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw size={13} />
              <span className="hidden sm:inline">Reset Demo</span>
            </button>
            <Link
              to="/"
              className="h-9 px-2.5 sm:px-3 rounded-lg border border-border bg-surface hover:bg-surface-secondary text-xs font-semibold text-subtext hover:text-heading inline-flex items-center gap-1.5 transition-colors"
            >
              <LogOut size={13} />
              <span>Exit Demo</span>
            </Link>
          </div>
        </div>

        {/* Mobile / Tablet Module Switcher */}
        <div className="lg:hidden border-t border-border bg-canvas px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {modules.map((m) => {
            const active = activeModule === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectModule(m.id)}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-forest text-white'
                    : 'bg-surface border border-border text-heading'
                }`}
              >
                {m.icon}
                <span>{m.label}</span>
                {typeof m.badge === 'number' && m.badge > 0 && (
                  <span className="px-1.5 rounded-full text-[10px] font-bold bg-black/20 text-white tabular-nums">
                    {m.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* Full-Viewport Application Body */}
      <main className="flex-1 w-full">{children}</main>
    </div>
  );
};

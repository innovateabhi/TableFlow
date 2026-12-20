import React, { useState } from 'react';
import { Menu, LogOut, ChevronDown, Clock, Sparkles } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { useNavigate } from 'react-router-dom';

interface HeaderProps {
  onToggleSidebar: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebar }) => {
  const { user, role, activeRestaurant, restaurants, setActiveRestaurant, logout } = useAuthStore();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isRestoDropdownOpen, setIsRestoDropdownOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const todayStr = new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date());

  return (
    <header className="h-16 bg-white border-b border-border sticky top-0 z-30 flex items-center justify-between px-4 lg:px-8">
      {/* Left side: Hamburger toggle + Restaurant Switcher */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="lg:hidden p-2 rounded-lg text-subtext hover:text-heading hover:bg-canvas transition-colors"
          aria-label="Toggle Navigation"
        >
          <Menu size={20} />
        </button>

        {activeRestaurant && restaurants.length > 0 && (
          <div className="relative">
            <button
              onClick={() => setIsRestoDropdownOpen(!isRestoDropdownOpen)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border hover:bg-canvas text-sm font-semibold text-heading transition-colors"
            >
              {activeRestaurant.logo_url ? (
                <img
                  src={activeRestaurant.logo_url}
                  alt={activeRestaurant.name}
                  className="w-5 h-5 rounded object-contain bg-white border border-border p-0.5 shrink-0"
                />
              ) : (
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              )}
              <span className="truncate max-w-[160px] md:max-w-[220px]">
                {activeRestaurant.name}
              </span>
              <ChevronDown size={14} className="text-subtext shrink-0" />
            </button>

            {isRestoDropdownOpen && (
              <div className="absolute left-0 mt-1.5 w-60 rounded-xl bg-white border border-border shadow-elevated py-1 z-50">
                <div className="px-3 py-2 border-b border-border text-[11px] font-semibold text-subtext uppercase tracking-wider">
                  Select Restaurant
                </div>
                {restaurants.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => {
                      // Switch restaurant
                      const matched = restaurants.find((item) => item.id === r.id);
                      if (matched) {
                        setActiveRestaurant({
                          id: matched.id,
                          name: matched.name,
                          slug: matched.slug,
                          status: matched.status as any,
                          email: '',
                          phone: '',
                          brand_color: '#203829',
                          currency: 'INR',
                          timezone: 'Asia/Kolkata',
                          tax_percentage: 5.0,
                          service_charge_percentage: 0.0,
                          is_order_acceptance_active: true,
                        });
                      }
                      setIsRestoDropdownOpen(false);
                      window.location.reload();
                    }}
                    className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-canvas transition-colors ${
                      activeRestaurant.id === r.id ? 'font-semibold text-forest bg-canvas' : 'text-heading'
                    }`}
                  >
                    <span>{r.name}</span>
                    <span className="text-[10px] text-subtext uppercase">{r.role}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right side: Clock, Trial Status Pill, User Menu */}
      <div className="flex items-center gap-3">
        {/* Date Display */}
        <div className="hidden md:flex items-center gap-1.5 text-xs text-subtext font-medium bg-canvas px-3 py-1.5 rounded-lg border border-border">
          <Clock size={13} className="text-forest" />
          <span>{todayStr}</span>
        </div>

        {/* 30-Day Trial banner pill */}
        {activeRestaurant && activeRestaurant.status === 'trial' && (
          <div
            onClick={() => navigate('/app/subscription')}
            className="cursor-pointer hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-terracotta/10 text-terracotta border border-terracotta/20 hover:bg-terracotta/20 transition-all"
          >
            <Sparkles size={13} />
            <span>30-Day Free Trial</span>
          </div>
        )}

        {/* User Profile Pill */}
        <div className="relative">
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-canvas transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-forest text-white font-semibold text-xs flex items-center justify-center">
              {user?.name?.charAt(0) || 'U'}
            </div>
            <div className="hidden sm:block text-left">
              <span className="text-xs font-medium text-heading block leading-tight">
                {user?.name}
              </span>
              <span className="text-[10px] text-subtext uppercase font-semibold">
                {role || (user?.is_platform_admin ? 'Super Admin' : 'Staff')}
              </span>
            </div>
            <ChevronDown size={14} className="text-subtext" />
          </button>

          {isMenuOpen && (
            <div className="absolute right-0 mt-1.5 w-48 rounded-xl bg-white border border-border shadow-elevated py-1 z-50">
              <div className="px-4 py-2 border-b border-border">
                <p className="text-xs font-semibold text-heading truncate">{user?.name}</p>
                <p className="text-[11px] text-subtext truncate">{user?.email}</p>
              </div>
              <button
                onClick={handleLogout}
                className="w-full text-left px-4 py-2 text-xs text-status-error hover:bg-rose-50 flex items-center gap-2 transition-colors font-medium"
              >
                <LogOut size={14} />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;


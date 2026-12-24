import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Menu,
  LogOut,
  ChevronDown,
  Bell,
  RefreshCw,
  User as UserIcon,
  KeyRound,
  Settings as SettingsIcon,
  Sparkles,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { ThemeSelector } from './ThemeSelector';
import { Modal } from './Modal';
import { toast } from './Toast';
import api from '../../services/api';
import { dropdownVariants } from '../../utils/motion';

interface HeaderProps {
  onToggleSidebar: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onToggleSidebar,
  isCollapsed = false,
  onToggleCollapse,
}) => {
  const { user, role, activeRestaurant, restaurants, setActiveRestaurant, setUser, logout } = useAuthStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isRestoDropdownOpen, setIsRestoDropdownOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [adminSearch, setAdminSearch] = useState('');
  const [searchResults, setSearchResults] = useState<{ restaurants: any[]; payments: any[] } | null>(null);

  useEffect(() => {
    if (!user?.is_platform_admin || adminSearch.trim().length < 2) {
      setSearchResults(null);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const res = await api.get('/admin/search', { params: { q: adminSearch.trim() } });
        setSearchResults(res.data);
      } catch {
        setSearchResults(null);
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [adminSearch, user?.is_platform_admin]);

  // Profile & Change Password Modals
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingAccount, setSavingAccount] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
        setIsNotifOpen(false);
        setIsRestoDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Lightweight shared-hosting-friendly pulse polling for unread operational alerts
  const { data: pulse } = useQuery({
    queryKey: ['pulse', activeRestaurant?.id],
    queryFn: async () => {
      const res = await api.get('/pulse');
      return res.data;
    },
    enabled: Boolean(activeRestaurant && !user?.is_platform_admin),
    refetchInterval: 15000,
    refetchIntervalInBackground: false,
  });

  const unreadAlertsCount =
    (pulse?.pending_orders || 0) + (pulse?.pending_waiter_calls || 0);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await queryClient.invalidateQueries();
    setTimeout(() => setIsRefreshing(false), 450);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingAccount(true);
      const res = await api.put('/auth/profile', { name: profileName, phone: profilePhone });
      if (setUser && res.data.user) {
        setUser(res.data.user);
      }
      toast.success('Profile updated successfully.');
      setIsProfileModalOpen(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSavingAccount(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    try {
      setSavingAccount(true);
      await api.put('/auth/password', {
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      toast.success('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setIsPasswordModalOpen(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to change password.');
    } finally {
      setSavingAccount(false);
    }
  };

  return (
    <>
      <header
        ref={menuRef}
        className="h-16 bg-surface border-b border-border sticky top-0 z-30 flex items-center justify-between px-4 lg:px-6 shrink-0"
      >
        {/* Left side: Mobile Hamburger + Desktop Collapse + Restaurant Switcher */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="lg:hidden p-2 rounded-lg text-subtext hover:text-heading hover:bg-surface-secondary transition-colors"
            aria-label="Toggle Navigation"
          >
            <Menu size={20} />
          </button>

          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="hidden lg:inline-flex p-2 rounded-lg text-subtext hover:text-heading hover:bg-surface-secondary transition-colors"
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            </button>
          )}

          {user?.is_platform_admin && (
            <div className="relative hidden sm:block">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtext pointer-events-none" />
              <input
                type="text"
                value={adminSearch}
                onChange={(e) => setAdminSearch(e.target.value)}
                placeholder="Search restaurants, UTR, orders..."
                className="w-64 lg:w-72 h-9 pl-8 pr-3 rounded-lg border border-border bg-canvas text-xs text-heading placeholder:text-subtext focus:outline-none focus:ring-2 focus:ring-terracotta/30"
              />
              {searchResults && (searchResults.restaurants.length > 0 || searchResults.payments.length > 0) && (
                <div className="absolute left-0 mt-1.5 w-80 rounded-xl bg-surface border border-border shadow-elevated p-2 z-50 space-y-1 text-xs">
                  {searchResults.restaurants.map((r) => (
                    <button
                      key={`r-${r.id}`}
                      type="button"
                      onClick={() => {
                        setAdminSearch('');
                        setSearchResults(null);
                        navigate(`/admin/restaurants?search=${encodeURIComponent(r.name)}`);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-surface-secondary flex justify-between"
                    >
                      <span className="font-semibold text-heading truncate">{r.name}</span>
                      <span className="text-[10px] uppercase text-subtext">{r.status}</span>
                    </button>
                  ))}
                  {searchResults.payments.map((p) => (
                    <button
                      key={`p-${p.id}`}
                      type="button"
                      onClick={() => {
                        setAdminSearch('');
                        setSearchResults(null);
                        navigate('/admin/subscriptions?tab=payments');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-surface-secondary flex justify-between"
                    >
                      <span className="font-mono text-heading truncate">{p.order_reference || p.transaction_reference}</span>
                      <span className="text-[10px] text-terracotta">{p.status}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeRestaurant && restaurants.length > 0 && (
            <div className="relative min-w-0">
              <button
                type="button"
                onClick={() => setIsRestoDropdownOpen(!isRestoDropdownOpen)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-surface-secondary text-sm font-semibold text-heading transition-colors"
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
                <span className="truncate max-w-[140px] sm:max-w-[220px]">
                  {activeRestaurant.name}
                </span>
                <ChevronDown size={14} className="text-subtext shrink-0" />
              </button>

              <AnimatePresence>
                {isRestoDropdownOpen && (
                  <motion.div
                    variants={dropdownVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="absolute left-0 mt-1.5 w-64 rounded-xl bg-surface border border-border shadow-elevated py-1 z-50 origin-top-left"
                  >
                    <div className="px-3 py-2 border-b border-border text-[11px] font-semibold text-subtext uppercase tracking-wider">
                      Authorized Restaurants
                    </div>
                    {restaurants.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          setActiveRestaurant({
                            id: r.id,
                            name: r.name,
                            slug: r.slug,
                            status: r.status as any,
                            email: '',
                            phone: '',
                            brand_color: '#34483B',
                            currency: 'INR',
                            timezone: 'Asia/Kolkata',
                            tax_percentage: 5.0,
                            service_charge_percentage: 0.0,
                            is_order_acceptance_active: true,
                          });
                          setIsRestoDropdownOpen(false);
                          queryClient.invalidateQueries();
                        }}
                        className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-surface-secondary transition-colors ${
                          activeRestaurant.id === r.id ? 'font-semibold text-forest dark:text-sage bg-surface-secondary' : 'text-heading'
                        }`}
                      >
                        <span className="truncate">{r.name}</span>
                        <span className="text-[10px] text-subtext uppercase ml-2">{r.role}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Right side: Trial Pill, Refresh, Notifications, Theme Selector, User Profile Menu */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {activeRestaurant && activeRestaurant.status === 'trial' && (
            <button
              type="button"
              onClick={() => navigate('/app/subscription')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-terracotta-light text-terracotta-dark border border-terracotta/25 hover:opacity-90 transition-opacity"
            >
              <Sparkles size={13} />
              <span>14-Day Free Trial</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleManualRefresh}
            aria-label="Refresh operational data"
            title="Refresh"
            className="p-2 rounded-lg border border-border bg-surface hover:bg-surface-secondary text-subtext hover:text-heading transition-colors"
          >
            <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
          </button>

          {!user?.is_platform_admin && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsNotifOpen(!isNotifOpen)}
                aria-label="Notifications"
                className="relative p-2 rounded-lg border border-border bg-surface hover:bg-surface-secondary text-subtext hover:text-heading transition-colors"
              >
                <Bell size={15} className={(pulse?.urgent_assistance_count || 0) > 0 ? 'text-red-500 animate-pulse' : ''} />
                {unreadAlertsCount > 0 && (
                  <span
                    className={`absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-white text-[10px] font-bold flex items-center justify-center tabular-nums ${
                      (pulse?.urgent_assistance_count || 0) > 0 ? 'bg-red-600' : 'bg-terracotta'
                    }`}
                  >
                    {unreadAlertsCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {isNotifOpen && (
                  <motion.div
                    variants={dropdownVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="absolute right-0 mt-1.5 w-72 rounded-xl bg-surface border border-border shadow-elevated p-3 z-50 space-y-2 origin-top-right"
                  >
                    <div className="flex items-center justify-between border-b border-border pb-2">
                      <span className="text-xs font-bold text-heading">Live Operations Alerts</span>
                      <span className="text-[11px] text-subtext tabular-nums">{unreadAlertsCount} active</span>
                    </div>
                    {(pulse?.urgent_assistance_count || 0) > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsNotifOpen(false);
                          navigate('/app/waiter');
                        }}
                        className="w-full text-left p-2 rounded-lg bg-red-500/10 hover:bg-red-500/15 border border-red-500/25 text-xs flex items-center justify-between transition-colors"
                      >
                        <span className="font-semibold text-red-600 dark:text-red-400">Urgent Table Assistance</span>
                        <span className="font-bold text-red-600 dark:text-red-400 tabular-nums">{pulse?.urgent_assistance_count}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setIsNotifOpen(false);
                        navigate('/app/orders');
                      }}
                      className="w-full text-left p-2 rounded-lg hover:bg-surface-secondary text-xs flex items-center justify-between transition-colors"
                    >
                      <span className="text-heading">Pending / New Orders</span>
                      <span className="font-bold text-terracotta tabular-nums">{pulse?.pending_orders || 0}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsNotifOpen(false);
                        navigate('/app/waiter');
                      }}
                      className="w-full text-left p-2 rounded-lg hover:bg-surface-secondary text-xs flex items-center justify-between transition-colors"
                    >
                      <span className="text-heading">Table Assistance Calls</span>
                      <span className="font-bold text-terracotta tabular-nums">{pulse?.pending_waiter_calls || 0}</span>
                    </button>
                    {(pulse?.bill_requests_count || 0) > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsNotifOpen(false);
                          navigate('/app/cashier');
                        }}
                        className="w-full text-left p-2 rounded-lg hover:bg-surface-secondary text-xs flex items-center justify-between transition-colors"
                      >
                        <span className="text-heading">Bill Requests</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{pulse?.bill_requests_count}</span>
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          <div className="hidden md:block">
            <ThemeSelector compact={true} />
          </div>

          {/* User Profile Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-lg border border-border bg-surface hover:bg-surface-secondary transition-colors"
            >
              <div className="w-7 h-7 rounded-md bg-forest text-white flex items-center justify-center text-xs font-bold shrink-0">
                {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <span className="text-xs font-semibold text-heading block max-w-[110px] truncate">
                  {user?.name}
                </span>
                <span className="text-[10px] text-subtext capitalize block">
                  {role?.replace('_', ' ') || 'Staff'}
                </span>
              </div>
              <ChevronDown size={13} className="text-subtext" />
            </button>

            <AnimatePresence>
              {isMenuOpen && (
                <motion.div
                  variants={dropdownVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="absolute right-0 mt-1.5 w-60 rounded-xl bg-surface border border-border shadow-elevated py-1.5 z-50 origin-top-right"
                >
                  <div className="px-3.5 py-2 border-b border-border">
                    <p className="text-xs font-semibold text-heading truncate">{user?.name}</p>
                    <p className="text-[11px] text-subtext truncate">{user?.email}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileName(user?.name || '');
                      setProfilePhone(user?.phone || '');
                      setIsMenuOpen(false);
                      setIsProfileModalOpen(true);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-heading hover:bg-surface-secondary flex items-center gap-2 transition-colors"
                  >
                    <UserIcon size={14} className="text-subtext" />
                    <span>My Profile</span>
                  </button>

                  {!user?.is_platform_admin && (role === 'owner' || role === 'manager') && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false);
                        navigate('/app/settings');
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs text-heading hover:bg-surface-secondary flex items-center gap-2 transition-colors"
                    >
                      <SettingsIcon size={14} className="text-subtext" />
                      <span>Account Settings</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      setIsPasswordModalOpen(true);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-heading hover:bg-surface-secondary flex items-center gap-2 transition-colors"
                  >
                    <KeyRound size={14} className="text-subtext" />
                    <span>Change Password</span>
                  </button>

                  <div className="px-3.5 py-2 border-y border-border my-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-subtext block mb-1.5">
                      Theme Preferences
                    </span>
                    <ThemeSelector />
                  </div>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left px-3.5 py-2 text-xs text-status-error font-semibold hover:bg-surface-secondary flex items-center gap-2 transition-colors"
                  >
                    <LogOut size={14} />
                    <span>Logout</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* My Profile Modal */}
      <Modal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        title="My Profile"
        description="Update your personal name and contact number."
      >
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-heading block mb-1">Full Name</label>
            <input
              type="text"
              required
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-heading block mb-1">Mobile Number</label>
            <input
              type="tel"
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsProfileModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-border text-heading hover:bg-surface-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingAccount}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-forest text-white hover:bg-forest-hover disabled:opacity-50"
            >
              {savingAccount ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
        title="Change Password"
        description="Choose a strong password of at least 8 characters."
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-heading block mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-heading block mb-1">New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-heading block mb-1">Confirm New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsPasswordModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-border text-heading hover:bg-surface-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingAccount}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-forest text-white hover:bg-forest-hover disabled:opacity-50"
            >
              {savingAccount ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
};

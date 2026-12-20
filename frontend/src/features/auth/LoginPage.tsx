import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowRight, AlertCircle, Building } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import api, { ensureCsrfCookie } from '../../services/api';
import { TableFlowLogo } from '../../components/common/TableFlowLogo';
import { ThemeSelector } from '../../components/common/ThemeSelector';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await ensureCsrfCookie();
      const res = await api.post('/auth/login', { email, password });
      setAuth(res.data);

      if (res.data.user.is_platform_admin) {
        navigate('/admin/dashboard');
      } else if (res.data.active_restaurant?.status === 'expired') {
        navigate('/app/subscription');
      } else if (res.data.role === 'kitchen') {
        navigate('/app/kitchen');
      } else if (res.data.role === 'waiter') {
        navigate('/app/waiter');
      } else if (res.data.role === 'cashier') {
        navigate('/app/billing');
      } else {
        navigate('/app/dashboard');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <div className="flex items-center justify-between px-4 sm:px-8 py-4">
        <Link to="/">
          <TableFlowLogo variant="auto" size="md" showSubtitle={true} />
        </Link>
        <ThemeSelector compact={true} />
      </div>

      <div className="flex-1 flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-1.5">
          <h1 className="text-2xl font-bold text-heading">Sign in to TableFlow</h1>
          <p className="text-xs text-subtext">
            New restaurant?{' '}
            <Link to="/register" className="text-terracotta font-semibold hover:underline">
              Start your 14-day free trial
            </Link>
          </p>
        </div>

        <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-surface py-7 px-6 shadow-card rounded-xl border border-border sm:px-8">
            {error && (
              <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs font-medium text-status-error flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-heading block mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@restaurant.com"
                  className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading focus:outline-none focus:ring-2 focus:ring-forest dark:focus:ring-sage"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-heading block mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading focus:outline-none focus:ring-2 focus:ring-forest dark:focus:ring-sage"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 bg-forest hover:bg-forest-hover text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <span>{loading ? 'Signing In...' : 'Sign In'}</span>
                <ArrowRight size={15} />
              </button>
            </form>

            {import.meta.env.DEV && (
              <div className="mt-6 pt-5 border-t border-border space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-subtext block">
                  Local Dev Quick Fill
                </span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { label: 'Owner', email: 'owner@theolivebistro.com' },
                    { label: 'Kitchen', email: 'kitchen@theolivebistro.com' },
                    { label: 'Waiter', email: 'waiter@theolivebistro.com' },
                    { label: 'Cashier', email: 'cashier@theolivebistro.com' },
                    { label: 'Super Admin', email: 'admin@softrenix.com' },
                  ].map((d) => (
                    <button
                      key={d.email}
                      type="button"
                      onClick={() => {
                        setEmail(d.email);
                        setPassword('password123');
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-border bg-canvas hover:bg-surface-secondary text-heading font-medium flex items-center gap-1.5"
                    >
                      <Building size={12} className="text-subtext" />
                      <span>{d.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import api, { ensureCsrfCookie } from '../../services/api';
import { AuthLayout } from '../../layouts/AuthLayout';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);

    try {
      await ensureCsrfCookie();
      const res = await api.post('/auth/login', {
        email: email.trim(),
        password,
        remember: rememberMe,
      });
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
    <AuthLayout>
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#38291F] dark:text-[#FFF9F0] tracking-tight">
            Welcome back.
          </h1>
          <p className="text-sm text-[#75695D] dark:text-[#D5C3B2]">
            Sign in to your restaurant workspace.
          </p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg flex items-center gap-2 text-xs text-status-error">
              <AlertCircle size={15} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-[#38291F] dark:text-[#FFF9F0] mb-1.5">
              Email address
            </label>
            <div className="relative">
              <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#75695D] dark:text-[#D5C3B2] pointer-events-none" />
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@restaurant.com"
                className="w-full h-11 pl-10 pr-3.5 bg-[#FBF7EF] dark:bg-[#2C241E] border border-[#E7DCCD] dark:border-[#574334] rounded-lg text-base sm:text-sm text-[#38291F] dark:text-[#FFF9F0] placeholder:text-[#75695D]/70 dark:placeholder:text-[#D5C3B2]/60 focus:outline-none focus:ring-2 focus:ring-[#B4651E]/35 focus:border-[#B4651E] transition-colors"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="block text-xs font-semibold text-[#38291F] dark:text-[#FFF9F0]">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-[#B4651E] dark:text-[#E8AD68] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#75695D] dark:text-[#D5C3B2] pointer-events-none" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 pl-10 pr-11 bg-[#FBF7EF] dark:bg-[#2C241E] border border-[#E7DCCD] dark:border-[#574334] rounded-lg text-base sm:text-sm text-[#38291F] dark:text-[#FFF9F0] placeholder:text-[#75695D]/70 dark:placeholder:text-[#D5C3B2]/60 focus:outline-none focus:ring-2 focus:ring-[#B4651E]/35 focus:border-[#B4651E] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-md text-[#75695D] dark:text-[#D5C3B2] hover:text-[#38291F] dark:hover:text-[#FFF9F0] transition-colors"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-[#75695D] dark:text-[#D5C3B2] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 rounded border-[#E7DCCD] dark:border-[#574334] text-[#B4651E] focus:ring-[#B4651E]"
            />
            <span>Remember me on this device</span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-[#B4651E] hover:bg-[#9D5618] text-white font-semibold rounded-lg text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        <div className="pt-4 border-t border-[#E7DCCD] dark:border-[#574334] text-xs text-[#75695D] dark:text-[#D5C3B2]">
          <span>
            New to TableFlow?{' '}
            <Link to="/register" className="font-semibold text-[#B4651E] dark:text-[#E8AD68] hover:underline">
              Start 14-day free trial
            </Link>
          </span>
        </div>
      </div>
    </AuthLayout>
  );
};

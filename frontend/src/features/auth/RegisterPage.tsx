import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowRight, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import api, { ensureCsrfCookie } from '../../services/api';
import { TableFlowLogo } from '../../components/common/TableFlowLogo';
import { ThemeSelector } from '../../components/common/ThemeSelector';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const [restaurantName, setRestaurantName] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== passwordConfirmation) {
      setError('Passwords do not match.');
      return;
    }

    if (!agreeTerms) {
      setError('You must agree to the Terms and Conditions to proceed.');
      return;
    }

    setLoading(true);

    try {
      await ensureCsrfCookie();
      const res = await api.post('/auth/register', {
        restaurant_name: restaurantName.trim(),
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        password_confirmation: passwordConfirmation,
      });

      setAuth(res.data);
      navigate('/onboarding', {
        state: { devVerificationCode: res.data.dev_verification_code },
      });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed. Please check your details.');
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
          <h1 className="text-2xl font-bold text-heading">Start 14-Day Free Trial</h1>
          <p className="text-xs text-subtext">
            No credit card required • Full Professional-tier trial access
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
                <label className="text-xs font-semibold text-heading block mb-1">Restaurant Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Saffron Bistro"
                  value={restaurantName}
                  onChange={(e) => setRestaurantName(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-heading block mb-1">Owner Name</label>
                <input
                  type="text"
                  required
                  placeholder="Your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="owner@restaurant.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="Min 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Confirm Password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="Re-enter password"
                    value={passwordConfirmation}
                    onChange={(e) => setPasswordConfirmation(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
              </div>

              <div className="flex items-start gap-2 pt-1">
                <input
                  type="checkbox"
                  id="terms"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="mt-0.5 rounded border-border"
                />
                <label htmlFor="terms" className="text-xs text-subtext leading-snug">
                  I agree to the{' '}
                  <Link to="/terms" className="text-forest dark:text-sage font-semibold hover:underline">
                    Terms & Conditions
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy-policy" className="text-forest dark:text-sage font-semibold hover:underline">
                    Privacy Policy
                  </Link>
                  .
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 bg-terracotta hover:bg-terracotta-hover text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <span>{loading ? 'Creating Account...' : 'Create Account & Continue'}</span>
                <ArrowRight size={15} />
              </button>
            </form>

            <p className="mt-4 text-center text-xs text-subtext">
              Already registered?{' '}
              <Link to="/login" className="text-forest dark:text-sage font-semibold hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

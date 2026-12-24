import React, { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import api, { ensureCsrfCookie } from '../../services/api';
import { AuthLayout } from '../../layouts/AuthLayout';
import { trackConversionEvent } from '../../utils/analytics';
import { Plan } from '../../types';
import { formatCurrency } from '../../utils/format';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const intent = searchParams.get('intent');
  const selectedPlanCode = searchParams.get('plan');
  const { setAuth } = useAuthStore();

  const { data: plansData } = useQuery({
    queryKey: ['public-plans'],
    queryFn: async () => (await api.get('/public/plans')).data,
  });

  const plans: Plan[] = plansData?.plans || [];
  const selectedPlan = selectedPlanCode
    ? plans.find((p) => p.code.toLowerCase() === selectedPlanCode.toLowerCase()) || null
    : null;

  const [step, setStep] = useState<1 | 2>(1);
  const [restaurantName, setRestaurantName] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const digits = phoneDigits.replace(/\D/g, '');
    if (digits.length < 10) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== passwordConfirmation) {
      setError('Passwords do not match.');
      return;
    }
    if (!agreeTerms) {
      setError('Please accept the Terms of Service and Privacy Policy to continue.');
      return;
    }

    setLoading(true);
    try {
      await ensureCsrfCookie();
      const digits = phoneDigits.replace(/\D/g, '');
      const formattedPhone = `+91 ${digits}`;
      const res = await api.post('/auth/register', {
        restaurant_name: restaurantName.trim(),
        name: name.trim(),
        email: email.trim(),
        phone: formattedPhone,
        password,
        password_confirmation: passwordConfirmation,
      });

      setAuth(res.data);
      trackConversionEvent('registration_completed');

      if (intent === 'subscribe' || selectedPlanCode) {
        navigate(
          selectedPlanCode
            ? `/app/subscription/checkout?plan=${encodeURIComponent(selectedPlanCode)}`
            : '/app/subscription/checkout'
        );
      } else {
        navigate('/onboarding');
      }
    } catch (err: any) {
      const apiErrs = err.response?.data?.errors;
      const firstErr = apiErrs ? Object.values(apiErrs).flat()[0] : null;
      setError((firstErr as string) || err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      asideTitle="Launch QR ordering in minutes."
      asideSubtitle="Set up your restaurant profile, upload your menu, generate table QR codes and connect your kitchen."
    >
      <div className="space-y-5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#B4651E] dark:text-[#E8AD68]">
              Step {step} of 2
            </span>
            <span className="text-xs text-[#75695D] dark:text-[#D5C3B2]">
              {selectedPlan ? `${selectedPlan.name} Plan` : '14-Day Free Trial'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#38291F] dark:text-[#FFF9F0] tracking-tight">
            {selectedPlan ? `Get started with ${selectedPlan.name}.` : 'Start your 14-day free trial.'}
          </h1>
          <p className="text-sm text-[#75695D] dark:text-[#D5C3B2]">
            {selectedPlan
              ? `Annual fee ${formatCurrency(selectedPlan.annual_price)} + GST · First year ${formatCurrency(selectedPlan.first_year_package_price)} + GST`
              : 'No credit card required. Full Professional-tier trial access.'}
          </p>
        </div>

        {error && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg flex items-center gap-2 text-xs text-status-error">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {step === 1 ? (
          <form className="space-y-4" onSubmit={handleNextStep}>
            <div>
              <label htmlFor="reg-restaurant" className="block text-xs font-semibold text-[#38291F] dark:text-[#FFF9F0] mb-1.5">
                Restaurant name
              </label>
              <input
                id="reg-restaurant"
                type="text"
                required
                value={restaurantName}
                onChange={(e) => setRestaurantName(e.target.value)}
                placeholder="e.g. The Olive Bistro"
                className="w-full h-11 px-3.5 bg-[#FBF7EF] dark:bg-[#2C241E] border border-[#E7DCCD] dark:border-[#574334] rounded-lg text-base sm:text-sm text-[#38291F] dark:text-[#FFF9F0] placeholder:text-[#75695D]/70 dark:placeholder:text-[#D5C3B2]/60 focus:outline-none focus:ring-2 focus:ring-[#B4651E]/35 focus:border-[#B4651E]"
              />
            </div>

            <div>
              <label htmlFor="reg-owner" className="block text-xs font-semibold text-[#38291F] dark:text-[#FFF9F0] mb-1.5">
                Owner full name
              </label>
              <input
                id="reg-owner"
                type="text"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full h-11 px-3.5 bg-[#FBF7EF] dark:bg-[#2C241E] border border-[#E7DCCD] dark:border-[#574334] rounded-lg text-base sm:text-sm text-[#38291F] dark:text-[#FFF9F0] placeholder:text-[#75695D]/70 dark:placeholder:text-[#D5C3B2]/60 focus:outline-none focus:ring-2 focus:ring-[#B4651E]/35 focus:border-[#B4651E]"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-xs font-semibold text-[#38291F] dark:text-[#FFF9F0] mb-1.5">
                Business email address
              </label>
              <input
                id="reg-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@restaurant.com"
                className="w-full h-11 px-3.5 bg-[#FBF7EF] dark:bg-[#2C241E] border border-[#E7DCCD] dark:border-[#574334] rounded-lg text-base sm:text-sm text-[#38291F] dark:text-[#FFF9F0] placeholder:text-[#75695D]/70 dark:placeholder:text-[#D5C3B2]/60 focus:outline-none focus:ring-2 focus:ring-[#B4651E]/35 focus:border-[#B4651E]"
              />
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-xs font-semibold text-[#38291F] dark:text-[#FFF9F0] mb-1.5">
                Mobile number
              </label>
              <div className="flex items-center">
                <span className="h-11 px-3 bg-[#F3E5D3] dark:bg-[#362B23] border border-r-0 border-[#E7DCCD] dark:border-[#574334] rounded-l-lg text-xs font-semibold text-[#38291F] dark:text-[#FFF9F0] flex items-center shrink-0">
                  +91
                </span>
                <input
                  id="reg-phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  value={phoneDigits}
                  onChange={(e) => setPhoneDigits(e.target.value)}
                  placeholder="98765 43210"
                  className="w-full h-11 px-3.5 bg-[#FBF7EF] dark:bg-[#2C241E] border border-[#E7DCCD] dark:border-[#574334] rounded-r-lg text-base sm:text-sm text-[#38291F] dark:text-[#FFF9F0] placeholder:text-[#75695D]/70 dark:placeholder:text-[#D5C3B2]/60 focus:outline-none focus:ring-2 focus:ring-[#B4651E]/35 focus:border-[#B4651E]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-11 bg-[#B4651E] hover:bg-[#9D5618] text-white font-semibold rounded-lg text-sm transition-colors flex items-center justify-center gap-2"
            >
              <span>Continue to Security</span>
              <ArrowRight size={16} />
            </button>
          </form>
        ) : (
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="reg-password" className="block text-xs font-semibold text-[#38291F] dark:text-[#FFF9F0] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full h-11 pl-3.5 pr-11 bg-[#FBF7EF] dark:bg-[#2C241E] border border-[#E7DCCD] dark:border-[#574334] rounded-lg text-base sm:text-sm text-[#38291F] dark:text-[#FFF9F0] placeholder:text-[#75695D]/70 dark:placeholder:text-[#D5C3B2]/60 focus:outline-none focus:ring-2 focus:ring-[#B4651E]/35 focus:border-[#B4651E]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#75695D] dark:text-[#D5C3B2] hover:text-[#38291F] dark:hover:text-[#FFF9F0]"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <p className="text-[11px] mt-1 flex items-center gap-1 text-[#75695D] dark:text-[#D5C3B2]">
                <CheckCircle2
                  size={12}
                  className={password.length >= 8 ? 'text-status-success' : 'text-subtext/40'}
                />
                <span>At least 8 characters</span>
              </p>
            </div>

            <div>
              <label htmlFor="reg-confirm" className="block text-xs font-semibold text-[#38291F] dark:text-[#FFF9F0] mb-1.5">
                Confirm password
              </label>
              <input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full h-11 px-3.5 bg-[#FBF7EF] dark:bg-[#2C241E] border border-[#E7DCCD] dark:border-[#574334] rounded-lg text-base sm:text-sm text-[#38291F] dark:text-[#FFF9F0] placeholder:text-[#75695D]/70 dark:placeholder:text-[#D5C3B2]/60 focus:outline-none focus:ring-2 focus:ring-[#B4651E]/35 focus:border-[#B4651E]"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[#75695D] dark:text-[#D5C3B2] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-[#E7DCCD] dark:border-[#574334] text-[#B4651E] focus:ring-[#B4651E]"
              />
              <span>
                I agree to the TableFlow{' '}
                <Link to="/terms" target="_blank" className="text-[#B4651E] dark:text-[#E8AD68] font-semibold hover:underline">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link to="/privacy-policy" target="_blank" className="text-[#B4651E] dark:text-[#E8AD68] font-semibold hover:underline">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="h-11 px-4 rounded-lg border border-[#E7DCCD] dark:border-[#574334] bg-[#FBF7EF] dark:bg-[#2C241E] text-[#38291F] dark:text-[#FFF9F0] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#F3E5D3] dark:hover:bg-[#362B23]"
              >
                <ArrowLeft size={14} />
                <span>Back</span>
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 h-11 bg-[#B4651E] hover:bg-[#9D5618] text-white font-semibold rounded-lg text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span>
                  {loading
                    ? 'Creating Account...'
                    : selectedPlan
                    ? 'Create Account & Checkout'
                    : 'Create Free Trial Account'}
                </span>
                {!loading && <ArrowRight size={16} />}
              </button>
            </div>
          </form>
        )}

        <p className="pt-3 border-t border-[#E7DCCD] dark:border-[#574334] text-xs text-[#75695D] dark:text-[#D5C3B2]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#B4651E] dark:text-[#E8AD68] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
};

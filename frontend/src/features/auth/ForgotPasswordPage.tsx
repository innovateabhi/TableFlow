import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import api from '../../services/api';
import { AuthLayout } from '../../layouts/AuthLayout';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email: email.trim() });
      setSubmittedMsg(res.data?.message || 'Password reset request processed.');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not process your request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold text-[#38291F] dark:text-[#FFF9F0] tracking-tight">Reset your password.</h1>
          <p className="text-sm text-[#75695D] dark:text-[#D5C3B2]">
            Enter your account email address to request a password reset link.
          </p>
        </div>

        {submittedMsg ? (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2 text-xs text-heading">
            <div className="flex items-center gap-2 font-semibold text-status-success">
              <CheckCircle2 size={16} />
              <span>Request Received</span>
            </div>
            <p className="text-subtext leading-relaxed">{submittedMsg}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg flex items-center gap-2 text-xs text-status-error">
                <AlertCircle size={15} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="forgot-email" className="block text-xs font-semibold text-[#38291F] dark:text-[#FFF9F0] mb-1.5">
                Email address
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#75695D] dark:text-[#D5C3B2] pointer-events-none" />
                <input
                  id="forgot-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@restaurant.com"
                  className="w-full h-11 pl-10 pr-3.5 bg-[#FBF7EF] dark:bg-[#2C241E] border border-[#E7DCCD] dark:border-[#574334] rounded-lg text-base sm:text-sm text-[#38291F] dark:text-[#FFF9F0] placeholder:text-[#75695D]/70 dark:placeholder:text-[#D5C3B2]/60 focus:outline-none focus:ring-2 focus:ring-[#B4651E]/35 focus:border-[#B4651E]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 bg-[#B4651E] hover:bg-[#9D5618] text-white font-semibold rounded-lg text-sm transition-colors disabled:opacity-50"
            >
              {loading ? 'Sending Request...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B4651E] dark:text-[#E8AD68] hover:underline"
        >
          <ArrowLeft size={14} />
          <span>Back to Login</span>
        </Link>
      </div>
    </AuthLayout>
  );
};

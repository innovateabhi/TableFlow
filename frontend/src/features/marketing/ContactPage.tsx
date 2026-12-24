import React, { useState } from 'react';
import { Mail, MapPin, Send, CheckCircle2 } from 'lucide-react';
import { MarketingLayout } from './MarketingLayout';
import api from '../../services/api';
import { toast } from '../../components/common/Toast';

export const ContactPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    try {
      setSubmitting(true);
      await api.post('/public/leads', {
        type: 'contact',
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
      });
      setSubmitted(true);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to submit enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MarketingLayout>
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          <div className="space-y-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-terracotta">
              Softrenix Technologies
            </span>
            <h1 className="text-3xl font-bold text-heading">Contact TableFlow Team</h1>
            <p className="text-sm text-subtext leading-relaxed">
              Questions about onboarding your restaurant, setting up multi-outlet Business accounts, or printing table QR standees? Reach out to our team.
            </p>

            <div className="space-y-3 pt-2 text-sm text-heading">
              <div className="flex items-center gap-3">
                <Mail size={16} className="text-terracotta shrink-0" />
                <span>support@softrenix.com</span>
              </div>
              <div className="flex items-center gap-3">
                <MapPin size={16} className="text-terracotta shrink-0" />
                <span>Softrenix Technologies • India</span>
              </div>
            </div>
          </div>

          <div className="bg-surface border border-border rounded-xl p-6 shadow-card">
            {submitted ? (
              <div className="py-10 text-center space-y-2">
                <CheckCircle2 size={40} className="mx-auto text-status-success" />
                <h2 className="text-lg font-bold text-heading">Inquiry Received</h2>
                <p className="text-xs text-subtext">
                  Thank you, {name}. Our team will respond to {email} shortly.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Your Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@restaurant.com"
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Message</label>
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us about your restaurant and number of tables..."
                    className="w-full p-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-lg bg-forest hover:bg-forest-hover text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  <Send size={15} />
                  <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
};

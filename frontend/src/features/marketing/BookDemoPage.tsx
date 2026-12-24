import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CalendarCheck, ShieldCheck, ArrowRight } from 'lucide-react';
import { MarketingLayout } from './MarketingLayout';
import api from '../../services/api';
import { toast } from '../../components/common/Toast';
import { trackConversionEvent } from '../../utils/analytics';

const RESTAURANT_TYPES = [
  'Café / Bakery',
  'Casual Dining Restaurant',
  'Quick Service (QSR)',
  'Fine Dining',
  'Food Court / Counter',
  'Hotel Dining',
  'Multi-Outlet Group',
];

const CONTACT_TIMES = [
  'Morning (10:00 AM – 1:00 PM)',
  'Afternoon (1:00 PM – 4:00 PM)',
  'Evening (4:00 PM – 7:00 PM)',
  'WhatsApp / Call Anytime',
];

export const BookDemoPage: React.FC = () => {
  const [name, setName] = useState('');
  const [restaurantName, setRestaurantName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [email, setEmail] = useState('');
  const [restaurantType, setRestaurantType] = useState('Casual Dining Restaurant');
  const [tableCount, setTableCount] = useState('');
  const [preferredContactTime, setPreferredContactTime] = useState(CONTACT_TIMES[0]);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await api.post('/public/leads', {
        type: 'demo',
        name: name.trim(),
        restaurant_name: restaurantName.trim(),
        phone: phone.trim(),
        city: city.trim(),
        email: email.trim() || undefined,
        restaurant_type: restaurantType,
        table_count: tableCount ? parseInt(tableCount, 10) : undefined,
        preferred_contact_time: preferredContactTime,
        message: message.trim() || undefined,
      });
      trackConversionEvent('demo_request_submitted', { city: city.trim() });
      setSubmitted(true);
      toast.success('Demo booked! Our Softrenix onboarding team will reach out shortly.');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Please check the required fields and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MarketingLayout>
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Context */}
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface border border-border text-xs font-semibold text-terracotta">
              <CalendarCheck size={14} />
              <span>Personalised Product Walkthrough</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-heading tracking-tight leading-tight">
              Book a Free Live Demo of TableFlow
            </h1>

            <p className="text-sm sm:text-base text-subtext leading-relaxed">
              See how QR ordering, Kitchen Display (KDS), waiter service, cashier billing, and inventory work together for your exact restaurant format.
            </p>

            <div className="bg-surface border border-border rounded-xl p-5 space-y-3 text-xs sm:text-sm">
              <h2 className="font-bold text-heading">What we cover in the 20-minute demo:</h2>
              <ul className="space-y-2 text-subtext">
                <li className="flex items-start gap-2">
                  <ShieldCheck size={15} className="text-status-success shrink-0 mt-0.5" />
                  <span>Live customer QR menu scan, customisations & order placement</span>
                </li>
                <li className="flex items-start gap-2">
                  <ShieldCheck size={15} className="text-status-success shrink-0 mt-0.5" />
                  <span>Kitchen Display tickets, waiter calls & table floor plan</span>
                </li>
                <li className="flex items-start gap-2">
                  <ShieldCheck size={15} className="text-status-success shrink-0 mt-0.5" />
                  <span>Consolidated GST billing, split payments & PDF receipts</span>
                </li>
                <li className="flex items-start gap-2">
                  <ShieldCheck size={15} className="text-status-success shrink-0 mt-0.5" />
                  <span>Plan recommendation (Starter, Professional, or Business)</span>
                </li>
              </ul>
            </div>

            <div className="pt-2 space-y-2">
              <p className="text-xs font-semibold text-heading">Prefer to explore on your own right now?</p>
              <div className="flex flex-wrap gap-3">
                <Link
                  to="/register"
                  onClick={() => trackConversionEvent('start_free_trial_click', { location: 'book_demo' })}
                  className="px-4 py-2 rounded-lg border border-border bg-surface hover:bg-surface-secondary text-xs font-semibold text-heading inline-flex items-center gap-1.5"
                >
                  <span>Start 14-Day Free Trial</span>
                  <ArrowRight size={13} />
                </Link>
                <Link
                  to="/q/olive-t1-qr-token"
                  onClick={() => trackConversionEvent('live_demo_clicked', { location: 'book_demo' })}
                  className="px-4 py-2 rounded-lg border border-border bg-surface hover:bg-surface-secondary text-xs font-semibold text-terracotta"
                >
                  Open Interactive QR Menu
                </Link>
              </div>
            </div>
          </div>

          {/* Right Form */}
          <div className="lg:col-span-7 bg-surface border border-border rounded-xl p-6 sm:p-8 shadow-card">
            {submitted ? (
              <div className="py-12 text-center space-y-4">
                <CheckCircle2 size={44} className="text-status-success mx-auto" />
                <h2 className="text-xl font-bold text-heading">Demo Request Confirmed</h2>
                <p className="text-sm text-subtext max-w-md mx-auto">
                  Thank you, <strong>{name}</strong>. Our Softrenix Technologies specialist will contact{' '}
                  <strong>{restaurantName}</strong> ({city}) during your preferred window ({preferredContactTime}).
                </p>
                <div className="pt-3 flex flex-wrap justify-center gap-3">
                  <Link
                    to="/register"
                    className="px-5 py-2.5 rounded-lg bg-forest hover:bg-forest-hover text-white text-xs font-semibold"
                  >
                    Start 14-Day Free Trial Now
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="px-5 py-2.5 rounded-lg border border-border text-xs font-semibold text-heading hover:bg-surface-secondary"
                  >
                    Submit Another Request
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
                <div className="pb-2 border-b border-border">
                  <h2 className="text-lg font-bold text-heading">Schedule Your Walkthrough</h2>
                  <p className="text-xs text-subtext mt-0.5">
                    Fields marked with * are required. No payment details needed.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="font-semibold text-heading block mb-1">Contact Name *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full h-10 px-3 bg-canvas border border-border rounded-lg text-heading"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-heading block mb-1">Restaurant Name *</label>
                    <input
                      type="text"
                      required
                      value={restaurantName}
                      onChange={(e) => setRestaurantName(e.target.value)}
                      placeholder="e.g. Spice Courtyard"
                      className="w-full h-10 px-3 bg-canvas border border-border rounded-lg text-heading"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-heading block mb-1">Business Phone *</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98..."
                      className="w-full h-10 px-3 bg-canvas border border-border rounded-lg text-heading"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-heading block mb-1">City *</label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Bengaluru, Pune, Delhi"
                      className="w-full h-10 px-3 bg-canvas border border-border rounded-lg text-heading"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-heading block mb-1">Business Email (Optional)</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@restaurant.com"
                      className="w-full h-10 px-3 bg-canvas border border-border rounded-lg text-heading"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-heading block mb-1">Restaurant Type</label>
                    <select
                      value={restaurantType}
                      onChange={(e) => setRestaurantType(e.target.value)}
                      className="w-full h-10 px-3 bg-canvas border border-border rounded-lg text-heading"
                    >
                      {RESTAURANT_TYPES.map((rt) => (
                        <option key={rt} value={rt}>
                          {rt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-heading block mb-1">Number of Tables</label>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={tableCount}
                      onChange={(e) => setTableCount(e.target.value)}
                      placeholder="e.g. 16"
                      className="w-full h-10 px-3 bg-canvas border border-border rounded-lg text-heading"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-heading block mb-1">Preferred Contact Window</label>
                    <select
                      value={preferredContactTime}
                      onChange={(e) => setPreferredContactTime(e.target.value)}
                      className="w-full h-10 px-3 bg-canvas border border-border rounded-lg text-heading"
                    >
                      {CONTACT_TIMES.map((ct) => (
                        <option key={ct} value={ct}>
                          {ct}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-heading block mb-1">Additional Requirements (Optional)</label>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Multi-outlet setup, inventory, or billing workflow questions..."
                    className="w-full p-3 bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 rounded-lg bg-forest hover:bg-forest-hover text-white font-semibold transition-all duration-150 active:scale-[0.98] disabled:opacity-50"
                >
                  {submitting ? 'Booking Demo...' : 'Book My Free Demo'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
};

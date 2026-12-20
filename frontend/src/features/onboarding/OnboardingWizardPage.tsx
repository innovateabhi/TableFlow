import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Check,
  ArrowRight,
  ArrowLeft,
  MailCheck,
  Building,
  Palette,
  Utensils,
  QrCode,
  Users,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import api from '../../services/api';
import { TableFlowLogo } from '../../components/common/TableFlowLogo';
import { toast } from '../../components/common/Toast';

export const OnboardingWizardPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const devCodeFromState = (location.state as any)?.devVerificationCode;

  const [currentStep, setCurrentStep] = useState(2);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [completionPct, setCompletionPct] = useState(12);

  // Step 2: Email verification
  const [verificationCode, setVerificationCode] = useState(devCodeFromState || '');
  const [emailVerified, setEmailVerified] = useState(false);

  // Step 3: Restaurant details
  const [restaurantName, setRestaurantName] = useState('');
  const [restaurantType, setRestaurantType] = useState('Casual Dining');
  const [cuisineType, setCuisineType] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');
  const [phone, setPhone] = useState('');

  // Step 4: Branding
  const [brandColor, setBrandColor] = useState('#34483B');
  const [logoUrl, setLogoUrl] = useState('');

  // Step 5: Menu starter
  const [categoryName, setCategoryName] = useState('Starters');
  const [itemName, setItemName] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [foodType, setFoodType] = useState<'veg' | 'non_veg' | 'egg'>('veg');

  // Step 6: Tables
  const [areaName, setAreaName] = useState('Main Hall');
  const [tableCount, setTableCount] = useState('4');
  const [firstQrToken, setFirstQrToken] = useState<string | null>(null);

  // Step 7: Staff
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffRole, setStaffRole] = useState<'manager' | 'cashier' | 'waiter' | 'kitchen'>('waiter');
  const [staffPassword, setStaffPassword] = useState('');

  const loadStatus = async () => {
    try {
      setLoading(true);
      const res = await api.get('/onboarding');
      const r = res.data.restaurant;
      setRestaurantName(r.name || '');
      setRestaurantType(r.restaurant_type || 'Casual Dining');
      setCuisineType(r.cuisine_type || '');
      setAddress(r.address || '');
      setCity(r.city || '');
      setStateName(r.state || '');
      setPincode(r.pincode || '');
      setPhone(r.phone || '');
      setBrandColor(r.brand_color || '#34483B');
      setLogoUrl(r.logo_url || '');
      setEmailVerified(Boolean(res.data.email_verified));
      setCompletionPct(res.data.completion_percentage || 12);

      // Resume at first pending step
      const tasks: { step_name: string; status: string }[] = res.data.tasks || [];
      const order = [
        'account_created',
        'email_verified',
        'restaurant_details',
        'branding_configured',
        'menu_uploaded',
        'tables_created',
        'staff_invited',
        'go_live_activated',
      ];
      const firstPendingIdx = order.findIndex((s) => tasks.find((t) => t.step_name === s)?.status !== 'completed');
      if (firstPendingIdx > 0) {
        setCurrentStep(firstPendingIdx + 1);
      }
    } catch {
      toast.error('Failed to load onboarding progress.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const steps = [
    { num: 1, title: 'Account', icon: Check },
    { num: 2, title: 'Verify Email', icon: MailCheck },
    { num: 3, title: 'Details', icon: Building },
    { num: 4, title: 'Branding', icon: Palette },
    { num: 5, title: 'Menu', icon: Utensils },
    { num: 6, title: 'Tables & QR', icon: QrCode },
    { num: 7, title: 'Staff', icon: Users },
    { num: 8, title: 'Preview', icon: Sparkles },
  ];

  const handleVerifyEmail = async () => {
    if (!verificationCode.trim()) return;
    try {
      setSaving(true);
      await api.post('/auth/verify-email', { code: verificationCode.trim() });
      setEmailVerified(true);
      toast.success('Email verified!');
      setCurrentStep(3);
      loadStatus();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Invalid verification code.');
    } finally {
      setSaving(false);
    }
  };

  const handleResendCode = async () => {
    try {
      const res = await api.post('/auth/resend-verification');
      if (res.data.dev_verification_code) {
        setVerificationCode(res.data.dev_verification_code);
      }
      toast.success('Verification code re-issued.');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not resend code.');
    }
  };

  const handleSaveDetails = async () => {
    try {
      setSaving(true);
      await api.post('/onboarding/details', {
        name: restaurantName,
        restaurant_type: restaurantType,
        cuisine_type: cuisineType,
        address,
        city,
        state: stateName,
        pincode,
        phone,
      });
      toast.success('Restaurant details saved.');
      setCurrentStep(4);
      loadStatus();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Please fill required restaurant fields.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveBranding = async () => {
    try {
      setSaving(true);
      await api.post('/onboarding/branding', {
        brand_color: brandColor,
        logo_url: logoUrl.trim() || undefined,
      });
      toast.success('Branding saved.');
      setCurrentStep(5);
      loadStatus();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save branding.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMenu = async () => {
    if (!itemName.trim() || !basePrice) {
      setCurrentStep(6);
      return;
    }
    try {
      setSaving(true);
      await api.post('/onboarding/menu', {
        category_name: categoryName.trim() || 'Starters',
        item_name: itemName.trim(),
        base_price: parseFloat(basePrice),
        food_type: foodType,
      });
      toast.success('Starter dish added to your menu.');
      setCurrentStep(6);
      loadStatus();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create menu item.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTables = async () => {
    try {
      setSaving(true);
      const res = await api.post('/onboarding/tables', {
        area_name: areaName.trim() || 'Main Hall',
        table_count: parseInt(tableCount, 10) || 4,
      });
      const firstToken = res.data.tables?.[0]?.active_qr_token?.secure_token;
      if (firstToken) setFirstQrToken(firstToken);
      toast.success(res.data.message || 'Tables created.');
      setCurrentStep(7);
      loadStatus();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create tables.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveStaff = async (skip = false) => {
    try {
      setSaving(true);
      await api.post('/onboarding/staff', skip ? { skip: true } : {
        name: staffName,
        email: staffEmail,
        role: staffRole,
        password: staffPassword,
      });
      toast.success(skip ? 'Skipped staff invitation.' : 'Staff account created.');
      setCurrentStep(8);
      loadStatus();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to invite staff.');
    } finally {
      setSaving(false);
    }
  };

  const handleComplete = async () => {
    try {
      setSaving(true);
      await api.post('/onboarding/complete');
      toast.success('Onboarding completed!');
      navigate('/app/dashboard');
    } catch {
      navigate('/app/dashboard');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-forest border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <TableFlowLogo variant="auto" size="md" showSubtitle={true} />
          <span className="text-xs font-semibold text-subtext tabular-nums">
            {completionPct}% Complete
          </span>
        </div>

        {/* Stepper */}
        <div className="space-y-2">
          <div className="grid grid-cols-8 gap-1">
            {steps.map((st) => (
              <button
                key={st.num}
                type="button"
                onClick={() => st.num >= 2 && setCurrentStep(st.num)}
                className="flex flex-col items-center gap-1 text-center"
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                    currentStep >= st.num
                      ? 'bg-forest text-white'
                      : 'bg-surface border border-border text-subtext'
                  }`}
                >
                  {currentStep > st.num ? <Check size={13} /> : st.num}
                </div>
                <span className="text-[10px] text-subtext hidden sm:block truncate w-full">
                  {st.title}
                </span>
              </button>
            ))}
          </div>
          <div className="w-full bg-border h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-forest h-full transition-all duration-300"
              style={{ width: `${Math.max(12, completionPct)}%` }}
            />
          </div>
        </div>

        <div className="bg-surface rounded-xl border border-border p-6 sm:p-8 shadow-card space-y-5">
          {currentStep === 2 && (
            <div className="space-y-4">
              <h1 className="text-lg font-bold text-heading">Step 2: Verify Your Email Address</h1>
              <p className="text-xs text-subtext">
                {emailVerified
                  ? 'Your email address is already verified. You may proceed to restaurant details.'
                  : 'Enter the 6-digit verification code sent to your email address.'}
              </p>
              {!emailVerified && (
                <div className="space-y-3">
                  <input
                    type="text"
                    maxLength={6}
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    placeholder="6-digit code"
                    className="w-full h-10 px-3 text-sm font-mono bg-canvas border border-border rounded-lg text-heading"
                  />
                  <button
                    type="button"
                    onClick={handleResendCode}
                    className="text-xs font-semibold text-terracotta hover:underline"
                  >
                    Resend verification code
                  </button>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                {emailVerified ? (
                  <button
                    type="button"
                    onClick={() => setCurrentStep(3)}
                    className="px-5 py-2.5 rounded-lg bg-forest text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <span>Continue</span>
                    <ArrowRight size={14} />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={saving || verificationCode.length < 6}
                    onClick={handleVerifyEmail}
                    className="px-5 py-2.5 rounded-lg bg-forest text-white text-xs font-semibold disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <span>{saving ? 'Verifying...' : 'Verify & Continue'}</span>
                    <ArrowRight size={14} />
                  </button>
                )}
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-4">
              <h1 className="text-lg font-bold text-heading">Step 3: Restaurant Profile & Address</h1>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Restaurant Name</label>
                  <input
                    type="text"
                    value={restaurantName}
                    onChange={(e) => setRestaurantName(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Establishment Type</label>
                  <select
                    value={restaurantType}
                    onChange={(e) => setRestaurantType(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  >
                    <option value="Casual Dining">Casual Dining</option>
                    <option value="Café & Bakery">Café & Bakery</option>
                    <option value="Fine Dining">Fine Dining</option>
                    <option value="Food Court">Food Court</option>
                    <option value="Hotel Dining">Hotel Dining</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Cuisine Type</label>
                  <input
                    type="text"
                    placeholder="e.g. North Indian, Continental"
                    value={cuisineType}
                    onChange={(e) => setCuisineType(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Contact Phone</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-heading block mb-1">Street Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">State</label>
                  <input
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">PIN Code</label>
                  <input
                    type="text"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
              </div>
              <div className="flex justify-between pt-2">
                <button type="button" onClick={() => setCurrentStep(2)} className="px-4 py-2 text-xs font-semibold text-subtext flex items-center gap-1">
                  <ArrowLeft size={14} /> Back
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveDetails}
                  className="px-5 py-2.5 rounded-lg bg-forest text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <span>{saving ? 'Saving...' : 'Save & Continue'}</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div className="space-y-4">
              <h1 className="text-lg font-bold text-heading">Step 4: Menu Branding</h1>
              <div>
                <label className="text-xs font-semibold text-heading block mb-1">Logo Image URL (optional)</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                />
                <span className="text-[11px] text-subtext">You can also upload a logo file anytime in Settings.</span>
              </div>
              <div>
                <label className="text-xs font-semibold text-heading block mb-1">Primary Brand Accent</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                    className="w-10 h-10 rounded border border-border cursor-pointer"
                  />
                  <span className="text-xs font-mono text-heading">{brandColor}</span>
                </div>
              </div>
              <div className="flex justify-between pt-2">
                <button type="button" onClick={() => setCurrentStep(3)} className="px-4 py-2 text-xs font-semibold text-subtext flex items-center gap-1">
                  <ArrowLeft size={14} /> Back
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveBranding}
                  className="px-5 py-2.5 rounded-lg bg-forest text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <span>{saving ? 'Saving...' : 'Save & Continue'}</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}

          {currentStep === 5 && (
            <div className="space-y-4">
              <h1 className="text-lg font-bold text-heading">Step 5: Add Your First Menu Category & Dish</h1>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Category Name</label>
                  <input
                    type="text"
                    value={categoryName}
                    onChange={(e) => setCategoryName(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Dietary Type</label>
                  <select
                    value={foodType}
                    onChange={(e) => setFoodType(e.target.value as any)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  >
                    <option value="veg">Veg</option>
                    <option value="non_veg">Non-Veg</option>
                    <option value="egg">Egg</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Dish Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Paneer Tikka"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Base Price (INR)</label>
                  <input
                    type="number"
                    placeholder="280"
                    value={basePrice}
                    onChange={(e) => setBasePrice(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
              </div>
              <div className="flex justify-between pt-2">
                <button type="button" onClick={() => setCurrentStep(4)} className="px-4 py-2 text-xs font-semibold text-subtext flex items-center gap-1">
                  <ArrowLeft size={14} /> Back
                </button>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setCurrentStep(6)} className="px-4 py-2 text-xs font-semibold text-subtext">
                    Skip
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveMenu}
                    className="px-5 py-2.5 rounded-lg bg-forest text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <span>{saving ? 'Saving...' : 'Save Dish & Continue'}</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {currentStep === 6 && (
            <div className="space-y-4">
              <h1 className="text-lg font-bold text-heading">Step 6: Configure Dining Tables & QR Codes</h1>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Dining Area Name</label>
                  <input
                    type="text"
                    value={areaName}
                    onChange={(e) => setAreaName(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Number of Tables</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={tableCount}
                    onChange={(e) => setTableCount(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
              </div>
              <div className="flex justify-between pt-2">
                <button type="button" onClick={() => setCurrentStep(5)} className="px-4 py-2 text-xs font-semibold text-subtext flex items-center gap-1">
                  <ArrowLeft size={14} /> Back
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveTables}
                  className="px-5 py-2.5 rounded-lg bg-forest text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <span>{saving ? 'Generating QR...' : 'Create Tables & Continue'}</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}

          {currentStep === 7 && (
            <div className="space-y-4">
              <h1 className="text-lg font-bold text-heading">Step 7: Invite First Staff Member (Optional)</h1>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Staff Name</label>
                  <input
                    type="text"
                    value={staffName}
                    onChange={(e) => setStaffName(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Role</label>
                  <select
                    value={staffRole}
                    onChange={(e) => setStaffRole(e.target.value as any)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  >
                    <option value="waiter">Waiter</option>
                    <option value="kitchen">Kitchen Staff</option>
                    <option value="cashier">Cashier</option>
                    <option value="manager">Manager</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Staff Email</label>
                  <input
                    type="email"
                    value={staffEmail}
                    onChange={(e) => setStaffEmail(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">Temporary Password</label>
                  <input
                    type="password"
                    value={staffPassword}
                    onChange={(e) => setStaffPassword(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
              </div>
              <div className="flex justify-between pt-2">
                <button type="button" onClick={() => setCurrentStep(6)} className="px-4 py-2 text-xs font-semibold text-subtext flex items-center gap-1">
                  <ArrowLeft size={14} /> Back
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveStaff(true)}
                    className="px-4 py-2 text-xs font-semibold text-subtext"
                  >
                    Skip for now
                  </button>
                  <button
                    type="button"
                    disabled={saving || !staffName || !staffEmail || staffPassword.length < 8}
                    onClick={() => handleSaveStaff(false)}
                    className="px-5 py-2.5 rounded-lg bg-forest text-white text-xs font-semibold disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <span>{saving ? 'Adding...' : 'Add Staff & Continue'}</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {currentStep === 8 && (
            <div className="space-y-5 text-center py-4">
              <div className="w-12 h-12 rounded-full bg-emerald-500/15 text-status-success flex items-center justify-center mx-auto">
                <Sparkles size={24} />
              </div>
              <h1 className="text-xl font-bold text-heading">Step 8: Preview & Complete Onboarding</h1>
              <p className="text-xs text-subtext max-w-md mx-auto">
                Your restaurant profile, menu, and QR tables are saved in MySQL. Preview your customer QR menu or launch your operations dashboard.
              </p>

              {firstQrToken && (
                <a
                  href={`/q/${firstQrToken}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-canvas text-xs font-semibold text-heading hover:bg-surface-secondary"
                >
                  <ExternalLink size={14} />
                  <span>Preview Customer QR Menu</span>
                </a>
              )}

              <div className="pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleComplete}
                  className="px-6 py-3 rounded-lg bg-terracotta hover:bg-terracotta-hover text-white text-sm font-semibold inline-flex items-center gap-2"
                >
                  <span>{saving ? 'Finishing...' : 'Open Restaurant Dashboard'}</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

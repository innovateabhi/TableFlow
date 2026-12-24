import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Settings,
  Users,
  Plus,
  Trash2,
  Building,
  Palette,
  Clock,
  ShieldCheck,
  Upload,
  Image as ImageIcon,
  Check,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import api from '../../services/api';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { useAuthStore } from '../../stores/authStore';
import { updateBrowserBranding } from '../../utils/branding';

export const SettingsPage: React.FC = () => {
  const { activeRestaurant, setActiveRestaurant } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Logo upload state
  const [logoUrl, setLogoUrl] = useState('');
  const [logoInputUrl, setLogoInputUrl] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoSuccessMsg, setLogoSuccessMsg] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');
  const [brandColor, setBrandColor] = useState('#203829');
  const [taxPercentage, setTaxPercentage] = useState('5.0');
  const [serviceCharge, setServiceCharge] = useState('0.0');
  const [orderActive, setOrderActive] = useState(true);
  const [assistanceEnabled, setAssistanceEnabled] = useState(true);
  const [disabledAssistanceTypes, setDisabledAssistanceTypes] = useState<string[]>([]);
  const [cooldownSeconds, setCooldownSeconds] = useState('45');
  const [escalationMinutes, setEscalationMinutes] = useState('5');
  const [assistanceAnalytics, setAssistanceAnalytics] = useState<{
    total_30d: number;
    pending_now: number;
    urgent_30d: number;
    avg_ack_seconds: number;
    by_type?: Record<string, number>;
  } | null>(null);

  // Staff Modal
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffRole, setStaffRole] = useState<'manager' | 'cashier' | 'waiter' | 'kitchen'>('waiter');
  const [staffPassword, setStaffPassword] = useState('password123');

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await api.get('/settings');
      const r = res.data.restaurant;
      setData(res.data);
      setName(r.name || '');
      setPhone(r.phone || '');
      setEmail(r.email || '');
      setAddress(r.address || '');
      setCity(r.city || '');
      setState(r.state || '');
      setPincode(r.pincode || '');
      setBrandColor(r.brand_color || '#203829');
      setTaxPercentage(String(r.tax_percentage || 5.0));
      setServiceCharge(String(r.service_charge_percentage || 0.0));
      setOrderActive(Boolean(r.is_order_acceptance_active));
      setAssistanceEnabled(r.assistance_enabled !== false);
      setDisabledAssistanceTypes(r.assistance_config?.disabled_types || []);
      setCooldownSeconds(String(r.assistance_config?.cooldown_seconds ?? 45));
      setEscalationMinutes(String(r.assistance_config?.escalation_minutes ?? 5));
      if (res.data.assistance_analytics) {
        setAssistanceAnalytics(res.data.assistance_analytics);
      }
      setLogoUrl(r.logo_url || '');

      // Sync active restaurant in auth store
      if (activeRestaurant) {
        setActiveRestaurant({
          ...activeRestaurant,
          name: r.name,
          logo_url: r.logo_url,
          brand_color: r.brand_color,
        });
        updateBrowserBranding({
          restaurantName: r.name,
          pageTitle: 'Settings & Branding',
          logoUrl: r.logo_url,
        });
      }
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingLogo(true);
      setLogoSuccessMsg(null);

      const formData = new FormData();
      formData.append('logo', file);

      const res = await api.post('/settings/logo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const updatedUrl = res.data.logo_url;
      setLogoUrl(updatedUrl);
      setLogoSuccessMsg('Logo uploaded successfully! Updated across your menu, dashboard, and browser tab.');

      if (activeRestaurant) {
        setActiveRestaurant({
          ...activeRestaurant,
          logo_url: updatedUrl,
        });
        updateBrowserBranding({
          restaurantName: activeRestaurant.name,
          pageTitle: 'Settings & Branding',
          logoUrl: updatedUrl,
        });
      }

      setTimeout(() => setLogoSuccessMsg(null), 3500);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Logo upload failed. Please try a smaller image (under 5MB).');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleApplyLogoUrl = async () => {
    if (!logoInputUrl.trim()) return;
    try {
      setUploadingLogo(true);
      const res = await api.post('/settings/logo', { logo_url: logoInputUrl.trim() });
      const updatedUrl = res.data.logo_url;
      setLogoUrl(updatedUrl);
      setLogoInputUrl('');
      setLogoSuccessMsg('Logo URL applied successfully!');

      if (activeRestaurant) {
        setActiveRestaurant({
          ...activeRestaurant,
          logo_url: updatedUrl,
        });
        updateBrowserBranding({
          restaurantName: activeRestaurant.name,
          pageTitle: 'Settings & Branding',
          logoUrl: updatedUrl,
        });
      }

      setTimeout(() => setLogoSuccessMsg(null), 3500);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update logo URL');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleRemoveLogo = async () => {
    if (!confirm('Remove restaurant logo and revert to letter avatar?')) return;
    try {
      await api.put('/settings/profile', { logo_url: null });
      setLogoUrl('');
      if (activeRestaurant) {
        setActiveRestaurant({
          ...activeRestaurant,
          logo_url: undefined,
        });
      }
      alert('Logo removed.');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to remove logo');
    }
  };

  const handleUpdateProfile = async () => {
    try {
      const res = await api.put('/settings/profile', {
        name,
        phone,
        email,
        address,
        city,
        state,
        pincode,
        brand_color: brandColor,
        tax_percentage: parseFloat(taxPercentage) || 0,
        service_charge_percentage: parseFloat(serviceCharge) || 0,
        is_order_acceptance_active: orderActive,
        assistance_enabled: assistanceEnabled,
        assistance_config: {
          disabled_types: disabledAssistanceTypes,
          cooldown_seconds: Math.max(10, parseInt(cooldownSeconds, 10) || 45),
          escalation_minutes: Math.max(1, parseInt(escalationMinutes, 10) || 5),
        },
        logo_url: logoUrl || undefined,
      });

      if (activeRestaurant) {
        setActiveRestaurant({
          ...activeRestaurant,
          name,
          brand_color: brandColor,
          logo_url: logoUrl || undefined,
        });
        updateBrowserBranding({
          restaurantName: name,
          pageTitle: 'Settings & Branding',
          logoUrl: logoUrl,
        });
      }

      alert('Restaurant settings updated successfully!');
      fetchSettings();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Update failed');
    }
  };

  const handleInviteStaff = async () => {
    if (!staffName || !staffEmail || !staffPassword) return;
    try {
      await api.post('/settings/staff', {
        name: staffName.trim(),
        email: staffEmail.trim(),
        phone: staffPhone.trim() || undefined,
        role: staffRole,
        password: staffPassword,
      });
      setIsStaffModalOpen(false);
      setStaffName('');
      setStaffEmail('');
      fetchSettings();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Staff invitation failed');
    }
  };

  const handleRemoveStaff = async (id: number) => {
    if (!confirm('Revoke access for this staff member?')) return;
    try {
      await api.delete(`/settings/staff/${id}`);
      fetchSettings();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Action failed');
    }
  };

  const handleToggleStaffStatus = async (s: any) => {
    const nextStatus = s.status === 'active' ? 'suspended' : 'active';
    try {
      await api.put(`/settings/staff/${s.id}`, { status: nextStatus });
      fetchSettings();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update staff status');
    }
  };

  const staff = data?.staff || [];
  const staffUsage = data?.staff_usage;
  const anyLimitReached =
    staffUsage &&
    ((staffUsage.waiter_kitchen_limit !== null &&
      staffUsage.waiter_kitchen_used >= staffUsage.waiter_kitchen_limit) ||
      (staffUsage.cashier_limit !== null && staffUsage.cashier_used >= staffUsage.cashier_limit) ||
      (staffUsage.manager_limit !== null && staffUsage.manager_used >= staffUsage.manager_limit));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-heading">Restaurant Settings & Brand Identity</h1>
        <p className="text-xs text-subtext mt-0.5">
          Establishment logo, browser favicon, brand colors, GST billing rules, and staff management
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column: Logo & General Profile */}
        <div className="lg:col-span-2 space-y-5">
          {/* Establishment Logo & Brand Icon Card */}
          <Card className="p-5 border-2 border-forest/10 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h3 className="text-sm font-bold text-heading flex items-center gap-2">
                  <ImageIcon size={16} className="text-forest" />
                  <span>Restaurant Logo & Browser Icon</span>
                </h3>
                <p className="text-xs text-subtext mt-0.5">
                  Appears in the dashboard sidebar, customer QR menu header, print standees, and browser tab favicon
                </p>
              </div>
              <span className="text-[10px] font-bold text-forest bg-forest/10 px-2.5 py-0.5 rounded-full">
                Active Brand Identity
              </span>
            </div>

            {logoSuccessMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800 flex items-center gap-2">
                <Check size={16} className="text-emerald-600" />
                <span>{logoSuccessMsg}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center gap-5 pt-1">
              {/* Logo Preview Square */}
              <div className="relative group shrink-0">
                <div className="w-24 h-24 rounded-2xl border-2 border-dashed border-border bg-canvas flex flex-col items-center justify-center p-2 overflow-hidden shadow-xs">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt="Restaurant Logo"
                      className="w-full h-full object-contain rounded-xl"
                    />
                  ) : (
                    <div className="text-center">
                      <ImageIcon size={28} className="mx-auto text-gray-400 mb-1" />
                      <span className="text-[10px] text-subtext font-semibold block leading-tight">
                        No Logo
                      </span>
                    </div>
                  )}
                </div>

                {logoUrl && (
                  <button
                    onClick={handleRemoveLogo}
                    title="Remove Logo"
                    className="absolute -top-2 -right-2 w-6 h-6 bg-rose-500 hover:bg-rose-600 text-white rounded-full flex items-center justify-center text-xs shadow-sm transition-all"
                  >
                    ×
                  </button>
                )}
              </div>

              {/* Upload & Paste Controls */}
              <div className="flex-1 space-y-3 w-full">
                <div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={uploadingLogo}
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2 bg-forest hover:bg-forest-light text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-2 disabled:opacity-50"
                    >
                      <Upload size={14} />
                      <span>{uploadingLogo ? 'Uploading Logo...' : 'Upload Logo from Device'}</span>
                    </button>

                    <span className="text-[11px] text-subtext">PNG, JPG, WebP, SVG up to 5MB</span>
                  </div>
                </div>

                {/* Paste URL Option */}
                <div className="pt-2 border-t border-border">
                  <label className="text-[11px] font-semibold text-heading block mb-1">
                    Or paste an image URL:
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="url"
                      placeholder="https://example.com/logo.png"
                      value={logoInputUrl}
                      onChange={(e) => setLogoInputUrl(e.target.value)}
                      className="flex-1 text-xs p-2 bg-canvas border border-border rounded-lg text-heading focus:outline-none focus:ring-1 focus:ring-forest"
                    />
                    <button
                      type="button"
                      disabled={uploadingLogo || !logoInputUrl.trim()}
                      onClick={handleApplyLogoUrl}
                      className="px-3 py-2 bg-surface border border-border hover:bg-canvas text-heading text-xs font-bold rounded-lg transition-colors shadow-xs disabled:opacity-50"
                    >
                      Apply URL
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* General Profile & Contact */}
          <Card className="space-y-4">
            <h3 className="text-sm font-bold text-heading flex items-center gap-2">
              <Building size={16} className="text-forest" />
              <span>General Profile & Contact</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-heading block mb-1">Restaurant Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-forest"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-heading block mb-1">Contact Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-forest"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-heading block mb-1">Contact Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-forest"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-heading block mb-1">Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-forest"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-heading block mb-1">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-heading block mb-1">State</label>
                <input
                  type="text"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-heading block mb-1">PIN Code</label>
                <input
                  type="text"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl"
                />
              </div>
            </div>
          </Card>

          {/* Tax & Operational Control */}
          <Card className="space-y-4">
            <h3 className="text-sm font-bold text-heading flex items-center gap-2">
              <Palette size={16} className="text-forest" />
              <span>Tax Configuration & Brand Color</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-heading block mb-1">Restaurant GST (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={taxPercentage}
                  onChange={(e) => setTaxPercentage(e.target.value)}
                  className="w-full text-xs p-2 bg-canvas border border-border rounded-xl"
                />
                <span className="text-[10px] text-subtext mt-0.5 block">Standard Indian Dining GST: 5%</span>
              </div>

              <div>
                <label className="text-xs font-semibold text-heading block mb-1">Service Charge (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={serviceCharge}
                  onChange={(e) => setServiceCharge(e.target.value)}
                  className="w-full text-xs p-2 bg-canvas border border-border rounded-xl"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-heading block mb-1">Brand Theme Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                    className="w-8 h-8 rounded border border-border cursor-pointer p-0.5"
                  />
                  <input
                    type="text"
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                    className="w-full text-xs p-2 bg-canvas border border-border rounded-xl font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-border flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-heading block">Accept Customer Orders</span>
                <span className="text-[10px] text-subtext">Toggle off during heavy rushes or closing hours</span>
              </div>
              <input
                type="checkbox"
                checked={orderActive}
                onChange={(e) => setOrderActive(e.target.checked)}
                className="w-4 h-4 text-forest rounded focus:ring-forest cursor-pointer"
              />
            </div>

            <button
              onClick={handleUpdateProfile}
              className="py-2.5 px-5 bg-terracotta hover:bg-terracotta-hover text-white text-xs font-bold rounded-xl transition-all shadow-xs"
            >
              Save All Settings
            </button>
          </Card>

          {/* Table Assistance Configuration & Analytics */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <div>
                <h3 className="text-sm font-bold text-heading">Customer Table Assistance</h3>
                <p className="text-[11px] text-subtext">Configure QR menu assistance options, duplicate cooldown &amp; response analytics</p>
              </div>
              <input
                type="checkbox"
                checked={assistanceEnabled}
                onChange={(e) => setAssistanceEnabled(e.target.checked)}
                className="w-4 h-4 text-forest rounded focus:ring-forest cursor-pointer"
              />
            </div>

            {assistanceAnalytics && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-2.5 rounded-xl bg-canvas border border-border">
                  <span className="text-[10px] text-subtext block">30d Requests</span>
                  <span className="text-sm font-bold text-heading tabular-nums">{assistanceAnalytics.total_30d}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-canvas border border-border">
                  <span className="text-[10px] text-subtext block">Pending Now</span>
                  <span className="text-sm font-bold text-terracotta tabular-nums">{assistanceAnalytics.pending_now}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-canvas border border-border">
                  <span className="text-[10px] text-subtext block">Urgent (30d)</span>
                  <span className="text-sm font-bold text-red-600 dark:text-red-400 tabular-nums">{assistanceAnalytics.urgent_30d}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-canvas border border-border">
                  <span className="text-[10px] text-subtext block">Avg Ack Time</span>
                  <span className="text-sm font-bold text-heading tabular-nums">{assistanceAnalytics.avg_ack_seconds}s</span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-heading block mb-1">Duplicate Cooldown (seconds)</label>
                <input
                  type="number"
                  min={10}
                  max={600}
                  value={cooldownSeconds}
                  onChange={(e) => setCooldownSeconds(e.target.value)}
                  className="w-full text-xs p-2 bg-canvas border border-border rounded-xl"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-heading block mb-1">Escalation Threshold (minutes)</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={escalationMinutes}
                  onChange={(e) => setEscalationMinutes(e.target.value)}
                  className="w-full text-xs p-2 bg-canvas border border-border rounded-xl"
                />
              </div>
            </div>

            <div>
              <span className="text-xs font-semibold text-heading block mb-2">Enabled Request Types</span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { key: 'call_waiter', label: 'Call Waiter' },
                  { key: 'request_water', label: 'Request Water' },
                  { key: 'request_bill', label: 'Request Bill' },
                  { key: 'urgent_assistance', label: 'Urgent Assistance' },
                ].map((opt) => {
                  const enabled = !disabledAssistanceTypes.includes(opt.key);
                  return (
                    <label
                      key={opt.key}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-canvas border border-border text-xs cursor-pointer"
                    >
                      <span className="font-medium text-heading">{opt.label}</span>
                      <input
                        type="checkbox"
                        checked={enabled}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setDisabledAssistanceTypes((prev) => prev.filter((t) => t !== opt.key));
                          } else {
                            setDisabledAssistanceTypes((prev) => [...prev, opt.key]);
                          }
                        }}
                        className="w-4 h-4 text-forest rounded cursor-pointer"
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            <button
              onClick={handleUpdateProfile}
              className="py-2 px-4 bg-forest hover:bg-forest-hover text-white text-xs font-bold rounded-xl transition-all shadow-xs"
            >
              Save Assistance Settings
            </button>
          </Card>
        </div>

        {/* Right Column: Staff Management */}
        <div className="space-y-4">
          <Card>
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-border">
              <div>
                <h3 className="text-sm font-bold text-heading flex items-center gap-2">
                  <Users size={16} className="text-forest" />
                  <span>Restaurant Staff</span>
                </h3>
                <p className="text-xs text-subtext">Role-based accounts</p>
              </div>
              <button
                onClick={() => setIsStaffModalOpen(true)}
                className="px-2.5 py-1 bg-forest hover:bg-forest-light text-white rounded-lg text-xs font-bold transition-all shadow-xs"
              >
                + Invite
              </button>
            </div>

            {staffUsage && (
              <div className="mb-4 p-3 rounded-xl bg-canvas border border-border text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-subtext">Waiter &amp; Kitchen Staff:</span>
                  <span className="font-bold text-heading tabular-nums">
                    {staffUsage.waiter_kitchen_limit === null
                      ? `${staffUsage.waiter_kitchen_used} / Unlimited`
                      : `${staffUsage.waiter_kitchen_used} / ${staffUsage.waiter_kitchen_limit}`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-subtext">Cashiers:</span>
                  <span className="font-bold text-heading tabular-nums">
                    {staffUsage.cashier_limit === null
                      ? `${staffUsage.cashier_used} / Unlimited`
                      : `${staffUsage.cashier_used} / ${staffUsage.cashier_limit}`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-subtext">Managers:</span>
                  <span className="font-bold text-heading tabular-nums">
                    {staffUsage.manager_limit === null
                      ? `${staffUsage.manager_used} / Unlimited`
                      : `${staffUsage.manager_used} / ${staffUsage.manager_limit}`}
                  </span>
                </div>
                {anyLimitReached && (
                  <div className="pt-1.5 border-t border-border flex items-center justify-between">
                    <span className="text-[11px] text-terracotta font-semibold">
                      Plan role limit reached
                    </span>
                    <Link to="/app/subscription" className="text-[11px] font-bold text-forest hover:underline">
                      Upgrade Plan →
                    </Link>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2.5">
              {staff.map((s: any) => (
                <div key={s.id} className="p-3 rounded-xl border border-border bg-canvas/40 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-heading block">{s.name}</span>
                    <span className="text-[10px] text-subtext block">{s.email}</span>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="text-[10px] font-bold text-forest uppercase bg-forest/10 px-1.5 py-0.5 rounded inline-block">
                        {s.role}
                      </span>
                      {s.status === 'suspended' && (
                        <span className="text-[10px] font-bold text-status-warning uppercase bg-amber-500/15 px-1.5 py-0.5 rounded inline-block">
                          Suspended
                        </span>
                      )}
                    </div>
                  </div>

                  {s.role !== 'owner' && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleStaffStatus(s)}
                        className="px-2 py-1 rounded border border-border text-[10px] font-semibold text-heading hover:bg-surface-secondary"
                      >
                        {s.status === 'active' ? 'Suspend' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveStaff(s.id)}
                        className="p-1 text-subtext hover:text-status-error transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Invite Staff Modal */}
      {isStaffModalOpen && (
        <Modal
          isOpen={true}
          onClose={() => setIsStaffModalOpen(false)}
          title="Invite Restaurant Staff Member"
          description="Grant team members role-based access to KDS, waiter calls, or cashier settlement."
        >
          <div className="space-y-4 pt-2">
            <div>
              <label className="text-xs font-semibold text-heading block mb-1">Full Name</label>
              <input
                type="text"
                placeholder="e.g. Chef Sanjay"
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-heading block mb-1">Email Address</label>
              <input
                type="email"
                placeholder="sanjay@theolivebistro.com"
                value={staffEmail}
                onChange={(e) => setStaffEmail(e.target.value)}
                className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-heading block mb-1">Phone Number (Optional)</label>
              <input
                type="text"
                placeholder="+91 98123 45678"
                value={staffPhone}
                onChange={(e) => setStaffPhone(e.target.value)}
                className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-heading block mb-1">Operational Role</label>
              <select
                value={staffRole}
                onChange={(e) => setStaffRole(e.target.value as any)}
                className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl"
              >
                <option value="manager">Manager (Menu, floor & reports)</option>
                <option value="kitchen">Kitchen Chef (KDS Station)</option>
                <option value="waiter">Waiter (Table calls & order pickup)</option>
                <option value="cashier">Cashier (Bill settlement & payments)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-heading block mb-1">Initial Password</label>
              <input
                type="text"
                value={staffPassword}
                onChange={(e) => setStaffPassword(e.target.value)}
                className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl font-mono"
              />
            </div>

            <button
              onClick={handleInviteStaff}
              className="w-full py-2.5 bg-forest hover:bg-forest-light text-white text-xs font-bold rounded-xl transition-all shadow-xs"
            >
              Send Staff Invitation
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Search, Building, Clock, ShieldCheck, AlertCircle } from 'lucide-react';
import api from '../../services/api';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { formatDateTime } from '../../utils/format';

export const SuperAdminRestaurants: React.FC = () => {
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedResto, setSelectedResto] = useState<any | null>(null);
  const [extendDays, setExtendDays] = useState('30');
  const [submitting, setSubmitting] = useState(false);

  const fetchRestaurants = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/restaurants', { params: { search: search.trim() || undefined } });
      setRestaurants(res.data.data || res.data || []);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRestaurants();
  }, [search]);

  const handleExtendTrial = async () => {
    if (!selectedResto) return;
    try {
      setSubmitting(true);
      await api.post(`/admin/restaurants/${selectedResto.id}/trial`, {
        days: parseInt(extendDays) || 30,
      });
      alert(`Trial extended by ${extendDays} days.`);
      setSelectedResto(null);
      fetchRestaurants();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to extend trial');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (resto: any, newStatus: string) => {
    if (!confirm(`Change restaurant status to ${newStatus}?`)) return;
    try {
      await api.post(`/admin/restaurants/${resto.id}/status`, { status: newStatus });
      fetchRestaurants();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Status update failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-heading">Tenant Restaurant Directory</h1>
          <p className="text-xs text-subtext mt-0.5">
            Manage restaurant onboarding status, extend trial periods, and control account states
          </p>
        </div>

        <div className="relative min-w-[260px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtext" />
          <input
            type="text"
            placeholder="Search restaurant name, slug, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-white border border-border rounded-lg text-xs text-heading focus:outline-none focus:ring-2 focus:ring-forest shadow-xs"
          />
        </div>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-subtext text-[10px] uppercase font-semibold">
                <th className="pb-2.5">Restaurant</th>
                <th className="pb-2.5">Owner & Phone</th>
                <th className="pb-2.5">Floor Tables</th>
                <th className="pb-2.5">Trial Expiry</th>
                <th className="pb-2.5">Status</th>
                <th className="pb-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {restaurants.map((r) => (
                <tr key={r.id} className="hover:bg-canvas/50 transition-colors">
                  <td className="py-3">
                    <span className="font-bold text-heading block">{r.name}</span>
                    <span className="text-[10px] text-subtext">/{r.slug}</span>
                  </td>
                  <td className="py-3">
                    <span className="font-medium text-heading block">{r.owner?.name}</span>
                    <span className="text-[10px] text-subtext">{r.phone}</span>
                  </td>
                  <td className="py-3 text-subtext">
                    {r.tables?.length || 0} tables
                  </td>
                  <td className="py-3 text-subtext">
                    {r.trial_ends_at ? r.trial_ends_at.substring(0, 10) : 'N/A'}
                  </td>
                  <td className="py-3">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${
                      r.status === 'active'
                        ? 'bg-emerald-50 text-status-success'
                        : r.status === 'trial'
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-rose-50 text-status-error'
                    }`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="py-3 text-right space-x-1.5">
                    <button
                      onClick={() => setSelectedResto(r)}
                      className="px-2.5 py-1 bg-white border border-border text-heading rounded-md text-[11px] font-semibold hover:bg-canvas shadow-xs"
                    >
                      Extend Trial
                    </button>
                    {r.status === 'suspended' ? (
                      <button
                        onClick={() => handleToggleStatus(r, 'active')}
                        className="px-2.5 py-1 bg-emerald-600 text-white rounded-md text-[11px] font-semibold hover:bg-emerald-700 shadow-xs"
                      >
                        Reactivate
                      </button>
                    ) : (
                      <button
                        onClick={() => handleToggleStatus(r, 'suspended')}
                        className="px-2.5 py-1 bg-rose-50 text-status-error border border-rose-200 rounded-md text-[11px] font-semibold hover:bg-rose-100 shadow-xs"
                      >
                        Suspend
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Extend Trial Modal */}
      {selectedResto && (
        <Modal
          isOpen={true}
          onClose={() => setSelectedResto(null)}
          title={`Extend Trial • ${selectedResto.name}`}
          description="Grant additional trial days to allow onboarding completion."
        >
          <div className="space-y-4 pt-2">
            <div>
              <label className="text-xs font-semibold text-heading block mb-1">
                Additional Days to Grant
              </label>
              <select
                value={extendDays}
                onChange={(e) => setExtendDays(e.target.value)}
                className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl"
              >
                <option value="15">15 Days</option>
                <option value="30">30 Days (Recommended)</option>
                <option value="60">60 Days</option>
              </select>
            </div>

            <button
              disabled={submitting}
              onClick={handleExtendTrial}
              className="w-full py-2.5 bg-forest hover:bg-forest-light text-white text-xs font-bold rounded-xl transition-colors shadow-xs disabled:opacity-50"
            >
              {submitting ? 'Updating...' : `Extend Trial by ${extendDays} Days`}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};

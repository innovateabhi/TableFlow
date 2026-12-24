import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Kanban, List, Plus } from 'lucide-react';
import api from '../../services/api';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { toast } from '../../components/common/Toast';
import { formatCurrency, formatDateTime } from '../../utils/format';

const STAGES = [
  { key: 'new', label: 'New' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'demo_scheduled', label: 'Demo Scheduled' },
  { key: 'trial_started', label: 'Trial Started' },
  { key: 'negotiation', label: 'Negotiation' },
  { key: 'converted', label: 'Converted' },
  { key: 'lost', label: 'Lost' },
];

export const SuperAdminLeadsCrm: React.FC = () => {
  const queryClient = useQueryClient();
  const [view, setView] = useState<'list' | 'kanban'>('list');
  const [stageFilter, setStageFilter] = useState('all');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [form, setForm] = useState({
    restaurant_name: '',
    name: '',
    phone: '',
    email: '',
    city: '',
    source: 'outbound_sales',
    table_count: '',
    quoted_plan_code: 'professional',
    assigned_coupon_code: '',
    quotation_amount: '',
    admin_notes: '',
  });

  const { data } = useQuery({
    queryKey: ['admin-leads', stageFilter],
    queryFn: async () =>
      (await api.get('/admin/leads', { params: { status: stageFilter !== 'all' ? stageFilter : undefined } })).data,
  });

  const leads: any[] = data?.data || [];

  const handleStageChange = async (id: number, status: string) => {
    try {
      await api.patch(`/admin/leads/${id}`, { status });
      toast.success('Lead stage updated.');
      queryClient.invalidateQueries({ queryKey: ['admin-leads'] });
    } catch {
      toast.error('Failed to update lead.');
    }
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/leads', {
        ...form,
        table_count: form.table_count ? Number(form.table_count) : undefined,
        quotation_amount: form.quotation_amount ? Number(form.quotation_amount) : undefined,
      });
      toast.success('Prospective restaurant added to CRM.');
      setIsAddOpen(false);
      setForm({
        restaurant_name: '',
        name: '',
        phone: '',
        email: '',
        city: '',
        source: 'outbound_sales',
        table_count: '',
        quoted_plan_code: 'professional',
        assigned_coupon_code: '',
        quotation_amount: '',
        admin_notes: '',
      });
      queryClient.invalidateQueries({ queryKey: ['admin-leads'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to add lead.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-heading">Sales CRM &amp; Lead Pipeline</h1>
          <p className="text-xs text-subtext mt-0.5">
            Track demo enquiries, outbound prospects, quotations, and trial conversions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="h-9 px-2.5 rounded-lg border border-border bg-surface text-xs text-heading"
          >
            <option value="all">All Stages</option>
            {STAGES.map((s) => (
              <option key={s.key} value={s.key}>{s.label}</option>
            ))}
          </select>

          <div className="inline-flex rounded-lg border border-border bg-surface p-0.5">
            <button
              type="button"
              onClick={() => setView('list')}
              className={`px-2.5 py-1 rounded text-xs font-semibold inline-flex items-center gap-1 ${
                view === 'list' ? 'bg-forest text-white' : 'text-subtext'
              }`}
            >
              <List size={13} /> List
            </button>
            <button
              type="button"
              onClick={() => setView('kanban')}
              className={`px-2.5 py-1 rounded text-xs font-semibold inline-flex items-center gap-1 ${
                view === 'kanban' ? 'bg-forest text-white' : 'text-subtext'
              }`}
            >
              <Kanban size={13} /> Kanban
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="h-9 px-3 bg-terracotta hover:bg-terracotta-hover text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus size={14} /> Add Prospect
          </button>
        </div>
      </div>

      {view === 'list' ? (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-subtext text-[10px] uppercase">
                  <th className="pb-2">Restaurant &amp; Contact</th>
                  <th className="pb-2">Source</th>
                  <th className="pb-2">Quote / Coupon</th>
                  <th className="pb-2">Created</th>
                  <th className="pb-2 text-right">Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {leads.map((l) => (
                  <tr key={l.id}>
                    <td className="py-3">
                      <span className="font-bold text-heading block">{l.restaurant_name || l.name}</span>
                      <span className="text-[11px] text-subtext">
                        {l.name} · {l.phone || l.email} {l.city ? `· ${l.city}` : ''}
                      </span>
                    </td>
                    <td className="py-3 text-subtext capitalize">{(l.source || l.type || 'website').replace('_', ' ')}</td>
                    <td className="py-3 text-xs">
                      {l.quoted_plan_code && <span className="capitalize font-semibold text-heading">{l.quoted_plan_code}</span>}
                      {l.quotation_amount ? ` · ${formatCurrency(l.quotation_amount)}` : ''}
                      {l.assigned_coupon_code && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-terracotta/15 text-terracotta font-mono text-[10px]">
                          {l.assigned_coupon_code}
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-subtext">{formatDateTime(l.created_at)}</td>
                    <td className="py-3 text-right">
                      <select
                        value={l.status}
                        onChange={(e) => handleStageChange(l.id, e.target.value)}
                        className="h-8 px-2 rounded-lg border border-border bg-canvas text-xs text-heading"
                      >
                        {STAGES.map((s) => (
                          <option key={s.key} value={s.key}>{s.label}</option>
                        ))}
                        <option value="follow_up">Follow-up</option>
                        <option value="closed">Closed</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 items-start">
          {STAGES.map((stage) => {
            const stageLeads = leads.filter((l) => l.status === stage.key);
            return (
              <Card key={stage.key} className="space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <span className="text-xs font-bold text-heading">{stage.label}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-surface-secondary text-heading">
                    {stageLeads.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {stageLeads.map((l) => (
                    <div key={l.id} className="p-2.5 rounded-lg bg-canvas border border-border text-xs space-y-1.5">
                      <span className="font-bold text-heading block">{l.restaurant_name || l.name}</span>
                      <span className="text-[11px] text-subtext block">{l.phone || l.email}</span>
                      <select
                        value={l.status}
                        onChange={(e) => handleStageChange(l.id, e.target.value)}
                        className="w-full h-7 px-2 rounded border border-border bg-surface text-[11px] text-heading"
                      >
                        {STAGES.map((s) => (
                          <option key={s.key} value={s.key}>{s.label}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Add Prospective Restaurant">
        <form onSubmit={handleCreateLead} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              value={form.restaurant_name}
              onChange={(e) => setForm({ ...form, restaurant_name: e.target.value })}
              placeholder="Restaurant Name *"
              className="h-9 px-3 rounded-lg border border-border bg-canvas text-heading"
            />
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Contact Name *"
              className="h-9 px-3 rounded-lg border border-border bg-canvas text-heading"
            />
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="Phone"
              className="h-9 px-3 rounded-lg border border-border bg-canvas text-heading"
            />
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="Email"
              className="h-9 px-3 rounded-lg border border-border bg-canvas text-heading"
            />
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="City"
              className="h-9 px-3 rounded-lg border border-border bg-canvas text-heading"
            />
            <select
              value={form.quoted_plan_code}
              onChange={(e) => setForm({ ...form, quoted_plan_code: e.target.value })}
              className="h-9 px-3 rounded-lg border border-border bg-canvas text-heading"
            >
              <option value="starter">Starter</option>
              <option value="professional">Professional</option>
              <option value="business">Business</option>
            </select>
            <input
              type="number"
              value={form.quotation_amount}
              onChange={(e) => setForm({ ...form, quotation_amount: e.target.value })}
              placeholder="Quotation Amount (₹)"
              className="h-9 px-3 rounded-lg border border-border bg-canvas text-heading"
            />
            <input
              type="text"
              value={form.assigned_coupon_code}
              onChange={(e) => setForm({ ...form, assigned_coupon_code: e.target.value.toUpperCase() })}
              placeholder="Coupon Code"
              className="h-9 px-3 rounded-lg border border-border bg-canvas font-mono uppercase text-heading"
            />
          </div>
          <textarea
            rows={2}
            value={form.admin_notes}
            onChange={(e) => setForm({ ...form, admin_notes: e.target.value })}
            placeholder="Follow-up notes..."
            className="w-full p-2.5 rounded-lg border border-border bg-canvas text-heading"
          />
          <button type="submit" className="w-full h-10 bg-forest text-white font-semibold rounded-lg">
            Save Prospect
          </button>
        </form>
      </Modal>
    </div>
  );
};

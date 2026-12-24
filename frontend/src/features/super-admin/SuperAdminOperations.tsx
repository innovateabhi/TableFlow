import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, Megaphone, Plus, Shield, UserCog } from 'lucide-react';
import api from '../../services/api';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { toast } from '../../components/common/Toast';
import { formatDateTime } from '../../utils/format';

export const SuperAdminAnnouncements: React.FC = () => {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    body: '',
    type: 'announcement',
    priority: 'normal',
    target_audience: 'all',
    target_plan_code: 'starter',
    publish_now: true,
  });

  const { data } = useQuery({
    queryKey: ['admin-announcements'],
    queryFn: async () => (await api.get('/admin/announcements')).data,
  });

  const rows: any[] = data?.announcements || [];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/announcements', form);
      toast.success('Announcement created.');
      setOpen(false);
      setForm({ title: '', body: '', type: 'announcement', priority: 'normal', target_audience: 'all', target_plan_code: 'starter', publish_now: true });
      queryClient.invalidateQueries({ queryKey: ['admin-announcements'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not create announcement.');
    }
  };

  const handleToggle = async (id: number) => {
    try {
      await api.patch(`/admin/announcements/${id}/toggle`);
      queryClient.invalidateQueries({ queryKey: ['admin-announcements'] });
    } catch {
      toast.error('Action failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-heading">Platform Announcements</h1>
          <p className="text-xs text-subtext">Targeted maintenance notices, feature releases, and operational alerts</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="h-9 px-3 bg-terracotta text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus size={14} /> New Announcement
        </button>
      </div>

      <div className="space-y-3">
        {rows.length === 0 ? (
          <Card className="py-12 text-center text-xs text-subtext">No platform announcements yet.</Card>
        ) : (
          rows.map((a) => (
            <Card key={a.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Megaphone size={14} className="text-terracotta" />
                  <span className="font-bold text-sm text-heading">{a.title}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-surface-secondary text-heading">
                    {a.target_audience}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${a.status === 'published' ? 'bg-emerald-500/15 text-status-success' : 'bg-amber-500/15 text-amber-600'}`}>
                    {a.status}
                  </span>
                </div>
                <p className="text-xs text-subtext">{a.body}</p>
                <span className="text-[11px] text-subtext block">Reads: {a.reads_count ?? 0} · {formatDateTime(a.created_at)}</span>
              </div>
              <button
                type="button"
                onClick={() => handleToggle(a.id)}
                className="px-3 py-1.5 rounded-lg border border-border bg-canvas text-xs font-semibold text-heading shrink-0"
              >
                {a.status === 'published' ? 'Archive' : 'Publish'}
              </button>
            </Card>
          ))
        )}
      </div>

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Create Announcement">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Title *"
            className="w-full h-9 px-3 rounded-lg border border-border bg-canvas text-heading"
          />
          <textarea
            rows={3}
            required
            value={form.body}
            onChange={(e) => setForm({ ...form, body: e.target.value })}
            placeholder="Announcement message *"
            className="w-full p-2.5 rounded-lg border border-border bg-canvas text-heading"
          />
          <div className="grid grid-cols-3 gap-2">
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="h-9 px-2 rounded-lg border border-border bg-canvas text-heading">
              <option value="announcement">Announcement</option>
              <option value="maintenance">Maintenance</option>
              <option value="feature_release">Feature Release</option>
              <option value="offer">Offer</option>
              <option value="security_notice">Security Notice</option>
            </select>
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="h-9 px-2 rounded-lg border border-border bg-canvas text-heading">
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
            <select value={form.target_audience} onChange={(e) => setForm({ ...form, target_audience: e.target.value })} className="h-9 px-2 rounded-lg border border-border bg-canvas text-heading">
              <option value="all">All Restaurants</option>
              <option value="trial">Trial Accounts</option>
              <option value="paid">Paid Accounts</option>
              <option value="plan">Specific Plan</option>
            </select>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.publish_now} onChange={(e) => setForm({ ...form, publish_now: e.target.checked })} />
            <span>Publish immediately</span>
          </label>
          <button type="submit" className="w-full h-10 bg-forest text-white font-semibold rounded-lg">
            Save Announcement
          </button>
        </form>
      </Modal>
    </div>
  );
};

export const SuperAdminHealth: React.FC = () => {
  const queryClient = useQueryClient();
  const [maintForm, setMaintForm] = useState<any>(null);

  const { data } = useQuery({
    queryKey: ['admin-health'],
    queryFn: async () => {
      const d = (await api.get('/admin/health')).data;
      setMaintForm({
        maintenance_mode: Boolean(d.maintenance_mode),
        maintenance_notice: d.maintenance_notice || '',
        self_registration_enabled: Boolean(d.feature_flags?.self_registration_enabled ?? true),
        public_demo_enabled: Boolean(d.feature_flags?.public_demo_enabled ?? true),
        coupons_enabled: Boolean(d.feature_flags?.coupons_enabled ?? true),
      });
      return d;
    },
  });

  const handleSaveMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/admin/maintenance', maintForm);
      toast.success('Maintenance & feature flags updated.');
      queryClient.invalidateQueries({ queryKey: ['admin-health'] });
    } catch {
      toast.error('Failed to update maintenance settings.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-heading">System Health &amp; Maintenance</h1>
        <p className="text-xs text-subtext">Live database, SMTP, storage, and feature-flag checks</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <span className="text-[10px] font-bold uppercase text-subtext">API &amp; Database</span>
          <span className={`text-lg font-bold mt-1 block capitalize ${data?.database === 'connected' ? 'text-status-success' : 'text-status-error'}`}>
            {data?.database || 'Checking...'}
          </span>
          <span className="text-[11px] text-subtext">PHP {data?.php_version} · Laravel {data?.laravel_version}</span>
        </Card>
        <Card>
          <span className="text-[10px] font-bold uppercase text-subtext">SMTP Delivery</span>
          <span className={`text-lg font-bold mt-1 block ${data?.smtp_configured ? 'text-status-success' : 'text-amber-600 dark:text-amber-400'}`}>
            {data?.smtp_configured ? 'Configured' : 'Unconfigured'}
          </span>
          <span className="text-[11px] text-subtext">
            Sent: {data?.email_stats?.sent ?? 0} · Failed: {data?.email_stats?.failed ?? 0}
          </span>
        </Card>
        <Card>
          <span className="text-[10px] font-bold uppercase text-subtext">Failed Jobs</span>
          <span className="text-lg font-bold text-heading mt-1 block tabular-nums">{data?.failed_jobs ?? 0}</span>
          <span className="text-[11px] text-subtext">Timezone: {data?.timezone}</span>
        </Card>
        <Card>
          <span className="text-[10px] font-bold uppercase text-subtext">Storage Free</span>
          <span className="text-lg font-bold text-heading mt-1 block tabular-nums">
            {data?.storage_free_mb ? `${data.storage_free_mb} MB` : 'N/A'}
          </span>
          <span className="text-[11px] text-subtext">Shared-hosting safe</span>
        </Card>
      </div>

      {maintForm && (
        <Card>
          <h2 className="text-sm font-bold text-heading mb-3 flex items-center gap-2">
            <Activity size={15} className="text-terracotta" />
            <span>Controlled Maintenance &amp; Feature Flags</span>
          </h2>
          <form onSubmit={handleSaveMaintenance} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={maintForm.maintenance_mode} onChange={(e) => setMaintForm({ ...maintForm, maintenance_mode: e.target.checked })} />
                <span className="font-semibold text-heading">Platform Maintenance Notice Banner</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={maintForm.self_registration_enabled} onChange={(e) => setMaintForm({ ...maintForm, self_registration_enabled: e.target.checked })} />
                <span className="font-semibold text-heading">Self-Service Registration Enabled</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={maintForm.public_demo_enabled} onChange={(e) => setMaintForm({ ...maintForm, public_demo_enabled: e.target.checked })} />
                <span className="font-semibold text-heading">Live Interactive Demo Enabled</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={maintForm.coupons_enabled} onChange={(e) => setMaintForm({ ...maintForm, coupons_enabled: e.target.checked })} />
                <span className="font-semibold text-heading">Subscription Coupons Enabled</span>
              </label>
            </div>
            <input
              type="text"
              value={maintForm.maintenance_notice}
              onChange={(e) => setMaintForm({ ...maintForm, maintenance_notice: e.target.value })}
              placeholder="Optional scheduled maintenance notice..."
              className="w-full h-9 px-3 rounded-lg border border-border bg-canvas text-heading"
            />
            <button type="submit" className="px-4 h-9 bg-forest text-white font-semibold rounded-lg">
              Save System Controls
            </button>
          </form>
        </Card>
      )}
    </div>
  );
};

export const SuperAdminAuditLogs: React.FC = () => {
  const { data } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: async () => (await api.get('/admin/audit-logs')).data,
  });
  const logs: any[] = data?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-heading">Security &amp; Audit Logs</h1>
        <p className="text-xs text-subtext">Immutable administrative, financial, and authentication audit trail</p>
      </div>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-subtext text-[10px] uppercase">
                <th className="pb-2">Action</th>
                <th className="pb-2">Actor</th>
                <th className="pb-2">Tenant</th>
                <th className="pb-2">IP Address</th>
                <th className="pb-2 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="py-2.5 font-mono font-semibold text-heading">{l.action}</td>
                  <td className="py-2.5 text-heading">{l.user?.name || l.user?.email || 'System'}</td>
                  <td className="py-2.5 text-subtext">{l.restaurant?.name || 'Platform'}</td>
                  <td className="py-2.5 font-mono text-subtext">{l.ip_address || '—'}</td>
                  <td className="py-2.5 text-right text-subtext">{formatDateTime(l.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export const SuperAdminAdmins: React.FC = () => {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', admin_role: 'support_executive', password: '' });

  const { data } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => (await api.get('/admin/users')).data,
  });
  const admins: any[] = data?.admins || [];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/users', form);
      toast.success('Administrator created.');
      setOpen(false);
      setForm({ name: '', email: '', phone: '', admin_role: 'support_executive', password: '' });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create administrator.');
    }
  };

  const handleUpdate = async (id: number, payload: any) => {
    try {
      await api.put(`/admin/users/${id}`, payload);
      toast.success('Administrator updated.');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Update blocked.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-heading">Administrator Accounts &amp; RBAC</h1>
          <p className="text-xs text-subtext">Manage platform roles with last-Super-Admin protection</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="h-9 px-3 bg-forest text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <UserCog size={14} /> Add Administrator
        </button>
      </div>

      <Card>
        <div className="space-y-2.5 text-xs">
          {admins.map((a) => (
            <div key={a.id} className="p-3 rounded-xl bg-canvas border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="font-bold text-heading flex items-center gap-1.5">
                  <Shield size={13} className="text-terracotta" /> {a.name}
                </span>
                <span className="text-subtext">{a.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={a.admin_role || 'super_admin'}
                  onChange={(e) => handleUpdate(a.id, { admin_role: e.target.value })}
                  className="h-8 px-2 rounded-lg border border-border bg-surface text-heading"
                >
                  <option value="super_admin">Super Admin</option>
                  <option value="finance_admin">Finance Admin</option>
                  <option value="sales_executive">Sales Executive</option>
                  <option value="support_executive">Support Executive</option>
                  <option value="technical_admin">Technical Admin</option>
                  <option value="auditor">Read-only Auditor</option>
                </select>
                <button
                  type="button"
                  onClick={() => handleUpdate(a.id, { is_active: !a.is_active })}
                  className={`px-2.5 py-1 rounded-lg font-semibold ${
                    a.is_active ? 'bg-rose-500/15 text-status-error' : 'bg-emerald-500/15 text-status-success'
                  }`}
                >
                  {a.is_active ? 'Suspend' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Create Platform Administrator">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full Name *" className="w-full h-9 px-3 rounded-lg border border-border bg-canvas text-heading" />
          <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email *" className="w-full h-9 px-3 rounded-lg border border-border bg-canvas text-heading" />
          <select value={form.admin_role} onChange={(e) => setForm({ ...form, admin_role: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-border bg-canvas text-heading">
            <option value="super_admin">Super Admin</option>
            <option value="finance_admin">Finance Admin</option>
            <option value="sales_executive">Sales Executive</option>
            <option value="support_executive">Support Executive</option>
            <option value="technical_admin">Technical Admin</option>
            <option value="auditor">Read-only Auditor</option>
          </select>
          <input type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Temporary Password (min 8 chars) *" className="w-full h-9 px-3 rounded-lg border border-border bg-canvas text-heading" />
          <button type="submit" className="w-full h-10 bg-forest text-white font-semibold rounded-lg">Create Administrator</button>
        </form>
      </Modal>
    </div>
  );
};

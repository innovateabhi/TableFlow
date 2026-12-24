import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LifeBuoy, Send, MessageSquare, Users, ShieldCheck, AlertTriangle, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { Card } from '../../components/common/Card';
import { toast } from '../../components/common/Toast';
import { formatDateTime } from '../../utils/format';

export const SuperAdminSupport: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<'tickets' | 'leads' | 'legal'>(
    initialTab === 'legal' ? 'legal' : initialTab === 'leads' ? 'leads' : 'tickets'
  );

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t === 'legal' || t === 'leads' || t === 'tickets') {
      setActiveTab(t);
    }
  }, [searchParams]);
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [replyText, setReplyText] = useState('');
  const [ticketStatus, setTicketStatus] = useState('in_progress');
  const [legalForm, setLegalForm] = useState<any>(null);
  const [savingLegal, setSavingLegal] = useState(false);

  const { data: legalRes } = useQuery({
    queryKey: ['admin-legal-overview'],
    queryFn: async () => {
      const d = (await api.get('/admin/legal/overview')).data;
      setLegalForm(d.business_legal_info);
      return d;
    },
    enabled: activeTab === 'legal',
  });

  const { data: ticketsRes } = useQuery({
    queryKey: ['admin-support'],
    queryFn: async () => (await api.get('/admin/support')).data,
  });

  const { data: leadsRes } = useQuery({
    queryKey: ['admin-leads'],
    queryFn: async () => (await api.get('/admin/leads')).data,
  });

  const tickets = ticketsRes?.data || [];
  const leads = leadsRes?.data || [];
  const activeTicket = selectedTicket || (tickets.length > 0 ? tickets[0] : null);

  const handleReply = async () => {
    if (!activeTicket || !replyText.trim()) return;
    try {
      const res = await api.post(`/admin/support/${activeTicket.id}/reply`, {
        message: replyText.trim(),
        status: ticketStatus,
      });
      setSelectedTicket(res.data.ticket);
      setReplyText('');
      toast.success('Reply sent.');
      queryClient.invalidateQueries({ queryKey: ['admin-support'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to post reply.');
    }
  };

  const handleUpdateLeadStatus = async (leadId: number, status: string) => {
    try {
      await api.patch(`/admin/leads/${leadId}`, { status });
      toast.success('Lead status updated.');
      queryClient.invalidateQueries({ queryKey: ['admin-leads'] });
    } catch {
      toast.error('Failed to update lead status.');
    }
  };

  const handleSaveLegalInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!legalForm) return;
    try {
      setSavingLegal(true);
      await api.put('/admin/legal/business-info', legalForm);
      toast.success('Business legal information saved.');
      queryClient.invalidateQueries({ queryKey: ['admin-legal-overview'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save business legal info.');
    } finally {
      setSavingLegal(false);
    }
  };

  const handlePublishPolicy = async (id: number) => {
    if (!confirm('Publish this policy version? Prior published versions of the same document will be archived.')) return;
    try {
      const res = await api.post(`/admin/legal/policies/${id}/publish`);
      toast.success(res.data?.message || 'Policy published.');
      queryClient.invalidateQueries({ queryKey: ['admin-legal-overview'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Publish failed.');
    }
  };

  const handleUpdatePrivacyReq = async (id: number, status: string) => {
    try {
      await api.patch(`/admin/legal/privacy-requests/${id}`, { status });
      toast.success('Privacy request status updated.');
      queryClient.invalidateQueries({ queryKey: ['admin-legal-overview'] });
    } catch {
      toast.error('Failed to update privacy request.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-heading">Platform Support & Lead Enquiries</h1>
          <p className="text-xs text-subtext mt-0.5">
            Respond to restaurant support tickets and manage incoming demo & contact enquiries
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-border bg-surface p-0.5 self-start">
          <button
            type="button"
            onClick={() => setActiveTab('tickets')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 ${
              activeTab === 'tickets' ? 'bg-forest text-white' : 'text-subtext hover:text-heading'
            }`}
          >
            <LifeBuoy size={13} />
            <span>Support Tickets ({tickets.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('leads')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 ${
              activeTab === 'leads' ? 'bg-forest text-white' : 'text-subtext hover:text-heading'
            }`}
          >
            <Users size={13} />
            <span>Demo & Lead Enquiries ({leads.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('legal')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 ${
              activeTab === 'legal' ? 'bg-forest text-white' : 'text-subtext hover:text-heading'
            }`}
          >
            <ShieldCheck size={13} />
            <span>Legal &amp; Privacy</span>
          </button>
        </div>
      </div>

      {activeTab === 'tickets' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="space-y-3">
            {tickets.length === 0 ? (
              <Card className="py-10 text-center text-xs text-subtext">No support tickets yet.</Card>
            ) : (
              tickets.map((t: any) => (
                <Card
                  key={t.id}
                  onClick={() => setSelectedTicket(t)}
                  className={`p-3.5 cursor-pointer transition-colors ${
                    activeTicket?.id === t.id ? 'border-forest ring-1 ring-forest' : ''
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold text-forest uppercase">
                      {t.restaurant?.name || 'Restaurant'}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-surface-secondary text-heading capitalize">
                      {t.status}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-heading line-clamp-1">{t.subject}</h4>
                  <span className="text-[10px] text-subtext mt-1 block">
                    {t.ticket_number} • {formatDateTime(t.created_at)}
                  </span>
                </Card>
              ))
            )}
          </div>

          <div className="lg:col-span-2">
            {activeTicket ? (
              <Card className="flex flex-col h-[500px]">
                <div className="border-b border-border pb-3 mb-3 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] text-subtext uppercase font-semibold">
                      {activeTicket.restaurant?.name} • {activeTicket.ticket_number}
                    </span>
                    <h3 className="text-sm font-bold text-heading">{activeTicket.subject}</h3>
                  </div>

                  <select
                    value={ticketStatus}
                    onChange={(e) => setTicketStatus(e.target.value)}
                    className="h-9 px-2.5 text-xs bg-canvas border border-border rounded-lg text-heading"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>

                <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                  {(activeTicket.messages || []).map((m: any) => (
                    <div
                      key={m.id}
                      className={`p-3 rounded-lg text-xs max-w-[85%] ${
                        m.is_staff_reply
                          ? 'ml-auto bg-forest text-white'
                          : 'bg-canvas border border-border text-heading'
                      }`}
                    >
                      <p>{m.message}</p>
                      <span className="text-[10px] opacity-75 block mt-1">
                        {formatDateTime(m.created_at)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 mt-3 border-t border-border flex gap-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write official Softrenix support reply..."
                    className="flex-1 h-10 px-3 text-xs bg-canvas border border-border rounded-lg text-heading"
                  />
                  <button
                    type="button"
                    onClick={handleReply}
                    className="h-10 px-4 rounded-lg bg-forest text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Send size={13} /> Reply
                  </button>
                </div>
              </Card>
            ) : (
              <Card className="py-16 text-center text-xs text-subtext">
                <MessageSquare size={28} className="mx-auto opacity-30 mb-2" />
                <p>Select a support ticket to view conversation.</p>
              </Card>
            )}
          </div>
        </div>
      ) : activeTab === 'leads' ? (
        <Card>
          {leads.length === 0 ? (
            <p className="py-12 text-center text-xs text-subtext">No demo or contact enquiries received yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-subtext uppercase text-[10px]">
                    <th className="pb-2.5">Type</th>
                    <th className="pb-2.5">Contact & Restaurant</th>
                    <th className="pb-2.5">City / Tables</th>
                    <th className="pb-2.5">Notes</th>
                    <th className="pb-2.5">Submitted</th>
                    <th className="pb-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {leads.map((l: any) => (
                    <tr key={l.id}>
                      <td className="py-3 uppercase text-[10px] font-bold text-terracotta">{l.type}</td>
                      <td className="py-3">
                        <div className="font-bold text-heading">{l.name}</div>
                        <div className="text-subtext">{l.restaurant_name || '—'} • {l.phone || l.email}</div>
                      </td>
                      <td className="py-3 text-subtext">
                        {l.city || '—'} {l.table_count ? `(${l.table_count} tables)` : ''}
                      </td>
                      <td className="py-3 max-w-xs text-subtext truncate">{l.message || '—'}</td>
                      <td className="py-3 text-subtext">{formatDateTime(l.created_at)}</td>
                      <td className="py-3 text-right">
                        <select
                          value={l.status}
                          onChange={(e) => handleUpdateLeadStatus(l.id, e.target.value)}
                          className="h-8 px-2 text-xs bg-canvas border border-border rounded-lg text-heading"
                        >
                          <option value="new">New</option>
                          <option value="contacted">Contacted</option>
                          <option value="demo_scheduled">Demo Scheduled</option>
                          <option value="follow_up">Follow-up</option>
                          <option value="converted">Converted</option>
                          <option value="closed">Closed</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : (
        <div className="space-y-6">
          {legalRes?.business_legal_info?.missing_mandatory_fields?.length > 0 && (
            <div className="p-4 rounded-xl border border-amber-500/40 bg-amber-500/10 flex items-start gap-3 text-xs text-heading">
              <AlertTriangle size={18} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong>Release Blocker — Missing Business Legal Information:</strong>{' '}
                {legalRes.business_legal_info.missing_mandatory_fields.join(', ')}
              </div>
            </div>
          )}

          {legalForm && (
            <Card>
              <h2 className="text-sm font-bold text-heading mb-3">Business Legal Configuration</h2>
              <form onSubmit={handleSaveLegalInfo} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {[
                  { key: 'brand_name', label: 'Brand Name' },
                  { key: 'business_name', label: 'Business Name' },
                  { key: 'registered_entity_name', label: 'Registered Legal Entity Name' },
                  { key: 'entity_type', label: 'Entity Type (Proprietorship / LLP / etc.)' },
                  { key: 'support_email', label: 'Business Support Email' },
                  { key: 'support_phone', label: 'Business Telephone' },
                  { key: 'grievance_contact', label: 'Grievance Contact' },
                  { key: 'privacy_contact', label: 'Privacy Contact' },
                  { key: 'security_contact', label: 'Security Reporting Contact' },
                  { key: 'gstin', label: 'GSTIN (if registered)' },
                  { key: 'registration_identifiers', label: 'Registration Identifiers' },
                  { key: 'official_website', label: 'Official Website' },
                ].map((f) => (
                  <div key={f.key}>
                    <label className="font-semibold text-heading block mb-1">{f.label}</label>
                    <input
                      type="text"
                      value={legalForm[f.key] ?? ''}
                      onChange={(e) => setLegalForm({ ...legalForm, [f.key]: e.target.value })}
                      className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
                    />
                  </div>
                ))}
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="font-semibold text-heading block mb-1">Registered Business Address</label>
                  <input
                    type="text"
                    value={legalForm.registered_address ?? ''}
                    onChange={(e) => setLegalForm({ ...legalForm, registered_address: e.target.value })}
                    className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <button
                    type="submit"
                    disabled={savingLegal}
                    className="px-4 h-9 bg-forest hover:bg-forest-hover text-white font-semibold rounded-lg"
                  >
                    {savingLegal ? 'Saving...' : 'Save Business Legal Information'}
                  </button>
                </div>
              </form>
            </Card>
          )}

          <Card>
            <h2 className="text-sm font-bold text-heading mb-3">Legal Policies &amp; Versions</h2>
            <div className="space-y-2 text-xs">
              {(legalRes?.policies || []).map((p: any) => (
                <div key={p.id} className="p-3 rounded-xl bg-canvas border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-heading">{p.title}</span>{' '}
                    <span className="font-mono text-[11px] text-subtext">({p.slug} · v{p.version})</span>
                    <span className={`ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      p.status === 'published' ? 'bg-emerald-500/15 text-status-success' : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                    }`}>
                      {p.status}
                    </span>
                  </div>
                  {p.status === 'draft' && (
                    <button
                      type="button"
                      onClick={() => handlePublishPolicy(p.id)}
                      className="px-3 py-1 bg-forest text-white rounded-lg font-semibold inline-flex items-center gap-1 self-start"
                    >
                      <CheckCircle2 size={12} /> Publish Version
                    </button>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="text-sm font-bold text-heading mb-3">Privacy, Data Export, Deletion &amp; Grievance Requests</h2>
            {(legalRes?.privacy_requests || []).length === 0 ? (
              <p className="text-xs text-subtext py-4">No privacy or grievance requests submitted yet.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {legalRes.privacy_requests.map((pr: any) => (
                  <div key={pr.id} className="p-3 rounded-xl bg-canvas border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-heading capitalize">{pr.request_type.replace('_', ' ')}</span>
                      <span className="text-subtext ml-2">{pr.requester_name} ({pr.requester_email})</span>
                      <p className="text-subtext mt-1">{pr.details}</p>
                    </div>
                    <select
                      value={pr.status}
                      onChange={(e) => handleUpdatePrivacyReq(pr.id, e.target.value)}
                      className="h-8 px-2 rounded-lg border border-border bg-surface text-heading"
                    >
                      <option value="submitted">Submitted</option>
                      <option value="identity_verified">Identity Verified</option>
                      <option value="in_review">In Review</option>
                      <option value="approved">Approved</option>
                      <option value="completed">Completed</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="text-sm font-bold text-heading mb-3">Policy Acceptance Audit &amp; Transactional Email Log</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5">
                <span className="font-semibold text-subtext block">Recent Acceptances ({legalRes?.acceptances?.length || 0})</span>
                {(legalRes?.acceptances || []).slice(0, 8).map((a: any) => (
                  <div key={a.id} className="p-2 rounded bg-canvas border border-border flex justify-between">
                    <span className="text-heading">{a.restaurant?.name || a.user?.email} · {a.policy_slug} v{a.policy_version}</span>
                    <span className="text-subtext">{a.acceptance_method}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-1.5">
                <span className="font-semibold text-subtext block">Recent Email Dispatch Log ({legalRes?.email_logs?.length || 0})</span>
                {(legalRes?.email_logs || []).slice(0, 8).map((e: any) => (
                  <div key={e.id} className="p-2 rounded bg-canvas border border-border flex justify-between">
                    <span className="text-heading truncate max-w-[210px]">{e.mailable_type} → {e.recipient_email}</span>
                    <span className="text-subtext font-mono">{e.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

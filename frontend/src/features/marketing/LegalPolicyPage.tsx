import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Printer,
  Shield,
} from 'lucide-react';
import api from '../../services/api';
import { MarketingLayout } from './MarketingLayout';
import { toast } from '../../components/common/Toast';

export type LegalPolicySlug =
  | 'index'
  | 'terms'
  | 'privacy'
  | 'refund-policy'
  | 'subscription-policy'
  | 'cookie-policy'
  | 'acceptable-use'
  | 'customer-ordering-terms'
  | 'data-processing-agreement'
  | 'data-retention'
  | 'support-policy'
  | 'security'
  | 'grievance';

interface LegalPolicyPageProps {
  policyType: LegalPolicySlug;
}

export const LegalPolicyPage: React.FC<LegalPolicyPageProps> = ({ policyType }) => {
  const isIndex = policyType === 'index';

  const { data, isLoading } = useQuery({
    queryKey: ['public-legal', policyType],
    queryFn: async () => {
      const endpoint = isIndex ? '/public/legal' : `/public/legal/${policyType}`;
      return (await api.get(endpoint)).data;
    },
  });

  const [reqType, setReqType] = useState<'data_export' | 'account_deletion' | 'data_correction' | 'grievance' | 'refund_review'>('grievance');
  const [reqName, setReqName] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqDetails, setReqDetails] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);

  const info = data?.business_legal_info;
  const policies: any[] = data?.policies || [];
  const policy = data?.policy;

  const handleSubmitPrivacyRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingReq) return;
    try {
      setSubmittingReq(true);
      const res = await api.post('/public/privacy-requests', {
        request_type: reqType,
        requester_name: reqName.trim(),
        requester_email: reqEmail.trim(),
        details: reqDetails.trim(),
      });
      toast.success(res.data?.message || 'Request submitted.');
      setReqName('');
      setReqEmail('');
      setReqDetails('');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to submit request.');
    } finally {
      setSubmittingReq(false);
    }
  };

  return (
    <MarketingLayout>
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link
              to={isIndex ? '/' : '/legal'}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta hover:underline mb-2"
            >
              <ArrowLeft size={14} />
              <span>{isIndex ? 'Back to Home' : 'All Legal Documents'}</span>
            </Link>
            <span className="block text-xs font-semibold uppercase tracking-wider text-subtext">
              TableFlow — By Softrenix Technologies
            </span>
            <h1 className="text-2xl sm:text-4xl font-bold text-heading mt-1 tracking-tight">
              {isIndex ? 'Legal & Compliance Centre' : policy?.title || 'Legal Document'}
            </h1>
          </div>

          {!isIndex && policy && (
            <button
              type="button"
              onClick={() => window.print()}
              className="self-start inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border bg-surface text-xs font-semibold text-heading hover:bg-surface-secondary print:hidden"
            >
              <Printer size={14} />
              <span>Print / Save PDF</span>
            </button>
          )}
        </div>

        {/* Draft / Missing Legal Info Notice */}
        {(policy?.status !== 'published' || (info?.missing_mandatory_fields?.length ?? 0) > 0) && (
          <div className="p-4 rounded-xl border border-amber-500/40 bg-amber-500/10 flex items-start gap-3 text-xs text-heading">
            <AlertTriangle size={18} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <strong>Draft Notice for Business &amp; Legal Review:</strong>{' '}
              This document is a structured commercial draft for Softrenix Technologies (
              <span className="font-mono">https://tableflow.softrenix.com</span>) and requires business-owner and legal counsel approval before final publication.
              {info?.missing_mandatory_fields?.length > 0 && (
                <p className="text-subtext">
                  Pending Super Admin legal configuration: {info.missing_mandatory_fields.join(', ')}.
                </p>
              )}
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="py-16 text-center text-xs text-subtext">Loading legal documentation...</div>
        ) : isIndex ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {policies.map((p) => (
              <Link
                key={p.slug}
                to={`/${p.slug}`}
                className="p-5 rounded-xl bg-surface border border-border hover:border-terracotta/50 transition-colors flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <FileText size={16} className="text-terracotta shrink-0" />
                    <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-surface-secondary text-subtext">
                      v{p.version} · {p.status}
                    </span>
                  </div>
                  <h2 className="text-sm font-bold text-heading">{p.title}</h2>
                  <p className="text-xs text-subtext mt-1 line-clamp-3 leading-relaxed">
                    {p.summary}
                  </p>
                </div>
                <span className="text-xs font-semibold text-terracotta">Read document →</span>
              </Link>
            ))}
          </div>
        ) : policy ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Table of Contents */}
            <aside className="lg:col-span-4 bg-surface border border-border rounded-xl p-5 space-y-4 lg:sticky lg:top-24 print:hidden">
              <div className="text-xs space-y-1 border-b border-border pb-3">
                <div className="flex justify-between">
                  <span className="text-subtext">Version:</span>
                  <span className="font-mono font-semibold text-heading">{policy.version}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-subtext">Status:</span>
                  <span className="font-semibold capitalize text-heading">{policy.status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-subtext">Effective Date:</span>
                  <span className="text-heading">{policy.effective_date || 'Pending publication'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-subtext">Last Updated:</span>
                  <span className="text-heading">{policy.updated_at?.substring(0, 10) || '—'}</span>
                </div>
              </div>

              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-subtext mb-2">
                  Table of Contents
                </h2>
                <nav className="space-y-1.5">
                  {(policy.sections || []).map((sec: any, idx: number) => (
                    <a
                      key={idx}
                      href={`#section-${idx}`}
                      className="block text-xs text-heading hover:text-terracotta transition-colors"
                    >
                      {sec.heading}
                    </a>
                  ))}
                </nav>
              </div>
            </aside>

            {/* Policy Body */}
            <article className="lg:col-span-8 bg-surface border border-border rounded-xl p-6 sm:p-8 space-y-6">
              {policy.summary && (
                <p className="text-sm text-heading font-medium leading-relaxed border-b border-border pb-4">
                  {policy.summary}
                </p>
              )}

              {(policy.sections || []).map((sec: any, idx: number) => (
                <section key={idx} id={`section-${idx}`} className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-heading">{sec.heading}</h2>
                  <p className="text-sm text-subtext leading-relaxed whitespace-pre-line">
                    {sec.body}
                  </p>
                </section>
              ))}

              {/* Business Legal Contact Details */}
              <section className="pt-6 border-t border-border space-y-2 text-xs text-subtext">
                <h2 className="text-sm font-bold text-heading flex items-center gap-1.5">
                  <Shield size={14} className="text-terracotta" />
                  <span>Business &amp; Compliance Contacts</span>
                </h2>
                <p>
                  <strong className="text-heading">Business:</strong> {info?.business_name || 'Softrenix Technologies'}
                  {info?.registered_entity_name ? ` (${info.registered_entity_name})` : ''}
                </p>
                <p>
                  <strong className="text-heading">Registered Address:</strong>{' '}
                  {info?.registered_address || '[Pending business configuration]'}
                </p>
                <p>
                  <strong className="text-heading">Support:</strong>{' '}
                  {info?.support_email || '[Pending]'} {info?.support_phone ? `· ${info.support_phone}` : ''}
                </p>
                <p>
                  <strong className="text-heading">Grievance / Privacy / Security:</strong>{' '}
                  Grievance: {info?.grievance_contact || '[Pending]'} · Privacy: {info?.privacy_contact || '[Pending]'} · Security: {info?.security_contact || '[Pending]'}
                </p>
              </section>
            </article>
          </div>
        ) : (
          <div className="p-8 bg-surface border border-border rounded-xl text-center text-sm text-subtext">
            Requested policy document not found.
          </div>
        )}

        {/* Privacy Rights & Grievance Submission Form on /legal and /grievance */}
        {(isIndex || policyType === 'grievance' || policyType === 'privacy' || policyType === 'data-retention') && (
          <div className="bg-surface border border-border rounded-xl p-6 sm:p-8 space-y-4 print:hidden">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} className="text-terracotta" />
              <h2 className="text-base font-bold text-heading">
                Submit a Privacy, Data Export, Deletion or Grievance Request
              </h2>
            </div>
            <p className="text-xs text-subtext">
              Requests are logged in our compliance console with identity verification prior to execution.
            </p>
            <form onSubmit={handleSubmitPrivacyRequest} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <select
                value={reqType}
                onChange={(e) => setReqType(e.target.value as any)}
                className="h-10 px-3 rounded-lg border border-border bg-canvas text-heading"
              >
                <option value="grievance">Grievance Redressal</option>
                <option value="data_export">Data Export Request</option>
                <option value="data_correction">Data Correction Request</option>
                <option value="account_deletion">Account Deletion Request</option>
                <option value="refund_review">Billing / Refund Review</option>
              </select>
              <input
                type="text"
                required
                value={reqName}
                onChange={(e) => setReqName(e.target.value)}
                placeholder="Your full name *"
                className="h-10 px-3 rounded-lg border border-border bg-canvas text-heading"
              />
              <input
                type="email"
                required
                value={reqEmail}
                onChange={(e) => setReqEmail(e.target.value)}
                placeholder="Your email address *"
                className="h-10 px-3 rounded-lg border border-border bg-canvas text-heading"
              />
              <textarea
                rows={2}
                required
                value={reqDetails}
                onChange={(e) => setReqDetails(e.target.value)}
                placeholder="Describe your request, restaurant name, or reference number *"
                className="sm:col-span-3 p-3 rounded-lg border border-border bg-canvas text-heading"
              />
              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={submittingReq}
                  className="px-5 h-10 rounded-lg bg-forest hover:bg-forest-hover text-white font-semibold disabled:opacity-50"
                >
                  {submittingReq ? 'Submitting...' : 'Submit Compliance Request'}
                </button>
              </div>
            </form>
          </div>
        )}
      </section>
    </MarketingLayout>
  );
};

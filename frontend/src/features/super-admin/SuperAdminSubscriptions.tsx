import React, { useEffect, useState } from 'react';
import { CreditCard, CheckCircle, Clock, XCircle, RefreshCw } from 'lucide-react';
import api from '../../services/api';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { formatCurrency, formatDateTime } from '../../utils/format';

export const SuperAdminSubscriptions: React.FC = () => {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [verifyingPayment, setVerifyingPayment] = useState<any | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/dashboard');
      setPayments(res.data.pending_payments || []);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  const handleVerify = async (action: 'verify' | 'reject') => {
    if (!verifyingPayment) return;
    try {
      setSubmitting(true);
      await api.post(`/admin/payments/${verifyingPayment.id}/verify`, {
        action,
        notes: adminNotes.trim() || undefined,
      });
      setVerifyingPayment(null);
      fetchPayments();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Verification failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-heading">Subscription Approvals & Payments</h1>
          <p className="text-xs text-subtext mt-0.5">
            Verify offline UPI/bank transfers and activate 1-Year SaaS licenses
          </p>
        </div>

        <button
          onClick={fetchPayments}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-border text-heading rounded-lg text-xs font-semibold hover:bg-canvas shadow-xs"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      <Card>
        {payments.length === 0 ? (
          <div className="py-16 text-center text-xs text-subtext">
            <CheckCircle size={32} className="mx-auto text-status-success/40 mb-2" />
            <p className="font-semibold text-heading">All payments verified</p>
            <p className="mt-0.5">When restaurant owners submit annual renewal UPI references, they appear here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-subtext text-[10px] uppercase font-semibold">
                  <th className="pb-2.5">Restaurant</th>
                  <th className="pb-2.5">Plan Selected</th>
                  <th className="pb-2.5">Amount (INR)</th>
                  <th className="pb-2.5">Method</th>
                  <th className="pb-2.5">Ref / UTR #</th>
                  <th className="pb-2.5">Submitted</th>
                  <th className="pb-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 font-bold text-heading">{p.restaurant?.name}</td>
                    <td className="py-3">{p.subscription?.plan?.name || 'TableFlow QR'}</td>
                    <td className="py-3 font-bold text-forest">{formatCurrency(p.total_amount)}</td>
                    <td className="py-3 uppercase font-semibold text-subtext">{p.payment_method}</td>
                    <td className="py-3 font-mono text-heading">{p.transaction_reference}</td>
                    <td className="py-3 text-subtext">{formatDateTime(p.created_at)}</td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => setVerifyingPayment(p)}
                        className="px-3 py-1 bg-forest text-white rounded-lg text-xs font-bold hover:bg-forest-light transition-colors shadow-xs"
                      >
                        Verify & Activate
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {verifyingPayment && (
        <Modal
          isOpen={true}
          onClose={() => setVerifyingPayment(null)}
          title={`Verify Payment • ${verifyingPayment.restaurant?.name}`}
          description={`Amount: ${formatCurrency(verifyingPayment.total_amount)}`}
        >
          <div className="space-y-4 pt-2">
            <p className="text-xs text-heading">
              Transaction Reference / UTR: <strong className="font-mono">{verifyingPayment.transaction_reference}</strong>
            </p>

            <div>
              <label className="text-xs font-semibold text-heading block mb-1">
                Verification Notes
              </label>
              <textarea
                rows={2}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Confirmed on Softrenix ICICI bank statement..."
                className="w-full text-xs p-2 bg-canvas border border-border rounded-xl"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                disabled={submitting}
                onClick={() => handleVerify('reject')}
                className="flex-1 py-2 bg-rose-50 text-status-error rounded-xl text-xs font-bold hover:bg-rose-100"
              >
                Reject
              </button>
              <button
                disabled={submitting}
                onClick={() => handleVerify('verify')}
                className="flex-1 py-2 bg-forest text-white rounded-xl text-xs font-bold hover:bg-forest-light shadow-xs"
              >
                Approve & Activate (1 Year)
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

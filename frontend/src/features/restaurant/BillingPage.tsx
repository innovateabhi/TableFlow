import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Receipt,
  CreditCard,
  RefreshCw,
  CheckCircle2,
  Lock,
  Download,
  Clock,
  Plus,
  Trash2,
  RotateCcw,
} from 'lucide-react';
import api, { API_BASE_URL } from '../../services/api';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { toast } from '../../components/common/Toast';
import { formatCurrency, formatDateTime } from '../../utils/format';
import { useAuthStore } from '../../stores/authStore';

interface PaymentLine {
  amount: string;
  payment_method: 'cash' | 'upi' | 'card' | 'other';
  transaction_ref: string;
}

export const BillingPage: React.FC = () => {
  const { activeRestaurant, role } = useAuthStore();
  const queryClient = useQueryClient();

  // Session split/mixed payment modal
  const [payingSession, setPayingSession] = useState<any | null>(null);
  const [paymentLines, setPaymentLines] = useState<PaymentLine[]>([]);
  const [paymentNotes, setPaymentNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Shift modals
  const [isOpenShiftModal, setIsOpenShiftModal] = useState(false);
  const [isCloseShiftModal, setIsCloseShiftModal] = useState(false);
  const [openingCash, setOpeningCash] = useState('0');
  const [actualClosingCash, setActualClosingCash] = useState('');
  const [shiftNotes, setShiftNotes] = useState('');

  // Reversal modal
  const [reversingPaymentId, setReversingPaymentId] = useState<number | null>(null);
  const [reversalReason, setReversalReason] = useState('');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['cashier-sessions', activeRestaurant?.id],
    queryFn: async () => (await api.get('/cashier/sessions')).data,
    refetchInterval: 10000,
    refetchIntervalInBackground: false,
  });

  const { data: shiftData } = useQuery({
    queryKey: ['cashier-shift', activeRestaurant?.id],
    queryFn: async () => (await api.get('/cashier/shifts/current')).data,
  });

  const sessions = data?.sessions || [];
  const currentShift = shiftData?.current_shift;

  const openSessionPaymentModal = (session: any) => {
    setPayingSession(session);
    setPaymentLines([
      {
        amount: String(session.balance_due),
        payment_method: 'cash',
        transaction_ref: '',
      },
    ]);
    setPaymentNotes('');
  };

  const handleAddSplitLine = () => {
    setPaymentLines([...paymentLines, { amount: '', payment_method: 'upi', transaction_ref: '' }]);
  };

  const handleSubmitSessionPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingSession) return;
    try {
      setSubmitting(true);
      await api.post(`/cashier/sessions/${payingSession.id}/pay`, {
        payments: paymentLines.map((pl) => ({
          amount: parseFloat(pl.amount),
          payment_method: pl.payment_method,
          transaction_ref: pl.transaction_ref.trim() || undefined,
        })),
        notes: paymentNotes.trim() || undefined,
      });
      toast.success('Payment recorded successfully.');
      setPayingSession(null);
      queryClient.invalidateQueries({ queryKey: ['cashier-sessions'] });
      queryClient.invalidateQueries({ queryKey: ['cashier-shift'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Payment failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseSession = async (tableId: number, tableNumber: string) => {
    try {
      await api.post(`/tables/${tableId}/close-session`);
      toast.success(`Table ${tableNumber} session closed and marked available.`);
      queryClient.invalidateQueries({ queryKey: ['cashier-sessions'] });
      queryClient.invalidateQueries({ queryKey: ['tables'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Cannot close unpaid session.');
    }
  };

  const handleDownloadPdf = async (sessionId: number, sessionCode: string, format: '80mm' | '58mm' | 'a4') => {
    try {
      const token = localStorage.getItem('tableflow_token');
      const res = await fetch(`${API_BASE_URL}/cashier/sessions/${sessionId}/receipt.pdf?format=${format}`, {
        headers: {
          ...(token && token !== 'session' ? { Authorization: `Bearer ${token}` } : {}),
          ...(activeRestaurant ? { 'X-Restaurant-ID': String(activeRestaurant.id) } : {}),
        },
        credentials: 'include',
      });
      if (!res.ok) throw new Error('PDF download failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bill-${sessionCode}-${format}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to generate PDF receipt.');
    }
  };

  const handleOpenShift = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await api.post('/cashier/shifts/open', {
        opening_cash: parseFloat(openingCash) || 0,
        notes: shiftNotes.trim() || undefined,
      });
      toast.success('Cashier shift opened.');
      setIsOpenShiftModal(false);
      setShiftNotes('');
      queryClient.invalidateQueries({ queryKey: ['cashier-shift'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to open shift.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseShift = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await api.post('/cashier/shifts/close', {
        actual_closing_cash: parseFloat(actualClosingCash) || 0,
        notes: shiftNotes.trim() || undefined,
      });
      toast.success('Shift closed and reconciled.');
      setIsCloseShiftModal(false);
      setActualClosingCash('');
      setShiftNotes('');
      queryClient.invalidateQueries({ queryKey: ['cashier-shift'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to close shift.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReversePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reversingPaymentId || !reversalReason.trim()) return;
    try {
      setSubmitting(true);
      await api.post(`/cashier/payments/${reversingPaymentId}/reverse`, {
        reason: reversalReason.trim(),
      });
      toast.success('Payment reversed.');
      setReversingPaymentId(null);
      setReversalReason('');
      queryClient.invalidateQueries({ queryKey: ['cashier-sessions'] });
      queryClient.invalidateQueries({ queryKey: ['cashier-shift'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to reverse payment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-heading">Cashier POS & Session Billing</h1>
          <p className="text-xs text-subtext mt-0.5">
            Consolidated table bills, split/mixed payments, PDF receipts, and shift reconciliation
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-1.5 px-3 h-9 bg-surface border border-border text-heading rounded-lg text-xs font-semibold hover:bg-surface-secondary self-start"
        >
          <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Cashier Shift Management Bar */}
      <Card className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-surface-secondary text-forest dark:text-sage flex items-center justify-center shrink-0">
            <Clock size={18} />
          </div>
          {currentShift ? (
            <div className="text-xs space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="font-bold text-heading text-sm">Active Shift</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-status-success">
                  Open
                </span>
              </div>
              <p className="text-subtext tabular-nums">
                Opening Cash: <strong className="text-heading">{formatCurrency(currentShift.opening_cash)}</strong> •
                Cash In: <strong className="text-heading">{formatCurrency(currentShift.cash_received)}</strong> •
                Digital In: <strong className="text-heading">{formatCurrency(currentShift.digital_received)}</strong> •
                Expected Drawer: <strong className="text-terracotta">{formatCurrency(currentShift.expected_closing_cash)}</strong>
              </p>
            </div>
          ) : (
            <div className="text-xs space-y-0.5">
              <span className="font-bold text-heading text-sm block">No Open Cashier Shift</span>
              <p className="text-subtext">Open a shift with your starting cash drawer balance before taking payments.</p>
            </div>
          )}
        </div>

        {currentShift ? (
          <button
            type="button"
            onClick={() => {
              setActualClosingCash(String(currentShift.expected_closing_cash));
              setIsCloseShiftModal(true);
            }}
            className="px-4 h-9 rounded-lg border border-border bg-surface hover:bg-surface-secondary text-heading text-xs font-semibold shrink-0"
          >
            Close & Reconcile Shift
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setIsOpenShiftModal(true)}
            className="px-4 h-9 rounded-lg bg-forest hover:bg-forest-hover text-white text-xs font-semibold shrink-0"
          >
            Open Shift
          </button>
        )}
      </Card>

      {/* Active Dining Sessions */}
      {sessions.length === 0 ? (
        <Card className="py-16 text-center">
          <Receipt size={32} className="mx-auto text-subtext/40 mb-2" />
          <h2 className="text-sm font-bold text-heading">No Active Dining Sessions</h2>
          <p className="text-xs text-subtext mt-1">
            Active table sessions and their consolidated orders appear here for checkout.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {sessions.map((s: any) => (
            <Card key={s.id} className="space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-forest text-white text-xs font-bold">
                      Table {s.table?.table_number}
                    </span>
                    <span className="text-xs font-mono text-subtext">{s.session_code}</span>
                  </div>
                  <p className="text-[11px] text-subtext mt-1">
                    Started {formatDateTime(s.started_at)} • {s.orders_count} order(s)
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleDownloadPdf(s.id, s.session_code, '80mm')}
                    className="px-2.5 py-1 rounded-lg border border-border bg-canvas hover:bg-surface-secondary text-[11px] font-semibold text-heading inline-flex items-center gap-1"
                    title="Download 80mm Thermal PDF"
                  >
                    <Download size={12} />
                    <span>80mm</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadPdf(s.id, s.session_code, 'a4')}
                    className="px-2.5 py-1 rounded-lg border border-border bg-canvas hover:bg-surface-secondary text-[11px] font-semibold text-heading inline-flex items-center gap-1"
                    title="Download A4 Invoice PDF"
                  >
                    <Download size={12} />
                    <span>A4</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {s.orders?.map((ord: any) => (
                  <div key={ord.id} className="p-3 rounded-lg bg-canvas border border-border text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-heading">{ord.order_number}</span>
                      <span className="font-bold text-heading tabular-nums">{formatCurrency(ord.total_amount)}</span>
                    </div>
                    {ord.payments?.filter((p: any) => p.status === 'completed').map((p: any) => (
                      <div key={p.id} className="flex items-center justify-between text-[11px] text-subtext pl-2 border-l-2 border-emerald-500/40">
                        <span>
                          Paid {formatCurrency(p.amount)} via <strong className="uppercase">{p.payment_method}</strong>
                          {p.transaction_ref ? ` (${p.transaction_ref})` : ''}
                        </span>
                        {(role === 'owner' || role === 'manager') && (
                          <button
                            type="button"
                            onClick={() => setReversingPaymentId(p.id)}
                            className="text-status-error hover:underline inline-flex items-center gap-1"
                          >
                            <RotateCcw size={11} /> Reverse
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs space-y-0.5">
                  <div className="text-subtext">
                    Total: <strong className="text-heading tabular-nums">{formatCurrency(s.total_payable)}</strong> •
                    Paid: <strong className="text-status-success tabular-nums">{formatCurrency(s.total_paid)}</strong>
                  </div>
                  <div className="text-subtext">
                    Balance Due:{' '}
                    <strong className="text-terracotta tabular-nums">{formatCurrency(s.balance_due)}</strong>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {s.balance_due > 0.01 ? (
                    <button
                      type="button"
                      onClick={() => openSessionPaymentModal(s)}
                      className="px-4 h-9 rounded-lg bg-terracotta hover:bg-terracotta-hover text-white text-xs font-semibold flex items-center gap-1.5"
                    >
                      <CreditCard size={13} />
                      <span>Settle / Split Bill</span>
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-status-success px-2">
                      <CheckCircle2 size={14} /> Settled
                    </span>
                  )}

                  <button
                    type="button"
                    disabled={s.balance_due > 0.01}
                    onClick={() => handleCloseSession(s.table?.id, s.table?.table_number)}
                    className="px-3.5 h-9 rounded-lg bg-forest hover:bg-forest-hover text-white text-xs font-semibold disabled:opacity-40 flex items-center gap-1.5"
                  >
                    {s.balance_due > 0.01 && <Lock size={12} />}
                    <span>Close Table</span>
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Split / Mixed Session Payment Modal */}
      {payingSession && (
        <Modal
          isOpen={true}
          onClose={() => setPayingSession(null)}
          title={`Settle Table ${payingSession.table?.table_number}`}
          description={`Balance due: ${formatCurrency(payingSession.balance_due)}`}
        >
          <form onSubmit={handleSubmitSessionPayment} className="space-y-4">
            <div className="space-y-2.5">
              {paymentLines.map((line, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-canvas border border-border space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-heading">
                    <span>Payment #{idx + 1}</span>
                    {paymentLines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setPaymentLines(paymentLines.filter((_, i) => i !== idx))}
                        className="text-status-error"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      placeholder="Amount"
                      value={line.amount}
                      onChange={(e) => {
                        const next = [...paymentLines];
                        next[idx].amount = e.target.value;
                        setPaymentLines(next);
                      }}
                      className="h-9 px-2.5 text-xs bg-surface border border-border rounded-lg text-heading tabular-nums"
                    />
                    <select
                      value={line.payment_method}
                      onChange={(e) => {
                        const next = [...paymentLines];
                        next[idx].payment_method = e.target.value as any;
                        setPaymentLines(next);
                      }}
                      className="h-9 px-2.5 text-xs bg-surface border border-border rounded-lg text-heading"
                    >
                      <option value="cash">Cash</option>
                      <option value="upi">UPI (Restaurant)</option>
                      <option value="card">Card</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    placeholder="Reference # (optional)"
                    value={line.transaction_ref}
                    onChange={(e) => {
                      const next = [...paymentLines];
                      next[idx].transaction_ref = e.target.value;
                      setPaymentLines(next);
                    }}
                    className="w-full h-9 px-2.5 text-xs bg-surface border border-border rounded-lg text-heading font-mono"
                  />
                </div>
              ))}

              <button
                type="button"
                onClick={handleAddSplitLine}
                className="text-xs font-semibold text-forest dark:text-sage inline-flex items-center gap-1 hover:underline"
              >
                <Plus size={13} /> Add Split / Mixed Payment Line
              </button>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPayingSession(null)}
                className="px-4 h-9 rounded-lg border border-border text-xs font-semibold text-heading"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 h-9 rounded-lg bg-terracotta hover:bg-terracotta-hover text-white text-xs font-semibold disabled:opacity-50"
              >
                {submitting ? 'Recording...' : 'Confirm Settlement'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Open Shift Modal */}
      <Modal isOpen={isOpenShiftModal} onClose={() => setIsOpenShiftModal(false)} title="Open Cashier Shift">
        <form onSubmit={handleOpenShift} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-heading block mb-1">Opening Cash Drawer Balance (INR)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={openingCash}
              onChange={(e) => setOpeningCash(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading tabular-nums"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full h-10 rounded-lg bg-forest text-white text-xs font-semibold"
          >
            Start Shift
          </button>
        </form>
      </Modal>

      {/* Close Shift Modal */}
      <Modal isOpen={isCloseShiftModal} onClose={() => setIsCloseShiftModal(false)} title="Close & Reconcile Shift">
        <form onSubmit={handleCloseShift} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-heading block mb-1">Actual Cash Counted (INR)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={actualClosingCash}
              onChange={(e) => setActualClosingCash(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading tabular-nums"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-heading block mb-1">Notes</label>
            <input
              type="text"
              value={shiftNotes}
              onChange={(e) => setShiftNotes(e.target.value)}
              placeholder="Any cash discrepancy notes"
              className="w-full h-10 px-3 text-xs bg-canvas border border-border rounded-lg text-heading"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full h-10 rounded-lg bg-terracotta text-white text-xs font-semibold"
          >
            Close Shift
          </button>
        </form>
      </Modal>

      {/* Reverse Payment Modal */}
      <Modal
        isOpen={Boolean(reversingPaymentId)}
        onClose={() => setReversingPaymentId(null)}
        title="Reverse Payment"
        description="Authorised reversals are recorded in the audit log."
      >
        <form onSubmit={handleReversePayment} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-heading block mb-1">Reason for Reversal *</label>
            <input
              type="text"
              required
              value={reversalReason}
              onChange={(e) => setReversalReason(e.target.value)}
              placeholder="e.g. Duplicate entry or customer refund"
              className="w-full h-10 px-3 text-xs bg-canvas border border-border rounded-lg text-heading"
            />
          </div>
          <button
            type="submit"
            disabled={submitting || !reversalReason.trim()}
            className="w-full h-10 rounded-lg bg-status-error text-white text-xs font-semibold"
          >
            Confirm Reversal
          </button>
        </form>
      </Modal>
    </div>
  );
};

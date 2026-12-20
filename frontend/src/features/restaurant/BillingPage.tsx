import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Receipt, CreditCard, RefreshCw, CheckCircle2, Lock } from 'lucide-react';
import api from '../../services/api';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { toast } from '../../components/common/Toast';
import { formatCurrency, formatDateTime } from '../../utils/format';
import { useAuthStore } from '../../stores/authStore';

export const BillingPage: React.FC = () => {
  const { activeRestaurant } = useAuthStore();
  const queryClient = useQueryClient();

  const [payingOrder, setPayingOrder] = useState<any | null>(null);
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'upi' | 'card' | 'other'>('cash');
  const [transactionRef, setTransactionRef] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['cashier-sessions', activeRestaurant?.id],
    queryFn: async () => {
      const res = await api.get('/cashier/sessions');
      return res.data;
    },
    refetchInterval: 10000,
    refetchIntervalInBackground: false,
  });

  const sessions = data?.sessions || [];

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingOrder) return;
    try {
      setSubmitting(true);
      await api.post(`/orders/${payingOrder.id}/payments`, {
        amount: parseFloat(amount),
        payment_method: paymentMethod,
        transaction_ref: transactionRef.trim() || undefined,
      });
      toast.success(`Payment recorded for ${payingOrder.order_number}.`);
      setPayingOrder(null);
      setTransactionRef('');
      queryClient.invalidateQueries({ queryKey: ['cashier-sessions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to record payment.');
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-heading">Cashier & Session Billing</h1>
          <p className="text-xs text-subtext mt-0.5">
            Active dining sessions, outstanding order balances, and payment settlement
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-surface border border-border text-heading rounded-lg text-xs font-semibold hover:bg-surface-secondary self-start"
        >
          <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
          <span>Refresh Sessions</span>
        </button>
      </div>

      {sessions.length === 0 ? (
        <Card className="py-16 text-center">
          <Receipt size={32} className="mx-auto text-subtext/40 mb-2" />
          <h2 className="text-sm font-bold text-heading">No Active Dining Sessions</h2>
          <p className="text-xs text-subtext mt-1">
            When guests scan a table QR and start a session, their consolidated orders appear here for settlement.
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

                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                    s.payment_status === 'paid'
                      ? 'bg-emerald-500/15 text-status-success'
                      : s.payment_status === 'partially_paid'
                      ? 'bg-amber-500/15 text-status-warning'
                      : 'bg-rose-500/15 text-status-error'
                  }`}
                >
                  {s.payment_status.replace('_', ' ')}
                </span>
              </div>

              {/* Orders inside this session */}
              <div className="space-y-2">
                {s.orders?.map((ord: any) => {
                  const paid = (ord.payments || [])
                    .filter((p: any) => p.status === 'completed')
                    .reduce((sum: number, p: any) => sum + Number(p.amount), 0);
                  const remaining = Math.max(0, Math.round((Number(ord.total_amount) - paid) * 100) / 100);

                  return (
                    <div
                      key={ord.id}
                      className="p-3 rounded-lg bg-canvas border border-border flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <span className="font-bold text-heading block">{ord.order_number}</span>
                        <span className="text-[11px] text-subtext">
                          Total: <span className="tabular-nums">{formatCurrency(ord.total_amount)}</span> • Paid:{' '}
                          <span className="tabular-nums">{formatCurrency(paid)}</span>
                        </span>
                      </div>

                      {remaining > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setPayingOrder(ord);
                            setAmount(String(remaining));
                          }}
                          className="px-3 py-1.5 rounded-lg bg-terracotta hover:bg-terracotta-hover text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
                        >
                          <CreditCard size={13} />
                          <span>Settle {formatCurrency(remaining)}</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-status-success font-semibold">
                          <CheckCircle2 size={14} /> Paid
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Consolidated Totals & Close Session */}
              <div className="pt-3 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs space-y-0.5">
                  <div className="text-subtext">
                    Session Total: <strong className="text-heading tabular-nums">{formatCurrency(s.total_payable)}</strong>
                  </div>
                  <div className="text-subtext">
                    Outstanding Balance:{' '}
                    <strong className="text-terracotta tabular-nums">{formatCurrency(s.balance_due)}</strong>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={s.balance_due > 0.01}
                  onClick={() => handleCloseSession(s.table?.id, s.table?.table_number)}
                  title={s.balance_due > 0.01 ? 'Settle unpaid orders before closing session' : 'Close session'}
                  className="px-4 py-2 rounded-lg bg-forest hover:bg-forest-hover text-white text-xs font-semibold disabled:opacity-40 flex items-center justify-center gap-1.5"
                >
                  {s.balance_due > 0.01 && <Lock size={13} />}
                  <span>Complete & Close Table</span>
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {payingOrder && (
        <Modal
          isOpen={Boolean(payingOrder)}
          onClose={() => setPayingOrder(null)}
          title={`Record Payment • ${payingOrder.order_number}`}
          description={`Order total: ${formatCurrency(payingOrder.total_amount)}`}
        >
          <form onSubmit={handleRecordPayment} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-heading block mb-1">Amount Received (INR)</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading tabular-nums"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-heading block mb-1">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading"
              >
                <option value="cash">Cash</option>
                <option value="upi">UPI (Direct to Restaurant)</option>
                <option value="card">Card (POS Terminal)</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-heading block mb-1">
                Transaction Reference (Optional)
              </label>
              <input
                type="text"
                value={transactionRef}
                onChange={(e) => setTransactionRef(e.target.value)}
                placeholder="UPI ref or card auth code"
                className="w-full h-10 px-3 text-sm bg-canvas border border-border rounded-lg text-heading font-mono"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPayingOrder(null)}
                className="px-4 py-2 rounded-lg border border-border text-xs font-semibold text-heading"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-terracotta hover:bg-terracotta-hover text-white text-xs font-semibold disabled:opacity-50"
              >
                {submitting ? 'Recording...' : 'Confirm Payment'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

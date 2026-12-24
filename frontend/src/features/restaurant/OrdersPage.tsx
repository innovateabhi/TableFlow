import React, { useEffect, useState } from 'react';
import {
  Search,
  Filter,
  CheckCircle,
  Clock,
  ChefHat,
  Truck,
  XCircle,
  CreditCard,
  RefreshCw,
} from 'lucide-react';
import api from '../../services/api';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { formatCurrency, formatDateTime, getOrderStatusBadge } from '../../utils/format';
import { Order, OrderStatus } from '../../types';

export const OrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  // Payment Settlement Modal
  const [settlingOrder, setSettlingOrder] = useState<Order | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'upi' | 'card' | 'other'>('cash');
  const [transactionRef, setTransactionRef] = useState('');
  const [isSettling, setIsSettling] = useState(false);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      if (search.trim()) params.search = search.trim();

      const res = await api.get('/orders', { params });
      setOrders(res.data.data || res.data || []);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 10000);
    return () => clearInterval(interval);
  }, [statusFilter, search]);

  const handleUpdateStatus = async (orderId: number, nextStatus: OrderStatus) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status: nextStatus });
      fetchOrders();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update order status');
    }
  };

  const handleRecordPayment = async () => {
    if (!settlingOrder) return;
    try {
      setIsSettling(true);
      await api.post(`/orders/${settlingOrder.id}/payments`, {
        amount: settlingOrder.total_amount,
        payment_method: paymentMethod,
        transaction_ref: transactionRef.trim() || undefined,
      });
      setSettlingOrder(null);
      fetchOrders();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Payment recording failed');
    } finally {
      setIsSettling(false);
    }
  };

  const statuses = [
    { key: 'all', label: 'All Orders' },
    { key: 'placed', label: 'New Placed' },
    { key: 'accepted', label: 'Accepted' },
    { key: 'preparing', label: 'Cooking' },
    { key: 'ready', label: 'Ready' },
    { key: 'served', label: 'Served' },
    { key: 'cancelled', label: 'Cancelled' },
  ];

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-heading">Live Order Management</h1>
          <p className="text-xs text-subtext mt-0.5">
            Monitor, accept, and advance customer QR table orders in real time
          </p>
        </div>

        <button
          onClick={fetchOrders}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-surface border border-border text-heading rounded-lg text-xs font-semibold hover:bg-canvas shadow-xs self-start"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          <span>Refresh Feed</span>
        </button>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {statuses.map((st) => (
            <button
              key={st.key}
              onClick={() => setStatusFilter(st.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                statusFilter === st.key
                  ? 'bg-forest text-white shadow-xs'
                  : 'bg-surface border border-border text-subtext hover:bg-canvas'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[240px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtext" />
          <input
            type="text"
            placeholder="Search order #, table, customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-surface border border-border rounded-lg text-xs text-heading focus:outline-none focus:ring-2 focus:ring-forest shadow-xs"
          />
        </div>
      </div>

      {/* Orders Table */}
      <Card>
        {orders.length === 0 ? (
          <div className="py-16 text-center text-subtext text-xs">
            <Clock size={32} className="mx-auto opacity-30 mb-2" />
            <p className="font-semibold text-sm text-heading">No orders found</p>
            <p className="mt-0.5">Orders submitted via QR will stream here automatically.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-subtext uppercase font-semibold text-[10px]">
                  <th className="pb-3">Order #</th>
                  <th className="pb-3">Table</th>
                  <th className="pb-3">Customer & Time</th>
                  <th className="pb-3">Dishes</th>
                  <th className="pb-3">Total & Payment</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 text-right">Quick Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((order) => {
                  const badge = getOrderStatusBadge(order.fulfillment_status);
                  return (
                    <tr key={order.id} className="hover:bg-canvas/50 transition-colors">
                      {/* Order Number */}
                      <td className="py-3.5 font-bold text-heading">
                        {order.order_number}
                        {order.notes && (
                          <span className="text-[10px] text-terracotta block font-normal italic truncate max-w-[140px]">
                            "{order.notes}"
                          </span>
                        )}
                      </td>

                      {/* Table */}
                      <td className="py-3.5">
                        <span className="inline-block px-2 py-0.5 rounded font-bold text-xs bg-forest/10 text-forest">
                          Table {order.table ? order.table.table_number : 'N/A'}
                        </span>
                        <span className="text-[10px] text-subtext block mt-0.5">
                          {order.table?.area?.name || 'Dining Area'}
                        </span>
                      </td>

                      {/* Customer / Time */}
                      <td className="py-3.5">
                        <span className="font-semibold text-heading block">
                          {order.customer_name || 'Walk-in Guest'}
                        </span>
                        <span className="text-[10px] text-subtext">
                          {formatDateTime(order.created_at)}
                        </span>
                      </td>

                      {/* Dishes summary */}
                      <td className="py-3.5 max-w-[220px]">
                        <div className="space-y-0.5">
                          {order.items?.map((it) => (
                            <div key={it.id} className="text-xs truncate">
                              <span className="font-semibold">{it.quantity}x</span> {it.item_name}
                              {it.variant_name && (
                                <span className="text-[10px] text-subtext"> ({it.variant_name})</span>
                              )}
                            </div>
                          ))}
                        </div>
                      </td>

                      {/* Total & Payment */}
                      <td className="py-3.5">
                        <span className="font-bold text-sm text-heading block">
                          {formatCurrency(order.total_amount)}
                        </span>
                        <span
                          className={`text-[10px] font-semibold uppercase ${
                            order.payment_status === 'paid'
                              ? 'text-status-success'
                              : 'text-amber-700'
                          }`}
                        >
                          {order.payment_status}
                        </span>
                      </td>

                      {/* Status Badge */}
                      <td className="py-3.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badge.bg} ${badge.text} ${badge.border}`}
                        >
                          {badge.label}
                        </span>
                      </td>

                      {/* Quick State Transitions */}
                      <td className="py-3.5 text-right space-x-1.5">
                        {order.fulfillment_status === 'placed' && (
                          <button
                            onClick={() => handleUpdateStatus(order.id, 'accepted')}
                            className="px-2.5 py-1 bg-forest text-white rounded-md text-[11px] font-semibold hover:bg-forest-light"
                          >
                            Accept
                          </button>
                        )}

                        {order.fulfillment_status === 'accepted' && (
                          <button
                            onClick={() => handleUpdateStatus(order.id, 'preparing')}
                            className="px-2.5 py-1 bg-amber-600 text-white rounded-md text-[11px] font-semibold hover:bg-amber-700"
                          >
                            Start Prep
                          </button>
                        )}

                        {order.fulfillment_status === 'preparing' && (
                          <button
                            onClick={() => handleUpdateStatus(order.id, 'ready')}
                            className="px-2.5 py-1 bg-emerald-600 text-white rounded-md text-[11px] font-semibold hover:bg-emerald-700"
                          >
                            Mark Ready
                          </button>
                        )}

                        {order.fulfillment_status === 'ready' && (
                          <button
                            onClick={() => handleUpdateStatus(order.id, 'served')}
                            className="px-2.5 py-1 bg-green-700 text-white rounded-md text-[11px] font-semibold hover:bg-green-800"
                          >
                            Mark Served
                          </button>
                        )}

                        {order.payment_status !== 'paid' && (
                          <button
                            onClick={() => setSettlingOrder(order)}
                            className="px-2.5 py-1 bg-surface border border-border text-heading rounded-md text-[11px] font-semibold hover:bg-canvas"
                          >
                            Settle Bill
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Bill Settlement Modal */}
      {settlingOrder && (
        <Modal
          isOpen={true}
          onClose={() => setSettlingOrder(null)}
          title={`Settle Bill • ${settlingOrder.order_number}`}
          description={`Table ${settlingOrder.table?.table_number || ''} • Total: ${formatCurrency(settlingOrder.total_amount)}`}
        >
          <div className="space-y-4 pt-2">
            <div>
              <label className="text-xs font-semibold text-heading block mb-1">
                Payment Method
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['cash', 'upi', 'card'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`py-2 text-xs font-bold uppercase rounded-lg border transition-all ${
                      paymentMethod === m
                        ? 'border-forest bg-forest text-white'
                        : 'border-border bg-surface text-heading hover:bg-canvas'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {paymentMethod === 'upi' && (
              <div>
                <label className="text-xs font-semibold text-heading block mb-1">
                  UPI Ref / UTR Number
                </label>
                <input
                  type="text"
                  placeholder="e.g. 438927164928"
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  className="w-full text-xs p-2 bg-canvas border border-border rounded-lg"
                />
              </div>
            )}

            <button
              disabled={isSettling}
              onClick={handleRecordPayment}
              className="w-full py-2.5 bg-forest hover:bg-forest-light text-white text-xs font-bold rounded-lg transition-colors shadow-sm disabled:opacity-50"
            >
              {isSettling ? 'Recording...' : `Confirm Payment of ${formatCurrency(settlingOrder.total_amount)}`}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Tag, Plus, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { toast } from '../../components/common/Toast';
import { formatCurrency } from '../../utils/format';
import { useAuthStore } from '../../stores/authStore';

export const OffersPage: React.FC = () => {
  const { activeRestaurant } = useAuthStore();
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'flat'>('percentage');
  const [discountValue, setDiscountValue] = useState('10');
  const [minOrder, setMinOrder] = useState('0');
  const [maxDiscount, setMaxDiscount] = useState('');

  const { data } = useQuery({
    queryKey: ['offers', activeRestaurant?.id],
    queryFn: async () => (await api.get('/offers')).data,
  });

  const offers = data?.offers || [];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/offers', {
        title: title.trim(),
        code: code.trim() || undefined,
        discount_type: discountType,
        discount_value: parseFloat(discountValue),
        min_order_amount: parseFloat(minOrder) || 0,
        max_discount_amount: maxDiscount ? parseFloat(maxDiscount) : undefined,
      });
      toast.success('Offer created.');
      setIsModalOpen(false);
      setTitle('');
      setCode('');
      queryClient.invalidateQueries({ queryKey: ['offers'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create offer.');
    }
  };

  const handleToggle = async (id: number) => {
    try {
      await api.patch(`/offers/${id}/toggle`);
      queryClient.invalidateQueries({ queryKey: ['offers'] });
    } catch {
      toast.error('Failed to toggle offer.');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/offers/${id}`);
      toast.success('Offer deleted.');
      queryClient.invalidateQueries({ queryKey: ['offers'] });
    } catch {
      toast.error('Failed to delete offer.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-heading">Offers & Promo Coupons</h1>
          <p className="text-xs text-subtext mt-0.5">
            Create restaurant-specific percentage or flat discounts validated on the backend
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="h-9 px-4 rounded-lg bg-forest hover:bg-forest-hover text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start"
        >
          <Plus size={14} /> Create Offer
        </button>
      </div>

      {offers.length === 0 ? (
        <Card className="py-14 text-center">
          <Tag size={30} className="mx-auto text-subtext/40 mb-2" />
          <p className="text-sm font-bold text-heading">No active restaurant offers</p>
          <p className="text-xs text-subtext mt-1">Create promo codes or bill discounts for your dining guests.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {offers.map((o: any) => (
            <Card key={o.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-heading">{o.title}</h3>
                  {o.code && (
                    <span className="inline-block mt-1 px-2 py-0.5 rounded bg-surface-secondary border border-border font-mono text-xs font-bold text-terracotta">
                      {o.code}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleToggle(o.id)}
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    o.is_active ? 'bg-emerald-500/15 text-status-success' : 'bg-surface-secondary text-subtext'
                  }`}
                >
                  {o.is_active ? 'Active' : 'Paused'}
                </button>
              </div>

              <div className="text-xs text-subtext space-y-1 tabular-nums">
                <div>
                  Discount:{' '}
                  <strong className="text-heading">
                    {o.discount_type === 'percentage' ? `${o.discount_value}%` : formatCurrency(o.discount_value)}
                  </strong>
                </div>
                <div>Min Order: {formatCurrency(o.min_order_amount)}</div>
                {o.max_discount_amount && <div>Max Cap: {formatCurrency(o.max_discount_amount)}</div>}
              </div>

              <div className="pt-2 border-t border-border flex justify-end">
                <button
                  type="button"
                  onClick={() => handleDelete(o.id)}
                  className="text-xs text-status-error hover:underline inline-flex items-center gap-1"
                >
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create Restaurant Offer">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-heading block mb-1">Offer Title *</label>
            <input type="text" required placeholder="e.g. Weekend 15% Off" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading" />
          </div>
          <div>
            <label className="font-semibold text-heading block mb-1">Coupon Code (Optional)</label>
            <input type="text" placeholder="e.g. DINE15" value={code} onChange={(e) => setCode(e.target.value)} className="w-full h-9 px-3 bg-canvas border border-border rounded-lg font-mono text-heading uppercase" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select value={discountType} onChange={(e) => setDiscountType(e.target.value as any)} className="h-9 px-3 bg-canvas border border-border rounded-lg text-heading">
              <option value="percentage">Percentage (%)</option>
              <option value="flat">Flat Amount (₹)</option>
            </select>
            <input type="number" step="0.01" required placeholder="Value" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} className="h-9 px-3 bg-canvas border border-border rounded-lg text-heading" />
            <input type="number" step="0.01" placeholder="Min Order ₹" value={minOrder} onChange={(e) => setMinOrder(e.target.value)} className="h-9 px-3 bg-canvas border border-border rounded-lg text-heading" />
            <input type="number" step="0.01" placeholder="Max Cap ₹ (opt)" value={maxDiscount} onChange={(e) => setMaxDiscount(e.target.value)} className="h-9 px-3 bg-canvas border border-border rounded-lg text-heading" />
          </div>
          <button type="submit" className="w-full h-10 bg-forest text-white rounded-lg font-semibold">Save Offer</button>
        </form>
      </Modal>
    </div>
  );
};

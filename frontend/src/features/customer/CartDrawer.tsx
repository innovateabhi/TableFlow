import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Plus, Minus, Trash2, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Restaurant, Table } from '../../types';
import { useCartStore } from '../../stores/cartStore';
import { formatCurrency } from '../../utils/format';
import api from '../../services/api';
import {
  drawerRightVariants,
  listItemVariants,
  modalBackdropVariants,
  scaleVariants,
} from '../../utils/motion';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  restaurant: Restaurant;
  table: Table;
  session: { id: number; session_code: string };
  onDemoPlaceOrder?: (notes?: string) => string | null;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  restaurant,
  table,
  session,
  onDemoPlaceOrder,
}) => {
  const navigate = useNavigate();
  const { items, updateQuantity, removeItem, clearCart, getSubtotal, getTaxAmount, getServiceCharge, getTotalAmount } =
    useCartStore();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedOrderNumber, setConfirmedOrderNumber] = useState<string | null>(null);

  const subtotal = getSubtotal();
  const taxRate = restaurant.tax_percentage || 5.0;
  const serviceRate = restaurant.service_charge_percentage || 0.0;
  const tax = getTaxAmount(taxRate);
  const service = getServiceCharge(serviceRate);
  const grandTotal = getTotalAmount(taxRate, serviceRate);

  const handlePlaceOrder = async () => {
    if (items.length === 0 || isSubmitting) return;

    try {
      setIsSubmitting(true);
      setSubmitError(null);

      if (onDemoPlaceOrder) {
        const demoOrderNum = onDemoPlaceOrder(orderNotes.trim() || undefined);
        if (demoOrderNum) {
          clearCart();
          setConfirmedOrderNumber(demoOrderNum);
          window.setTimeout(() => {
            setConfirmedOrderNumber(null);
            onClose();
          }, 600);
        }
        return;
      }

      const idempotencyKey = `idem_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

      const payload = {
        restaurant_id: restaurant.id,
        table_id: table.id,
        session_code: session.session_code,
        idempotency_key: idempotencyKey,
        customer_name: customerName.trim() || undefined,
        customer_phone: customerPhone.trim() || undefined,
        notes: orderNotes.trim() || undefined,
        items: items.map((ci) => ({
          menu_item_id: ci.menuItem.id,
          quantity: ci.quantity,
          variant_id: ci.variant?.id,
          addon_ids: ci.addons.map((a) => a.id),
          notes: ci.notes,
        })),
      };

      const res = await api.post('/public/orders', payload);

      if (res.data.success || res.data.order) {
        const orderNumber = res.data.order.order_number;
        clearCart();
        setConfirmedOrderNumber(orderNumber);
        window.setTimeout(() => {
          setConfirmedOrderNumber(null);
          onClose();
          navigate(`/r/${restaurant.slug}/order/${orderNumber}`);
        }, 550);
      }
    } catch (err: any) {
      setSubmitError(err.response?.data?.message || 'Failed to place order. Please check with waiter.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true" aria-label="Order Cart">
          <motion.div
            variants={modalBackdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 bg-black/55"
            onClick={onClose}
            aria-hidden="true"
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-8 pointer-events-none">
            <motion.div
              variants={drawerRightVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="pointer-events-auto w-screen max-w-md bg-surface shadow-elevated flex flex-col border-l border-border"
            >
          <div className="px-5 py-4 border-b border-border flex items-center justify-between bg-canvas">
            <div>
              <h2 className="text-base font-bold text-heading">Your Table Order</h2>
              <p className="text-xs text-subtext">
                Table {table.table_number} • {restaurant.name}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close cart"
              className="p-1.5 rounded-lg text-subtext hover:text-heading transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {submitError && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs font-medium text-status-error">
                {submitError}
              </div>
            )}

            {confirmedOrderNumber ? (
              <motion.div
                variants={scaleVariants}
                initial="hidden"
                animate="visible"
                className="py-16 text-center space-y-3"
              >
                <div className="w-12 h-12 rounded-full bg-emerald-500/15 text-status-success flex items-center justify-center mx-auto">
                  <CheckCircle2 size={28} />
                </div>
                <p className="text-base font-bold text-heading">Order Confirmed!</p>
                <p className="text-xs text-subtext">Order #{confirmedOrderNumber} sent to kitchen.</p>
              </motion.div>
            ) : items.length === 0 ? (
              <div className="py-16 text-center text-subtext">
                <p className="text-sm font-semibold text-heading">Your cart is empty</p>
                <p className="text-xs mt-1">Select dishes from the menu to get started.</p>
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {items.map((item) => (
                  <motion.div
                    key={item.cartItemId}
                    layout
                    variants={listItemVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="bg-canvas rounded-xl border border-border p-3 flex justify-between gap-3"
                  >
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-bold text-heading">{item.menuItem.name}</h4>
                    {item.variant && (
                      <span className="text-[11px] text-subtext block">
                        Portion: {item.variant.name}
                      </span>
                    )}
                    {item.addons.length > 0 && (
                      <span className="text-[11px] text-terracotta block">
                        + {item.addons.map((a) => a.name).join(', ')}
                      </span>
                    )}
                    {item.notes && (
                      <span className="text-[11px] text-subtext italic block">
                        "{item.notes}"
                      </span>
                    )}
                    <span className="text-xs font-bold text-forest dark:text-sage mt-1 block tabular-nums">
                      {formatCurrency(item.calculatedPrice * item.quantity)}
                    </span>
                  </div>

                  <div className="flex flex-col items-end justify-between">
                    <button
                      type="button"
                      onClick={() => removeItem(item.cartItemId)}
                      aria-label={`Remove ${item.menuItem.name}`}
                      className="text-subtext hover:text-status-error p-1 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                    <div className="flex items-center border border-border rounded-lg bg-surface">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.cartItemId, -1)}
                        aria-label="Decrease quantity"
                        className="px-2.5 py-1.5 text-subtext hover:text-heading"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="px-2 text-xs font-bold text-heading tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.cartItemId, 1)}
                        aria-label="Increase quantity"
                        className="px-2.5 py-1.5 text-subtext hover:text-heading"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                  </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}

            {items.length > 0 && (
              <div className="pt-3 border-t border-border space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-subtext block mb-1">
                      Your Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Guest name"
                      className="w-full h-9 px-2.5 text-xs bg-canvas border border-border rounded-lg text-heading"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-subtext block mb-1">
                      Phone (Optional)
                    </label>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+91 ..."
                      className="w-full h-9 px-2.5 text-xs bg-canvas border border-border rounded-lg text-heading"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-subtext block mb-1">
                    Order Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="e.g. Serve starters together"
                    className="w-full h-9 px-2.5 text-xs bg-canvas border border-border rounded-lg text-heading"
                  />
                </div>
              </div>
            )}
          </div>

          {items.length > 0 && (
            <div className="p-5 border-t border-border bg-canvas space-y-3">
              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-subtext">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-heading">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-subtext">
                  <span>Taxes ({taxRate}%)</span>
                  <span className="tabular-nums text-heading">{formatCurrency(tax)}</span>
                </div>
                {serviceRate > 0 && (
                  <div className="flex justify-between text-subtext">
                    <span>Service Charge ({serviceRate}%)</span>
                    <span className="tabular-nums text-heading">{formatCurrency(service)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-heading pt-2 border-t border-border">
                  <span>Total Payable</span>
                  <span className="tabular-nums text-forest dark:text-sage">{formatCurrency(grandTotal)}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={handlePlaceOrder}
                className="w-full h-11 bg-terracotta hover:bg-terracotta-hover text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.98] disabled:opacity-50"
              >
                <span>{isSubmitting ? 'Placing Order...' : 'Place Table Order'}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          )}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};

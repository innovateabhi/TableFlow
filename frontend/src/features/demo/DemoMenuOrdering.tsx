import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  ShoppingBag,
  Bell,
  Utensils,
  Clock,
  Receipt,
  BookOpen,
  AlertTriangle,
  Droplets,
  XCircle,
} from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { MenuCategory, MenuItem, Restaurant, Table } from '../../types';
import { DietaryIcon } from '../../components/common/Badge';
import { formatCurrency } from '../../utils/format';
import { useCartStore } from '../../stores/cartStore';
import { DishDetailModal } from '../customer/DishDetailModal';
import { CartDrawer } from '../customer/CartDrawer';
import { DEMO_MENU_ITEMS, calculateDemoOrderTotals, useDemoStore } from '../../stores/demoStore';
import { TRANSITION_FAST } from '../../utils/motion';
import { toast } from '../../components/common/Toast';

const DEMO_RESTAURANT: Restaurant = {
  id: 999,
  name: 'The Olive Bistro',
  slug: 'the-olive-bistro-demo',
  status: 'active',
  email: 'hello@theolivebistro.in',
  phone: '+91 98200 11223',
  brand_color: '#C77928',
  currency: 'INR',
  timezone: 'Asia/Kolkata',
  tax_percentage: 5.0,
  service_charge_percentage: 0.0,
  is_order_acceptance_active: true,
};

const DEMO_CATEGORIES: MenuCategory[] = [
  'Starters',
  'Mains & Rice',
  'Breads & South Indian',
  'Beverages',
].map((catName, idx) => ({
  id: idx + 1,
  restaurant_id: 999,
  name: catName,
  sort_order: idx + 1,
  is_active: true,
  items: DEMO_MENU_ITEMS.filter((m) => m.category === catName).map(
    (m): MenuItem => ({
      id: m.id,
      restaurant_id: 999,
      category_id: idx + 1,
      name: m.name,
      description: m.description,
      base_price: m.price,
      food_type: m.foodType,
      spice_level: 1,
      prep_time_minutes: m.prepMinutes,
      image_url: m.image,
      is_available: true,
      is_featured: m.id <= 3,
      sort_order: m.id,
      variants:
        m.id === 1 || m.id === 3 || m.id === 4
          ? [
              { id: m.id * 10 + 1, menu_item_id: m.id, name: 'Regular', price_modifier: 0, sort_order: 1 },
              { id: m.id * 10 + 2, menu_item_id: m.id, name: 'Full / Jumbo', price_modifier: 90, sort_order: 2 },
            ]
          : [],
      addon_groups:
        m.id <= 4
          ? [
              {
                id: m.id * 100 + 1,
                name: 'Accompaniments',
                is_required: false,
                min_selections: 0,
                max_selections: 2,
                addons: [
                  { id: m.id * 1000 + 1, addon_group_id: m.id * 100 + 1, name: 'Mint Chutney', price: 20, is_available: true },
                  { id: m.id * 1000 + 2, addon_group_id: m.id * 100 + 1, name: 'Extra Raita', price: 40, is_available: true },
                ],
              },
            ]
          : [],
    })
  ),
}));

interface DemoMenuOrderingProps {
  onOrderPlaced?: () => void;
}

export const DemoMenuOrdering: React.FC<DemoMenuOrderingProps> = ({ onOrderPlaced }) => {
  const { tables, orders, placeCustomerOrder, assistanceRequests, submitAssistanceRequest, cancelAssistanceRequest } = useDemoStore();
  const [isAssistanceOpen, setIsAssistanceOpen] = useState(false);
  const [confirmUrgentDemo, setConfirmUrgentDemo] = useState(false);
  const [assistNote, setAssistNote] = useState('');
  const [selectedTableId, setSelectedTableId] = useState<number>(tables[0]?.id || 1);
  const [activeTab, setActiveTab] = useState<'menu' | 'orders'>('menu');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<number>(DEMO_CATEGORIES[0].id);
  const [dietFilter, setDietFilter] = useState<'all' | 'veg' | 'non_veg' | 'egg'>('all');
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const { items: cartItems, setSessionContext, getTotalCount, getTotalAmount } = useCartStore();

  const currentDemoTable = tables.find((t) => t.id === selectedTableId) || tables[0];
  const tableObj: Table = {
    id: currentDemoTable.id,
    restaurant_id: 999,
    area_id: 1,
    table_number: currentDemoTable.number,
    seating_capacity: currentDemoTable.capacity,
    status: 'occupied',
    is_active: true,
  };

  useEffect(() => {
    setSessionContext(999, currentDemoTable.id, `DEMO-${currentDemoTable.number}`);
  }, [currentDemoTable.id, currentDemoTable.number, setSessionContext]);

  const filteredCategories = DEMO_CATEGORIES.map((cat) => {
    const items = (cat.items || []).filter((item) => {
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q));
      const matchDiet = dietFilter === 'all' ? true : item.food_type === dietFilter;
      return matchSearch && matchDiet;
    });
    return { ...cat, items };
  }).filter((cat) => cat.items.length > 0);

  const cartCount = getTotalCount();
  const cartTotal = getTotalAmount(5, 0);

  const tableSessionOrders = orders.filter((o) => o.tableId === currentDemoTable.id);
  const sessionTotals = calculateDemoOrderTotals(tableSessionOrders.filter((o) => !o.paid));

  const handleDemoPlaceOrder = (notes?: string): string | null => {
    if (cartItems.length === 0) return null;
    const mapped = cartItems.map((ci) => {
      const matchedDemoItem =
        DEMO_MENU_ITEMS.find((d) => d.id === ci.menuItem.id) || DEMO_MENU_ITEMS[0];
      return {
        item: {
          ...matchedDemoItem,
          price: ci.calculatedPrice,
        },
        qty: ci.quantity,
        notes: [ci.variant?.name, ...ci.addons.map((a) => a.name), ci.notes, notes]
          .filter(Boolean)
          .join(' • '),
      };
    });
    const created = placeCustomerOrder(currentDemoTable.id, mapped);
    toast.success(`Order ${created.orderNumber} sent to Kitchen Workflow (${created.tableNumber}).`);
    onOrderPlaced?.();
    return created.orderNumber;
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-canvas pb-28">
      {/* Original Customer Menu Sticky Header */}
      <header className="bg-[#233228] dark:bg-[#141916] text-white py-3.5 px-4 border-b border-white/10 shadow-sm">
        <div className="max-w-md mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-forest flex items-center justify-center font-bold text-base text-white border border-white/20 shrink-0">
              O
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-sm sm:text-base text-white truncate">
                {DEMO_RESTAURANT.name}
              </h1>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[11px] font-semibold bg-terracotta text-white px-2 py-0.5 rounded">
                  Table {currentDemoTable.number}
                </span>
                <span className="text-[11px] text-gray-300 truncate">Accepting Orders</span>
              </div>
            </div>
          </div>

          <select
            aria-label="Select demo table"
            value={selectedTableId}
            onChange={(e) => setSelectedTableId(Number(e.target.value))}
            className="h-8 px-2 rounded-lg bg-white/10 border border-white/20 text-xs text-white font-semibold"
          >
            {tables.map((t) => (
              <option key={t.id} value={t.id} className="text-[#202020]">
                {t.number}
              </option>
            ))}
          </select>
        </div>
      </header>

      <div className="max-w-md mx-auto px-4 pt-4">
        {activeTab === 'menu' ? (
          <>
            {/* Search Bar */}
            <div className="relative mb-3">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtext" />
              <input
                type="text"
                aria-label="Search menu items"
                placeholder="Search dishes, curries, beverages..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-11 pl-9 pr-4 bg-surface border border-border rounded-xl text-sm text-heading focus:outline-none focus:ring-2 focus:ring-forest dark:focus:ring-sage"
              />
            </div>

            {/* Veg / Non-Veg / Egg Filter Pills */}
            <div className="flex items-center gap-2 mb-3 overflow-x-auto pb-1 no-scrollbar">
              {[
                { key: 'all', label: 'All', type: null },
                { key: 'veg', label: 'Veg', type: 'veg' as const },
                { key: 'non_veg', label: 'Non-Veg', type: 'non_veg' as const },
                { key: 'egg', label: 'Egg', type: 'egg' as const },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setDietFilter(f.key as any)}
                  className={`shrink-0 h-9 px-3 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                    dietFilter === f.key
                      ? 'bg-forest text-white border-forest'
                      : 'bg-surface text-heading border-border hover:bg-surface-secondary'
                  }`}
                >
                  {f.type && <DietaryIcon type={f.type} size={12} />}
                  <span>{f.label}</span>
                </button>
              ))}
            </div>

            {/* Category Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2.5 mb-4 no-scrollbar border-b border-border">
              {DEMO_CATEGORIES.map((c) => {
                const isActive = activeCategory === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setActiveCategory(c.id);
                      const el = document.getElementById(`demo-cat-${c.id}`);
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className={`relative shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full transition-colors ${
                      isActive
                        ? 'text-white'
                        : 'bg-surface text-heading border border-border hover:bg-surface-secondary'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="demo-cat-pill"
                        transition={TRANSITION_FAST}
                        className="absolute inset-0 bg-terracotta rounded-full"
                      />
                    )}
                    <span className="relative z-10">{c.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Original Dish Cards */}
            {filteredCategories.length === 0 ? (
              <div className="py-14 text-center">
                <Utensils size={30} className="mx-auto text-subtext/50 mb-2" />
                <p className="text-sm font-semibold text-heading">No matching dishes</p>
                <p className="text-xs text-subtext mt-0.5">Try clearing your search or dietary filter.</p>
              </div>
            ) : (
              filteredCategories.map((cat) => (
                <section key={cat.id} id={`demo-cat-${cat.id}`} className="mb-6">
                  <div className="flex items-baseline justify-between mb-2">
                    <h2 className="text-base font-bold text-heading">{cat.name}</h2>
                    <span className="text-xs text-subtext tabular-nums">{cat.items.length}</span>
                  </div>

                  <div className="space-y-3">
                    {cat.items.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => setSelectedItem(item)}
                        className="bg-surface border border-border rounded-xl p-3.5 shadow-subtle flex justify-between gap-3.5 cursor-pointer hover:border-forest/40 transition-colors"
                      >
                        <div className="flex-1 min-w-0 flex flex-col justify-between space-y-1.5">
                          <div>
                            <div className="flex items-center gap-2">
                              <DietaryIcon type={item.food_type} size={13} />
                              <h3 className="text-sm sm:text-base font-bold text-heading truncate">
                                {item.name}
                              </h3>
                            </div>
                            {item.description && (
                              <p className="text-xs text-subtext line-clamp-2 mt-1 leading-relaxed">
                                {item.description}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-3 pt-1">
                            <span className="text-sm sm:text-base font-bold text-heading tabular-nums">
                              {formatCurrency(item.base_price)}
                            </span>
                            {item.prep_time_minutes > 0 && (
                              <span className="text-[11px] text-subtext inline-flex items-center gap-1">
                                <Clock size={11} />
                                {item.prep_time_minutes} min
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col items-center shrink-0 gap-2">
                          {item.image_url && (
                            <img
                              src={item.image_url}
                              alt={item.name}
                              loading="lazy"
                              className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl object-cover border border-border bg-canvas"
                            />
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedItem(item);
                            }}
                            className="w-24 sm:w-28 h-9 rounded-lg bg-terracotta hover:bg-terracotta-hover text-white text-xs font-bold transition-all duration-150 active:scale-[0.97]"
                          >
                            + Add
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))
            )}
          </>
        ) : (
          /* Table Session Orders & Bill Tab */
          <div className="space-y-4 pb-8">
            <h2 className="text-base font-bold text-heading">
              Table {currentDemoTable.number} Orders
            </h2>

            {tableSessionOrders.length === 0 ? (
              <div className="bg-surface border border-border rounded-xl p-8 text-center text-xs text-subtext">
                No orders placed for Table {currentDemoTable.number} yet.
              </div>
            ) : (
              tableSessionOrders.map((ord) => (
                <div key={ord.id} className="bg-surface border border-border rounded-xl p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between border-b border-border pb-2">
                    <span className="font-bold text-heading">{ord.orderNumber}</span>
                    <span className="px-2 py-0.5 rounded bg-surface-secondary font-semibold capitalize text-terracotta">
                      {ord.paid ? `Paid (${ord.paymentMethod})` : ord.status}
                    </span>
                  </div>
                  {ord.items.map((it) => (
                    <div key={it.lineId} className="flex justify-between text-heading">
                      <span>{it.qty}× {it.name}</span>
                      <span className="tabular-nums font-semibold">{formatCurrency(it.price * it.qty)}</span>
                    </div>
                  ))}
                </div>
              ))
            )}

            {sessionTotals.totalPayable > 0 && (
              <div className="bg-surface border border-border rounded-xl p-4 text-xs space-y-1">
                <div className="flex justify-between font-bold text-sm text-heading">
                  <span>Current Unpaid Bill (incl. 5% GST)</span>
                  <span className="tabular-nums text-terracotta">{formatCurrency(sessionTotals.totalPayable)}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Sticky Bottom Cart Bar */}
      {cartCount > 0 && (
        <div className="fixed bottom-16 left-0 right-0 z-30 px-4">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="max-w-md mx-auto w-full h-12 px-4 rounded-xl bg-terracotta hover:bg-terracotta-hover text-white shadow-elevated flex items-center justify-between text-sm font-semibold"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag size={16} />
              <span>{cartCount} {cartCount === 1 ? 'Item' : 'Items'}</span>
            </span>
            <span className="tabular-nums">View Cart • {formatCurrency(cartTotal)}</span>
          </button>
        </div>
      )}

      {/* Original Customer Bottom Navigation */}
      <nav
        aria-label="Customer Menu Navigation"
        className="fixed bottom-0 left-0 right-0 z-30 h-14 bg-surface border-t border-border px-4"
      >
        <div className="max-w-md mx-auto h-full grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('menu')}
            className={`flex flex-col items-center justify-center gap-0.5 text-xs font-semibold ${
              activeTab === 'menu' ? 'text-forest dark:text-sage' : 'text-subtext'
            }`}
          >
            <BookOpen size={18} />
            <span>Menu</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`flex flex-col items-center justify-center gap-0.5 text-xs font-semibold ${
              activeTab === 'orders' ? 'text-forest dark:text-sage' : 'text-subtext'
            }`}
          >
            <Receipt size={18} />
            <span>Orders &amp; Bill</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setConfirmUrgentDemo(false);
              setIsAssistanceOpen(true);
            }}
            className="flex flex-col items-center justify-center gap-0.5 text-xs font-semibold text-terracotta"
          >
            <Bell size={18} />
            <span>Assistance</span>
          </button>
        </div>
      </nav>

      {selectedItem && (
        <DishDetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />
      )}

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        restaurant={DEMO_RESTAURANT}
        table={tableObj}
        session={{ id: 999, session_code: `DEMO-${currentDemoTable.number}` }}
        onDemoPlaceOrder={handleDemoPlaceOrder}
      />

      <Modal
        isOpen={isAssistanceOpen}
        onClose={() => {
          setIsAssistanceOpen(false);
          setConfirmUrgentDemo(false);
        }}
        title={`Table Assistance (${currentDemoTable.number})`}
      >
        <div className="space-y-4">
          {confirmUrgentDemo ? (
            <div className="p-4 rounded-xl border border-red-500/40 bg-red-500/10 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle size={18} className="text-red-500 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold text-heading">Confirm Urgent Assistance</h4>
                  <p className="text-xs text-subtext mt-1">
                    Demo alert only: alerts restaurant staff and does not automatically contact public emergency services.
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmUrgentDemo(false)}
                  className="flex-1 h-9 rounded-lg border border-border bg-surface text-xs font-semibold text-heading"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    submitAssistanceRequest(currentDemoTable.id, 'urgent_assistance', assistNote.trim() || undefined);
                    toast.success('Demo urgent assistance alert sent.');
                    setAssistNote('');
                    setConfirmUrgentDemo(false);
                  }}
                  className="flex-1 h-9 rounded-lg bg-red-600 text-white text-xs font-semibold"
                >
                  Send Urgent Alert
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    submitAssistanceRequest(currentDemoTable.id, 'call_waiter', assistNote.trim() || undefined);
                    toast.success('Request sent. Our staff will assist you shortly.');
                    setAssistNote('');
                  }}
                  className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/5 text-left"
                >
                  <Bell size={18} className="text-amber-500 mb-1.5" />
                  <span className="block text-xs font-bold text-heading">Call Waiter</span>
                  <span className="block text-[11px] text-subtext">General dining assistance</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    submitAssistanceRequest(currentDemoTable.id, 'request_water', assistNote.trim() || undefined);
                    toast.success('Request sent. Our staff will assist you shortly.');
                    setAssistNote('');
                  }}
                  className="p-3 rounded-xl border border-sky-500/30 bg-sky-500/5 text-left"
                >
                  <Droplets size={18} className="text-sky-500 mb-1.5" />
                  <span className="block text-xs font-bold text-heading">Request Water</span>
                  <span className="block text-[11px] text-subtext">Drinking water or refill</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    submitAssistanceRequest(currentDemoTable.id, 'request_bill', assistNote.trim() || undefined);
                    toast.success('Request sent. Our staff will assist you shortly.');
                    setAssistNote('');
                  }}
                  className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 text-left"
                >
                  <Receipt size={18} className="text-emerald-500 mb-1.5" />
                  <span className="block text-xs font-bold text-heading">Request Bill</span>
                  <span className="block text-[11px] text-subtext">Ready for billing</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmUrgentDemo(true)}
                  className="p-3 rounded-xl border border-red-500/35 bg-red-500/10 text-left"
                >
                  <AlertTriangle size={18} className="text-red-500 mb-1.5" />
                  <span className="block text-xs font-bold text-heading">Urgent Assistance</span>
                  <span className="block text-[11px] text-subtext">Immediate staff attention</span>
                </button>
              </div>
              <input
                type="text"
                value={assistNote}
                onChange={(e) => setAssistNote(e.target.value)}
                placeholder="Optional note..."
                className="w-full h-9 px-3 rounded-lg border border-border bg-canvas text-xs text-heading"
              />
            </>
          )}

          {assistanceRequests.filter((r) => r.tableId === currentDemoTable.id).length > 0 && (
            <div className="pt-2 border-t border-border space-y-1.5">
              <span className="text-xs font-bold text-heading block">Demo Table Requests</span>
              {assistanceRequests
                .filter((r) => r.tableId === currentDemoTable.id)
                .slice(0, 4)
                .map((r) => (
                  <div key={r.id} className="p-2 rounded-lg bg-surface-secondary/60 border border-border text-xs flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-heading capitalize">{r.requestType.replace('_', ' ')}</span>
                      <span className="block text-[10px] text-subtext">Status: {r.status}</span>
                    </div>
                    {r.status === 'pending' && r.priority !== 'critical' && (
                      <button
                        type="button"
                        onClick={() => cancelAssistanceRequest(r.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-500 hover:underline"
                      >
                        <XCircle size={12} /> Cancel
                      </button>
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};

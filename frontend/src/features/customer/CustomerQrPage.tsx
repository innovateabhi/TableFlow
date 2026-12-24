import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  ShoppingBag,
  Bell,
  Utensils,
  AlertCircle,
  Clock,
  Receipt,
  BookOpen,
} from 'lucide-react';
import api from '../../services/api';
import { Restaurant, Table, MenuCategory, MenuItem } from '../../types';
import { DietaryIcon } from '../../components/common/Badge';
import { formatCurrency, formatDateTime, getOrderStatusBadge } from '../../utils/format';
import { useCartStore } from '../../stores/cartStore';
import { DishDetailModal } from './DishDetailModal';
import { CartDrawer } from './CartDrawer';
import { WaiterCallModal } from './WaiterCallModal';
import { updateBrowserBranding } from '../../utils/branding';
import { ThemeSelector } from '../../components/common/ThemeSelector';
import { MenuSkeletonGrid } from '../../components/common/Skeleton';
import { TRANSITION_FAST } from '../../utils/motion';

export const CustomerQrPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();

  const [activeTab, setActiveTab] = useState<'menu' | 'orders'>('menu');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<number | 'all'>('all');
  const [dietFilter, setDietFilter] = useState<'all' | 'veg' | 'non_veg' | 'egg'>('all');

  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWaiterModalOpen, setIsWaiterModalOpen] = useState(false);

  const { setSessionContext, getTotalCount, getTotalAmount } = useCartStore();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['qr-menu', token],
    queryFn: async () => {
      const res = await api.get(`/public/q/${token}`);
      return res.data;
    },
    enabled: Boolean(token),
    retry: 1,
  });

  const restaurant: Restaurant | null = data?.restaurant || null;
  const table: Table | null = data?.table || null;
  const session: { id: number; session_code: string } | null = data?.session || null;
  const categories: MenuCategory[] = data?.categories || [];

  useEffect(() => {
    if (restaurant && table && session) {
      setSessionContext(restaurant.id, table.id, session.session_code);
      updateBrowserBranding({
        restaurantName: restaurant.name,
        pageTitle: `Table ${table.table_number} Menu`,
        logoUrl: restaurant.logo_url,
      });
    }
    if (categories.length > 0 && activeCategory === 'all') {
      setActiveCategory(categories[0].id);
    }
  }, [restaurant, table, session, categories, activeCategory, setSessionContext]);

  // Poll session orders & consolidated bill when viewing Orders/Bill tab
  const { data: sessionOrdersData } = useQuery({
    queryKey: ['session-orders', session?.session_code],
    queryFn: async () => {
      const res = await api.get(`/public/sessions/${session?.session_code}/orders`);
      return res.data;
    },
    enabled: Boolean(session?.session_code && activeTab === 'orders'),
    refetchInterval: 10000,
    refetchIntervalInBackground: false,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-canvas p-4 max-w-md mx-auto space-y-4">
        <div className="h-14 rounded-xl bg-surface border border-border animate-pulse motion-reduce:animate-none" />
        <MenuSkeletonGrid count={5} />
      </div>
    );
  }

  if (error || !restaurant || !table || !session) {
    const errMsg =
      (error as any)?.response?.data?.message ||
      'Unable to load menu. Please ask restaurant staff for assistance.';
    return (
      <div className="min-h-screen bg-canvas flex flex-col items-center justify-center p-6 text-center">
        <div className="w-14 h-14 rounded-full bg-rose-500/10 text-status-error flex items-center justify-center mb-3">
          <AlertCircle size={28} />
        </div>
        <h1 className="text-lg font-bold text-heading mb-1">Menu Unavailable</h1>
        <p className="text-xs text-subtext max-w-xs mb-5">{errMsg}</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="px-4 py-2 bg-forest text-white rounded-lg text-xs font-semibold"
        >
          Try Again
        </button>
      </div>
    );
  }

  const filteredCategories = categories
    .map((cat) => {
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
    })
    .filter((cat) => cat.items.length > 0);

  const cartCount = getTotalCount();
  const cartTotal = getTotalAmount(
    restaurant.tax_percentage || 5,
    restaurant.service_charge_percentage || 0
  );

  return (
    <div className="min-h-screen bg-canvas pb-36">
      {/* Restaurant Cover Banner (if configured) */}
      {restaurant.cover_url && (
        <div className="h-28 sm:h-36 w-full bg-forest-dark overflow-hidden">
          <img
            src={restaurant.cover_url}
            alt={restaurant.name}
            className="w-full h-full object-cover opacity-85"
          />
        </div>
      )}

      {/* Sticky Header */}
      <header className="bg-[#233228] dark:bg-[#141916] text-white py-3.5 px-4 sticky top-0 z-30 border-b border-white/10 shadow-sm">
        <div className="max-w-md mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {restaurant.logo_url ? (
              <img
                src={restaurant.logo_url}
                alt={restaurant.name}
                className="w-11 h-11 rounded-xl object-contain bg-white border border-white/20 p-0.5 shrink-0"
              />
            ) : (
              <div className="w-11 h-11 rounded-xl bg-forest flex items-center justify-center font-bold text-base text-white border border-white/20 shrink-0">
                {restaurant.name.charAt(0)}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="font-bold text-sm sm:text-base text-white truncate">
                {restaurant.name}
              </h1>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[11px] font-semibold bg-terracotta text-white px-2 py-0.5 rounded">
                  Table {table.table_number}
                </span>
                <span className="text-[11px] text-gray-300 truncate">
                  {restaurant.is_order_acceptance_active ? 'Accepting Orders' : 'Paused'}
                </span>
              </div>
            </div>
          </div>

          <ThemeSelector compact={true} />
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
              {categories.map((c) => {
                const isActive = activeCategory === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setActiveCategory(c.id);
                      const el = document.getElementById(`category-${c.id}`);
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
                        layoutId="customer-cat-pill"
                        transition={TRANSITION_FAST}
                        className="absolute inset-0 bg-terracotta rounded-full"
                      />
                    )}
                    <span className="relative z-10">{c.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Dish List */}
            {filteredCategories.length === 0 ? (
              <div className="py-14 text-center">
                <Utensils size={30} className="mx-auto text-subtext/50 mb-2" />
                <p className="text-sm font-semibold text-heading">No matching dishes</p>
                <p className="text-xs text-subtext mt-0.5">Try clearing your search or dietary filter.</p>
              </div>
            ) : (
              filteredCategories.map((cat) => (
                <section key={cat.id} id={`category-${cat.id}`} className="mb-6">
                  <div className="flex items-baseline justify-between mb-2">
                    <h2 className="text-base font-bold text-heading">{cat.name}</h2>
                    <span className="text-xs text-subtext tabular-nums">{cat.items.length}</span>
                  </div>
                  {cat.description && (
                    <p className="text-xs text-subtext mb-3">{cat.description}</p>
                  )}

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
                              <h3 className="text-sm sm:text-base font-bold text-heading truncate">{item.name}</h3>
                            </div>
                            {item.description && (
                              <p className="text-xs text-subtext line-clamp-2 mt-1 leading-relaxed">{item.description}</p>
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
                          {item.image_url ? (
                            <img
                              src={item.image_url}
                              alt={item.name}
                              loading="lazy"
                              className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl object-cover border border-border bg-canvas"
                            />
                          ) : (
                            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl border border-border bg-surface-secondary flex items-center justify-center text-subtext/60">
                              <Utensils size={24} />
                            </div>
                          )}
                          <button
                            type="button"
                            disabled={!item.is_available || !restaurant.is_order_acceptance_active}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedItem(item);
                            }}
                            className="w-24 sm:w-28 h-9 rounded-lg bg-terracotta hover:bg-terracotta-hover text-white text-xs font-bold disabled:opacity-40 transition-all duration-150 active:scale-[0.97]"
                          >
                            {item.is_available ? '+ Add' : 'Sold Out'}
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
          /* Orders & Session Bill Tab */
          <div className="space-y-4">
            <div className="bg-surface border border-border rounded-xl p-4 shadow-card space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-heading">Current Table Session Bill</h2>
                <span className="text-[11px] font-mono text-subtext">{session.session_code}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs">
                <div className="p-2.5 rounded-lg bg-canvas border border-border">
                  <span className="text-[11px] text-subtext block">Total Bill</span>
                  <span className="font-bold text-heading tabular-nums">
                    {formatCurrency(sessionOrdersData?.bill_summary?.total_payable || 0)}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-canvas border border-border">
                  <span className="text-[11px] text-subtext block">Paid</span>
                  <span className="font-bold text-status-success tabular-nums">
                    {formatCurrency(sessionOrdersData?.bill_summary?.total_paid || 0)}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-canvas border border-border">
                  <span className="text-[11px] text-subtext block">Balance Due</span>
                  <span className="font-bold text-terracotta tabular-nums">
                    {formatCurrency(sessionOrdersData?.bill_summary?.balance_due || 0)}
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-subtext pt-1">
                Pay via Cash, UPI, or Card with your waiter or at the cashier desk when ready to settle.
              </p>
            </div>

            <div className="space-y-3">
              {(sessionOrdersData?.orders || []).length === 0 ? (
                <div className="bg-surface border border-border rounded-xl p-8 text-center text-xs text-subtext">
                  No orders placed in this dining session yet.
                </div>
              ) : (
                sessionOrdersData.orders.map((ord: any) => {
                  const badge = getOrderStatusBadge(ord.fulfillment_status);
                  return (
                    <div key={ord.id} className="bg-surface border border-border rounded-xl p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-heading">{ord.order_number}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badge.bg} ${badge.text} ${badge.border}`}>
                          {badge.label}
                        </span>
                      </div>
                      <div className="text-xs text-subtext space-y-0.5">
                        {ord.items?.map((it: any) => (
                          <div key={it.id} className="flex justify-between">
                            <span>{it.quantity}x {it.item_name}</span>
                            <span className="tabular-nums">{formatCurrency(it.subtotal)}</span>
                          </div>
                        ))}
                      </div>
                      <div className="pt-2 border-t border-border flex items-center justify-between text-xs">
                        <span className="text-subtext">{formatDateTime(ord.created_at)}</span>
                        <Link
                          to={`/r/${restaurant.slug}/order/${ord.order_number}`}
                          className="font-semibold text-terracotta hover:underline"
                        >
                          Track Order
                        </Link>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Footer attribution */}
        <div className="py-8 text-center text-[11px] text-subtext">
          Powered by <strong className="text-heading">TableFlow</strong> — By Softrenix Technologies
        </div>
      </div>

      {/* Sticky Bottom Cart Bar (above bottom nav) */}
      {cartCount > 0 && activeTab === 'menu' && (
        <div className="fixed bottom-16 left-0 right-0 z-30 px-4 pb-2">
          <div className="max-w-md mx-auto">
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="w-full h-12 px-4 rounded-xl bg-terracotta hover:bg-terracotta-hover text-white shadow-elevated flex items-center justify-between text-sm font-semibold transition-colors"
            >
              <div className="flex items-center gap-2">
                <ShoppingBag size={17} />
                <span className="tabular-nums">{cartCount} item{cartCount > 1 ? 's' : ''} in cart</span>
              </div>
              <span className="tabular-nums font-bold">View Cart • {formatCurrency(cartTotal)}</span>
            </button>
          </div>
        </div>
      )}

      {/* One-handed Mobile Bottom Navigation: Menu / Orders / Call Staff */}
      <nav
        aria-label="Customer navigation"
        className="fixed bottom-0 left-0 right-0 z-40 bg-surface border-t border-border h-16 px-4"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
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
            <span>Orders & Bill</span>
          </button>

          <button
            type="button"
            onClick={() => setIsWaiterModalOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 text-xs font-semibold text-terracotta"
          >
            <Bell size={18} />
            <span>Assistance</span>
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {selectedItem && (
          <DishDetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />
        )}
      </AnimatePresence>

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        restaurant={restaurant}
        table={table}
        session={session}
      />

      {isWaiterModalOpen && (
        <WaiterCallModal
          isOpen={isWaiterModalOpen}
          onClose={() => setIsWaiterModalOpen(false)}
          tableId={table.id}
          tableNumber={table.table_number}
          sessionCode={session.session_code}
          assistanceEnabled={restaurant.assistance_enabled ?? true}
          disabledTypes={restaurant.assistance_config?.disabled_types || []}
        />
      )}
    </div>
  );
};

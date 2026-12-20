import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Search, ShoppingBag, Bell, Utensils, AlertCircle } from 'lucide-react';
import api from '../../services/api';
import { Restaurant, Table, MenuCategory, MenuItem } from '../../types';
import { DietaryIcon } from '../../components/common/Badge';
import { formatCurrency } from '../../utils/format';
import { useCartStore } from '../../stores/cartStore';
import { DishDetailModal } from './DishDetailModal';
import { CartDrawer } from './CartDrawer';
import { WaiterCallModal } from './WaiterCallModal';
import { updateBrowserBranding } from '../../utils/branding';

export const CustomerQrPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [table, setTable] = useState<Table | null>(null);
  const [session, setSession] = useState<{ id: number; session_code: string } | null>(null);
  const [categories, setCategories] = useState<MenuCategory[]>([]);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<number | 'all'>('all');
  const [dietFilter, setDietFilter] = useState<'all' | 'veg' | 'non_veg'>('all');

  // Modals
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWaiterModalOpen, setIsWaiterModalOpen] = useState(false);

  const { items: cartItems, getTotalCount, getTotalAmount } = useCartStore();

  useEffect(() => {
    async function loadQrData() {
      if (!token) return;
      try {
        setLoading(true);
        setError(null);
        const res = await api.get(`/public/q/${token}`);
        if (res.data.success) {
          setRestaurant(res.data.restaurant);
          setTable(res.data.table);
          setSession(res.data.session);
          setCategories(res.data.categories || []);
          if (res.data.categories?.length > 0) {
            setActiveCategory(res.data.categories[0].id);
          }

          // Update dynamic browser title and favicon for customer
          updateBrowserBranding({
            restaurantName: res.data.restaurant.name,
            pageTitle: res.data.table ? `Table ${res.data.table.table_number} Menu` : 'Digital Menu',
            logoUrl: res.data.restaurant.logo_url,
          });
        }
      } catch (err: any) {
        setError(err.response?.data?.message || 'Unable to load menu. Please ask staff for assistance.');
      } finally {
        setLoading(false);
      }
    }
    loadQrData();
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-full border-3 border-terracotta border-t-transparent animate-spin mb-4" />
        <p className="text-sm font-medium text-heading">Connecting to table menu...</p>
      </div>
    );
  }

  if (error || !restaurant) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col items-center justify-center p-6 text-center">
        <div className="w-14 h-14 rounded-full bg-rose-50 text-status-error flex items-center justify-center mb-3">
          <AlertCircle size={28} />
        </div>
        <h2 className="text-lg font-bold text-heading mb-1">Menu Unavailable</h2>
        <p className="text-xs text-subtext max-w-xs mb-6">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-forest text-white rounded-lg text-xs font-semibold"
        >
          Try Again
        </button>
      </div>
    );
  }

  // Filter items
  const filteredCategories = categories.map((cat) => {
    const items = cat.items.filter((item) => {
      const matchSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchDiet =
        dietFilter === 'all'
          ? true
          : dietFilter === 'veg'
          ? item.food_type === 'veg'
          : item.food_type === 'non_veg';
      return matchSearch && matchDiet;
    });
    return { ...cat, items };
  }).filter((cat) => cat.items.length > 0);

  const cartCount = getTotalCount();
  const cartTotal = getTotalAmount(restaurant.tax_percentage || 5, restaurant.service_charge_percentage || 0);

  return (
    <div className="min-h-screen bg-canvas pb-28">
      {/* Restaurant Header Banner */}
      <div className="bg-forest-dark text-white pt-6 pb-5 px-4 sticky top-0 z-30 shadow-md">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            {restaurant.logo_url ? (
              <img
                src={restaurant.logo_url}
                alt={restaurant.name}
                className="w-12 h-12 rounded-xl object-cover border border-white/20 shadow-xs"
              />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-forest flex items-center justify-center font-bold text-lg text-white border border-white/20">
                {restaurant.name.charAt(0)}
              </div>
            )}
            <div>
              <h1 className="font-bold text-base text-white tracking-tight leading-tight">
                {restaurant.name}
              </h1>
              {table && (
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[11px] font-semibold bg-terracotta/90 text-white px-2 py-0.5 rounded-md">
                    Table {table.table_number}
                  </span>
                  <span className="text-[11px] text-gray-300">
                    {table.area?.name || 'Dining Area'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Waiter Assistance Trigger */}
          <button
            onClick={() => setIsWaiterModalOpen(true)}
            className="flex flex-col items-center gap-1 px-2.5 py-1.5 rounded-lg bg-forest/80 hover:bg-forest text-white text-[11px] font-medium border border-white/10 transition-colors"
          >
            <Bell size={16} className="text-amber-400" />
            <span>Call Staff</span>
          </button>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 pt-4">
        {/* Search Bar */}
        <div className="relative mb-3">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtext" />
          <input
            type="text"
            placeholder="Search appetizers, biryanis, drinks..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-border rounded-xl text-xs font-medium text-heading focus:outline-none focus:ring-2 focus:ring-forest shadow-xs"
          />
        </div>

        {/* Dietary Filter Pills */}
        <div className="flex items-center gap-2 mb-4 overflow-x-auto pb-1 no-scrollbar">
          <button
            onClick={() => setDietFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
              dietFilter === 'all'
                ? 'bg-forest text-white border-forest font-semibold'
                : 'bg-white text-subtext border-border hover:bg-gray-50'
            }`}
          >
            All Items
          </button>
          <button
            onClick={() => setDietFilter('veg')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
              dietFilter === 'veg'
                ? 'bg-emerald-700 text-white border-emerald-700 font-semibold'
                : 'bg-white text-emerald-800 border-border hover:bg-emerald-50/50'
            }`}
          >
            <DietaryIcon type="veg" size={12} />
            <span>Pure Veg</span>
          </button>
          <button
            onClick={() => setDietFilter('non_veg')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
              dietFilter === 'non_veg'
                ? 'bg-rose-800 text-white border-rose-800 font-semibold'
                : 'bg-white text-rose-800 border-border hover:bg-rose-50/50'
            }`}
          >
            <DietaryIcon type="non_veg" size={12} />
            <span>Non-Veg</span>
          </button>
        </div>

        {/* Category sticky nav */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-4 no-scrollbar border-b border-border">
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                setActiveCategory(c.id);
                const el = document.getElementById(`category-${c.id}`);
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className={`shrink-0 text-xs font-medium px-3 py-1 rounded-full transition-colors ${
                activeCategory === c.id
                  ? 'bg-terracotta text-white font-semibold shadow-xs'
                  : 'bg-white text-heading border border-border hover:bg-gray-50'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* Menu Listings */}
        {filteredCategories.length === 0 ? (
          <div className="py-12 text-center">
            <Utensils size={32} className="mx-auto text-subtext/40 mb-2" />
            <p className="text-sm font-semibold text-heading">No dishes found</p>
            <p className="text-xs text-subtext mt-0.5">Try clearing your filters or search keywords.</p>
          </div>
        ) : (
          filteredCategories.map((cat) => (
            <div key={cat.id} id={`category-${cat.id}`} className="mb-6">
              <div className="flex items-baseline justify-between mb-2">
                <h2 className="text-sm font-bold text-heading">{cat.name}</h2>
                <span className="text-[11px] text-subtext">{cat.items.length} items</span>
              </div>
              {cat.description && (
                <p className="text-[11px] text-subtext mb-3">{cat.description}</p>
              )}

              <div className="space-y-3">
                {cat.items.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => setSelectedItem(item)}
                    className="bg-white rounded-xl border border-border p-3.5 flex gap-3 shadow-card hover:border-gray-300 transition-all cursor-pointer"
                  >
                    {/* Item Details */}
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-1.5 mb-1">
                          <DietaryIcon type={item.food_type} size={14} />
                          {item.is_featured && (
                            <span className="text-[9px] font-bold text-terracotta bg-terracotta-light px-1.5 py-0.5 rounded">
                              Bestseller
                            </span>
                          )}
                        </div>
                        <h3 className="text-xs font-bold text-heading leading-snug">
                          {item.name}
                        </h3>
                        {item.description && (
                          <p className="text-[11px] text-subtext line-clamp-2 mt-1 leading-normal">
                            {item.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-2.5 flex items-center justify-between">
                        <span className="text-xs font-bold text-heading">
                          {formatCurrency(item.base_price)}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedItem(item);
                          }}
                          className="px-3.5 py-1 bg-white border border-terracotta text-terracotta font-bold text-xs rounded-lg hover:bg-terracotta hover:text-white transition-colors shadow-xs"
                        >
                          ADD +
                        </button>
                      </div>
                    </div>

                    {/* Thumbnail Image */}
                    {item.image_url && (
                      <div className="w-24 h-24 rounded-lg overflow-hidden shrink-0 bg-canvas">
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Floating Cart Bar */}
      {cartCount > 0 && (
        <div className="fixed bottom-4 left-0 right-0 z-40 px-4">
          <div className="max-w-md mx-auto bg-forest text-white rounded-2xl p-3.5 shadow-elevated flex items-center justify-between border border-forest-light">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-terracotta flex items-center justify-center font-bold text-white shadow-sm">
                <ShoppingBag size={18} />
              </div>
              <div>
                <span className="text-xs font-bold block text-white">
                  {cartCount} {cartCount === 1 ? 'Item' : 'Items'} Added
                </span>
                <span className="text-xs text-gray-200">
                  Total: {formatCurrency(cartTotal)}
                </span>
              </div>
            </div>

            <button
              onClick={() => setIsCartOpen(true)}
              className="px-4 py-2 bg-terracotta hover:bg-terracotta-hover text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-1.5"
            >
              <span>View Cart</span>
              <span className="text-[10px] bg-black/20 px-1.5 py-0.5 rounded">→</span>
            </button>
          </div>
        </div>
      )}

      {/* Dish Detail Customization Modal */}
      {selectedItem && (
        <DishDetailModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
        />
      )}

      {/* Cart Drawer */}
      {restaurant && table && session && (
        <CartDrawer
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          restaurant={restaurant}
          table={table}
          session={session}
        />
      )}

      {/* Waiter Call Modal */}
      {table && session && (
        <WaiterCallModal
          isOpen={isWaiterModalOpen}
          onClose={() => setIsWaiterModalOpen(false)}
          tableId={table.id}
          tableNumber={table.table_number}
          sessionCode={session.session_code}
        />
      )}
    </div>
  );
};

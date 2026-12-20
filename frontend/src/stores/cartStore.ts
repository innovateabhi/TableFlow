import { create } from 'zustand';
import { MenuItem, MenuVariant, MenuAddon } from '../types';

export interface CartItem {
  cartItemId: string;
  menuItem: MenuItem;
  variant?: MenuVariant;
  addons: MenuAddon[];
  quantity: number;
  notes?: string;
  calculatedPrice: number;
}

interface CartState {
  sessionKey: string | null;
  items: CartItem[];
  setSessionContext: (restaurantId: number, tableId: number, sessionCode: string) => void;
  addItem: (item: MenuItem, variant?: MenuVariant, addons?: MenuAddon[], quantity?: number, notes?: string) => void;
  removeItem: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, delta: number) => void;
  clearCart: () => void;
  getSubtotal: () => number;
  getTaxAmount: (taxPercentage: number) => number;
  getServiceCharge: (servicePercentage: number) => number;
  getTotalAmount: (taxPercentage: number, servicePercentage: number) => number;
  getTotalCount: () => number;
}

function persistCart(key: string | null, items: CartItem[]) {
  if (!key) return;
  try {
    localStorage.setItem(`tableflow_cart_${key}`, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export const useCartStore = create<CartState>((set, get) => ({
  sessionKey: null,
  items: [],

  setSessionContext: (restaurantId, tableId, sessionCode) => {
    const key = `${restaurantId}_${tableId}_${sessionCode}`;
    if (get().sessionKey === key) return;

    let restored: CartItem[] = [];
    try {
      const raw = localStorage.getItem(`tableflow_cart_${key}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) restored = parsed;
      }
    } catch {
      restored = [];
    }
    set({ sessionKey: key, items: restored });
  },

  addItem: (menuItem, variant, addons = [], quantity = 1, notes) => {
    const basePrice = Number(menuItem.base_price);
    const variantModifier = variant ? Number(variant.price_modifier) : 0;
    const addonsTotal = addons.reduce((sum, a) => sum + Number(a.price), 0);
    const unitPrice = basePrice + variantModifier + addonsTotal;

    const variantKey = variant ? `v-${variant.id}` : 'v-none';
    const addonsKey = addons.map((a) => a.id).sort().join('-');
    const cartItemId = `${menuItem.id}_${variantKey}_${addonsKey}_${notes || ''}`;

    const existingIndex = get().items.findIndex((i) => i.cartItemId === cartItemId);
    let nextItems: CartItem[];

    if (existingIndex > -1) {
      nextItems = [...get().items];
      nextItems[existingIndex] = {
        ...nextItems[existingIndex],
        quantity: nextItems[existingIndex].quantity + quantity,
      };
    } else {
      nextItems = [
        ...get().items,
        {
          cartItemId,
          menuItem,
          variant,
          addons,
          quantity,
          notes,
          calculatedPrice: unitPrice,
        },
      ];
    }

    persistCart(get().sessionKey, nextItems);
    set({ items: nextItems });
  },

  removeItem: (cartItemId) => {
    const nextItems = get().items.filter((i) => i.cartItemId !== cartItemId);
    persistCart(get().sessionKey, nextItems);
    set({ items: nextItems });
  },

  updateQuantity: (cartItemId, delta) => {
    const nextItems = get()
      .items.map((i) => {
        if (i.cartItemId === cartItemId) {
          const newQty = i.quantity + delta;
          return newQty > 0 ? { ...i, quantity: newQty } : null;
        }
        return i;
      })
      .filter(Boolean) as CartItem[];

    persistCart(get().sessionKey, nextItems);
    set({ items: nextItems });
  },

  clearCart: () => {
    persistCart(get().sessionKey, []);
    set({ items: [] });
  },

  getSubtotal: () => {
    return get().items.reduce((sum, i) => sum + i.calculatedPrice * i.quantity, 0);
  },

  getTaxAmount: (taxPercentage) => {
    const subtotal = get().getSubtotal();
    return Math.round(subtotal * (taxPercentage / 100) * 100) / 100;
  },

  getServiceCharge: (servicePercentage) => {
    const subtotal = get().getSubtotal();
    return Math.round(subtotal * (servicePercentage / 100) * 100) / 100;
  },

  getTotalAmount: (taxPercentage, servicePercentage) => {
    const subtotal = get().getSubtotal();
    const tax = get().getTaxAmount(taxPercentage);
    const service = get().getServiceCharge(servicePercentage);
    return Math.round((subtotal + tax + service) * 100) / 100;
  },

  getTotalCount: () => {
    return get().items.reduce((count, i) => count + i.quantity, 0);
  },
}));

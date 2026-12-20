import { create } from 'zustand';
import { MenuItem, MenuVariant, MenuAddon } from '../types';

export interface CartItem {
  cartItemId: string; // unique string identifying item + chosen variant + addons
  menuItem: MenuItem;
  variant?: MenuVariant;
  addons: MenuAddon[];
  quantity: number;
  notes?: string;
  calculatedPrice: number;
}

interface CartState {
  items: CartItem[];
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

export const useCartStore = create<CartState>((set, get) => ({
  items: [],

  addItem: (menuItem, variant, addons = [], quantity = 1, notes) => {
    const basePrice = Number(menuItem.base_price);
    const variantModifier = variant ? Number(variant.price_modifier) : 0;
    const addonsTotal = addons.reduce((sum, a) => sum + Number(a.price), 0);
    const unitPrice = basePrice + variantModifier + addonsTotal;

    const variantKey = variant ? `v-${variant.id}` : 'v-none';
    const addonsKey = addons.map((a) => a.id).sort().join('-');
    const cartItemId = `${menuItem.id}_${variantKey}_${addonsKey}_${notes || ''}`;

    const existingIndex = get().items.findIndex((i) => i.cartItemId === cartItemId);

    if (existingIndex > -1) {
      const updated = [...get().items];
      updated[existingIndex].quantity += quantity;
      set({ items: updated });
    } else {
      set({
        items: [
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
        ],
      });
    }
  },

  removeItem: (cartItemId) => {
    set({ items: get().items.filter((i) => i.cartItemId !== cartItemId) });
  },

  updateQuantity: (cartItemId, delta) => {
    const updated = get()
      .items.map((i) => {
        if (i.cartItemId === cartItemId) {
          const newQty = i.quantity + delta;
          return newQty > 0 ? { ...i, quantity: newQty } : null;
        }
        return i;
      })
      .filter(Boolean) as CartItem[];

    set({ items: updated });
  },

  clearCart: () => set({ items: [] }),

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

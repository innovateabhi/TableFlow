import { create } from 'zustand';
import { User, Restaurant } from '../types';
import api from '../services/api';

interface RestaurantItem {
  id: number;
  name: string;
  slug: string;
  role: string;
  status: string;
}

interface AuthState {
  user: User | null;
  role: string | null;
  token: string | null;
  activeRestaurant: Restaurant | null;
  restaurants: RestaurantItem[];
  isLoading: boolean;
  setAuth: (data: { token: string; user: User; role: string; active_restaurant?: Restaurant; restaurants?: RestaurantItem[] }) => void;
  setUser: (user: User) => void;
  setActiveRestaurant: (restaurant: Restaurant) => void;
  clearSession: () => void;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  role: null,
  token: localStorage.getItem('tableflow_token'),
  activeRestaurant: null,
  restaurants: [],
  isLoading: true,

  setAuth: (data) => {
    if (data.token) {
      localStorage.setItem('tableflow_token', data.token);
    }
    if (data.active_restaurant) {
      localStorage.setItem('tableflow_active_restaurant_id', String(data.active_restaurant.id));
    }
    set({
      token: data.token || get().token || 'session',
      user: data.user,
      role: data.role,
      activeRestaurant: data.active_restaurant || null,
      restaurants: data.restaurants || [],
      isLoading: false,
    });
  },

  setUser: (user) => set({ user }),

  setActiveRestaurant: (restaurant) => {
    localStorage.setItem('tableflow_active_restaurant_id', String(restaurant.id));
    set({ activeRestaurant: restaurant });
  },

  clearSession: () => {
    localStorage.removeItem('tableflow_token');
    localStorage.removeItem('tableflow_active_restaurant_id');
    set({
      token: null,
      user: null,
      role: null,
      activeRestaurant: null,
      restaurants: [],
      isLoading: false,
    });
  },

  logout: async () => {
    const token = localStorage.getItem('tableflow_token');
    localStorage.removeItem('tableflow_token');
    localStorage.removeItem('tableflow_active_restaurant_id');
    set({
      token: null,
      user: null,
      role: null,
      activeRestaurant: null,
      restaurants: [],
      isLoading: false,
    });
    if (token && token !== 'session') {
      try {
        await api.post('/auth/logout', {}, { headers: { Authorization: `Bearer ${token}` } });
      } catch {
        // ignore already-expired token on logout
      }
    }
  },

  checkAuth: async () => {
    const token = localStorage.getItem('tableflow_token');
    if (!token) {
      set({ isLoading: false });
      return;
    }

    try {
      const res = await api.get('/auth/me');
      set({
        user: res.data.user,
        role: res.data.role,
        activeRestaurant: res.data.active_restaurant,
        restaurants: res.data.restaurants || [],
        isLoading: false,
      });
    } catch {
      localStorage.removeItem('tableflow_token');
      set({ token: null, user: null, role: null, activeRestaurant: null, isLoading: false });
    }
  },
}));

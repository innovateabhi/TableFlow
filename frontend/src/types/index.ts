export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  is_platform_admin: boolean;
}

export interface Restaurant {
  id: number;
  name: string;
  slug: string;
  email: string;
  phone: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  logo_url?: string;
  cover_url?: string;
  brand_color: string;
  currency: string;
  timezone: string;
  opening_hours?: Record<string, { open: string; close: string; is_closed: boolean }>;
  tax_percentage: number;
  service_charge_percentage: number;
  is_order_acceptance_active: boolean;
  assistance_enabled?: boolean;
  assistance_config?: {
    disabled_types?: string[];
    cooldown_seconds?: number;
    escalation_minutes?: number;
  };
  status: 'trial' | 'active' | 'suspended' | 'expired';
  trial_ends_at?: string;
}

export interface Area {
  id: number;
  restaurant_id: number;
  name: string;
  sort_order: number;
}

export interface Table {
  id: number;
  restaurant_id: number;
  area_id?: number;
  table_number: string;
  seating_capacity: number;
  shape?: 'round' | 'square' | 'rectangle' | 'booth';
  status: 'available' | 'occupied' | 'awaiting_service' | 'awaiting_payment' | 'cleaning';
  is_active: boolean;
  area?: Area;
  active_qr_token?: {
    id: number;
    secure_token: string;
    is_active: boolean;
  };
  current_session?: {
    id: number;
    session_code: string;
    status: string;
    total_amount?: number;
    total_orders_count?: number;
    orders?: {
      id: number;
      order_number: string;
      total_amount: number;
      fulfillment_status: string;
      payment_status: string;
      created_at: string;
    }[];
  };
}

export interface MenuVariant {
  id: number;
  menu_item_id: number;
  name: string;
  price_modifier: number;
  sort_order: number;
}

export interface MenuAddon {
  id: number;
  addon_group_id: number;
  name: string;
  price: number;
  is_available: boolean;
}

export interface MenuAddonGroup {
  id: number;
  name: string;
  min_selections: number;
  max_selections: number;
  is_required: boolean;
  addons: MenuAddon[];
}

export interface MenuItem {
  id: number;
  restaurant_id: number;
  category_id: number;
  name: string;
  description?: string;
  base_price: number;
  image_url?: string;
  food_type: 'veg' | 'non_veg' | 'egg';
  is_available: boolean;
  prep_time_minutes: number;
  spice_level: number;
  allergen_info?: string;
  is_featured: boolean;
  sort_order: number;
  variants?: MenuVariant[];
  addon_groups?: MenuAddonGroup[];
}

export interface MenuCategory {
  id: number;
  restaurant_id: number;
  name: string;
  description?: string;
  image_url?: string;
  sort_order: number;
  is_active: boolean;
  items: MenuItem[];
}

export interface OrderItem {
  id: number;
  order_id: number;
  menu_item_id: number;
  item_name: string;
  base_price: number;
  quantity: number;
  variant_name?: string;
  variant_price: number;
  addons_total: number;
  subtotal: number;
  notes?: string;
  addons?: {
    id: number;
    addon_name: string;
    price: number;
  }[];
}

export type OrderStatus = 'placed' | 'accepted' | 'preparing' | 'ready' | 'served' | 'cancelled';

export interface Order {
  id: number;
  restaurant_id: number;
  table_id: number;
  table_session_id: number;
  order_number: string;
  order_source: 'customer_qr' | 'waiter_manual';
  customer_name?: string;
  customer_phone?: string;
  subtotal: number;
  tax_amount: number;
  service_charge: number;
  total_amount: number;
  payment_status: 'unpaid' | 'partially_paid' | 'paid';
  fulfillment_status: OrderStatus;
  notes?: string;
  idempotency_key: string;
  created_at: string;
  updated_at: string;
  table?: Table;
  items?: OrderItem[];
  status_history?: {
    id: number;
    previous_status?: string;
    new_status: string;
    notes?: string;
    created_at: string;
  }[];
}

export interface KitchenTicket {
  id: number;
  ticket_number: string;
  status: 'new' | 'preparing' | 'ready' | 'completed';
  started_at?: string;
  ready_at?: string;
  created_at: string;
  elapsed_minutes: number;
  order: {
    id: number;
    order_number: string;
    notes?: string;
    table_number: string;
    area_name: string;
    items: {
      id: number;
      name: string;
      quantity: number;
      variant?: string;
      notes?: string;
      addons: string[];
    }[];
  };
}

export interface WaiterRequest {
  id: number;
  restaurant_id: number;
  outlet_id?: number | null;
  table_id: number;
  table_session_id: number;
  request_type: 'call_waiter' | 'request_water' | 'request_bill' | 'urgent_assistance' | 'general_assistance';
  priority?: 'normal' | 'high' | 'critical';
  status: 'pending' | 'acknowledged' | 'completed' | 'resolved' | 'cancelled';
  notes?: string;
  acknowledged_by?: number | null;
  assigned_to?: number | null;
  acknowledged_at?: string | null;
  completed_at?: string | null;
  created_at: string;
  table?: Table;
  acknowledger?: { id: number; name: string };
  assignee?: { id: number; name: string };
}

export interface Plan {
  id: number;
  code: string;
  name: string;
  description?: string;
  annual_price: number;
  first_year_package_price: number;
  onboarding_fee: number;
  gst_rate: number;
  max_outlets: number;
  max_tables: number | null;
  max_staff: number | null;
  max_waiter_kitchen?: number | null;
  max_managers?: number | null;
  max_cashiers?: number | null;
  max_waiters?: number | null;
  max_kitchen?: number | null;
  features: string[];
  is_active: boolean;
  is_recommended: boolean;
  sort_order: number;
}

export interface Subscription {
  id: number;
  restaurant_id: number;
  plan_id: number;
  status: 'trial' | 'active' | 'past_due' | 'grace_period' | 'expired' | 'suspended' | 'cancelled';
  trial_starts_at?: string;
  trial_ends_at?: string;
  current_period_start?: string;
  current_period_end?: string;
  plan?: Plan;
}

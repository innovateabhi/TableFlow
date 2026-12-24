import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type DemoTableStatus = 'available' | 'occupied' | 'preparing' | 'ready_to_bill' | 'paid';
export type DemoOrderStatus = 'new' | 'preparing' | 'ready' | 'served';
export type DemoPaymentMethod = 'Cash' | 'UPI' | 'Card';

export interface DemoMenuItem {
  id: number;
  name: string;
  category: 'Starters' | 'Mains & Rice' | 'Breads & South Indian' | 'Beverages';
  price: number;
  foodType: 'veg' | 'non_veg';
  prepMinutes: number;
  image: string;
  description: string;
}

export interface DemoOrderLine {
  lineId: string;
  itemId: number;
  name: string;
  price: number;
  qty: number;
  variant?: string;
  addons?: string[];
  notes?: string;
  itemReady: boolean;
}

export interface DemoOrder {
  id: string;
  orderNumber: string;
  tableId: number;
  tableNumber: string;
  createdAt: number;
  status: DemoOrderStatus;
  items: DemoOrderLine[];
  discountPercent: number;
  paid: boolean;
  paymentMethod?: DemoPaymentMethod;
  paidAt?: number;
}

export interface DemoTable {
  id: number;
  number: string;
  area: string;
  capacity: number;
  status: DemoTableStatus;
}

export const DEMO_MENU_ITEMS: DemoMenuItem[] = [
  {
    id: 1,
    name: 'Paneer Tikka',
    category: 'Starters',
    price: 280,
    foodType: 'veg',
    prepMinutes: 12,
    image: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=400&q=80',
    description: 'Char-grilled cottage cheese cubes marinated in spiced yogurt with mint chutney.',
  },
  {
    id: 2,
    name: 'Dal Makhani',
    category: 'Mains & Rice',
    price: 240,
    foodType: 'veg',
    prepMinutes: 15,
    image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=400&q=80',
    description: 'Slow-simmered black lentils finished with butter and cream.',
  },
  {
    id: 3,
    name: 'Veg Dum Biryani',
    category: 'Mains & Rice',
    price: 340,
    foodType: 'veg',
    prepMinutes: 18,
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=400&q=80',
    description: 'Fragrant basmati rice layered with seasonal vegetables, saffron, and raita.',
  },
  {
    id: 4,
    name: 'Chicken Biryani',
    category: 'Mains & Rice',
    price: 390,
    foodType: 'non_veg',
    prepMinutes: 20,
    image: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=400&q=80',
    description: 'Hyderabadi-style dum chicken biryani served with mirchi ka salan.',
  },
  {
    id: 5,
    name: 'Butter Naan',
    category: 'Breads & South Indian',
    price: 60,
    foodType: 'veg',
    prepMinutes: 6,
    image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=400&q=80',
    description: 'Tandoor-baked leavened flatbread brushed with melted butter.',
  },
  {
    id: 6,
    name: 'Masala Dosa',
    category: 'Breads & South Indian',
    price: 160,
    foodType: 'veg',
    prepMinutes: 10,
    image: 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=400&q=80',
    description: 'Crisp fermented crepe stuffed with spiced potato mash, sambar, and chutneys.',
  },
  {
    id: 7,
    name: 'Margherita Pizza',
    category: 'Starters',
    price: 320,
    foodType: 'veg',
    prepMinutes: 14,
    image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=400&q=80',
    description: 'Hand-stretched crust with San Marzano tomato sauce, mozzarella, and fresh basil.',
  },
  {
    id: 8,
    name: 'Fresh Lime Soda',
    category: 'Beverages',
    price: 90,
    foodType: 'veg',
    prepMinutes: 4,
    image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=400&q=80',
    description: 'Chilled sparkling lime cooler with black salt and mint.',
  },
  {
    id: 9,
    name: 'Cold Coffee',
    category: 'Beverages',
    price: 140,
    foodType: 'veg',
    prepMinutes: 5,
    image: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=400&q=80',
    description: 'Creamy blended iced espresso topped with cocoa dust.',
  },
];

function createInitialTables(): DemoTable[] {
  return [
    { id: 1, number: 'T-01', area: 'Main Hall', capacity: 4, status: 'ready_to_bill' },
    { id: 2, number: 'T-02', area: 'Main Hall', capacity: 4, status: 'preparing' },
    { id: 3, number: 'T-03', area: 'Main Hall', capacity: 2, status: 'occupied' },
    { id: 4, number: 'T-04', area: 'Window', capacity: 6, status: 'available' },
    { id: 5, number: 'T-05', area: 'Window', capacity: 4, status: 'available' },
    { id: 6, number: 'T-06', area: 'Patio', capacity: 4, status: 'paid' },
  ];
}

function createInitialOrders(now: number): DemoOrder[] {
  return [
    {
      id: 'ord-4106',
      orderNumber: 'ORD-4106',
      tableId: 1,
      tableNumber: 'T-01',
      createdAt: now - 14 * 60 * 1000,
      status: 'served',
      discountPercent: 0,
      paid: false,
      items: [
        { lineId: 'l-1', itemId: 1, name: 'Paneer Tikka', price: 280, qty: 1, variant: 'Full (8 pcs)', addons: ['Mint Chutney'], itemReady: true },
        { lineId: 'l-2', itemId: 3, name: 'Veg Dum Biryani', price: 340, qty: 1, variant: 'Regular', addons: ['Burani Raita'], itemReady: true },
      ],
    },
    {
      id: 'ord-4107',
      orderNumber: 'ORD-4107',
      tableId: 2,
      tableNumber: 'T-02',
      createdAt: now - 6 * 60 * 1000,
      status: 'preparing',
      discountPercent: 0,
      paid: false,
      items: [
        { lineId: 'l-3', itemId: 2, name: 'Dal Makhani', price: 240, qty: 1, itemReady: false },
        { lineId: 'l-4', itemId: 5, name: 'Butter Naan', price: 60, qty: 3, notes: 'Extra crisp', itemReady: true },
      ],
    },
    {
      id: 'ord-4108',
      orderNumber: 'ORD-4108',
      tableId: 3,
      tableNumber: 'T-03',
      createdAt: now - 2 * 60 * 1000,
      status: 'new',
      discountPercent: 0,
      paid: false,
      items: [
        { lineId: 'l-5', itemId: 6, name: 'Masala Dosa', price: 160, qty: 2, itemReady: false },
        { lineId: 'l-6', itemId: 9, name: 'Cold Coffee', price: 140, qty: 1, itemReady: false },
      ],
    },
    {
      id: 'ord-4105',
      orderNumber: 'ORD-4105',
      tableId: 6,
      tableNumber: 'T-06',
      createdAt: now - 45 * 60 * 1000,
      status: 'served',
      discountPercent: 0,
      paid: true,
      paymentMethod: 'UPI',
      paidAt: now - 25 * 60 * 1000,
      items: [
        { lineId: 'l-7', itemId: 4, name: 'Chicken Biryani', price: 390, qty: 2, itemReady: true },
        { lineId: 'l-8', itemId: 8, name: 'Fresh Lime Soda', price: 90, qty: 2, itemReady: true },
      ],
    },
  ];
}

interface DemoState {
  tables: DemoTable[];
  orders: DemoOrder[];
  nextOrderSeq: number;
  workflowCompleted: boolean;
  lastPlacedOrderNumber: string | null;
  assistanceRequests: {
    id: string;
    tableId: number;
    tableNumber: string;
    requestType: 'call_waiter' | 'request_water' | 'request_bill' | 'urgent_assistance';
    priority: 'normal' | 'critical';
    status: 'pending' | 'acknowledged' | 'completed' | 'cancelled';
    notes?: string;
    createdAt: number;
  }[];

  submitAssistanceRequest: (
    tableId: number,
    type: 'call_waiter' | 'request_water' | 'request_bill' | 'urgent_assistance',
    notes?: string
  ) => void;
  cancelAssistanceRequest: (id: string) => void;
  placeCustomerOrder: (
    tableId: number,
    cartItems: { item: DemoMenuItem; qty: number; notes?: string }[]
  ) => DemoOrder;
  simulateIncomingOrder: () => DemoOrder;
  acceptOrder: (orderId: string) => void;
  toggleItemReady: (orderId: string, lineId: string) => void;
  markOrderReady: (orderId: string) => void;
  markOrderServed: (orderId: string) => void;
  addPosItem: (tableId: number, item: DemoMenuItem) => void;
  updatePosQty: (tableId: number, lineId: string, delta: number) => void;
  removePosItem: (tableId: number, lineId: string) => void;
  applyTableDiscount: (tableId: number, discountPercent: number) => void;
  settleTableBill: (tableId: number, method: DemoPaymentMethod) => void;
  closeTableSession: (tableId: number) => void;
  resetDemo: () => void;
}

export const useDemoStore = create<DemoState>()(
  persist(
    (set, get) => ({
      tables: createInitialTables(),
      orders: createInitialOrders(Date.now()),
      nextOrderSeq: 4109,
      workflowCompleted: false,
      lastPlacedOrderNumber: null,
      assistanceRequests: [],

      submitAssistanceRequest: (tableId, type, notes) => {
        const state = get();
        const table = state.tables.find((t) => t.id === tableId) || state.tables[0];
        const req = {
          id: `demo-assist-${Date.now()}`,
          tableId: table.id,
          tableNumber: table.number,
          requestType: type,
          priority: (type === 'urgent_assistance' ? 'critical' : 'normal') as 'normal' | 'critical',
          status: 'pending' as const,
          notes,
          createdAt: Date.now(),
        };
        set((s) => ({
          assistanceRequests: [req, ...s.assistanceRequests].slice(0, 20),
          tables:
            type === 'request_bill'
              ? s.tables.map((t) => (t.id === table.id ? { ...t, status: 'ready_to_bill' as const } : t))
              : s.tables,
        }));
      },

      cancelAssistanceRequest: (id) => {
        set((s) => ({
          assistanceRequests: s.assistanceRequests.map((r) =>
            r.id === id && r.status === 'pending' && r.priority !== 'critical'
              ? { ...r, status: 'cancelled' as const }
              : r
          ),
        }));
      },

      placeCustomerOrder: (tableId, cartItems) => {
        const state = get();
        const table = state.tables.find((t) => t.id === tableId) || state.tables[0];
        const seq = state.nextOrderSeq;
        const order: DemoOrder = {
          id: `ord-${seq}`,
          orderNumber: `ORD-${seq}`,
          tableId: table.id,
          tableNumber: table.number,
          createdAt: Date.now(),
          status: 'new',
          discountPercent: 0,
          paid: false,
          items: cartItems.map((ci, idx) => ({
            lineId: `line-${seq}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
            itemId: ci.item.id,
            name: ci.item.name,
            price: ci.item.price,
            qty: ci.qty,
            notes: ci.notes,
            itemReady: false,
          })),
        };

        set({
          orders: [order, ...state.orders],
          nextOrderSeq: seq + 1,
          lastPlacedOrderNumber: order.orderNumber,
          tables: state.tables.map((t) =>
            t.id === table.id ? { ...t, status: 'occupied' } : t
          ),
        });
        return order;
      },

      simulateIncomingOrder: () => {
        const state = get();
        const candidateTables = state.tables.filter((t) => t.status === 'available' || t.status === 'paid');
        const targetTable = candidateTables[0] || state.tables[3];
        const samplePick = [
          { item: DEMO_MENU_ITEMS[0], qty: 1, notes: 'Less spicy' },
          { item: DEMO_MENU_ITEMS[4], qty: 2 },
          { item: DEMO_MENU_ITEMS[7], qty: 2 },
        ];
        return state.placeCustomerOrder(targetTable.id, samplePick);
      },

      acceptOrder: (orderId) => {
        set((state) => {
          const target = state.orders.find((o) => o.id === orderId);
          return {
            orders: state.orders.map((o) =>
              o.id === orderId ? { ...o, status: 'preparing' } : o
            ),
            tables: target
              ? state.tables.map((t) =>
                  t.id === target.tableId ? { ...t, status: 'preparing' } : t
                )
              : state.tables,
          };
        });
      },

      toggleItemReady: (orderId, lineId) => {
        set((state) => {
          let movedTableId: number | null = null;
          const nextOrders = state.orders.map((o) => {
            if (o.id !== orderId) return o;
            const nextItems = o.items.map((it) =>
              it.lineId === lineId ? { ...it, itemReady: !it.itemReady } : it
            );
            const allReady = nextItems.every((it) => it.itemReady);
            if (allReady) movedTableId = o.tableId;
            return {
              ...o,
              items: nextItems,
              status: allReady ? ('ready' as const) : o.status,
            };
          });
          return {
            orders: nextOrders,
            tables: movedTableId
              ? state.tables.map((t) =>
                  t.id === movedTableId ? { ...t, status: 'ready_to_bill' } : t
                )
              : state.tables,
          };
        });
      },

      markOrderReady: (orderId) => {
        set((state) => {
          const target = state.orders.find((o) => o.id === orderId);
          return {
            orders: state.orders.map((o) =>
              o.id === orderId
                ? { ...o, status: 'ready', items: o.items.map((it) => ({ ...it, itemReady: true })) }
                : o
            ),
            tables: target
              ? state.tables.map((t) =>
                  t.id === target.tableId ? { ...t, status: 'ready_to_bill' } : t
                )
              : state.tables,
          };
        });
      },

      markOrderServed: (orderId) => {
        set((state) => {
          const target = state.orders.find((o) => o.id === orderId);
          return {
            orders: state.orders.map((o) =>
              o.id === orderId ? { ...o, status: 'served' } : o
            ),
            tables: target
              ? state.tables.map((t) =>
                  t.id === target.tableId ? { ...t, status: 'ready_to_bill' } : t
                )
              : state.tables,
          };
        });
      },

      addPosItem: (tableId, menuItem) => {
        const state = get();
        const openOrder = state.orders.find((o) => o.tableId === tableId && !o.paid);
        if (!openOrder) {
          state.placeCustomerOrder(tableId, [{ item: menuItem, qty: 1 }]);
          return;
        }

        const existingLine = openOrder.items.find((it) => it.itemId === menuItem.id);
        set({
          orders: state.orders.map((o) => {
            if (o.id !== openOrder.id) return o;
            const nextItems = existingLine
              ? o.items.map((it) =>
                  it.lineId === existingLine.lineId ? { ...it, qty: it.qty + 1 } : it
                )
              : [
                  ...o.items,
                  {
                    lineId: `pos-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                    itemId: menuItem.id,
                    name: menuItem.name,
                    price: menuItem.price,
                    qty: 1,
                    itemReady: true,
                  },
                ];
            return { ...o, items: nextItems };
          }),
        });
      },

      updatePosQty: (tableId, lineId, delta) => {
        set((state) => ({
          orders: state.orders.map((o) => {
            if (o.tableId !== tableId || o.paid) return o;
            const nextItems = o.items
              .map((it) => (it.lineId === lineId ? { ...it, qty: it.qty + delta } : it))
              .filter((it) => it.qty > 0);
            return { ...o, items: nextItems };
          }),
        }));
      },

      removePosItem: (tableId, lineId) => {
        set((state) => ({
          orders: state.orders.map((o) => {
            if (o.tableId !== tableId || o.paid) return o;
            return { ...o, items: o.items.filter((it) => it.lineId !== lineId) };
          }),
        }));
      },

      applyTableDiscount: (tableId, discountPercent) => {
        set((state) => ({
          orders: state.orders.map((o) =>
            o.tableId === tableId && !o.paid ? { ...o, discountPercent } : o
          ),
        }));
      },

      settleTableBill: (tableId, method) => {
        const now = Date.now();
        set((state) => ({
          workflowCompleted: true,
          orders: state.orders.map((o) =>
            o.tableId === tableId && !o.paid
              ? { ...o, paid: true, status: 'served', paymentMethod: method, paidAt: now }
              : o
          ),
          tables: state.tables.map((t) => (t.id === tableId ? { ...t, status: 'paid' } : t)),
        }));
      },

      closeTableSession: (tableId) => {
        set((state) => ({
          tables: state.tables.map((t) => (t.id === tableId ? { ...t, status: 'available' } : t)),
        }));
      },

      resetDemo: () => {
        set({
          tables: createInitialTables(),
          orders: createInitialOrders(Date.now()),
          nextOrderSeq: 4109,
          workflowCompleted: false,
          lastPlacedOrderNumber: null,
          assistanceRequests: [],
        });
      },
    }),
    {
      name: 'tableflow_live_demo_v1',
    }
  )
);

export function calculateDemoOrderTotals(orders: DemoOrder[]) {
  const rawSubtotal = orders.reduce(
    (sum, o) => sum + o.items.reduce((s, it) => s + it.price * it.qty, 0),
    0
  );
  const discountPct = orders[0]?.discountPercent || 0;
  const discountAmount = Math.round((rawSubtotal * discountPct) / 100 * 100) / 100;
  const taxable = Math.max(0, rawSubtotal - discountAmount);
  const gstAmount = Math.round(taxable * 0.05 * 100) / 100;
  const totalPayable = Math.round((taxable + gstAmount) * 100) / 100;
  return { rawSubtotal, discountPct, discountAmount, gstAmount, totalPayable };
}

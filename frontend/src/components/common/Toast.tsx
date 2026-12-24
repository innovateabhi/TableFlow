import React from 'react';
import { create } from 'zustand';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { notificationVariants } from '../../utils/motion';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastState {
  toasts: ToastItem[];
  show: (message: string, type?: ToastType) => void;
  dismiss: (id: string) => void;
}

let lastToastKey = '';
let lastToastAt = 0;

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  show: (message, type = 'info') => {
    const now = Date.now();
    const dedupeKey = `${type}:${message}`;
    if (dedupeKey === lastToastKey && now - lastToastAt < 2000) {
      return;
    }
    lastToastKey = dedupeKey;
    lastToastAt = now;

    const id = `${now}-${Math.random().toString(36).slice(2, 7)}`;
    set({ toasts: [...get().toasts.slice(-3), { id, type, message }] });

    const duration = type === 'error' ? 6500 : type === 'warning' ? 5500 : 4000;
    window.setTimeout(() => {
      get().dismiss(id);
    }, duration);
  },
  dismiss: (id) => {
    set({ toasts: get().toasts.filter((t) => t.id !== id) });
  },
}));

export const toast = {
  success: (msg: string) => useToastStore.getState().show(msg, 'success'),
  error: (msg: string) => useToastStore.getState().show(msg, 'error'),
  warning: (msg: string) => useToastStore.getState().show(msg, 'warning'),
  info: (msg: string) => useToastStore.getState().show(msg, 'info'),
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismiss } = useToastStore();

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            variants={notificationVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            role={t.type === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex items-start gap-2.5 p-3.5 rounded-xl border shadow-elevated text-xs font-medium bg-surface text-heading ${
              t.type === 'success'
                ? 'border-emerald-500/40'
                : t.type === 'error'
                ? 'border-rose-500/40'
                : t.type === 'warning'
                ? 'border-amber-500/40'
                : 'border-border'
            }`}
          >
            {t.type === 'success' && <CheckCircle2 size={16} className="text-status-success shrink-0 mt-0.5" />}
            {t.type === 'error' && <AlertCircle size={16} className="text-status-error shrink-0 mt-0.5" />}
            {t.type === 'warning' && <AlertTriangle size={16} className="text-status-warning shrink-0 mt-0.5" />}
            {t.type === 'info' && <Info size={16} className="text-terracotta shrink-0 mt-0.5" />}
            <span className="flex-1 leading-relaxed">{t.message}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="text-subtext hover:text-heading p-0.5 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
            >
              <X size={14} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

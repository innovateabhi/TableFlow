import React from 'react';
import { create } from 'zustand';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface ToastState {
  toasts: ToastItem[];
  show: (message: string, type?: 'success' | 'error' | 'info') => void;
  dismiss: (id: string) => void;
}

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  show: (message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set({ toasts: [...get().toasts, { id, type, message }] });
    setTimeout(() => {
      get().dismiss(id);
    }, 4500);
  },
  dismiss: (id) => {
    set({ toasts: get().toasts.filter((t) => t.id !== id) });
  },
}));

export const toast = {
  success: (msg: string) => useToastStore.getState().show(msg, 'success'),
  error: (msg: string) => useToastStore.getState().show(msg, 'error'),
  info: (msg: string) => useToastStore.getState().show(msg, 'info'),
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismiss } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`pointer-events-auto flex items-start gap-2.5 p-3.5 rounded-xl border shadow-elevated text-xs font-medium transition-all ${
            t.type === 'success'
              ? 'bg-surface border-emerald-500/40 text-heading'
              : t.type === 'error'
              ? 'bg-surface border-rose-500/40 text-heading'
              : 'bg-surface border-border text-heading'
          }`}
        >
          {t.type === 'success' && <CheckCircle2 size={16} className="text-status-success shrink-0 mt-0.5" />}
          {t.type === 'error' && <AlertCircle size={16} className="text-status-error shrink-0 mt-0.5" />}
          {t.type === 'info' && <Info size={16} className="text-forest dark:text-sage shrink-0 mt-0.5" />}
          <span className="flex-1 leading-relaxed">{t.message}</span>
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            aria-label="Dismiss notification"
            className="text-subtext hover:text-heading p-0.5 rounded"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
};

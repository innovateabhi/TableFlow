import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  Droplets,
  Receipt,
  XCircle,
} from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import api from '../../services/api';
import { toast } from '../../components/common/Toast';
import { WaiterRequest } from '../../types';
import { formatTimeAgo } from '../../utils/format';

interface WaiterCallModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessionCode: string;
  tableId: number;
  tableNumber?: string;
  disabledTypes?: string[];
  assistanceEnabled?: boolean;
}

type AssistanceOption = {
  type: 'call_waiter' | 'request_water' | 'request_bill' | 'urgent_assistance';
  label: string;
  description: string;
  icon: React.FC<{ size?: number; className?: string }>;
  tileClass: string;
  iconWrapClass: string;
};

const OPTIONS: AssistanceOption[] = [
  {
    type: 'call_waiter',
    label: 'Call Waiter',
    description: 'General dining assistance',
    icon: Bell,
    tileClass: 'border-amber-500/25 bg-amber-500/5 hover:border-amber-500/60 hover:bg-amber-500/10',
    iconWrapClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  },
  {
    type: 'request_water',
    label: 'Request Water',
    description: 'Drinking water or refill',
    icon: Droplets,
    tileClass: 'border-sky-500/25 bg-sky-500/5 hover:border-sky-500/60 hover:bg-sky-500/10',
    iconWrapClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
  },
  {
    type: 'request_bill',
    label: 'Request Bill',
    description: 'Ready for billing',
    icon: Receipt,
    tileClass: 'border-emerald-500/25 bg-emerald-500/5 hover:border-emerald-500/60 hover:bg-emerald-500/10',
    iconWrapClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  },
  {
    type: 'urgent_assistance',
    label: 'Urgent Assistance',
    description: 'Immediate staff attention',
    icon: AlertTriangle,
    tileClass: 'border-red-500/35 bg-red-500/8 hover:border-red-500/70 hover:bg-red-500/15',
    iconWrapClass: 'bg-red-500/15 text-red-600 dark:text-red-400',
  },
];

const getStatusMessage = (status: WaiterRequest['status']): string => {
  switch (status) {
    case 'acknowledged':
      return 'A staff member has acknowledged your request.';
    case 'completed':
    case 'resolved':
      return 'Request completed.';
    case 'cancelled':
      return 'Request cancelled.';
    default:
      return 'Request sent. Our staff will assist you shortly.';
  }
};

const formatTypeLabel = (type: string): string => {
  switch (type) {
    case 'call_waiter':
      return 'Call Waiter';
    case 'request_water':
      return 'Request Water';
    case 'request_bill':
      return 'Request Bill';
    case 'urgent_assistance':
      return 'Urgent Assistance';
    default:
      return type.replace('_', ' ');
  }
};

export const WaiterCallModal: React.FC<WaiterCallModalProps> = ({
  isOpen,
  onClose,
  sessionCode,
  tableId,
  tableNumber,
  disabledTypes = [],
  assistanceEnabled = true,
}) => {
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmUrgent, setConfirmUrgent] = useState(false);
  const [requests, setRequests] = useState<WaiterRequest[]>([]);
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const fetchAssistanceStatus = useCallback(async () => {
    if (!sessionCode) return;
    try {
      const res = await api.get(`/public/sessions/${sessionCode}/assistance`);
      setRequests(res.data?.requests || []);
    } catch {
      // Ignore silent polling errors
    }
  }, [sessionCode]);

  useEffect(() => {
    if (!isOpen) {
      setConfirmUrgent(false);
      return;
    }
    fetchAssistanceStatus();
    const timer = window.setInterval(fetchAssistanceStatus, 6000);
    return () => window.clearInterval(timer);
  }, [isOpen, fetchAssistanceStatus]);

  const submitRequest = async (type: AssistanceOption['type']) => {
    if (!assistanceEnabled) {
      toast.error('Table assistance is currently disabled.');
      return;
    }
    setSubmitting(true);
    try {
      const idempotencyKey =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${sessionCode}-${type}-${Date.now()}`;

      const res = await api.post('/public/waiter-requests', {
        session_code: sessionCode,
        table_id: tableId,
        request_type: type,
        notes: notes.trim() || undefined,
        idempotency_key: idempotencyKey,
      });

      toast.success(res.data?.message || 'Request sent. Our staff will assist you shortly.');
      setNotes('');
      setConfirmUrgent(false);
      await fetchAssistanceStatus();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to send request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOptionTap = (type: AssistanceOption['type']) => {
    if (type === 'urgent_assistance') {
      setConfirmUrgent(true);
      return;
    }
    submitRequest(type);
  };

  const handleCancel = async (reqId: number) => {
    setCancellingId(reqId);
    try {
      await api.post(`/public/waiter-requests/${reqId}/cancel`, {
        session_code: sessionCode,
      });
      toast.success('Request cancelled.');
      await fetchAssistanceStatus();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not cancel request.');
    } finally {
      setCancellingId(null);
    }
  };

  const visibleOptions = OPTIONS.filter((opt) => !disabledTypes.includes(opt.type));

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={tableNumber ? `Table Assistance (${tableNumber})` : 'Table Assistance'}>
      <div className="space-y-4">
        {!assistanceEnabled ? (
          <div className="p-4 rounded-xl border border-border bg-surface-secondary text-center text-xs text-subtext">
            Table assistance is currently disabled by this restaurant.
          </div>
        ) : confirmUrgent ? (
          <div className="p-4 rounded-xl border border-red-500/40 bg-red-500/8 space-y-3">
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-red-500/15 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                <AlertTriangle size={18} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-heading">Confirm Urgent Assistance</h4>
                <p className="text-xs text-subtext mt-1 leading-relaxed">
                  This alerts restaurant staff immediately with high priority. It alerts restaurant staff only and does not automatically contact public emergency services.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmUrgent(false)}
                className="flex-1 h-10 rounded-lg border border-border bg-surface text-heading text-xs font-semibold hover:bg-surface-secondary transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => submitRequest('urgent_assistance')}
                className="flex-1 h-10 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors disabled:opacity-60"
              >
                {submitting ? 'Sending...' : 'Send Urgent Alert'}
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="text-xs text-subtext">
              Select what you need. Our floor team is notified right away.
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              {visibleOptions.map((opt) => {
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.type}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleOptionTap(opt.type)}
                    className={`p-3.5 rounded-xl border text-left transition-all active:scale-[0.98] disabled:opacity-50 ${opt.tileClass}`}
                  >
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-2 ${opt.iconWrapClass}`}>
                      <Icon size={18} />
                    </div>
                    <span className="block text-xs font-bold text-heading">{opt.label}</span>
                    <span className="block text-[11px] text-subtext mt-0.5 leading-snug">
                      {opt.description}
                    </span>
                  </button>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-semibold text-heading mb-1">
                Optional Note
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Need extra plates or baby chair..."
                className="w-full h-10 px-3 rounded-lg border border-border bg-canvas text-xs text-heading placeholder:text-subtext focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </>
        )}

        {requests.length > 0 && (
          <div className="pt-3 border-t border-border space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-heading">Your Table Requests</span>
              <span className="text-[11px] text-subtext">Live status</span>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-0.5">
              {requests.map((req) => {
                const isCritical = req.priority === 'critical' || req.request_type === 'urgent_assistance';
                const canCancel = req.status === 'pending' && !isCritical;
                return (
                  <div
                    key={req.id}
                    className={`p-2.5 rounded-xl border text-xs ${
                      isCritical && req.status !== 'completed' && req.status !== 'cancelled'
                        ? 'border-red-500/35 bg-red-500/5'
                        : 'border-border bg-surface-secondary/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-heading flex items-center gap-1.5">
                        {req.status === 'completed' || req.status === 'resolved' ? (
                          <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Clock size={14} className={isCritical ? 'text-red-500' : 'text-amber-500'} />
                        )}
                        {formatTypeLabel(req.request_type)}
                      </span>
                      <span className="text-[10px] text-subtext">{formatTimeAgo(req.created_at)}</span>
                    </div>
                    <p className="text-[11px] text-subtext mt-1">{getStatusMessage(req.status)}</p>
                    {canCancel && (
                      <button
                        type="button"
                        disabled={cancellingId === req.id}
                        onClick={() => handleCancel(req.id)}
                        className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline disabled:opacity-50"
                      >
                        <XCircle size={12} />
                        {cancellingId === req.id ? 'Cancelling...' : 'Cancel Request'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

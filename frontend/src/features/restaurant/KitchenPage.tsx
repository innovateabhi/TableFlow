import React, { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { ChefHat, Clock, Volume2, VolumeX, RefreshCw, Maximize2, Minimize2 } from 'lucide-react';
import api from '../../services/api';
import { KitchenTicket } from '../../types';
import { useAuthStore } from '../../stores/authStore';
import { playNotificationChime, unlockAudio } from '../../utils/sound';
import { toast } from '../../components/common/Toast';
import { listItemVariants } from '../../utils/motion';

export const KitchenPage: React.FC = () => {
  const { activeRestaurant } = useAuthStore();
  const queryClient = useQueryClient();
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const seenTicketIdsRef = useRef<Set<number> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const { data, isFetching, refetch } = useQuery({
    queryKey: ['kitchen-tickets', activeRestaurant?.id],
    queryFn: async () => {
      const res = await api.get('/kitchen/tickets');
      return res.data;
    },
    refetchInterval: 8000,
    refetchIntervalInBackground: false,
  });

  const tickets: KitchenTicket[] = data?.tickets || [];

  // Deduplicated audible chime when genuinely new tickets arrive
  useEffect(() => {
    if (!data?.tickets) return;
    const currentNewIds = tickets.filter((t) => t.status === 'new').map((t) => t.id);

    if (seenTicketIdsRef.current === null) {
      seenTicketIdsRef.current = new Set(currentNewIds);
      return;
    }

    let hasUnseen = false;
    for (const id of currentNewIds) {
      if (!seenTicketIdsRef.current.has(id)) {
        hasUnseen = true;
        seenTicketIdsRef.current.add(id);
      }
    }

    if (hasUnseen && soundEnabled) {
      playNotificationChime();
    }
  }, [data, tickets, soundEnabled]);

  const handleToggleSound = () => {
    unlockAudio();
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (next) playNotificationChime();
  };

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const handleUpdateStatus = async (ticketId: number, nextStatus: string) => {
    unlockAudio();
    try {
      await api.patch(`/kitchen/tickets/${ticketId}/status`, { status: nextStatus });
      queryClient.invalidateQueries({ queryKey: ['kitchen-tickets'] });
      queryClient.invalidateQueries({ queryKey: ['pulse'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update ticket.');
    }
  };

  const newTickets = tickets.filter((t) => t.status === 'new');
  const preparingTickets = tickets.filter((t) => t.status === 'preparing');
  const readyTickets = tickets.filter((t) => t.status === 'ready');

  return (
    <div ref={containerRef} className={`space-y-4 ${isFullscreen ? 'bg-canvas p-6 min-h-screen overflow-y-auto' : ''}`}>
      {/* KDS Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#233228] dark:bg-[#242B26] text-white p-4 rounded-xl border border-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-terracotta flex items-center justify-center shrink-0">
            <ChefHat size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">Kitchen Display System (KDS)</h1>
            <p className="text-xs text-gray-300 tabular-nums">
              {newTickets.length} New • {preparingTickets.length} Preparing • {readyTickets.length} Ready
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleSound}
            className={`flex items-center gap-1.5 px-3 h-9 rounded-lg text-xs font-semibold border transition-colors ${
              soundEnabled
                ? 'bg-forest border-white/20 text-white'
                : 'bg-black/30 border-white/10 text-gray-300'
            }`}
          >
            {soundEnabled ? <Volume2 size={14} className="text-[#91AA87]" /> : <VolumeX size={14} />}
            <span>Sound {soundEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="flex items-center gap-1.5 px-3 h-9 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/15 border border-white/10 text-white"
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              unlockAudio();
              refetch();
            }}
            className="flex items-center gap-1.5 px-3 h-9 bg-terracotta hover:bg-terracotta-hover text-white rounded-lg text-xs font-semibold"
          >
            <RefreshCw size={13} className={isFetching ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Kanban Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
        <div className="bg-surface-secondary border border-border rounded-xl p-3.5 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-heading uppercase tracking-wider">New Orders</span>
            <span className="text-xs font-bold bg-blue-500/15 text-blue-600 dark:text-blue-300 px-2 py-0.5 rounded-full tabular-nums">
              {newTickets.length}
            </span>
          </div>
          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {newTickets.map((ticket) => (
                <TicketCard
                  key={ticket.id}
                  ticket={ticket}
                  actionLabel="Start Prep"
                  actionColor="bg-amber-600 hover:bg-amber-700 text-white"
                  onAction={() => handleUpdateStatus(ticket.id, 'preparing')}
                />
              ))}
            </AnimatePresence>
            {newTickets.length === 0 && (
              <p className="text-center py-10 text-xs text-subtext">No new orders waiting</p>
            )}
          </div>
        </div>

        <div className="bg-surface-secondary border border-border rounded-xl p-3.5 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-heading uppercase tracking-wider">Preparing</span>
            <span className="text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded-full tabular-nums">
              {preparingTickets.length}
            </span>
          </div>
          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {preparingTickets.map((ticket) => (
                <TicketCard
                  key={ticket.id}
                  ticket={ticket}
                  actionLabel="Mark Ready"
                  actionColor="bg-emerald-600 hover:bg-emerald-700 text-white"
                  onAction={() => handleUpdateStatus(ticket.id, 'ready')}
                />
              ))}
            </AnimatePresence>
            {preparingTickets.length === 0 && (
              <p className="text-center py-10 text-xs text-subtext">No dishes currently cooking</p>
            )}
          </div>
        </div>

        <div className="bg-surface-secondary border border-border rounded-xl p-3.5 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-heading uppercase tracking-wider">Ready for Pickup</span>
            <span className="text-xs font-bold bg-emerald-500/15 text-status-success px-2 py-0.5 rounded-full tabular-nums">
              {readyTickets.length}
            </span>
          </div>
          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {readyTickets.map((ticket) => (
                <TicketCard
                  key={ticket.id}
                  ticket={ticket}
                  actionLabel="Complete Ticket"
                  actionColor="bg-forest hover:bg-forest-hover text-white"
                  onAction={() => handleUpdateStatus(ticket.id, 'completed')}
                />
              ))}
            </AnimatePresence>
            {readyTickets.length === 0 && (
              <p className="text-center py-10 text-xs text-subtext">No dishes waiting on counter</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface TicketCardProps {
  ticket: KitchenTicket;
  actionLabel: string;
  actionColor: string;
  onAction: () => void;
}

const TicketCard: React.FC<TicketCardProps> = ({ ticket, actionLabel, actionColor, onAction }) => {
  const isUrgent = ticket.elapsed_minutes >= 20;
  const isWarning = ticket.elapsed_minutes >= 12;

  return (
    <motion.div
      layout
      variants={listItemVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      className={`bg-surface rounded-xl border p-4 shadow-card ${
        isUrgent ? 'border-status-error ring-1 ring-status-error' : isWarning ? 'border-amber-500' : 'border-border'
      }`}
    >
      <div className="flex items-center justify-between border-b border-border pb-2.5 mb-2.5">
        <div>
          <span className="text-sm font-bold text-heading block">
            Table {ticket.order.table_number}
          </span>
          <span className="text-[11px] text-subtext">
            #{ticket.ticket_number} • {ticket.order.order_number}
          </span>
        </div>

        <div
          className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold tabular-nums ${
            isUrgent
              ? 'bg-rose-500/15 text-status-error'
              : isWarning
              ? 'bg-amber-500/15 text-status-warning'
              : 'bg-canvas text-subtext'
          }`}
        >
          <Clock size={12} />
          <span>{ticket.elapsed_minutes}m</span>
        </div>
      </div>

      <div className="space-y-2 mb-3">
        {ticket.order.items.map((it: any) => (
          <div key={it.id} className="text-xs">
            <div className="flex items-start justify-between font-bold text-heading gap-2">
              <span>
                <span className="text-forest dark:text-sage mr-1 font-extrabold">{it.quantity}x</span> {it.name}
                {it.variant && <span className="text-[11px] text-subtext font-normal ml-1">({it.variant})</span>}
              </span>
              {it.kitchen_status && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface-secondary text-subtext uppercase shrink-0">
                  {it.kitchen_status}
                </span>
              )}
            </div>
            {it.addons && it.addons.length > 0 && (
              <p className="text-[11px] text-terracotta ml-5">+ {it.addons.join(', ')}</p>
            )}
            {it.notes && (
              <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-500/10 rounded px-2 py-0.5 mt-1 ml-5 italic">
                Note: {it.notes}
              </p>
            )}
          </div>
        ))}
      </div>

      {ticket.order.notes && (
        <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-[11px] text-status-error mb-3 font-semibold">
          Order Note: {ticket.order.notes}
        </div>
      )}

      <button
        type="button"
        onClick={onAction}
        className={`w-full h-10 px-3 rounded-lg text-xs font-semibold transition-all duration-150 active:scale-[0.98] ${actionColor}`}
      >
        {actionLabel}
      </button>
    </motion.div>
  );
};

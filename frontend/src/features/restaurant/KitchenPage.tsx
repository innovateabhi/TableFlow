import React, { useEffect, useState } from 'react';
import { ChefHat, Clock, AlertTriangle, CheckCircle2, Play, Volume2, VolumeX, RefreshCw } from 'lucide-react';
import api from '../../services/api';
import { KitchenTicket } from '../../types';

export const KitchenPage: React.FC = () => {
  const [tickets, setTickets] = useState<KitchenTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [counts, setCounts] = useState({ new: 0, preparing: 0, ready: 0 });

  const fetchTickets = async () => {
    try {
      const res = await api.get('/kitchen/tickets');
      setTickets(res.data.tickets || []);
      setCounts(res.data.counts || { new: 0, preparing: 0, ready: 0 });
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
    const interval = setInterval(fetchTickets, 8000);
    return () => clearInterval(interval);
  }, []);

  const handleUpdateStatus = async (ticketId: number, nextStatus: string) => {
    try {
      await api.patch(`/kitchen/tickets/${ticketId}/status`, { status: nextStatus });
      fetchTickets();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update ticket');
    }
  };

  const newTickets = tickets.filter((t) => t.status === 'new');
  const preparingTickets = tickets.filter((t) => t.status === 'preparing');
  const readyTickets = tickets.filter((t) => t.status === 'ready');

  return (
    <div className="space-y-4">
      {/* KDS Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-forest-dark text-white p-4 rounded-2xl shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-terracotta flex items-center justify-center">
            <ChefHat size={22} className="text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-tight">
              Kitchen Display System (KDS)
            </h1>
            <p className="text-xs text-gray-300">
              Live prep station • {newTickets.length} New, {preparingTickets.length} In Progress, {readyTickets.length} Ready
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border ${
              soundEnabled
                ? 'bg-forest border-forest-light text-white'
                : 'bg-black/30 border-white/10 text-gray-400'
            }`}
          >
            {soundEnabled ? <Volume2 size={14} className="text-emerald-400" /> : <VolumeX size={14} />}
            <span>Sound Alerts {soundEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <button
            onClick={fetchTickets}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-terracotta hover:bg-terracotta-hover text-white rounded-lg text-xs font-bold transition-all shadow-xs"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Kanban Ticket Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
        {/* Column 1: New Tickets */}
        <div className="bg-canvas border border-border rounded-2xl p-3.5 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-heading uppercase tracking-wider flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-ping" />
              Incoming Orders
            </span>
            <span className="text-xs font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
              {newTickets.length}
            </span>
          </div>

          <div className="space-y-3">
            {newTickets.map((ticket) => (
              <TicketCard
                key={ticket.id}
                ticket={ticket}
                actionLabel="Start Prep"
                actionColor="bg-amber-600 hover:bg-amber-700 text-white"
                onAction={() => handleUpdateStatus(ticket.id, 'preparing')}
              />
            ))}
            {newTickets.length === 0 && (
              <p className="text-center py-10 text-xs text-subtext">No new orders waiting</p>
            )}
          </div>
        </div>

        {/* Column 2: In Preparation */}
        <div className="bg-canvas border border-border rounded-2xl p-3.5 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-heading uppercase tracking-wider flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              Preparing on Stove
            </span>
            <span className="text-xs font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
              {preparingTickets.length}
            </span>
          </div>

          <div className="space-y-3">
            {preparingTickets.map((ticket) => (
              <TicketCard
                key={ticket.id}
                ticket={ticket}
                actionLabel="Mark Ready"
                actionColor="bg-emerald-600 hover:bg-emerald-700 text-white"
                onAction={() => handleUpdateStatus(ticket.id, 'ready')}
              />
            ))}
            {preparingTickets.length === 0 && (
              <p className="text-center py-10 text-xs text-subtext">No dishes currently cooking</p>
            )}
          </div>
        </div>

        {/* Column 3: Ready to Serve */}
        <div className="bg-canvas border border-border rounded-2xl p-3.5 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-heading uppercase tracking-wider flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              Ready for Pickup
            </span>
            <span className="text-xs font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              {readyTickets.length}
            </span>
          </div>

          <div className="space-y-3">
            {readyTickets.map((ticket) => (
              <TicketCard
                key={ticket.id}
                ticket={ticket}
                actionLabel="Complete Ticket"
                actionColor="bg-forest hover:bg-forest-light text-white"
                onAction={() => handleUpdateStatus(ticket.id, 'completed')}
              />
            ))}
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
    <div className={`bg-white rounded-xl border p-4 shadow-card transition-all ${
      isUrgent ? 'border-status-error/80 ring-1 ring-status-error' : isWarning ? 'border-amber-400' : 'border-border'
    }`}>
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-border pb-2.5 mb-2.5">
        <div>
          <span className="text-sm font-bold text-heading block">
            Table {ticket.order.table_number}
          </span>
          <span className="text-[10px] text-subtext">
            Ticket #{ticket.ticket_number} • {ticket.order.order_number}
          </span>
        </div>

        {/* Elapsed Timer badge */}
        <div className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold ${
          isUrgent
            ? 'bg-rose-100 text-status-error animate-pulse'
            : isWarning
            ? 'bg-amber-100 text-amber-800'
            : 'bg-canvas text-subtext'
        }`}>
          <Clock size={12} />
          <span>{ticket.elapsed_minutes}m</span>
        </div>
      </div>

      {/* Items List */}
      <div className="space-y-2 mb-3">
        {ticket.order.items.map((it) => (
          <div key={it.id} className="text-xs">
            <div className="flex items-start justify-between font-bold text-heading">
              <span>
                <span className="text-forest mr-1 text-sm font-extrabold">{it.quantity}x</span> {it.name}
              </span>
              {it.variant && (
                <span className="text-[10px] text-subtext font-normal">({it.variant})</span>
              )}
            </div>

            {it.addons && it.addons.length > 0 && (
              <p className="text-[10px] text-terracotta ml-5">
                + {it.addons.join(', ')}
              </p>
            )}

            {it.notes && (
              <p className="text-[10px] text-amber-700 bg-amber-50 rounded px-1.5 py-0.5 mt-0.5 ml-5 italic">
                Note: {it.notes}
              </p>
            )}
          </div>
        ))}
      </div>

      {ticket.order.notes && (
        <div className="p-2 rounded-lg bg-rose-50 border border-rose-100 text-[10px] text-status-error mb-3 font-semibold">
          Customer Note: {ticket.order.notes}
        </div>
      )}

      {/* Action Button */}
      <button
        onClick={onAction}
        className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition-all shadow-xs ${actionColor}`}
      >
        {actionLabel}
      </button>
    </div>
  );
};

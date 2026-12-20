import React, { useEffect, useState } from 'react';
import { LifeBuoy, Send, MessageSquare } from 'lucide-react';
import api from '../../services/api';
import { Card } from '../../components/common/Card';
import { formatDateTime } from '../../utils/format';

export const SuperAdminSupport: React.FC = () => {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [replyText, setReplyText] = useState('');
  const [ticketStatus, setTicketStatus] = useState('in_progress');

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/support');
      setTickets(res.data.data || res.data || []);
      if (res.data?.data?.length > 0 && !selectedTicket) {
        setSelectedTicket(res.data.data[0]);
      }
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const handleReply = async () => {
    if (!selectedTicket || !replyText.trim()) return;
    try {
      const res = await api.post(`/admin/support/${selectedTicket.id}/reply`, {
        message: replyText.trim(),
        status: ticketStatus,
      });
      setSelectedTicket(res.data.ticket);
      setReplyText('');
      fetchTickets();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to post reply');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-heading">Platform Support Console</h1>
        <p className="text-xs text-subtext mt-0.5">
          Triage and respond to restaurant technical tickets and onboarding questions
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Tickets Queue */}
        <div className="space-y-3">
          {tickets.map((t) => (
            <Card
              key={t.id}
              onClick={() => setSelectedTicket(t)}
              className={`p-3.5 cursor-pointer transition-all ${
                selectedTicket?.id === t.id ? 'border-forest ring-1 ring-forest' : 'hover:border-gray-300'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold text-forest uppercase">
                  {t.restaurant?.name || 'Restaurant'}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${
                  t.status === 'open' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                }`}>
                  {t.status}
                </span>
              </div>
              <h4 className="text-xs font-bold text-heading line-clamp-1">{t.subject}</h4>
              <span className="text-[10px] text-subtext mt-1 block">
                {t.ticket_number} • {formatDateTime(t.created_at)}
              </span>
            </Card>
          ))}
        </div>

        {/* Conversation Thread */}
        <div className="lg:col-span-2">
          {selectedTicket ? (
            <Card className="flex flex-col h-[520px]">
              <div className="border-b border-border pb-3 mb-3 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-subtext uppercase font-semibold">
                    {selectedTicket.restaurant?.name} • {selectedTicket.ticket_number}
                  </span>
                  <h3 className="text-sm font-bold text-heading">{selectedTicket.subject}</h3>
                </div>

                <select
                  value={ticketStatus}
                  onChange={(e) => setTicketStatus(e.target.value)}
                  className="text-xs p-1 bg-canvas border border-border rounded-lg"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>

              {/* Message scroll */}
              <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                {selectedTicket.messages?.map((m: any) => (
                  <div
                    key={m.id}
                    className={`p-3 rounded-xl max-w-[85%] text-xs ${
                      m.is_staff_reply
                        ? 'bg-forest text-white ml-auto'
                        : 'bg-canvas text-heading mr-auto border border-border'
                    }`}
                  >
                    <span className="text-[10px] font-bold opacity-75 block mb-1">
                      {m.is_staff_reply ? 'Softrenix Engineer (You)' : selectedTicket.restaurant?.name} • {formatDateTime(m.created_at)}
                    </span>
                    <p className="whitespace-pre-wrap">{m.message}</p>
                  </div>
                ))}
              </div>

              {/* Reply Box */}
              <div className="pt-3 border-t border-border flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Type official reply to restaurant owner..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleReply()}
                  className="flex-1 text-xs p-2.5 bg-canvas border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-forest"
                />
                <button
                  onClick={handleReply}
                  className="p-2.5 bg-forest hover:bg-forest-light text-white rounded-xl transition-colors shrink-0"
                >
                  <Send size={16} />
                </button>
              </div>
            </Card>
          ) : (
            <Card className="py-20 text-center text-xs text-subtext">
              <MessageSquare size={32} className="mx-auto opacity-30 mb-2" />
              <p>Select a ticket to review conversation thread</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

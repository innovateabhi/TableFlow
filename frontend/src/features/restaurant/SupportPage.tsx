import React, { useEffect, useState } from 'react';
import { LifeBuoy, Plus, Send, MessageSquare } from 'lucide-react';
import api from '../../services/api';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { formatDateTime } from '../../utils/format';

export const SupportPage: React.FC = () => {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Form states
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [replyText, setReplyText] = useState('');

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const res = await api.get('/support');
      setTickets(res.data || []);
      if (res.data?.length > 0 && !selectedTicket) {
        setSelectedTicket(res.data[0]);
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

  const handleCreateTicket = async () => {
    if (!subject.trim() || !description.trim()) return;
    try {
      await api.post('/support', {
        subject: subject.trim(),
        description: description.trim(),
        priority,
      });
      setIsCreateOpen(false);
      setSubject('');
      setDescription('');
      fetchTickets();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to create ticket');
    }
  };

  const handleReply = async () => {
    if (!selectedTicket || !replyText.trim()) return;
    try {
      const res = await api.post(`/support/${selectedTicket.id}/reply`, {
        message: replyText.trim(),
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-heading">Softrenix Support Desk</h1>
          <p className="text-xs text-subtext mt-0.5">
            Direct ticket assistance with Softrenix product engineers and onboarding specialists
          </p>
        </div>

        <button
          onClick={() => setIsCreateOpen(true)}
          className="px-3.5 py-1.5 bg-terracotta hover:bg-terracotta-hover text-white rounded-lg text-xs font-bold transition-all shadow-xs self-start"
        >
          + Open Ticket
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Tickets List */}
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
                <span className="text-[10px] font-bold text-subtext uppercase">
                  {t.ticket_number}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${
                  t.status === 'open' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                }`}>
                  {t.status}
                </span>
              </div>
              <h4 className="text-xs font-bold text-heading line-clamp-1">{t.subject}</h4>
              <span className="text-[10px] text-subtext mt-1 block">
                {formatDateTime(t.created_at)}
              </span>
            </Card>
          ))}
        </div>

        {/* Conversation Thread */}
        <div className="lg:col-span-2">
          {selectedTicket ? (
            <Card className="flex flex-col h-[520px]">
              <div className="border-b border-border pb-3 mb-3">
                <span className="text-[10px] text-subtext uppercase font-semibold">
                  {selectedTicket.ticket_number} • Priority: {selectedTicket.priority}
                </span>
                <h3 className="text-sm font-bold text-heading">{selectedTicket.subject}</h3>
              </div>

              {/* Message scroll */}
              <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                {selectedTicket.messages?.map((m: any) => (
                  <div
                    key={m.id}
                    className={`p-3 rounded-xl max-w-[85%] text-xs ${
                      m.is_staff_reply
                        ? 'bg-forest text-white mr-auto'
                        : 'bg-canvas text-heading ml-auto border border-border'
                    }`}
                  >
                    <span className="text-[10px] font-bold opacity-75 block mb-1">
                      {m.is_staff_reply ? 'Softrenix Engineer' : 'You'} • {formatDateTime(m.created_at)}
                    </span>
                    <p className="whitespace-pre-wrap">{m.message}</p>
                  </div>
                ))}
              </div>

              {/* Reply Box */}
              <div className="pt-3 border-t border-border flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Type your reply to Softrenix team..."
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
              <p>Select a ticket to view message thread</p>
            </Card>
          )}
        </div>
      </div>

      {/* New Ticket Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Open Support Ticket"
        description="Our technical team typically responds within 15-30 minutes during operating hours."
      >
        <div className="space-y-3 pt-2">
          <div>
            <label className="text-xs font-semibold text-heading block mb-1">Subject</label>
            <input
              type="text"
              placeholder="e.g. Question regarding printer KOT routing"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full text-xs p-2 bg-canvas border border-border rounded-lg"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-heading block mb-1">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full text-xs p-2 bg-canvas border border-border rounded-lg"
            >
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
              <option value="urgent">Urgent Operational Blocker</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-heading block mb-1">Description</label>
            <textarea
              rows={4}
              placeholder="Provide exact details of your question or issue..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full text-xs p-2 bg-canvas border border-border rounded-lg"
            />
          </div>

          <button
            onClick={handleCreateTicket}
            className="w-full py-2 bg-terracotta hover:bg-terracotta-hover text-white text-xs font-bold rounded-lg transition-colors"
          >
            Submit Ticket
          </button>
        </div>
      </Modal>
    </div>
  );
};

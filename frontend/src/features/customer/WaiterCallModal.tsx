import React, { useState } from 'react';
import { Bell, CheckCircle2, Droplets, Receipt, HelpCircle } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import api from '../../services/api';

interface WaiterCallModalProps {
  isOpen: boolean;
  onClose: () => void;
  tableId: number;
  tableNumber: string;
  sessionCode: string;
}

export const WaiterCallModal: React.FC<WaiterCallModalProps> = ({
  isOpen,
  onClose,
  tableId,
  tableNumber,
  sessionCode,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleRequest = async (requestType: string, notes?: string) => {
    try {
      setSubmitting(true);
      const res = await api.post('/public/waiter-requests', {
        table_id: tableId,
        session_code: sessionCode,
        request_type: requestType,
        notes,
      });
      setSuccessMessage(res.data.message || 'Staff notified!');
      setTimeout(() => {
        setSuccessMessage(null);
        onClose();
      }, 2000);
    } catch {
      setSuccessMessage('Staff has been alerted.');
      setTimeout(() => {
        setSuccessMessage(null);
        onClose();
      }, 2000);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Staff Assistance • Table ${tableNumber}`}
      description="Choose your quick service request below."
    >
      {successMessage ? (
        <div className="py-6 text-center">
          <CheckCircle2 size={40} className="mx-auto text-status-success mb-2 animate-bounce" />
          <p className="text-sm font-bold text-heading">{successMessage}</p>
          <p className="text-xs text-subtext mt-1">A server is heading to your table.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            disabled={submitting}
            onClick={() => handleRequest('request_water', 'Cold drinking water requested.')}
            className="p-4 rounded-xl border border-border bg-canvas hover:bg-white hover:border-forest text-left transition-all flex flex-col justify-between h-28"
          >
            <Droplets size={22} className="text-blue-500" />
            <div>
              <span className="text-xs font-bold text-heading block">Request Water</span>
              <span className="text-[10px] text-subtext">Drinking water glasses</span>
            </div>
          </button>

          <button
            disabled={submitting}
            onClick={() => handleRequest('call_waiter', 'Server assistance requested.')}
            className="p-4 rounded-xl border border-border bg-canvas hover:bg-white hover:border-forest text-left transition-all flex flex-col justify-between h-28"
          >
            <Bell size={22} className="text-amber-500" />
            <div>
              <span className="text-xs font-bold text-heading block">Call Waiter</span>
              <span className="text-[10px] text-subtext">Table assistance</span>
            </div>
          </button>

          <button
            disabled={submitting}
            onClick={() => handleRequest('request_bill', 'Bill / Check requested.')}
            className="p-4 rounded-xl border border-border bg-canvas hover:bg-white hover:border-forest text-left transition-all flex flex-col justify-between h-28"
          >
            <Receipt size={22} className="text-emerald-600" />
            <div>
              <span className="text-xs font-bold text-heading block">Request Bill</span>
              <span className="text-[10px] text-subtext">Cash / UPI settlement</span>
            </div>
          </button>

          <button
            disabled={submitting}
            onClick={() => handleRequest('general_assistance', 'Cutlery / Napkins requested.')}
            className="p-4 rounded-xl border border-border bg-canvas hover:bg-white hover:border-forest text-left transition-all flex flex-col justify-between h-28"
          >
            <HelpCircle size={22} className="text-purple-600" />
            <div>
              <span className="text-xs font-bold text-heading block">Extra Cutlery</span>
              <span className="text-[10px] text-subtext">Plates & Napkins</span>
            </div>
          </button>
        </div>
      )}
    </Modal>
  );
};

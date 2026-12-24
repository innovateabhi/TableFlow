import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Modal } from '../common/Modal';
import { toast } from '../common/Toast';

const CONSENT_KEY = 'tableflow_optional_consent';

interface CookiePreferencesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CookiePreferencesModal: React.FC<CookiePreferencesModalProps> = ({ isOpen, onClose }) => {
  const [optionalAnalytics, setOptionalAnalytics] = useState<boolean>(() => {
    try {
      return localStorage.getItem(CONSENT_KEY) === 'granted';
    } catch {
      return false;
    }
  });

  const saveConsent = (granted: boolean) => {
    try {
      localStorage.setItem(CONSENT_KEY, granted ? 'granted' : 'rejected');
    } catch {
      // ignore storage errors
    }
    setOptionalAnalytics(granted);
    toast.success(granted ? 'Optional preferences saved.' : 'Optional tracking rejected.');
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Cookie &amp; Browser Storage Preferences">
      <div className="space-y-4 text-xs">
        <div className="p-3 rounded-xl border border-border bg-canvas space-y-1">
          <div className="flex items-center justify-between font-semibold text-heading">
            <span className="flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-status-success" />
              Essential Session, Auth, Theme &amp; Cart Storage
            </span>
            <span className="text-[10px] uppercase text-status-success font-bold">Always Active</span>
          </div>
          <p className="text-subtext leading-relaxed">
            Required for login authentication, CSRF security, theme preference, QR cart items, and live demo state.
          </p>
        </div>

        <label className="p-3 rounded-xl border border-border bg-canvas flex items-start justify-between gap-3 cursor-pointer">
          <div>
            <span className="font-semibold text-heading block">Optional Product Analytics</span>
            <span className="text-subtext leading-relaxed block mt-0.5">
              Helps Softrenix understand pricing and demo page visits. Disabled by default until you opt in.
            </span>
          </div>
          <input
            type="checkbox"
            checked={optionalAnalytics}
            onChange={(e) => setOptionalAnalytics(e.target.checked)}
            className="mt-1 w-4 h-4 rounded"
          />
        </label>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => saveConsent(false)}
            className="flex-1 h-9 rounded-lg border border-border bg-surface text-heading font-semibold hover:bg-surface-secondary"
          >
            Reject Optional
          </button>
          <button
            type="button"
            onClick={() => saveConsent(optionalAnalytics)}
            className="flex-1 h-9 rounded-lg bg-forest text-white font-semibold hover:bg-forest-hover"
          >
            Save Preferences
          </button>
          <button
            type="button"
            onClick={() => saveConsent(true)}
            className="flex-1 h-9 rounded-lg bg-terracotta text-white font-semibold hover:bg-terracotta-hover"
          >
            Accept Optional
          </button>
        </div>
      </div>
    </Modal>
  );
};

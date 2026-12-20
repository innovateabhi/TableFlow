import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin } from 'lucide-react';
import { TableFlowLogo } from '../../components/common/TableFlowLogo';

export const ContactPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-canvas text-heading flex flex-col">
      <header className="bg-forest-dark text-white py-4 px-6 border-b border-forest-light">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link to="/">
            <TableFlowLogo variant="dark" size="sm" />
          </Link>
          <Link to="/register" className="px-4 py-1.5 bg-terracotta hover:bg-terracotta-hover text-white text-xs font-bold rounded-lg">
            Start Free Trial
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-16 flex-1 space-y-10">
        <div className="text-center space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-forest bg-forest/10 px-2.5 py-0.5 rounded-full inline-block">
            Get In Touch
          </span>
          <h1 className="text-3xl font-extrabold text-heading">Softrenix Technologies</h1>
          <p className="text-xs text-subtext">Engineering Beyond Boundaries • Hospitality Solutions Division</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl border border-border p-6 shadow-card text-center space-y-2">
            <Phone size={24} className="mx-auto text-forest" />
            <h3 className="font-bold text-sm text-heading">Phone & WhatsApp</h3>
            <p className="text-xs text-subtext">+91 11 4567 8900</p>
            <p className="text-[10px] text-gray-400">Mon - Sat: 9:00 AM - 9:00 PM IST</p>
          </div>

          <div className="bg-white rounded-2xl border border-border p-6 shadow-card text-center space-y-2">
            <Mail size={24} className="mx-auto text-terracotta" />
            <h3 className="font-bold text-sm text-heading">Email Support</h3>
            <p className="text-xs text-subtext">support@softrenix.com</p>
            <p className="text-[10px] text-gray-400">sales@softrenix.com</p>
          </div>

          <div className="bg-white rounded-2xl border border-border p-6 shadow-card text-center space-y-2">
            <MapPin size={24} className="mx-auto text-emerald-600" />
            <h3 className="font-bold text-sm text-heading">Corporate Office</h3>
            <p className="text-xs text-subtext">Cyber City, Gurugram, Haryana, India</p>
          </div>
        </div>
      </main>
    </div>
  );
};

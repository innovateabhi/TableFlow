import React, { useEffect, useState } from 'react';
import {
  Plus,
  QrCode,
  Download,
  Printer,
  RefreshCw,
  Copy,
  Check,
  ExternalLink,
  Users,
  Edit2,
  Trash2,
  Share2,
  Layers,
  Sparkles,
  CheckCircle2,
  Clock,
  IndianRupee,
  UtensilsCrossed,
  SlidersHorizontal,
  LayoutGrid,
  List,
  Eye,
  Send,
  Smartphone,
  MessageSquare,
  X,
  ChevronRight,
  Maximize2,
} from 'lucide-react';
import QRCode from 'qrcode';
import api from '../../services/api';
import { Table, Area } from '../../types';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { useAuthStore } from '../../stores/authStore';
import { formatCurrency } from '../../utils/format';

type ViewMode = 'floor_plan' | 'grid' | 'list';

export const TablesPage: React.FC = () => {
  const { activeRestaurant } = useAuthStore();
  const [tables, setTables] = useState<Table[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);

  // View Mode: Visual Floor Plan vs Grid vs List
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  // Filters & Tabs
  const [activeAreaId, setActiveAreaId] = useState<number | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected Table for Floor Plan Inspector Drawer
  const [inspectedTable, setInspectedTable] = useState<Table | null>(null);

  // Modals
  const [isAddTableOpen, setIsAddTableOpen] = useState(false);
  const [isEditTableOpen, setIsEditTableOpen] = useState(false);
  const [isAddAreaOpen, setIsAddAreaOpen] = useState(false);
  const [selectedQrTable, setSelectedQrTable] = useState<Table | null>(null);
  const [editingTable, setEditingTable] = useState<Table | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  // Copy Feedback state: map of tableId -> boolean
  const [copiedTableId, setCopiedTableId] = useState<number | null>(null);
  const [copiedModalLink, setCopiedModalLink] = useState(false);
  const [copiedInspectorLink, setCopiedInspectorLink] = useState(false);

  // Form states for Table
  const [tableNumber, setTableNumber] = useState('');
  const [seatingCapacity, setSeatingCapacity] = useState('4');
  const [areaId, setAreaId] = useState<number | undefined>();
  const [tableStatus, setTableStatus] = useState<string>('available');

  // Form states for Area
  const [areaName, setAreaName] = useState('');

  const fetchTables = async () => {
    try {
      setLoading(true);
      const res = await api.get('/tables');
      const loadedTables: Table[] = res.data.tables || [];
      setTables(loadedTables);
      setAreas(res.data.areas || []);

      // Refresh inspected table if open
      if (inspectedTable) {
        const updated = loadedTables.find((t) => t.id === inspectedTable.id);
        if (updated) setInspectedTable(updated);
      }
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTables();
  }, []);

  const getCustomerLink = (table: Table) => {
    const token = table.active_qr_token?.secure_token || 'demo-token';
    return `${window.location.origin}/q/${token}`;
  };

  const handleCopyLink = async (table: Table, context: 'card' | 'inspector' = 'card') => {
    const url = getCustomerLink(table);
    try {
      await navigator.clipboard.writeText(url);
      if (context === 'card') {
        setCopiedTableId(table.id);
        setTimeout(() => setCopiedTableId(null), 2000);
      } else {
        setCopiedInspectorLink(true);
        setTimeout(() => setCopiedInspectorLink(false), 2000);
      }
    } catch {
      // fallback
      prompt('Copy customer table link:', url);
    }
  };

  const handleCopyModalLink = async () => {
    if (!selectedQrTable) return;
    const url = getCustomerLink(selectedQrTable);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedModalLink(true);
      setTimeout(() => setCopiedModalLink(false), 2000);
    } catch {
      prompt('Copy customer table link:', url);
    }
  };

  const handleOpenCustomerLink = (table: Table) => {
    const url = getCustomerLink(table);
    window.open(url, '_blank');
  };

  const handleOpenWhatsAppShare = (table: Table) => {
    const url = getCustomerLink(table);
    const message = encodeURIComponent(
      `Namaste! Here is your digital menu and contactless table ordering link for Table ${table.table_number} at ${activeRestaurant?.name || 'our restaurant'}: ${url}\n\nBrowse items, customize dishes, and place orders directly from your phone!`
    );
    window.open(`https://api.whatsapp.com/send?text=${message}`, '_blank');
  };

  const handleOpenQrModal = async (table: Table) => {
    setSelectedQrTable(table);
    setCopiedModalLink(false);
    const publicUrl = getCustomerLink(table);

    try {
      const url = await QRCode.toDataURL(publicUrl, {
        width: 360,
        margin: 2,
        color: {
          dark: '#162B20',
          light: '#FFFFFF',
        },
      });
      setQrDataUrl(url);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveTable = async () => {
    if (!tableNumber.trim()) return;
    try {
      if (editingTable) {
        await api.put(`/tables/${editingTable.id}`, {
          table_number: tableNumber.trim(),
          seating_capacity: parseInt(seatingCapacity) || 4,
          area_id: areaId || undefined,
          status: tableStatus,
        });
        setIsEditTableOpen(false);
        setEditingTable(null);
      } else {
        await api.post('/tables', {
          table_number: tableNumber.trim(),
          seating_capacity: parseInt(seatingCapacity) || 4,
          area_id: areaId || undefined,
          status: tableStatus,
        });
        setIsAddTableOpen(false);
      }
      setTableNumber('');
      fetchTables();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to save table');
    }
  };

  const handleOpenEditTable = (table: Table) => {
    setEditingTable(table);
    setTableNumber(table.table_number);
    setSeatingCapacity(String(table.seating_capacity));
    setAreaId(table.area_id);
    setTableStatus(table.status);
    setIsEditTableOpen(true);
  };

  const handleDeleteTable = async (table: Table) => {
    if (!confirm(`Are you sure you want to delete Table ${table.table_number}? This will also revoke its active QR code.`)) return;
    try {
      await api.delete(`/tables/${table.id}`);
      if (inspectedTable?.id === table.id) {
        setInspectedTable(null);
      }
      fetchTables();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete table');
    }
  };

  const handleQuickStatusChange = async (table: Table, nextStatus: string) => {
    try {
      await api.patch(`/tables/${table.id}/status`, { status: nextStatus });
      fetchTables();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Status update failed');
    }
  };

  const handleQuickCapacityChange = async (table: Table, delta: number) => {
    const nextCap = Math.max(1, Math.min(50, (table.seating_capacity || 4) + delta));
    if (nextCap === table.seating_capacity) return;
    try {
      await api.put(`/tables/${table.id}`, { seating_capacity: nextCap });
      fetchTables();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update capacity');
    }
  };

  const handleSaveArea = async () => {
    if (!areaName.trim()) return;
    try {
      await api.post('/tables/areas', { name: areaName.trim() });
      setAreaName('');
      setIsAddAreaOpen(false);
      fetchTables();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to create section');
    }
  };

  const handleRegenerateQr = async (tableId: number) => {
    if (!confirm('This will revoke the previous QR code immediately. Any old printed standees will no longer open. Continue?')) return;
    try {
      await api.post(`/tables/${tableId}/regenerate-qr`);
      fetchTables();
      if (selectedQrTable) {
        setSelectedQrTable(null);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to regenerate QR');
    }
  };

  const handleCloseSession = async (tableId: number) => {
    try {
      await api.post(`/tables/${tableId}/close-session`);
      fetchTables();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to close session');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Filtered list
  const filteredTables = tables.filter((t) => {
    const matchesArea = activeAreaId === 'all' ? true : t.area_id === activeAreaId;
    const matchesStatus = statusFilter === 'all' ? true : t.status === statusFilter;
    const matchesSearch =
      searchQuery.trim() === ''
        ? true
        : t.table_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (t.area?.name && t.area.name.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesArea && matchesStatus && matchesSearch;
  });

  // Aggregate stats
  const totalSeats = tables.reduce((sum, t) => sum + (t.seating_capacity || 0), 0);
  const occupiedSeats = tables
    .filter((t) => t.status === 'occupied')
    .reduce((sum, t) => sum + (t.seating_capacity || 0), 0);
  const availableSeats = totalSeats - occupiedSeats;
  const totalActiveRevenue = tables
    .filter((t) => t.status === 'occupied' && t.current_session?.total_amount)
    .reduce((sum, t) => sum + Number(t.current_session?.total_amount || 0), 0);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'available':
        return {
          label: 'Available',
          bg: 'bg-emerald-50 text-status-success border-emerald-200',
          indicator: 'bg-status-success',
          dotBg: 'bg-emerald-500',
        };
      case 'occupied':
        return {
          label: 'Occupied',
          bg: 'bg-amber-50 text-amber-800 border-amber-300',
          indicator: 'bg-amber-500',
          dotBg: 'bg-amber-500',
        };
      case 'awaiting_service':
        return {
          label: 'Service Call',
          bg: 'bg-blue-50 text-blue-700 border-blue-200',
          indicator: 'bg-blue-500',
          dotBg: 'bg-blue-500',
        };
      case 'awaiting_payment':
        return {
          label: 'Bill Requested',
          bg: 'bg-purple-50 text-purple-700 border-purple-200',
          indicator: 'bg-purple-500',
          dotBg: 'bg-purple-500',
        };
      case 'cleaning':
        return {
          label: 'Cleaning',
          bg: 'bg-gray-100 text-gray-700 border-gray-200',
          indicator: 'bg-gray-400',
          dotBg: 'bg-gray-400',
        };
      default:
        return {
          label: status,
          bg: 'bg-gray-50 text-subtext border-border',
          indicator: 'bg-gray-400',
          dotBg: 'bg-gray-400',
        };
    }
  };

  // Visual Chair Layout Generator for Floor Plan
  const renderVisualChairs = (capacity: number) => {
    const clamped = Math.max(1, Math.min(16, capacity));
    const dots = Array.from({ length: clamped });

    return (
      <div className="flex items-center justify-center gap-1 my-1">
        {dots.map((_, i) => (
          <div
            key={i}
            className="w-2 h-2 rounded-full bg-forest/30 border border-forest/50"
            title={`Seat #${i + 1}`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-heading">Table Arrangement & QR Floor Management</h1>
          <p className="text-xs text-subtext mt-0.5">
            Organize dining floor layout, seating capacities, instant testing links, and scannable QR standees
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* View Mode Toggle */}
          <div className="flex items-center bg-surface border border-border rounded-lg p-0.5 shadow-xs">
            <button
              onClick={() => setViewMode('grid')}
              title="Card Grid View"
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1 transition-all ${
                viewMode === 'grid'
                  ? 'bg-forest text-white shadow-xs'
                  : 'text-subtext hover:text-heading hover:bg-canvas'
              }`}
            >
              <LayoutGrid size={13} />
              <span className="hidden sm:inline">Grid</span>
            </button>
            <button
              onClick={() => setViewMode('floor_plan')}
              title="Visual Floor Plan Layout"
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1 transition-all ${
                viewMode === 'floor_plan'
                  ? 'bg-forest text-white shadow-xs'
                  : 'text-subtext hover:text-heading hover:bg-canvas'
              }`}
            >
              <UtensilsCrossed size={13} />
              <span className="hidden sm:inline">Floor Plan</span>
            </button>
            <button
              onClick={() => setViewMode('list')}
              title="Table Roster List"
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1 transition-all ${
                viewMode === 'list'
                  ? 'bg-forest text-white shadow-xs'
                  : 'text-subtext hover:text-heading hover:bg-canvas'
              }`}
            >
              <List size={13} />
              <span className="hidden sm:inline">List</span>
            </button>
          </div>

          <button
            onClick={() => setIsAddAreaOpen(true)}
            className="px-3 py-1.5 bg-surface border border-border text-heading rounded-lg text-xs font-semibold hover:bg-canvas shadow-xs flex items-center gap-1.5"
          >
            <Layers size={14} className="text-forest" />
            <span>+ Add Section</span>
          </button>

          <button
            onClick={() => {
              setEditingTable(null);
              setTableNumber('');
              setSeatingCapacity('4');
              setAreaId(areas.length > 0 ? areas[0].id : undefined);
              setTableStatus('available');
              setIsAddTableOpen(true);
            }}
            className="px-3.5 py-1.5 bg-terracotta hover:bg-terracotta-hover text-white rounded-lg text-xs font-bold transition-all shadow-xs flex items-center gap-1.5"
          >
            <Plus size={14} />
            <span>+ Add Table</span>
          </button>
        </div>
      </div>

      {/* Floor Overview Metric Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
        <div className="p-3.5 rounded-xl bg-surface border border-border shadow-xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-forest/10 text-forest flex items-center justify-center shrink-0">
            <UtensilsCrossed size={18} />
          </div>
          <div>
            <span className="text-[10px] text-subtext font-bold uppercase tracking-wider block">
              Total Tables
            </span>
            <span className="text-lg font-bold text-heading leading-tight">
              {tables.length} <span className="text-xs text-subtext font-normal">Tables</span>
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-surface border border-border shadow-xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-status-success flex items-center justify-center shrink-0">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <span className="text-[10px] text-subtext font-bold uppercase tracking-wider block">
              Available Now
            </span>
            <span className="text-lg font-bold text-status-success leading-tight">
              {tables.filter((t) => t.status === 'available').length} <span className="text-xs text-subtext font-normal">Ready</span>
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-surface border border-border shadow-xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Clock size={18} />
          </div>
          <div>
            <span className="text-[10px] text-subtext font-bold uppercase tracking-wider block">
              Occupied Tables
            </span>
            <span className="text-lg font-bold text-amber-800 leading-tight">
              {tables.filter((t) => t.status === 'occupied').length} <span className="text-xs text-subtext font-normal">Active</span>
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-surface border border-border shadow-xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <Users size={18} />
          </div>
          <div>
            <span className="text-[10px] text-subtext font-bold uppercase tracking-wider block">
              Seating Capacity
            </span>
            <span className="text-lg font-bold text-heading leading-tight">
              {totalSeats} <span className="text-xs text-subtext font-normal">Seats</span>
            </span>
            <div className="text-[10px] text-subtext">
              {occupiedSeats} seated • {availableSeats} free
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-surface border border-border shadow-xs flex items-center gap-3 col-span-2 sm:col-span-4 lg:col-span-1">
          <div className="w-9 h-9 rounded-lg bg-terracotta/10 text-terracotta flex items-center justify-center shrink-0">
            <IndianRupee size={18} />
          </div>
          <div>
            <span className="text-[10px] text-subtext font-bold uppercase tracking-wider block">
              Live Table Tabs
            </span>
            <span className="text-lg font-bold text-heading leading-tight">
              {formatCurrency(totalActiveRevenue)}
            </span>
            <span className="text-[10px] text-emerald-600 font-semibold block">
              Active Dining Bills
            </span>
          </div>
        </div>
      </div>

      {/* Floor Sections Bar & Filters */}
      <div className="space-y-3">
        {/* Section Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar border-b border-border">
          <button
            onClick={() => setActiveAreaId('all')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
              activeAreaId === 'all'
                ? 'bg-forest text-white shadow-xs'
                : 'bg-surface border border-border text-subtext hover:bg-canvas'
            }`}
          >
            <span>All Sections</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20">
              {tables.length}
            </span>
          </button>

          {areas.map((a) => {
            const count = tables.filter((t) => t.area_id === a.id).length;
            const areaCapacity = tables
              .filter((t) => t.area_id === a.id)
              .reduce((s, t) => s + (t.seating_capacity || 0), 0);
            return (
              <button
                key={a.id}
                onClick={() => setActiveAreaId(a.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                  activeAreaId === a.id
                    ? 'bg-forest text-white shadow-xs'
                    : 'bg-surface border border-border text-subtext hover:bg-canvas'
                }`}
              >
                <span>{a.name}</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20">
                  {count} tables • {areaCapacity} seats
                </span>
              </button>
            );
          })}
        </div>

        {/* Filter and Search row */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Status filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
            {[
              { key: 'all', label: 'All Statuses' },
              { key: 'available', label: 'Available' },
              { key: 'occupied', label: 'Occupied' },
              { key: 'awaiting_service', label: 'Awaiting Service' },
              { key: 'cleaning', label: 'Cleaning' },
            ].map((st) => (
              <button
                key={st.key}
                onClick={() => setStatusFilter(st.key)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  statusFilter === st.key
                    ? 'bg-terracotta text-white font-semibold shadow-xs'
                    : 'bg-surface border border-border text-subtext hover:bg-canvas'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative min-w-[220px]">
            <input
              type="text"
              placeholder="Search table number or section..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs py-1.5 pl-3 pr-8 bg-surface border border-border rounded-lg text-heading focus:outline-none focus:ring-2 focus:ring-forest shadow-xs"
            />
          </div>
        </div>
      </div>

      {/* Main Content Area based on View Mode */}
      {filteredTables.length === 0 ? (
        <Card className="py-16 text-center text-xs text-subtext">
          <UtensilsCrossed size={36} className="mx-auto opacity-30 mb-2" />
          <p className="font-semibold text-sm text-heading">No dining tables found</p>
          <p className="mt-0.5">Adjust your section or status filters, or click "+ Add Table" to configure one.</p>
        </Card>
      ) : viewMode === 'floor_plan' ? (
        /* ========================================================================= */
        /* VIEW 1: VISUAL FLOOR PLAN LAYOUT                                         */
        /* ========================================================================= */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Floor Plan Canvas */}
          <div className="lg:col-span-2 bg-[#F6F7F5] border border-border rounded-2xl p-6 min-h-[520px] shadow-inner relative overflow-hidden">
            {/* Floor Canvas Grid Texture */}
            <div
              className="absolute inset-0 opacity-[0.03] pointer-events-none"
              style={{
                backgroundImage:
                  'radial-gradient(#203829 1.5px, transparent 1.5px), radial-gradient(#203829 1.5px, #F6F7F5 1.5px)',
                backgroundSize: '24px 24px',
              }}
            />

            {/* Floor Plan Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-border/80">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-heading">Visual Floor Layout</span>
                <span className="text-[10px] text-subtext bg-white px-2 py-0.5 rounded-full border border-border">
                  Click any table to open inspector & direct links
                </span>
              </div>

              <div className="flex items-center gap-3 text-[10px] font-medium text-subtext">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-status-success" /> Available
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Occupied
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Service
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-gray-400" /> Cleaning
                </span>
              </div>
            </div>

            {/* Visual Floor Table Arrangement Matrix */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 relative z-10">
              {filteredTables.map((table) => {
                const badge = getStatusBadge(table.status);
                const isOccupied = table.status === 'occupied';
                const isSelected = inspectedTable?.id === table.id;
                const session = table.current_session;

                return (
                  <div
                    key={table.id}
                    onClick={() => setInspectedTable(table)}
                    className={`cursor-pointer group relative p-4 rounded-2xl border transition-all duration-200 flex flex-col items-center justify-center text-center ${
                      isSelected
                        ? 'bg-surface border-forest ring-2 ring-forest shadow-elevated scale-[1.02]'
                        : isOccupied
                        ? 'bg-amber-50/70 border-amber-300 hover:border-amber-400 shadow-sm'
                        : 'bg-surface border-border hover:border-gray-400 shadow-xs'
                    }`}
                  >
                    {/* Status Beacon */}
                    <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                      <span className={`w-2 h-2 rounded-full ${badge.dotBg} animate-pulse`} />
                    </div>

                    {/* Section Pill */}
                    <span className="text-[9px] font-bold text-forest/70 uppercase tracking-wider mb-1 truncate max-w-[100px]">
                      {table.area?.name || 'Main Hall'}
                    </span>

                    {/* Physical Table Disk Representation */}
                    <div
                      className={`w-16 h-16 rounded-2xl border-2 flex flex-col items-center justify-center my-1 transition-all ${
                        isOccupied
                          ? 'border-amber-400 bg-amber-100/60 text-amber-950 font-bold'
                          : 'border-forest/20 bg-forest/5 text-forest font-bold group-hover:border-forest/40'
                      }`}
                    >
                      <span className="text-sm font-extrabold tracking-tight">
                        {table.table_number}
                      </span>
                      <span className="text-[10px] font-medium opacity-80">
                        {table.seating_capacity} Seats
                      </span>
                    </div>

                    {/* Visual Chairs representation */}
                    {renderVisualChairs(table.seating_capacity)}

                    {/* Status / Live Total */}
                    {isOccupied && session?.total_amount ? (
                      <span className="mt-1 text-[11px] font-bold text-amber-900 bg-amber-200/60 px-2 py-0.5 rounded-md">
                        {formatCurrency(session.total_amount)}
                      </span>
                    ) : (
                      <span className={`mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.bg}`}>
                        {badge.label}
                      </span>
                    )}

                    {/* Quick Hint */}
                    <span className="text-[9px] text-gray-400 group-hover:text-forest mt-1 flex items-center gap-0.5">
                      <span>Inspect</span>
                      <ChevronRight size={10} />
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Interactive Table Inspector & Action Drawer */}
          <div className="bg-surface border border-border rounded-2xl p-5 shadow-card flex flex-col justify-between">
            {inspectedTable ? (
              <div className="space-y-4">
                {/* Header */}
                <div className="flex items-start justify-between pb-3 border-b border-border">
                  <div>
                    <span className="text-[10px] font-bold text-forest bg-forest/10 px-2.5 py-0.5 rounded-md uppercase tracking-wider">
                      {inspectedTable.area?.name || 'Main Hall'}
                    </span>
                    <h2 className="text-xl font-black text-heading mt-1">
                      Table {inspectedTable.table_number}
                    </h2>
                    <span className="text-xs text-subtext">
                      Seating Capacity: <strong className="text-heading">{inspectedTable.seating_capacity} Guests</strong>
                    </span>
                  </div>

                  <button
                    onClick={() => setInspectedTable(null)}
                    className="p-1 text-subtext hover:text-heading hover:bg-canvas rounded-lg"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Seating Capacity Quick Adjustment Widget */}
                <div className="p-3 bg-canvas rounded-xl border border-border">
                  <div className="flex items-center justify-between text-xs font-semibold text-heading mb-2">
                    <span className="flex items-center gap-1.5">
                      <Users size={14} className="text-forest" />
                      <span>Adjust Seating Capacity</span>
                    </span>
                    <span className="text-forest font-bold text-sm">
                      {inspectedTable.seating_capacity} Seats
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleQuickCapacityChange(inspectedTable, -1)}
                      className="flex-1 py-1 px-2 bg-surface border border-border hover:bg-gray-50 rounded-lg text-xs font-bold text-heading shadow-xs"
                    >
                      - 1 Seat
                    </button>
                    <button
                      onClick={() => handleQuickCapacityChange(inspectedTable, 1)}
                      className="flex-1 py-1 px-2 bg-surface border border-border hover:bg-gray-50 rounded-lg text-xs font-bold text-heading shadow-xs"
                    >
                      + 1 Seat
                    </button>
                    <button
                      onClick={() => handleOpenEditTable(inspectedTable)}
                      className="py-1 px-2.5 bg-forest text-white rounded-lg text-xs font-semibold hover:bg-forest-light"
                    >
                      Preset
                    </button>
                  </div>
                </div>

                {/* Table Status Switcher */}
                <div>
                  <label className="text-[10px] font-bold text-subtext uppercase tracking-wider block mb-1.5">
                    Live Operational Status
                  </label>
                  <select
                    value={inspectedTable.status}
                    onChange={(e) => handleQuickStatusChange(inspectedTable, e.target.value)}
                    className={`w-full text-xs font-bold p-2.5 rounded-xl border cursor-pointer focus:outline-none ${
                      getStatusBadge(inspectedTable.status).bg
                    }`}
                  >
                    <option value="available">Available (Ready for Guests)</option>
                    <option value="occupied">Occupied (Guest Seated)</option>
                    <option value="awaiting_service">Awaiting Service Call</option>
                    <option value="awaiting_payment">Awaiting Bill Payment</option>
                    <option value="cleaning">Cleaning / Sanitizing</option>
                  </select>
                </div>

                {/* Active Session & Bill Card if Occupied */}
                {inspectedTable.status === 'occupied' && inspectedTable.current_session && (
                  <div className="p-3.5 bg-amber-50/70 border border-amber-300 rounded-xl space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-amber-950">
                      <span>Active Dining Session</span>
                      <span className="font-mono text-[10px] bg-amber-200/80 px-2 py-0.5 rounded">
                        {inspectedTable.current_session.session_code}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-amber-200">
                      <span className="text-subtext">Orders Placed:</span>
                      <span className="font-semibold text-heading">
                        {inspectedTable.current_session.orders?.length || 0} Orders
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm font-extrabold text-heading pt-1 border-t border-amber-200">
                      <span>Current Bill Total:</span>
                      <span className="text-forest">
                        {formatCurrency(inspectedTable.current_session.total_amount || 0)}
                      </span>
                    </div>
                    <button
                      onClick={() => handleCloseSession(inspectedTable.id)}
                      className="w-full mt-2 py-1.5 px-3 bg-surface border border-amber-300 hover:bg-amber-100 text-amber-900 rounded-lg text-xs font-bold transition-colors"
                    >
                      Settle Bill & Free Table
                    </button>
                  </div>
                )}

                {/* Direct Customer Ordering Link & Texting Controls (User Requirement) */}
                <div className="p-3 bg-canvas rounded-xl border border-border space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-subtext uppercase tracking-wider">
                      Customer Link (Text / WhatsApp)
                    </span>
                    <span className="text-[10px] text-emerald-600 font-semibold">Active & Live</span>
                  </div>

                  <input
                    type="text"
                    readOnly
                    value={getCustomerLink(inspectedTable)}
                    className="w-full text-[11px] p-2 bg-surface border border-border rounded-lg font-mono text-heading select-all"
                  />

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {/* Copy Link Button */}
                    <button
                      onClick={() => handleCopyLink(inspectedTable, 'inspector')}
                      className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs border ${
                        copiedInspectorLink
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-surface border-border text-heading hover:bg-canvas'
                      }`}
                    >
                      {copiedInspectorLink ? <Check size={14} /> : <Copy size={14} className="text-forest" />}
                      <span>{copiedInspectorLink ? 'Copied Link!' : 'Copy Link'}</span>
                    </button>

                    {/* Open in New Tab for Testing */}
                    <button
                      onClick={() => handleOpenCustomerLink(inspectedTable)}
                      className="py-2 px-2 bg-forest hover:bg-forest-light text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                    >
                      <ExternalLink size={14} />
                      <span>Test Menu</span>
                    </button>
                  </div>

                  {/* WhatsApp Text Button */}
                  <button
                    onClick={() => handleOpenWhatsAppShare(inspectedTable)}
                    className="w-full py-1.5 px-3 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <MessageSquare size={14} className="text-emerald-600" />
                    <span>Send Link via WhatsApp</span>
                  </button>
                </div>

                {/* QR Standee & Details Trigger */}
                <button
                  onClick={() => handleOpenQrModal(inspectedTable)}
                  className="w-full py-2.5 bg-terracotta hover:bg-terracotta-hover text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-xs"
                >
                  <QrCode size={16} />
                  <span>View & Print Standee QR Code</span>
                </button>
              </div>
            ) : (
              <div className="py-16 text-center text-subtext my-auto">
                <UtensilsCrossed size={36} className="mx-auto opacity-30 mb-2" />
                <h4 className="font-bold text-sm text-heading">Table Inspector</h4>
                <p className="text-xs text-subtext max-w-xs mx-auto mt-1">
                  Click on any table in the floor plan to inspect guest session details, adjust capacity, copy links, or open customer menu.
                </p>
              </div>
            )}

            {inspectedTable && (
              <div className="pt-3 border-t border-border flex items-center justify-between text-xs text-subtext">
                <button
                  onClick={() => handleOpenEditTable(inspectedTable)}
                  className="text-forest font-semibold hover:underline flex items-center gap-1"
                >
                  <Edit2 size={12} />
                  <span>Edit Details</span>
                </button>

                <button
                  onClick={() => handleDeleteTable(inspectedTable)}
                  className="text-status-error font-semibold hover:underline flex items-center gap-1"
                >
                  <Trash2 size={12} />
                  <span>Delete Table</span>
                </button>
              </div>
            )}
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        /* ========================================================================= */
        /* VIEW 2: OPERATIONAL CARD GRID                                            */
        /* ========================================================================= */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredTables.map((table) => {
            const badge = getStatusBadge(table.status);
            const isOccupied = table.status === 'occupied';
            const isCopied = copiedTableId === table.id;
            const session = table.current_session;

            return (
              <div
                key={table.id}
                className={`bg-surface rounded-2xl border p-4 shadow-card hover:border-gray-300 transition-all flex flex-col justify-between ${
                  isOccupied ? 'border-amber-300 ring-1 ring-amber-100' : 'border-border'
                }`}
              >
                {/* Card Top: Area tag & Edit/Delete */}
                <div>
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/80">
                    <span className="text-[10px] font-bold text-forest bg-forest/5 px-2 py-0.5 rounded-md truncate max-w-[150px]">
                      {table.area?.name || 'Main Dining Hall'}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        title="Edit Table Details"
                        onClick={() => handleOpenEditTable(table)}
                        className="p-1 text-subtext hover:text-heading hover:bg-canvas rounded-md transition-colors"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        title="Delete Table"
                        onClick={() => handleDeleteTable(table)}
                        className="p-1 text-subtext hover:text-status-error hover:bg-rose-50 rounded-md transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Table Header: Table Number & Seating Capacity Controls */}
                  <div className="flex items-start justify-between gap-2 mt-1">
                    <div>
                      <h3 className="text-base font-extrabold text-heading tracking-tight">
                        Table {table.table_number}
                      </h3>
                      {/* Seating capacity widget with +/- buttons */}
                      <div className="flex items-center gap-1.5 mt-1 text-xs text-subtext font-medium">
                        <span className="flex items-center gap-1 bg-canvas border border-border px-2 py-0.5 rounded-md text-[11px] text-heading font-semibold">
                          <Users size={12} className="text-forest" />
                          <span>{table.seating_capacity} Seats</span>
                        </span>
                        {/* Quick +/- capacity adjustment */}
                        <div className="flex items-center border border-border rounded-md bg-canvas overflow-hidden">
                          <button
                            title="Decrease capacity"
                            onClick={() => handleQuickCapacityChange(table, -1)}
                            className="px-1.5 py-0.5 text-[10px] font-bold text-subtext hover:text-heading hover:bg-white"
                          >
                            -
                          </button>
                          <button
                            title="Increase capacity"
                            onClick={() => handleQuickCapacityChange(table, 1)}
                            className="px-1.5 py-0.5 text-[10px] font-bold text-subtext hover:text-heading hover:bg-surface border-l border-border"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Quick status dropdown */}
                    <div className="relative">
                      <select
                        value={table.status}
                        onChange={(e) => handleQuickStatusChange(table, e.target.value)}
                        className={`text-[10px] font-bold px-2 py-1 rounded-full border cursor-pointer focus:outline-none ${badge.bg}`}
                      >
                        <option value="available">Available</option>
                        <option value="occupied">Occupied</option>
                        <option value="awaiting_service">Awaiting Service</option>
                        <option value="awaiting_payment">Awaiting Bill</option>
                        <option value="cleaning">Cleaning</option>
                      </select>
                    </div>
                  </div>

                  {/* Active Session Info if Occupied */}
                  {isOccupied && session && (
                    <div className="mt-3 p-2.5 rounded-xl bg-amber-50/60 border border-amber-200/80 text-[11px] space-y-1">
                      <div className="flex items-center justify-between text-amber-900 font-semibold">
                        <span className="text-[10px] text-amber-700 font-mono">
                          {session.session_code}
                        </span>
                        <span>
                          {session.orders?.length || 0} {(session.orders?.length === 1 ? 'Order' : 'Orders')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs font-bold text-heading pt-1 border-t border-amber-200/60">
                        <span>Current Bill</span>
                        <span className="text-forest">
                          {formatCurrency(session.total_amount || 0)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Card Actions: Copy Link, Open in Tab, QR Standee */}
                <div className="mt-4 pt-3 border-t border-border space-y-2">
                  {/* Direct Link Sharing Row (Strict user requirement) */}
                  <div className="grid grid-cols-2 gap-1.5">
                    {/* Copy Link Button */}
                    <button
                      onClick={() => handleCopyLink(table, 'card')}
                      className={`w-full py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-xs border ${
                        isCopied
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-surface border-border text-heading hover:bg-canvas'
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check size={13} />
                          <span>Copied Link!</span>
                        </>
                      ) : (
                        <>
                          <Copy size={13} className="text-forest" />
                          <span>Copy Link</span>
                        </>
                      )}
                    </button>

                    {/* Open in New Tab for Testing */}
                    <button
                      onClick={() => handleOpenCustomerLink(table)}
                      title="Open Customer QR Menu in New Tab for Testing"
                      className="w-full py-1.5 px-2 bg-canvas hover:bg-surface border border-border text-heading rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                    >
                      <ExternalLink size={13} className="text-terracotta" />
                      <span>Test Menu</span>
                    </button>
                  </div>

                  {/* QR Standee & WhatsApp Action */}
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleOpenQrModal(table)}
                      className="flex-1 py-1.5 px-2.5 bg-forest hover:bg-forest-light text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                    >
                      <QrCode size={13} />
                      <span>View / Print QR</span>
                    </button>

                    <button
                      onClick={() => handleOpenWhatsAppShare(table)}
                      title="Share link via WhatsApp / SMS"
                      className="p-1.5 bg-surface border border-border text-subtext hover:text-emerald-600 hover:border-emerald-300 rounded-lg transition-colors"
                    >
                      <Share2 size={14} />
                    </button>

                    {isOccupied && (
                      <button
                        onClick={() => handleCloseSession(table.id)}
                        title="Free table & close session"
                        className="py-1.5 px-2 text-[11px] font-bold text-status-error bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 transition-colors"
                      >
                        Free
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ========================================================================= */
        /* VIEW 3: COMPACT TABLE ROSTER LIST                                        */
        /* ========================================================================= */
        <Card className="p-0 overflow-hidden shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-canvas border-b border-border text-subtext font-bold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Table</th>
                  <th className="py-3 px-4">Section</th>
                  <th className="py-3 px-4">Capacity</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Active Bill</th>
                  <th className="py-3 px-4">Direct Customer Link</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredTables.map((table) => {
                  const badge = getStatusBadge(table.status);
                  const isOccupied = table.status === 'occupied';
                  const isCopied = copiedTableId === table.id;

                  return (
                    <tr key={table.id} className="hover:bg-canvas/50 transition-colors">
                      <td className="py-3 px-4 font-extrabold text-heading">
                        Table {table.table_number}
                      </td>
                      <td className="py-3 px-4 text-subtext font-medium">
                        {table.area?.name || 'Main Hall'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-heading">
                            {table.seating_capacity} Seats
                          </span>
                          <div className="flex items-center border border-border rounded bg-white overflow-hidden text-[9px]">
                            <button
                              onClick={() => handleQuickCapacityChange(table, -1)}
                              className="px-1 hover:bg-canvas"
                            >
                              -
                            </button>
                            <button
                              onClick={() => handleQuickCapacityChange(table, 1)}
                              className="px-1 hover:bg-canvas border-l border-border"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={table.status}
                          onChange={(e) => handleQuickStatusChange(table, e.target.value)}
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border cursor-pointer focus:outline-none ${badge.bg}`}
                        >
                          <option value="available">Available</option>
                          <option value="occupied">Occupied</option>
                          <option value="awaiting_service">Awaiting Service</option>
                          <option value="awaiting_payment">Awaiting Bill</option>
                          <option value="cleaning">Cleaning</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 font-semibold">
                        {isOccupied && table.current_session?.total_amount ? (
                          <span className="text-forest font-bold">
                            {formatCurrency(table.current_session.total_amount)}
                          </span>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleCopyLink(table, 'card')}
                            className={`px-2 py-1 rounded text-[11px] font-semibold border flex items-center gap-1 transition-all ${
                              isCopied
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-surface border-border hover:bg-canvas text-heading'
                            }`}
                          >
                            {isCopied ? <Check size={11} /> : <Copy size={11} className="text-forest" />}
                            <span>{isCopied ? 'Copied' : 'Copy'}</span>
                          </button>
                          <button
                            onClick={() => handleOpenCustomerLink(table)}
                            title="Test Menu in New Tab"
                            className="px-2 py-1 rounded text-[11px] font-semibold bg-canvas hover:bg-surface border border-border text-heading flex items-center gap-1"
                          >
                            <ExternalLink size={11} className="text-terracotta" />
                            <span>Test</span>
                          </button>
                          <button
                            onClick={() => handleOpenWhatsAppShare(table)}
                            title="Share via WhatsApp"
                            className="p-1 rounded text-subtext hover:text-emerald-600 border border-border"
                          >
                            <Share2 size={12} />
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenQrModal(table)}
                            className="p-1 text-forest hover:bg-forest/10 rounded"
                            title="View / Print QR"
                          >
                            <QrCode size={15} />
                          </button>
                          <button
                            onClick={() => handleOpenEditTable(table)}
                            className="p-1 text-subtext hover:text-heading hover:bg-canvas rounded"
                            title="Edit Table"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={() => handleDeleteTable(table)}
                            className="p-1 text-subtext hover:text-status-error hover:bg-rose-50 rounded"
                            title="Delete Table"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* QR Code Standee & Direct Sharing Modal */}
      {selectedQrTable && (
        <Modal
          isOpen={true}
          onClose={() => setSelectedQrTable(null)}
          title={`Table ${selectedQrTable.table_number} QR Standee & Direct Link`}
          description="Scan with any smartphone camera or copy the direct link for texting/testing."
        >
          <div className="pt-2 text-center space-y-4">
            {/* Direct Link Copy & Test Box */}
            <div className="p-3 bg-canvas rounded-xl border border-border text-left">
              <label className="text-[10px] font-bold text-subtext uppercase tracking-wider block mb-1">
                Direct Customer Ordering Link (For WhatsApp / SMS / Testing)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={getCustomerLink(selectedQrTable)}
                  className="flex-1 text-xs p-2 bg-surface border border-border rounded-lg text-heading font-mono select-all"
                />
                <button
                  onClick={handleCopyModalLink}
                  className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1 transition-all shadow-xs ${
                    copiedModalLink
                      ? 'bg-emerald-600 text-white'
                      : 'bg-forest hover:bg-forest-light text-white'
                  }`}
                >
                  {copiedModalLink ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedModalLink ? 'Copied!' : 'Copy'}</span>
                </button>
                <button
                  onClick={() => handleOpenCustomerLink(selectedQrTable)}
                  title="Open customer menu in new tab"
                  className="p-2 bg-surface border border-border text-subtext hover:text-heading rounded-lg"
                >
                  <ExternalLink size={15} />
                </button>
              </div>
            </div>

            {/* Print Standee Container */}
            <div
              id="printable-qr-section"
              className="p-6 bg-surface border-2 border-border rounded-2xl max-w-xs mx-auto shadow-sm text-center relative"
            >
              <div className="mb-2">
                <span className="text-xs font-bold text-forest uppercase tracking-wider block">
                  {activeRestaurant?.name || 'TableFlow Restaurant'}
                </span>
                <span className="text-sm font-extrabold text-white bg-terracotta px-4 py-1 rounded-full inline-block mt-1.5 shadow-xs">
                  Table {selectedQrTable.table_number}
                </span>
                <span className="text-[10px] text-subtext block mt-1.5 font-medium">
                  {selectedQrTable.area?.name || 'Main Hall'} • Seating for {selectedQrTable.seating_capacity} Guests
                </span>
              </div>

              {/* QR Preview */}
              {qrDataUrl && (
                <div className="my-3 flex justify-center">
                  <img
                    src={qrDataUrl}
                    alt={`Table ${selectedQrTable.table_number} QR Code`}
                    className="w-52 h-52 border border-border p-2 rounded-2xl shadow-xs bg-white"
                  />
                </div>
              )}

              <p className="text-xs font-bold text-heading">
                Scan with smartphone camera to view menu & order
              </p>
              <p className="text-[10px] text-subtext mt-1">
                Contactless Dining • Powered by TableFlow QR
              </p>
            </div>

            {/* Action Buttons: WhatsApp, PNG, Print */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border">
              <button
                onClick={() => handleOpenWhatsAppShare(selectedQrTable)}
                className="py-2.5 px-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
              >
                <MessageSquare size={14} className="text-emerald-600" />
                <span>WhatsApp</span>
              </button>

              <a
                href={qrDataUrl}
                download={`Table-${selectedQrTable.table_number}-QR.png`}
                className="py-2.5 px-2 bg-surface border border-border text-heading rounded-xl text-xs font-semibold hover:bg-canvas flex items-center justify-center gap-1.5 transition-colors shadow-xs"
              >
                <Download size={14} />
                <span>Download PNG</span>
              </a>

              <button
                onClick={handlePrint}
                className="py-2.5 px-2 bg-forest hover:bg-forest-light text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
              >
                <Printer size={14} />
                <span>Print Standee</span>
              </button>
            </div>

            <button
              onClick={() => handleRegenerateQr(selectedQrTable.id)}
              className="text-[11px] text-status-error hover:underline flex items-center justify-center gap-1 mx-auto pt-1"
            >
              <RefreshCw size={11} />
              <span>Revoke and regenerate new secure QR token</span>
            </button>
          </div>
        </Modal>
      )}

      {/* Add / Edit Table Modal */}
      {(isAddTableOpen || isEditTableOpen) && (
        <Modal
          isOpen={true}
          onClose={() => {
            setIsAddTableOpen(false);
            setIsEditTableOpen(false);
            setEditingTable(null);
          }}
          title={editingTable ? `Edit Table ${editingTable.table_number}` : 'Add New Dining Table'}
          description="Configure table number, floor section, and seating capacity."
        >
          <div className="space-y-4 pt-2">
            <div>
              <label className="text-xs font-semibold text-heading block mb-1">
                Floor Section / Area
              </label>
              <select
                value={areaId}
                onChange={(e) => setAreaId(Number(e.target.value))}
                className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-forest"
              >
                <option value="">Default Dining Hall</option>
                {areas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-heading block mb-1">
                Table Number / Label
              </label>
              <input
                type="text"
                placeholder="e.g. T-05, Booth 3, or Rooftop-1"
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-forest"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-heading block mb-1">
                Seating Capacity
              </label>
              {/* Capacity Presets */}
              <div className="grid grid-cols-4 gap-2 mb-2">
                {[
                  { label: '2 Seats', val: '2' },
                  { label: '4 Seats', val: '4' },
                  { label: '6 Seats', val: '6' },
                  { label: '8 Seats', val: '8' },
                ].map((cap) => (
                  <button
                    key={cap.val}
                    type="button"
                    onClick={() => setSeatingCapacity(cap.val)}
                    className={`py-1.5 text-xs font-bold rounded-lg border transition-all ${
                      seatingCapacity === cap.val
                        ? 'border-forest bg-forest text-white shadow-xs'
                        : 'border-border bg-surface text-heading hover:bg-canvas'
                    }`}
                  >
                    {cap.label}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min="1"
                max="50"
                value={seatingCapacity}
                onChange={(e) => setSeatingCapacity(e.target.value)}
                placeholder="Or enter custom number of seats..."
                className="w-full text-xs p-2 bg-canvas border border-border rounded-xl"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-heading block mb-1">
                Initial Table Status
              </label>
              <select
                value={tableStatus}
                onChange={(e) => setTableStatus(e.target.value)}
                className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl"
              >
                <option value="available">Available (Ready for guests)</option>
                <option value="occupied">Occupied</option>
                <option value="cleaning">Cleaning / Reserved</option>
              </select>
            </div>

            <button
              onClick={handleSaveTable}
              className="w-full py-2.5 bg-terracotta hover:bg-terracotta-hover text-white text-xs font-bold rounded-xl transition-all shadow-xs"
            >
              {editingTable ? 'Save Changes' : 'Create Table & Generate QR'}
            </button>
          </div>
        </Modal>
      )}

      {/* Add Area Modal */}
      {isAddAreaOpen && (
        <Modal
          isOpen={true}
          onClose={() => setIsAddAreaOpen(false)}
          title="Add New Dining Section / Floor Area"
          description="Group tables by physical floor area (e.g. Garden, Balcony, Family Room)."
        >
          <div className="space-y-4 pt-2">
            <div>
              <label className="text-xs font-semibold text-heading block mb-1">
                Section Name
              </label>
              <input
                type="text"
                placeholder="e.g. Rooftop Terrace or VIP Private Dining"
                value={areaName}
                onChange={(e) => setAreaName(e.target.value)}
                className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-forest"
              />
            </div>

            <button
              onClick={handleSaveArea}
              className="w-full py-2.5 bg-forest hover:bg-forest-light text-white text-xs font-bold rounded-xl transition-all shadow-xs"
            >
              Save Floor Section
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};

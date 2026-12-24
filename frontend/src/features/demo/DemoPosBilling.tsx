import React, { useState } from 'react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  Download,
  Receipt,
  CreditCard,
  Banknote,
  Smartphone,
} from 'lucide-react';
import {
  DEMO_MENU_ITEMS,
  DemoPaymentMethod,
  DemoTableStatus,
  calculateDemoOrderTotals,
  useDemoStore,
} from '../../stores/demoStore';
import { formatCurrency } from '../../utils/format';
import { toast } from '../../components/common/Toast';

function getTableStatusPill(status: DemoTableStatus) {
  switch (status) {
    case 'available':
      return 'bg-surface-secondary text-subtext border-border';
    case 'occupied':
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
    case 'preparing':
      return 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30';
    case 'ready_to_bill':
      return 'bg-terracotta-light text-terracotta border-terracotta/30';
    case 'paid':
      return 'bg-emerald-500/15 text-status-success border-emerald-500/30';
  }
}

export const DemoPosBilling: React.FC = () => {
  const {
    tables,
    orders,
    addPosItem,
    updatePosQty,
    removePosItem,
    applyTableDiscount,
    settleTableBill,
    closeTableSession,
  } = useDemoStore();

  const [selectedTableId, setSelectedTableId] = useState<number>(1);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [paymentMethod, setPaymentMethod] = useState<DemoPaymentMethod>('UPI');
  const [mobileView, setMobileView] = useState<'menu' | 'bill'>('bill');

  const selectedTable = tables.find((t) => t.id === selectedTableId) || tables[0];
  const tableOrders = orders.filter((o) => o.tableId === selectedTable.id);
  const unpaidOrders = tableOrders.filter((o) => !o.paid);
  const latestPaidOrder = tableOrders.find((o) => o.paid);
  const activeOrders = unpaidOrders.length > 0 ? unpaidOrders : latestPaidOrder ? [latestPaidOrder] : [];

  const totals = calculateDemoOrderTotals(activeOrders);
  const isPaidView = unpaidOrders.length === 0 && Boolean(latestPaidOrder);

  const categories = ['All', 'Starters', 'Mains & Rice', 'Breads & South Indian', 'Beverages'];
  const filteredItems = DEMO_MENU_ITEMS.filter((it) => {
    const matchCat = category === 'All' || it.category === category;
    const q = search.trim().toLowerCase();
    return matchCat && (!q || it.name.toLowerCase().includes(q));
  });

  const handleSettle = () => {
    if (unpaidOrders.length === 0) return;
    settleTableBill(selectedTable.id, paymentMethod);
    toast.success(`Payment of ${formatCurrency(totals.totalPayable)} recorded for ${selectedTable.number} via ${paymentMethod}.`);
  };

  const handleDownloadDemoReceipt = () => {
    const lines = activeOrders.flatMap((o) => o.items);
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Demo Receipt - ${selectedTable.number}</title><style>body{font-family:monospace;max-width:340px;margin:24px auto;padding:16px;border:1px dashed #38291F;color:#38291F;}h2,p{margin:4px 0;text-align:center;}.banner{background:#FFF9F0;border:1px solid #C77928;padding:6px;text-align:center;font-weight:bold;margin-bottom:10px;font-size:11px;}table{width:100%;border-collapse:collapse;margin:10px 0;font-size:12px;}td{padding:4px 0;} .r{text-align:right;} .tot{border-top:1px dashed #38291F;font-weight:bold;}</style></head><body><div class="banner">DEMO RECEIPT — NOT VALID FOR TAX PURPOSES</div><h2>The Olive Bistro</h2><p>Table ${selectedTable.number} • ${new Date().toLocaleString('en-IN')}</p><table>${lines
      .map((l) => `<tr><td>${l.qty}x ${l.name}</td><td class="r">₹${(l.price * l.qty).toFixed(2)}</td></tr>`)
      .join('')}<tr><td>Subtotal</td><td class="r">₹${totals.rawSubtotal.toFixed(2)}</td></tr>${
      totals.discountAmount > 0 ? `<tr><td>Discount (${totals.discountPct}%)</td><td class="r">-₹${totals.discountAmount.toFixed(2)}</td></tr>` : ''
    }<tr><td>Demo GST (5%)</td><td class="r">₹${totals.gstAmount.toFixed(2)}</td></tr><tr class="tot"><td>Total</td><td class="r">₹${totals.totalPayable.toFixed(2)}</td></tr></table><p>Method: ${latestPaidOrder?.paymentMethod || paymentMethod}</p><p class="banner" style="margin-top:12px;">DEMO RECEIPT — NOT VALID FOR TAX PURPOSES</p></body></html>`;

    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `demo-receipt-${selectedTable.number.toLowerCase()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Table Selector Strip */}
      <div className="bg-surface border border-border rounded-xl p-3.5">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-bold text-heading uppercase tracking-wider">
            Select Table Session
          </span>
          <div className="flex gap-1.5 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileView('menu')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                mobileView === 'menu' ? 'bg-forest text-white' : 'bg-canvas border border-border text-heading'
              }`}
            >
              Add Items
            </button>
            <button
              type="button"
              onClick={() => setMobileView('bill')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                mobileView === 'bill' ? 'bg-forest text-white' : 'bg-canvas border border-border text-heading'
              }`}
            >
              Bill ({formatCurrency(totals.totalPayable)})
            </button>
          </div>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {tables.map((t) => {
            const active = t.id === selectedTable.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTableId(t.id)}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  active
                    ? 'border-forest ring-1 ring-forest bg-surface-secondary/60'
                    : 'border-border bg-canvas hover:bg-surface-secondary/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-heading">{t.number}</span>
                  <span className="text-[10px] text-subtext">{t.capacity}P</span>
                </div>
                <span className={`mt-1.5 inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded border capitalize ${getTableStatusPill(t.status)}`}>
                  {t.status.replace(/_/g, ' ')}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column POS Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: POS Menu Items */}
        <div className={`lg:col-span-7 space-y-3 ${mobileView !== 'menu' ? 'hidden lg:block' : ''}`}>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtext" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search POS items..."
                className="w-full h-9 pl-8 pr-3 text-xs bg-surface border border-border rounded-lg text-heading"
              />
            </div>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`shrink-0 px-3 h-9 rounded-lg text-xs font-semibold border ${
                    category === c
                      ? 'bg-forest text-white border-forest'
                      : 'bg-surface text-heading border-border'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="bg-surface border border-border rounded-xl p-3 flex items-center gap-3 shadow-subtle"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  loading="lazy"
                  className="w-16 h-16 rounded-lg object-cover border border-border shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <span className="text-xs font-bold text-heading block truncate">{item.name}</span>
                  <span className="text-xs font-semibold text-terracotta tabular-nums">
                    {formatCurrency(item.price)}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={isPaidView}
                  onClick={() => addPosItem(selectedTable.id, item)}
                  className="h-8 px-3 rounded-lg bg-forest hover:bg-forest-hover text-white text-xs font-semibold disabled:opacity-40 shrink-0"
                >
                  + Add
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Active Table Bill & Payment Controls */}
        <div className={`lg:col-span-5 bg-surface border border-border rounded-xl p-5 space-y-4 ${mobileView !== 'bill' ? 'hidden lg:block' : ''}`}>
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h3 className="text-sm font-bold text-heading flex items-center gap-2">
                <Receipt size={16} className="text-terracotta" />
                <span>Table {selectedTable.number} Bill</span>
              </h3>
              <span className="text-[11px] text-subtext">{selectedTable.area} • {selectedTable.capacity} Seats</span>
            </div>
            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded border capitalize ${getTableStatusPill(selectedTable.status)}`}>
              {selectedTable.status.replace(/_/g, ' ')}
            </span>
          </div>

          {activeOrders.length === 0 ? (
            <div className="py-10 text-center text-xs text-subtext">
              No active order on {selectedTable.number}. Add items from the left to start a bill.
            </div>
          ) : (
            <>
              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {activeOrders.flatMap((o) =>
                  o.items.map((it) => (
                    <div key={it.lineId} className="flex items-center justify-between gap-2 text-xs bg-canvas p-2.5 rounded-lg border border-border">
                      <div className="min-w-0">
                        <span className="font-semibold text-heading block truncate">{it.name}</span>
                        <span className="text-[11px] text-subtext tabular-nums">
                          {formatCurrency(it.price)} × {it.qty} = {formatCurrency(it.price * it.qty)}
                        </span>
                      </div>
                      {!isPaidView && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => updatePosQty(selectedTable.id, it.lineId, -1)}
                            className="w-6 h-6 rounded border border-border bg-surface flex items-center justify-center text-heading"
                          >
                            <Minus size={11} />
                          </button>
                          <span className="w-5 text-center font-bold tabular-nums">{it.qty}</span>
                          <button
                            type="button"
                            onClick={() => updatePosQty(selectedTable.id, it.lineId, 1)}
                            className="w-6 h-6 rounded border border-border bg-surface flex items-center justify-center text-heading"
                          >
                            <Plus size={11} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removePosItem(selectedTable.id, it.lineId)}
                            className="p-1 text-subtext hover:text-status-error ml-1"
                            aria-label="Remove item"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {!isPaidView && (
                <div className="flex items-center justify-between text-xs pt-2 border-t border-border">
                  <span className="font-semibold text-subtext">Simulated Discount:</span>
                  <div className="flex gap-1.5">
                    {[0, 5, 10, 15].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => applyTableDiscount(selectedTable.id, pct)}
                        className={`px-2 py-1 rounded text-[11px] font-semibold border ${
                          totals.discountPct === pct
                            ? 'bg-terracotta text-white border-terracotta'
                            : 'bg-canvas text-heading border-border'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Totals Breakdown */}
              <div className="p-3.5 rounded-xl bg-canvas border border-border space-y-1.5 text-xs">
                <div className="flex justify-between text-subtext">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-heading">{formatCurrency(totals.rawSubtotal)}</span>
                </div>
                {totals.discountAmount > 0 && (
                  <div className="flex justify-between text-status-success font-semibold">
                    <span>Discount ({totals.discountPct}%)</span>
                    <span className="tabular-nums">- {formatCurrency(totals.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-subtext">
                  <span>Demonstration GST (5%)</span>
                  <span className="tabular-nums text-heading">{formatCurrency(totals.gstAmount)}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-heading pt-2 border-t border-border">
                  <span>Final Payable</span>
                  <span className="tabular-nums text-terracotta">{formatCurrency(totals.totalPayable)}</span>
                </div>
              </div>

              {isPaidView ? (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs space-y-1">
                    <div className="flex items-center gap-2 font-bold text-status-success">
                      <CheckCircle2 size={16} />
                      <span>Simulated Payment Completed ({latestPaidOrder?.paymentMethod})</span>
                    </div>
                    <p className="text-[11px] text-subtext">
                      DEMO RECEIPT — NOT VALID FOR TAX PURPOSES
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadDemoReceipt}
                      className="flex-1 h-10 rounded-lg border border-border bg-canvas hover:bg-surface-secondary text-heading text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <Download size={14} />
                      <span>Download Demo Receipt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => closeTableSession(selectedTable.id)}
                      className="flex-1 h-10 rounded-lg bg-forest hover:bg-forest-hover text-white text-xs font-semibold"
                    >
                      Close Table Session
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    {(
                      [
                        { id: 'UPI', icon: Smartphone },
                        { id: 'Cash', icon: Banknote },
                        { id: 'Card', icon: CreditCard },
                      ] as const
                    ).map((m) => {
                      const Icon = m.icon;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setPaymentMethod(m.id)}
                          className={`py-2 rounded-lg border font-semibold inline-flex items-center justify-center gap-1.5 ${
                            paymentMethod === m.id
                              ? 'bg-forest text-white border-forest'
                              : 'bg-canvas text-heading border-border'
                          }`}
                        >
                          <Icon size={13} />
                          <span>{m.id}</span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={handleSettle}
                    className="w-full h-10 rounded-lg bg-terracotta hover:bg-terracotta-hover text-white text-xs font-semibold transition-colors"
                  >
                    Record Simulated Payment ({formatCurrency(totals.totalPayable)})
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

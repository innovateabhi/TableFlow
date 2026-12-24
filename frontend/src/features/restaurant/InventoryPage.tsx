import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Boxes, Plus, AlertTriangle, Truck, Utensils, History } from 'lucide-react';
import api from '../../services/api';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { toast } from '../../components/common/Toast';
import { formatCurrency, formatDateTime } from '../../utils/format';
import { useAuthStore } from '../../stores/authStore';

export const InventoryPage: React.FC = () => {
  const { activeRestaurant } = useAuthStore();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'stock' | 'recipes' | 'suppliers' | 'movements'>('stock');

  // Ingredient Modal
  const [isIngModalOpen, setIsIngModalOpen] = useState(false);
  const [ingName, setIngName] = useState('');
  const [ingUnit, setIngUnit] = useState<'g' | 'kg' | 'ml' | 'l' | 'pcs'>('kg');
  const [openingStock, setOpeningStock] = useState('0');
  const [minStock, setMinStock] = useState('5');
  const [costPerUnit, setCostPerUnit] = useState('0');

  // Adjust Modal
  const [adjustingIng, setAdjustingIng] = useState<any | null>(null);
  const [adjType, setAdjType] = useState<'purchase' | 'wastage' | 'adjustment' | 'return'>('purchase');
  const [adjQty, setAdjQty] = useState('');
  const [adjNotes, setAdjNotes] = useState('');

  // Supplier Modal
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [supName, setSupName] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supEmail, setSupEmail] = useState('');

  // Purchase Modal
  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);
  const [purSupplierId, setPurSupplierId] = useState('');
  const [purIngId, setPurIngId] = useState('');
  const [purQty, setPurQty] = useState('');
  const [purCost, setPurCost] = useState('');
  const [purPaid, setPurPaid] = useState('0');

  // Recipe Modal
  const [isRecipeModalOpen, setIsRecipeModalOpen] = useState(false);
  const [recItemId, setRecItemId] = useState('');
  const [recIngId, setRecIngId] = useState('');
  const [recQty, setRecQty] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['inventory', activeRestaurant?.id],
    queryFn: async () => (await api.get('/inventory')).data,
  });

  const { data: menuData } = useQuery({
    queryKey: ['menu', activeRestaurant?.id],
    queryFn: async () => (await api.get('/menu')).data,
  });

  const ingredients = data?.ingredients || [];
  const lowStock = data?.low_stock || [];
  const movements = data?.movements || [];
  const recipes = data?.recipes || [];
  const suppliers = data?.suppliers || [];
  const purchases = data?.purchases || [];
  const allMenuItems = (menuData?.categories || []).flatMap((c: any) => c.items || []);

  const handleCreateIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/inventory/ingredients', {
        name: ingName.trim(),
        unit: ingUnit,
        opening_stock: parseFloat(openingStock) || 0,
        min_stock_level: parseFloat(minStock) || 0,
        cost_per_unit: parseFloat(costPerUnit) || 0,
      });
      toast.success('Ingredient added.');
      setIsIngModalOpen(false);
      setIngName('');
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to add ingredient.');
    }
  };

  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingIng) return;
    try {
      await api.post(`/inventory/ingredients/${adjustingIng.id}/adjust`, {
        type: adjType,
        quantity: parseFloat(adjQty),
        notes: adjNotes.trim() || undefined,
      });
      toast.success('Stock adjusted and logged.');
      setAdjustingIng(null);
      setAdjQty('');
      setAdjNotes('');
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Stock adjustment failed.');
    }
  };

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/inventory/suppliers', {
        name: supName.trim(),
        phone: supPhone.trim() || undefined,
        email: supEmail.trim() || undefined,
      });
      toast.success('Supplier added.');
      setIsSupplierModalOpen(false);
      setSupName('');
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to add supplier.');
    }
  };

  const handleRecordPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/inventory/purchases', {
        supplier_id: Number(purSupplierId),
        ingredient_id: Number(purIngId),
        quantity: parseFloat(purQty),
        unit_cost: parseFloat(purCost),
        paid_amount: parseFloat(purPaid) || 0,
        purchased_at: new Date().toISOString().slice(0, 10),
      });
      toast.success('Purchase recorded and stock updated.');
      setIsPurchaseModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to record purchase.');
    }
  };

  const handleSaveRecipe = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/inventory/recipes', {
        menu_item_id: Number(recItemId),
        ingredient_id: Number(recIngId),
        quantity_required: parseFloat(recQty),
      });
      toast.success('Recipe ingredient linked.');
      setIsRecipeModalOpen(false);
      setRecQty('');
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save recipe.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-heading">Inventory, Recipes & Suppliers</h1>
          <p className="text-xs text-subtext mt-0.5">
            Auditable stock ledger, dish-level recipe deductions, and supplier purchase tracking
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setIsIngModalOpen(true)}
            className="h-9 px-3.5 rounded-lg bg-forest hover:bg-forest-hover text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus size={14} /> Add Ingredient
          </button>
          <button
            type="button"
            onClick={() => setIsRecipeModalOpen(true)}
            className="h-9 px-3.5 rounded-lg border border-border bg-surface hover:bg-surface-secondary text-heading text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Utensils size={14} /> Link Recipe
          </button>
          <button
            type="button"
            onClick={() => setIsPurchaseModalOpen(true)}
            className="h-9 px-3.5 rounded-lg bg-terracotta hover:bg-terracotta-hover text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Truck size={14} /> Record Purchase
          </button>
        </div>
      </div>

      {lowStock.length > 0 && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center gap-2.5 text-xs text-heading">
          <AlertTriangle size={16} className="text-status-warning shrink-0" />
          <span>
            <strong>{lowStock.length} ingredient(s)</strong> are at or below minimum stock level:{' '}
            {lowStock.map((i: any) => `${i.name} (${i.current_stock} ${i.unit})`).join(', ')}
          </span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-2 overflow-x-auto">
        {[
          { id: 'stock', label: `Ingredients (${ingredients.length})`, icon: Boxes },
          { id: 'recipes', label: `Dish Recipes (${recipes.length})`, icon: Utensils },
          { id: 'suppliers', label: `Suppliers (${suppliers.length})`, icon: Truck },
          { id: 'movements', label: 'Stock Ledger', icon: History },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id as any)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 ${
              activeTab === t.id
                ? 'bg-forest text-white'
                : 'bg-surface border border-border text-subtext hover:text-heading'
            }`}
          >
            <t.icon size={13} />
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-xs text-subtext">Loading inventory...</div>
      ) : activeTab === 'stock' ? (
        <Card>
          {ingredients.length === 0 ? (
            <p className="py-10 text-center text-xs text-subtext">No ingredients added yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-subtext uppercase text-[10px]">
                    <th className="pb-2.5">Ingredient</th>
                    <th className="pb-2.5">Current Stock</th>
                    <th className="pb-2.5">Min Level</th>
                    <th className="pb-2.5">Unit Cost</th>
                    <th className="pb-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {ingredients.map((ing: any) => {
                    const isLow = ing.current_stock <= ing.min_stock_level;
                    return (
                      <tr key={ing.id}>
                        <td className="py-3 font-bold text-heading">{ing.name}</td>
                        <td className={`py-3 font-bold tabular-nums ${isLow ? 'text-status-error' : 'text-heading'}`}>
                          {ing.current_stock} {ing.unit}
                        </td>
                        <td className="py-3 text-subtext tabular-nums">{ing.min_stock_level} {ing.unit}</td>
                        <td className="py-3 tabular-nums">{formatCurrency(ing.cost_per_unit)}</td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setAdjustingIng(ing)}
                            className="px-3 py-1 rounded-lg border border-border bg-canvas hover:bg-surface-secondary text-xs font-semibold text-heading"
                          >
                            Adjust / Wastage
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : activeTab === 'recipes' ? (
        <Card>
          {recipes.length === 0 ? (
            <p className="py-10 text-center text-xs text-subtext">
              Link menu items to ingredients to enable automatic stock deduction when orders enter preparation.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-subtext uppercase text-[10px]">
                    <th className="pb-2.5">Menu Item</th>
                    <th className="pb-2.5">Ingredient</th>
                    <th className="pb-2.5">Qty Per Dish</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {recipes.map((r: any) => (
                    <tr key={r.id}>
                      <td className="py-3 font-bold text-heading">{r.menu_item?.name}</td>
                      <td className="py-3 text-heading">{r.ingredient?.name}</td>
                      <td className="py-3 tabular-nums font-semibold">
                        {r.quantity_required} {r.ingredient?.unit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : activeTab === 'suppliers' ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setIsSupplierModalOpen(true)}
              className="h-9 px-3.5 rounded-lg border border-border bg-surface text-xs font-semibold text-heading"
            >
              + Add Supplier
            </button>
          </div>
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-subtext uppercase text-[10px]">
                    <th className="pb-2.5">Supplier</th>
                    <th className="pb-2.5">Phone</th>
                    <th className="pb-2.5">Outstanding Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {suppliers.map((s: any) => (
                    <tr key={s.id}>
                      <td className="py-3 font-bold text-heading">{s.name}</td>
                      <td className="py-3 text-subtext">{s.phone || '—'}</td>
                      <td className="py-3 font-bold text-terracotta tabular-nums">{formatCurrency(s.outstanding_balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          {purchases.length > 0 && (
            <Card>
              <h3 className="text-sm font-bold text-heading mb-3">Recent Purchases</h3>
              <div className="space-y-2 text-xs">
                {purchases.map((p: any) => (
                  <div key={p.id} className="flex justify-between p-2.5 rounded-lg bg-canvas border border-border">
                    <span>
                      <strong>{p.supplier?.name}</strong> — {p.quantity} {p.ingredient?.unit} {p.ingredient?.name}
                    </span>
                    <span className="font-bold tabular-nums">{formatCurrency(p.total_cost)}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-subtext uppercase text-[10px]">
                  <th className="pb-2.5">Time</th>
                  <th className="pb-2.5">Ingredient</th>
                  <th className="pb-2.5">Type</th>
                  <th className="pb-2.5">Qty</th>
                  <th className="pb-2.5">Balance After</th>
                  <th className="pb-2.5">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {movements.map((m: any) => (
                  <tr key={m.id}>
                    <td className="py-2.5 text-subtext">{formatDateTime(m.created_at)}</td>
                    <td className="py-2.5 font-semibold text-heading">{m.ingredient?.name}</td>
                    <td className="py-2.5 uppercase text-[10px] font-bold">{m.type}</td>
                    <td className={`py-2.5 font-bold tabular-nums ${m.quantity < 0 ? 'text-status-error' : 'text-status-success'}`}>
                      {m.quantity > 0 ? `+${m.quantity}` : m.quantity} {m.ingredient?.unit}
                    </td>
                    <td className="py-2.5 tabular-nums">{m.balance_after} {m.ingredient?.unit}</td>
                    <td className="py-2.5 text-subtext">{m.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Modals */}
      <Modal isOpen={isIngModalOpen} onClose={() => setIsIngModalOpen(false)} title="Add Ingredient">
        <form onSubmit={handleCreateIngredient} className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-heading block mb-1">Ingredient Name *</label>
            <input type="text" required value={ingName} onChange={(e) => setIngName(e.target.value)} className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-heading block mb-1">Unit</label>
              <select value={ingUnit} onChange={(e) => setIngUnit(e.target.value as any)} className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading">
                <option value="kg">kg</option>
                <option value="g">g</option>
                <option value="l">l</option>
                <option value="ml">ml</option>
                <option value="pcs">pcs</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-heading block mb-1">Opening Stock</label>
              <input type="number" step="0.001" value={openingStock} onChange={(e) => setOpeningStock(e.target.value)} className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading" />
            </div>
            <div>
              <label className="font-semibold text-heading block mb-1">Min Alert Level</label>
              <input type="number" step="0.001" value={minStock} onChange={(e) => setMinStock(e.target.value)} className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading" />
            </div>
            <div>
              <label className="font-semibold text-heading block mb-1">Cost / Unit (₹)</label>
              <input type="number" step="0.01" value={costPerUnit} onChange={(e) => setCostPerUnit(e.target.value)} className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading" />
            </div>
          </div>
          <button type="submit" className="w-full h-10 bg-forest text-white rounded-lg font-semibold">Save Ingredient</button>
        </form>
      </Modal>

      {adjustingIng && (
        <Modal isOpen={true} onClose={() => setAdjustingIng(null)} title={`Adjust Stock — ${adjustingIng.name}`}>
          <form onSubmit={handleAdjustStock} className="space-y-3 text-xs">
            <select value={adjType} onChange={(e) => setAdjType(e.target.value as any)} className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading">
              <option value="purchase">Stock Purchase (+)</option>
              <option value="wastage">Wastage / Spoilage (-)</option>
              <option value="adjustment">Manual Adjustment (+/-)</option>
              <option value="return">Return (+)</option>
            </select>
            <input type="number" step="0.001" required placeholder={`Quantity (${adjustingIng.unit})`} value={adjQty} onChange={(e) => setAdjQty(e.target.value)} className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading" />
            <input type="text" placeholder="Reason / Notes" value={adjNotes} onChange={(e) => setAdjNotes(e.target.value)} className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading" />
            <button type="submit" className="w-full h-10 bg-terracotta text-white rounded-lg font-semibold">Save Stock Movement</button>
          </form>
        </Modal>
      )}

      <Modal isOpen={isSupplierModalOpen} onClose={() => setIsSupplierModalOpen(false)} title="Add Supplier">
        <form onSubmit={handleCreateSupplier} className="space-y-3 text-xs">
          <input type="text" required placeholder="Supplier Name" value={supName} onChange={(e) => setSupName(e.target.value)} className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading" />
          <input type="tel" placeholder="Phone" value={supPhone} onChange={(e) => setSupPhone(e.target.value)} className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading" />
          <input type="email" placeholder="Email" value={supEmail} onChange={(e) => setSupEmail(e.target.value)} className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading" />
          <button type="submit" className="w-full h-10 bg-forest text-white rounded-lg font-semibold">Save Supplier</button>
        </form>
      </Modal>

      <Modal isOpen={isPurchaseModalOpen} onClose={() => setIsPurchaseModalOpen(false)} title="Record Supplier Purchase">
        <form onSubmit={handleRecordPurchase} className="space-y-3 text-xs">
          <select required value={purSupplierId} onChange={(e) => setPurSupplierId(e.target.value)} className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading">
            <option value="">Select Supplier</option>
            {suppliers.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select required value={purIngId} onChange={(e) => setPurIngId(e.target.value)} className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading">
            <option value="">Select Ingredient</option>
            {ingredients.map((i: any) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
          </select>
          <div className="grid grid-cols-3 gap-2">
            <input type="number" step="0.001" required placeholder="Qty" value={purQty} onChange={(e) => setPurQty(e.target.value)} className="h-9 px-2.5 bg-canvas border border-border rounded-lg text-heading" />
            <input type="number" step="0.01" required placeholder="Unit ₹" value={purCost} onChange={(e) => setPurCost(e.target.value)} className="h-9 px-2.5 bg-canvas border border-border rounded-lg text-heading" />
            <input type="number" step="0.01" placeholder="Paid ₹" value={purPaid} onChange={(e) => setPurPaid(e.target.value)} className="h-9 px-2.5 bg-canvas border border-border rounded-lg text-heading" />
          </div>
          <button type="submit" className="w-full h-10 bg-terracotta text-white rounded-lg font-semibold">Record Purchase</button>
        </form>
      </Modal>

      <Modal isOpen={isRecipeModalOpen} onClose={() => setIsRecipeModalOpen(false)} title="Link Dish Recipe Ingredient">
        <form onSubmit={handleSaveRecipe} className="space-y-3 text-xs">
          <select required value={recItemId} onChange={(e) => setRecItemId(e.target.value)} className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading">
            <option value="">Select Menu Dish</option>
            {allMenuItems.map((m: any) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
          <select required value={recIngId} onChange={(e) => setRecIngId(e.target.value)} className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading">
            <option value="">Select Ingredient</option>
            {ingredients.map((i: any) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
          </select>
          <input type="number" step="0.001" required placeholder="Quantity consumed per 1 dish" value={recQty} onChange={(e) => setRecQty(e.target.value)} className="w-full h-9 px-3 bg-canvas border border-border rounded-lg text-heading" />
          <button type="submit" className="w-full h-10 bg-forest text-white rounded-lg font-semibold">Save Recipe Link</button>
        </form>
      </Modal>
    </div>
  );
};

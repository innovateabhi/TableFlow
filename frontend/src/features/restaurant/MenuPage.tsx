import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Search, Utensils, CheckCircle, XCircle } from 'lucide-react';
import api from '../../services/api';
import { MenuCategory, MenuItem } from '../../types';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { DietaryIcon } from '../../components/common/Badge';
import { formatCurrency } from '../../utils/format';

export const MenuPage: React.FC = () => {
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCatId, setSelectedCatId] = useState<number | 'all'>('all');

  // Modals
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

  // Form states
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Item Form states
  const [itemCategoryId, setItemCategoryId] = useState<number>(0);
  const [itemName, setItemName] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemFoodType, setItemFoodType] = useState<'veg' | 'non_veg' | 'egg'>('veg');
  const [itemImageUrl, setItemImageUrl] = useState('');

  const fetchMenu = async () => {
    try {
      setLoading(true);
      const res = await api.get('/menu');
      setCategories(res.data.categories || []);
      if (res.data.categories?.length > 0 && selectedCatId === 'all') {
        setSelectedCatId(res.data.categories[0].id);
      }
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenu();
  }, []);

  const handleToggleAvailability = async (item: MenuItem) => {
    try {
      await api.patch(`/menu/items/${item.id}/availability`);
      fetchMenu();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to toggle availability');
    }
  };

  const handleSaveCategory = async () => {
    if (!catName.trim()) return;
    try {
      await api.post('/menu/categories', {
        name: catName.trim(),
        description: catDesc.trim() || undefined,
      });
      setCatName('');
      setCatDesc('');
      setIsCatModalOpen(false);
      fetchMenu();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Category creation failed');
    }
  };

  const handleSaveItem = async () => {
    if (!itemName.trim() || !itemPrice || !itemCategoryId) return;
    try {
      const payload = {
        category_id: itemCategoryId,
        name: itemName.trim(),
        description: itemDesc.trim() || undefined,
        base_price: parseFloat(itemPrice),
        food_type: itemFoodType,
        image_url: itemImageUrl.trim() || undefined,
      };

      if (editingItem) {
        await api.put(`/menu/items/${editingItem.id}`, payload);
      } else {
        await api.post('/menu/items', payload);
      }

      setIsItemModalOpen(false);
      setEditingItem(null);
      fetchMenu();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Item save failed');
    }
  };

  const handleDeleteItem = async (id: number) => {
    if (!confirm('Are you sure you want to delete this menu item?')) return;
    try {
      await api.delete(`/menu/items/${id}`);
      fetchMenu();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete item');
    }
  };

  const openAddItemModal = (catId?: number) => {
    setEditingItem(null);
    setItemName('');
    setItemDesc('');
    setItemPrice('');
    setItemFoodType('veg');
    setItemImageUrl('');
    setItemCategoryId(catId || (categories.length > 0 ? categories[0].id : 0));
    setIsItemModalOpen(true);
  };

  const openEditItemModal = (item: MenuItem) => {
    setEditingItem(item);
    setItemName(item.name);
    setItemDesc(item.description || '');
    setItemPrice(String(item.base_price));
    setItemFoodType(item.food_type);
    setItemImageUrl(item.image_url || '');
    setItemCategoryId(item.category_id);
    setIsItemModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-heading">Menu Management</h1>
          <p className="text-xs text-subtext mt-0.5">
            Configure menu categories, food dishes, prices, variants, and live availability
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsCatModalOpen(true)}
            className="px-3 py-1.5 bg-surface border border-border text-heading rounded-lg text-xs font-semibold hover:bg-canvas shadow-xs"
          >
            + Add Category
          </button>
          <button
            onClick={() => openAddItemModal()}
            className="px-3.5 py-1.5 bg-terracotta hover:bg-terracotta-hover text-white rounded-lg text-xs font-bold transition-all shadow-xs"
          >
            + Add Dish
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-border no-scrollbar">
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setSelectedCatId(c.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
              selectedCatId === c.id
                ? 'bg-forest text-white shadow-xs'
                : 'bg-surface border border-border text-subtext hover:bg-canvas'
            }`}
          >
            {c.name} ({c.items?.length || 0})
          </button>
        ))}
      </div>

      {/* Dishes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories
          .filter((c) => selectedCatId === 'all' || c.id === selectedCatId)
          .flatMap((c) => c.items || [])
          .map((item) => (
            <Card key={item.id} className="p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5">
                    <DietaryIcon type={item.food_type} size={15} />
                    <span className="text-xs font-bold text-heading">{item.name}</span>
                  </div>
                  <span className="text-xs font-bold text-forest">
                    {formatCurrency(item.base_price)}
                  </span>
                </div>

                {item.description && (
                  <p className="text-[11px] text-subtext line-clamp-2 mb-3">
                    {item.description}
                  </p>
                )}

                {item.variants && item.variants.length > 0 && (
                  <div className="text-[10px] text-subtext mb-2">
                    Variants: {item.variants.map((v) => `${v.name} (+${formatCurrency(v.price_modifier)})`).join(', ')}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-border flex items-center justify-between">
                {/* Sold out toggle */}
                <button
                  onClick={() => handleToggleAvailability(item)}
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md transition-colors ${
                    item.is_available
                      ? 'bg-emerald-50 text-status-success border border-emerald-200'
                      : 'bg-rose-50 text-status-error border border-rose-200'
                  }`}
                >
                  {item.is_available ? 'Available' : 'Sold Out'}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openEditItemModal(item)}
                    className="p-1 rounded text-subtext hover:text-heading transition-colors"
                  >
                    <Edit2 size={14} />
                  </button>
                  <button
                    onClick={() => handleDeleteItem(item.id)}
                    className="p-1 rounded text-subtext hover:text-status-error transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </Card>
          ))}
      </div>

      {/* Category Creation Modal */}
      <Modal
        isOpen={isCatModalOpen}
        onClose={() => setIsCatModalOpen(false)}
        title="Add Menu Category"
      >
        <div className="space-y-3 pt-2">
          <div>
            <label className="text-xs font-semibold text-heading block mb-1">Category Name</label>
            <input
              type="text"
              placeholder="e.g. Clay Oven Starters"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="w-full text-xs p-2 bg-canvas border border-border rounded-lg"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-heading block mb-1">Description (Optional)</label>
            <textarea
              rows={2}
              placeholder="A brief subtitle for this section..."
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              className="w-full text-xs p-2 bg-canvas border border-border rounded-lg"
            />
          </div>
          <button
            onClick={handleSaveCategory}
            className="w-full py-2 bg-forest text-white text-xs font-bold rounded-lg hover:bg-forest-light transition-colors"
          >
            Save Category
          </button>
        </div>
      </Modal>

      {/* Item Creation / Edit Modal */}
      <Modal
        isOpen={isItemModalOpen}
        onClose={() => setIsItemModalOpen(false)}
        title={editingItem ? 'Edit Dish' : 'Add New Dish'}
      >
        <div className="space-y-3 pt-2">
          <div>
            <label className="text-xs font-semibold text-heading block mb-1">Category</label>
            <select
              value={itemCategoryId}
              onChange={(e) => setItemCategoryId(Number(e.target.value))}
              className="w-full text-xs p-2 bg-canvas border border-border rounded-lg"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-heading block mb-1">Dish Name</label>
            <input
              type="text"
              placeholder="e.g. Paneer Tikka"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              className="w-full text-xs p-2 bg-canvas border border-border rounded-lg"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-heading block mb-1">Base Price (₹ INR)</label>
              <input
                type="number"
                placeholder="280.00"
                value={itemPrice}
                onChange={(e) => setItemPrice(e.target.value)}
                className="w-full text-xs p-2 bg-canvas border border-border rounded-lg"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-heading block mb-1">Dietary Type</label>
              <select
                value={itemFoodType}
                onChange={(e) => setItemFoodType(e.target.value as any)}
                className="w-full text-xs p-2 bg-canvas border border-border rounded-lg"
              >
                <option value="veg">Vegetarian</option>
                <option value="non_veg">Non-Vegetarian</option>
                <option value="egg">Contains Egg</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-heading block mb-1">Description</label>
            <textarea
              rows={2}
              placeholder="Fresh cottage cheese cubes marinated in Kashmiri chili..."
              value={itemDesc}
              onChange={(e) => setItemDesc(e.target.value)}
              className="w-full text-xs p-2 bg-canvas border border-border rounded-lg"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-heading block mb-1">Photo Image URL</label>
            <input
              type="text"
              placeholder="https://..."
              value={itemImageUrl}
              onChange={(e) => setItemImageUrl(e.target.value)}
              className="w-full text-xs p-2 bg-canvas border border-border rounded-lg"
            />
          </div>

          <button
            onClick={handleSaveItem}
            className="w-full py-2 bg-terracotta hover:bg-terracotta-hover text-white text-xs font-bold rounded-lg transition-colors"
          >
            {editingItem ? 'Update Dish' : 'Add Dish to Menu'}
          </button>
        </div>
      </Modal>
    </div>
  );
};

import React, { useState } from 'react';
import { X, Plus, Minus } from 'lucide-react';
import { MenuItem, MenuVariant, MenuAddon } from '../../types';
import { DietaryIcon } from '../../components/common/Badge';
import { formatCurrency } from '../../utils/format';
import { useCartStore } from '../../stores/cartStore';

interface DishDetailModalProps {
  item: MenuItem;
  onClose: () => void;
}

export const DishDetailModal: React.FC<DishDetailModalProps> = ({ item, onClose }) => {
  const { addItem } = useCartStore();

  const [selectedVariant, setSelectedVariant] = useState<MenuVariant | undefined>(
    item.variants && item.variants.length > 0 ? item.variants[0] : undefined
  );
  const [selectedAddons, setSelectedAddons] = useState<MenuAddon[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');

  // Calculate live unit price
  const basePrice = Number(item.base_price);
  const variantPrice = selectedVariant ? Number(selectedVariant.price_modifier) : 0;
  const addonsTotal = selectedAddons.reduce((sum, a) => sum + Number(a.price), 0);
  const unitPrice = basePrice + variantPrice + addonsTotal;
  const totalPrice = unitPrice * quantity;

  const handleToggleAddon = (addon: MenuAddon) => {
    if (selectedAddons.some((a) => a.id === addon.id)) {
      setSelectedAddons(selectedAddons.filter((a) => a.id !== addon.id));
    } else {
      setSelectedAddons([...selectedAddons, addon]);
    }
  };

  const handleAddToCart = () => {
    addItem(item, selectedVariant, selectedAddons, quantity, notes);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-full items-end sm:items-center justify-center p-0 sm:p-4 text-center">
        {/* Backdrop */}
        <div className="fixed inset-0 bg-black/50 transition-opacity" onClick={onClose} />

        {/* Modal Sheet */}
        <div className="relative bg-white w-full max-w-md rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-elevated text-left z-10 max-h-[90vh] flex flex-col">
          {/* Header image if present */}
          {item.image_url ? (
            <div className="relative h-44 w-full bg-canvas shrink-0">
              <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
              <button
                onClick={onClose}
                className="absolute top-3 right-3 p-1.5 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
              >
                <X size={18} />
              </button>
            </div>
          ) : (
            <div className="p-4 border-b border-border flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <DietaryIcon type={item.food_type} size={16} />
                <h3 className="font-bold text-sm text-heading">{item.name}</h3>
              </div>
              <button onClick={onClose} className="p-1 rounded-lg text-subtext hover:text-heading">
                <X size={18} />
              </button>
            </div>
          )}

          {/* Body content */}
          <div className="p-4 overflow-y-auto flex-1 space-y-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <DietaryIcon type={item.food_type} size={15} />
                <h2 className="text-base font-bold text-heading">{item.name}</h2>
              </div>
              <p className="text-xs text-subtext leading-relaxed">{item.description}</p>
              <div className="mt-2 text-sm font-bold text-forest">
                {formatCurrency(basePrice)}
              </div>
            </div>

            {/* Variants options */}
            {item.variants && item.variants.length > 0 && (
              <div className="pt-2 border-t border-border">
                <label className="text-xs font-bold text-heading block mb-2 uppercase tracking-wider">
                  Choose Portion / Size
                </label>
                <div className="space-y-2">
                  {item.variants.map((v) => (
                    <label
                      key={v.id}
                      className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-colors text-xs ${
                        selectedVariant?.id === v.id
                          ? 'border-forest bg-forest/5 font-semibold text-heading'
                          : 'border-border text-subtext hover:bg-canvas'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="variant"
                          checked={selectedVariant?.id === v.id}
                          onChange={() => setSelectedVariant(v)}
                          className="text-forest focus:ring-forest"
                        />
                        <span>{v.name}</span>
                      </div>
                      <span className="font-semibold text-heading">
                        {v.price_modifier > 0 ? `+${formatCurrency(v.price_modifier)}` : 'Included'}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Add-ons options */}
            {item.addon_groups && item.addon_groups.length > 0 && (
              <div className="pt-2 border-t border-border">
                {item.addon_groups.map((group) => (
                  <div key={group.id} className="mb-3">
                    <label className="text-xs font-bold text-heading block mb-1 uppercase tracking-wider">
                      {group.name}
                    </label>
                    <div className="space-y-2">
                      {group.addons.map((addon) => {
                        const isChecked = selectedAddons.some((a) => a.id === addon.id);
                        return (
                          <label
                            key={addon.id}
                            className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-colors text-xs ${
                              isChecked
                                ? 'border-terracotta bg-terracotta-light/30 font-semibold text-heading'
                                : 'border-border text-subtext hover:bg-canvas'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleAddon(addon)}
                                className="rounded text-terracotta focus:ring-terracotta"
                              />
                              <span>{addon.name}</span>
                            </div>
                            <span className="font-semibold text-heading">
                              +{formatCurrency(addon.price)}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Special notes */}
            <div className="pt-2 border-t border-border">
              <label className="text-xs font-semibold text-heading block mb-1">
                Special Preparation Note (Optional)
              </label>
              <textarea
                rows={2}
                placeholder="E.g. Less spicy, dressing on the side..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-forest"
              />
            </div>
          </div>

          {/* Action Footer */}
          <div className="p-4 border-t border-border bg-white flex items-center justify-between gap-3 shrink-0">
            {/* Quantity Stepper */}
            <div className="flex items-center border border-border rounded-xl bg-canvas overflow-hidden">
              <button
                type="button"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="px-3 py-2 text-subtext hover:text-heading hover:bg-gray-200 transition-colors"
              >
                <Minus size={14} />
              </button>
              <span className="px-3 text-xs font-bold text-heading">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity(quantity + 1)}
                className="px-3 py-2 text-subtext hover:text-heading hover:bg-gray-200 transition-colors"
              >
                <Plus size={14} />
              </button>
            </div>

            <button
              onClick={handleAddToCart}
              className="flex-1 py-2.5 px-4 bg-terracotta hover:bg-terracotta-hover text-white rounded-xl text-xs font-bold shadow-sm transition-all flex items-center justify-between"
            >
              <span>Add to Order</span>
              <span>{formatCurrency(totalPrice)}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

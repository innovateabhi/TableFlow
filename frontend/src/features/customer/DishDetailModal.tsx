import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Plus, Minus, AlertCircle } from 'lucide-react';
import { MenuItem, MenuVariant, MenuAddon } from '../../types';
import { DietaryIcon } from '../../components/common/Badge';
import { formatCurrency } from '../../utils/format';
import { useCartStore } from '../../stores/cartStore';
import { modalBackdropVariants, modalPanelVariants } from '../../utils/motion';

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
  const [validationError, setValidationError] = useState<string | null>(null);

  const basePrice = Number(item.base_price);
  const variantPrice = selectedVariant ? Number(selectedVariant.price_modifier) : 0;
  const addonsTotal = selectedAddons.reduce((sum, a) => sum + Number(a.price), 0);
  const unitPrice = basePrice + variantPrice + addonsTotal;
  const totalPrice = unitPrice * quantity;

  const handleToggleAddon = (addon: MenuAddon, maxSelections: number) => {
    setValidationError(null);
    if (selectedAddons.some((a) => a.id === addon.id)) {
      setSelectedAddons(selectedAddons.filter((a) => a.id !== addon.id));
    } else {
      if (maxSelections > 0 && selectedAddons.length >= maxSelections) {
        setValidationError(`You can select up to ${maxSelections} options.`);
        return;
      }
      setSelectedAddons([...selectedAddons, addon]);
    }
  };

  const handleAddToCart = () => {
    if (item.addon_groups) {
      for (const group of item.addon_groups) {
        const groupAddonIds = new Set(group.addons.map((a) => a.id));
        const countInGroup = selectedAddons.filter((a) => groupAddonIds.has(a.id)).length;
        const minReq = group.is_required ? Math.max(1, group.min_selections) : group.min_selections;
        if (minReq > 0 && countInGroup < minReq) {
          setValidationError(`Please select at least ${minReq} option(s) under "${group.name}".`);
          return;
        }
      }
    }
    addItem(item, selectedVariant, selectedAddons, quantity, notes);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true" aria-label={item.name}>
      <div className="flex min-h-full items-end sm:items-center justify-center p-0 sm:p-4 text-center">
        <motion.div
          variants={modalBackdropVariants}
          initial="hidden"
          animate="visible"
          className="fixed inset-0 bg-black/55"
          onClick={onClose}
          aria-hidden="true"
        />

        <motion.div
          variants={modalPanelVariants}
          initial="hidden"
          animate="visible"
          className="relative bg-surface w-full max-w-md rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-elevated text-left z-10 max-h-[90dvh] flex flex-col border border-border"
        >
          {item.image_url ? (
            <div className="relative h-44 w-full bg-canvas shrink-0">
              <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dish details"
                className="absolute top-3 right-3 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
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
              <button type="button" onClick={onClose} aria-label="Close" className="p-1 rounded-lg text-subtext hover:text-heading">
                <X size={18} />
              </button>
            </div>
          )}

          <div className="p-4 overflow-y-auto flex-1 space-y-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <DietaryIcon type={item.food_type} size={15} />
                <h2 className="text-base font-bold text-heading">{item.name}</h2>
              </div>
              {item.description && (
                <p className="text-xs text-subtext leading-relaxed">{item.description}</p>
              )}
              {item.allergen_info && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-1.5 font-medium">
                  Allergens: {item.allergen_info}
                </p>
              )}
              <div className="mt-2 text-sm font-bold text-forest dark:text-sage tabular-nums">
                {formatCurrency(basePrice)}
              </div>
            </div>

            {validationError && (
              <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs font-medium text-status-error flex items-center gap-2">
                <AlertCircle size={14} className="shrink-0" />
                <span>{validationError}</span>
              </div>
            )}

            {item.variants && item.variants.length > 0 && (
              <div className="pt-2 border-t border-border">
                <span className="text-xs font-bold text-heading block mb-2 uppercase tracking-wider">
                  Choose Portion / Size
                </span>
                <div className="space-y-2">
                  {item.variants.map((v) => (
                    <label
                      key={v.id}
                      className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-colors text-xs ${
                        selectedVariant?.id === v.id
                          ? 'border-forest dark:border-sage bg-surface-secondary font-semibold text-heading'
                          : 'border-border text-subtext hover:bg-canvas'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="variant"
                          checked={selectedVariant?.id === v.id}
                          onChange={() => setSelectedVariant(v)}
                        />
                        <span>{v.name}</span>
                      </div>
                      <span className="font-semibold text-heading tabular-nums">
                        {v.price_modifier > 0 ? `+${formatCurrency(v.price_modifier)}` : 'Included'}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {item.addon_groups && item.addon_groups.length > 0 && (
              <div className="pt-2 border-t border-border space-y-3">
                {item.addon_groups.map((group) => (
                  <div key={group.id}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-heading uppercase tracking-wider">
                        {group.name}
                      </span>
                      {group.is_required && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-terracotta-light text-terracotta-dark">
                          Required
                        </span>
                      )}
                    </div>
                    <div className="space-y-2">
                      {group.addons.map((addon) => {
                        const isChecked = selectedAddons.some((a) => a.id === addon.id);
                        return (
                          <label
                            key={addon.id}
                            className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-colors text-xs ${
                              isChecked
                                ? 'border-terracotta bg-terracotta-light/40 font-semibold text-heading'
                                : 'border-border text-subtext hover:bg-canvas'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleAddon(addon, group.max_selections)}
                                className="rounded"
                              />
                              <span>{addon.name}</span>
                            </div>
                            <span className="font-semibold text-heading tabular-nums">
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

            <div className="pt-2 border-t border-border">
              <label className="text-xs font-semibold text-heading block mb-1">
                Special Cooking Instructions (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Less spicy, no onions"
                className="w-full h-10 px-3 text-xs bg-canvas border border-border rounded-lg text-heading"
              />
            </div>
          </div>

          <div className="p-4 border-t border-border bg-surface flex items-center gap-3 shrink-0">
            <div className="flex items-center border border-border rounded-lg bg-canvas h-11">
              <button
                type="button"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                aria-label="Decrease quantity"
                className="px-3 h-full text-subtext hover:text-heading"
              >
                <Minus size={15} />
              </button>
              <span className="px-2 text-sm font-bold text-heading tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity(Math.min(50, quantity + 1))}
                aria-label="Increase quantity"
                className="px-3 h-full text-subtext hover:text-heading"
              >
                <Plus size={15} />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              className="flex-1 h-11 bg-forest hover:bg-forest-hover text-white rounded-lg text-xs font-semibold flex items-center justify-between px-4 transition-all duration-150 active:scale-[0.98]"
            >
              <span>Add to Cart</span>
              <span className="tabular-nums font-bold">{formatCurrency(totalPrice)}</span>
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

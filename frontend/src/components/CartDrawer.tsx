'use client';
import React, { useState } from 'react';
import { X, ShoppingBag, Trash2, Plus, Minus, CheckCircle2, Sparkles } from 'lucide-react';
import { CatalogItem } from '@/lib/catalog';
import GarmentPreview from './GarmentPreview';

export interface CartEntry {
  key: string;
  item: CatalogItem;
  variantName: string;
  primaryColor: string;
  accentColor: string;
  size: string;
  quantity: number;
}

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  entries: CartEntry[];
  onUpdateQty: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
  onClear: () => void;
  accent: string;
}

export default function CartDrawer({
  open,
  onClose,
  entries,
  onUpdateQty,
  onRemove,
  onClear,
  accent,
}: CartDrawerProps) {
  const [checkedOut, setCheckedOut] = useState(false);

  if (!open) return null;

  const subtotal = entries.reduce((sum, e) => sum + e.item.price * e.quantity, 0);
  const totalCount = entries.reduce((sum, e) => sum + e.quantity, 0);

  const handleCheckout = () => {
    setCheckedOut(true);
    setTimeout(() => {
      onClear();
      setCheckedOut(false);
      onClose();
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-[100] flex justify-end bg-black/65 backdrop-blur-sm animate-[fadeIn_0.2s_ease]" onClick={onClose}>
      <aside
        className="w-full max-w-md h-full bg-[#090d16]/95 backdrop-blur-2xl border-l border-white/10 flex flex-col justify-between p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center border border-white/15"
              style={{ background: accent + '22', color: accent }}
            >
              <ShoppingBag size={17} />
            </div>
            <div>
              <h2 className="text-base font-bold text-white leading-tight">Atelier Bag</h2>
              <p className="text-[11px] text-white/45">
                {totalCount} {totalCount === 1 ? 'piece' : 'pieces'} selected
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center text-white/70 hover:text-white transition-colors cursor-pointer"
            aria-label="Close bag"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto py-4 space-y-3 custom-scroll">
          {checkedOut ? (
            <div className="h-full flex flex-col items-center justify-center text-center gap-3 px-6">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400">
                <CheckCircle2 size={32} />
              </div>
              <h3 className="text-lg font-bold text-white">Order Reserved</h3>
              <p className="text-xs text-white/55 leading-relaxed">
                Your curated Aura Try-On pieces are confirmed with complimentary express atelier shipping.
              </p>
            </div>
          ) : entries.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center gap-3 px-6 text-white/45">
              <Sparkles size={28} className="opacity-40" />
              <p className="text-sm font-medium text-white/70">Your fitting bag is empty</p>
              <p className="text-xs leading-relaxed">
                Try on eyewear, tops, bottoms, or full outfits in the mirror and add your favorites here.
              </p>
            </div>
          ) : (
            entries.map((entry) => (
              <div
                key={entry.key}
                className="p-3 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center gap-3"
              >
                <div className="w-14 h-14 rounded-xl bg-black/40 border border-white/10 flex items-center justify-center flex-shrink-0">
                  <GarmentPreview
                    item={entry.item}
                    primaryColor={entry.primaryColor}
                    accentColor={entry.accentColor}
                    size={38}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-white truncate">{entry.item.name}</h4>
                    <span className="text-sm font-bold text-white">
                      ${entry.item.price * entry.quantity}
                    </span>
                  </div>
                  <p className="text-[11px] text-white/50 mt-0.5">
                    {entry.variantName} · Size {entry.size}
                  </p>
                  <div className="flex items-center justify-between mt-2">
                    <div className="inline-flex items-center gap-2 rounded-lg bg-white/5 border border-white/10 px-2 py-0.5">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(entry.key, -1)}
                        className="text-white/60 hover:text-white cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="text-xs font-semibold text-white min-w-[14px] text-center">
                        {entry.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(entry.key, 1)}
                        className="text-white/60 hover:text-white cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(entry.key)}
                      className="text-white/40 hover:text-rose-400 transition-colors cursor-pointer"
                      aria-label="Remove item"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {!checkedOut && entries.length > 0 && (
          <div className="pt-4 border-t border-white/10 space-y-3">
            <div className="flex items-center justify-between text-xs text-white/55">
              <span>Express Delivery</span>
              <span className="text-emerald-400 font-semibold">Complimentary</span>
            </div>
            <div className="flex items-center justify-between text-base font-bold text-white">
              <span>Total</span>
              <span>${subtotal}</span>
            </div>
            <button
              type="button"
              onClick={handleCheckout}
              className="w-full py-3.5 rounded-xl font-bold text-sm text-black transition-all hover:brightness-110 active:scale-[0.98] cursor-pointer"
              style={{
                background: `linear-gradient(135deg, ${accent}, #ffffff)`,
                boxShadow: `0 6px 24px ${accent}44`,
              }}
            >
              Checkout Look · ${subtotal}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}

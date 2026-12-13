'use client';
import React from 'react';
import { Check } from 'lucide-react';
import { CatalogItem } from '@/lib/catalog';
import GarmentPreview from './GarmentPreview';

interface ItemCardProps {
  item: CatalogItem;
  isSelected: boolean;
  isEquipped?: boolean;
  onClick: () => void;
  primaryColor?: string;
  accentColor?: string;
}

export default function ItemCard({
  item,
  isSelected,
  isEquipped = false,
  onClick,
  primaryColor,
  accentColor,
}: ItemCardProps) {
  const accent = accentColor ?? item.accent;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative flex flex-col items-start gap-2 p-2.5 rounded-2xl border text-left transition-all cursor-pointer active:scale-[0.97] ${
        isSelected
          ? 'bg-white/[0.09] border-white/40 shadow-lg'
          : 'bg-white/[0.025] border-white/[0.07] hover:bg-white/[0.06] hover:border-white/20'
      }`}
      style={
        isSelected
          ? { boxShadow: `0 0 24px ${accent}28, inset 0 1px 0 rgba(255,255,255,0.12)` }
          : undefined
      }
    >
      {/* Visual Preview Box */}
      <div className="relative w-full h-16 rounded-xl bg-black/45 border border-white/[0.06] flex items-center justify-center overflow-hidden">
        <div
          className="absolute inset-0 opacity-30 transition-opacity group-hover:opacity-50"
          style={{ background: `radial-gradient(circle at center, ${accent}44 0%, transparent 72%)` }}
        />
        <div className="relative z-10 transition-transform duration-200 group-hover:scale-105">
          <GarmentPreview item={item} primaryColor={primaryColor} accentColor={accent} size={42} />
        </div>

        {/* Equipped / Selected indicator */}
        {(isSelected || isEquipped) && (
          <div
            className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full flex items-center justify-center text-black shadow"
            style={{ background: isSelected ? '#ffffff' : accent }}
            title={isSelected ? 'Selected' : 'Wearing in mirror'}
          >
            <Check size={10} strokeWidth={3} />
          </div>
        )}

        <span
          className="absolute bottom-1.5 left-1.5 text-[9px] font-bold px-1.5 py-0.5 rounded-md backdrop-blur-md"
          style={{ background: accent + '24', color: accent }}
        >
          {item.tag}
        </span>
      </div>

      {/* Info */}
      <div className="w-full px-0.5">
        <div className="flex items-center justify-between gap-1">
          <span className="text-xs font-bold text-white truncate">{item.name}</span>
          <span className="text-xs font-extrabold text-white/90 flex-shrink-0">${item.price}</span>
        </div>
      </div>
    </button>
  );
}

'use client';
import React, { useEffect, useState } from 'react';
import { Sparkles, ArrowUpRight } from 'lucide-react';
import { CatalogItem, Category, getRecommendations, fetchBackendRecommendations } from '@/lib/catalog';
import GarmentPreview from './GarmentPreview';

interface RecommendPanelProps {
  item: CatalogItem;
  onSelect: (item: CatalogItem) => void;
}

const CAT_LABELS: Record<Category, string> = {
  eyewear: 'Eyewear',
  tops: 'Tops',
  bottoms: 'Bottoms',
  outfits: 'Outfits',
};

export default function RecommendPanel({ item, onSelect }: RecommendPanelProps) {
  const localRecs = React.useMemo(() => getRecommendations(item, 3), [item]);
  const [remoteState, setRemoteState] = useState<{ itemId: string; items: CatalogItem[] } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchBackendRecommendations(item.id, 3).then((remote) => {
      if (!cancelled && remote && remote.length > 0) {
        setRemoteState({ itemId: item.id, items: remote });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [item.id]);

  const recs = remoteState?.itemId === item.id ? remoteState.items : localRecs;

  if (recs.length === 0) return null;

  return (
    <div className="recommend-panel">
      <div className="flex items-center justify-between mb-2">
        <p className="recommend-title mb-0 flex items-center gap-1.5">
          <Sparkles size={12} style={{ color: item.accent }} />
          STYLIST PAIRINGS
        </p>
        <span className="text-[10px] text-white/35">Tap to try</span>
      </div>
      <div className="recommend-list">
        {recs.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => onSelect(r)}
            className="recommend-item group"
            style={{ '--accent': r.accent } as React.CSSProperties}
          >
            <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center flex-shrink-0 overflow-hidden">
              <GarmentPreview item={r} size={24} />
            </div>
            <div className="recommend-info min-w-0">
              <span className="recommend-name truncate">{r.name}</span>
              <span className="recommend-cat">
                {CAT_LABELS[r.category]} · {r.tag}
              </span>
            </div>
            <span className="recommend-price">${r.price}</span>
            <ArrowUpRight size={13} className="text-white/30 group-hover:text-white transition-colors flex-shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}

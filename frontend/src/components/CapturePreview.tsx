'use client';
import React, { useState } from 'react';
import { Download, Trash2, X, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';

export interface Snapshot {
  id: string;
  url: string;
  ts: number;
  label: string;
}

interface CapturePreviewProps {
  snapshots: Snapshot[];
  onDelete: (id: string) => void;
  accent: string;
}

export default function CapturePreview({ snapshots, onDelete, accent }: CapturePreviewProps) {
  const [viewIndex, setViewIndex] = useState<number | null>(null);

  if (snapshots.length === 0) return null;

  const activeSnap = viewIndex !== null ? snapshots[viewIndex] : null;

  const downloadSnapshot = (snap: Snapshot) => {
    const a = document.createElement('a');
    a.href = snap.url;
    a.download = `aura-look-${snap.ts}.png`;
    a.click();
  };

  return (
    <>
      {/* Lookbook thumbnail strip inside mirror */}
      <div className="snapshot-strip" aria-label="Captured looks">
        {snapshots.map((snap, i) => (
          <button
            key={snap.id}
            type="button"
            className="snapshot-thumb group relative"
            onClick={() => setViewIndex(i)}
            title={`View ${snap.label}`}
            style={{ borderColor: i === viewIndex ? accent : 'rgba(255,255,255,0.2)' }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={snap.url} alt={snap.label} className="snapshot-img" />
            <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[9px] font-bold text-white">
              VIEW
            </span>
          </button>
        ))}
      </div>

      {/* Fullscreen Lightbox Modal */}
      {activeSnap && viewIndex !== null && (
        <div className="snapshot-modal" onClick={() => setViewIndex(null)}>
          <div className="snapshot-modal-inner" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between w-full px-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-white/80">
                <Sparkles size={14} style={{ color: accent }} />
                <span>{activeSnap.label}</span>
                <span className="text-white/40">
                  · {new Date(activeSnap.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setViewIndex(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
                aria-label="Close preview"
              >
                <X size={16} />
              </button>
            </div>

            <div className="relative flex items-center justify-center">
              {snapshots.length > 1 && (
                <button
                  type="button"
                  onClick={() => setViewIndex((viewIndex - 1 + snapshots.length) % snapshots.length)}
                  className="absolute -left-12 w-9 h-9 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center hover:bg-white/20 cursor-pointer"
                  aria-label="Previous look"
                >
                  <ChevronLeft size={18} />
                </button>
              )}

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={activeSnap.url} alt={activeSnap.label} className="snapshot-preview-img shadow-2xl" />

              {snapshots.length > 1 && (
                <button
                  type="button"
                  onClick={() => setViewIndex((viewIndex + 1) % snapshots.length)}
                  className="absolute -right-12 w-9 h-9 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center hover:bg-white/20 cursor-pointer"
                  aria-label="Next look"
                >
                  <ChevronRight size={18} />
                </button>
              )}
            </div>

            <div className="snapshot-actions">
              <button
                type="button"
                className="snapshot-btn text-black"
                style={{ background: accent }}
                onClick={() => downloadSnapshot(activeSnap)}
              >
                <Download size={15} /> Download PNG
              </button>
              <button
                type="button"
                className="snapshot-btn snapshot-btn--danger"
                onClick={() => {
                  onDelete(activeSnap.id);
                  setViewIndex(null);
                }}
              >
                <Trash2 size={15} /> Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

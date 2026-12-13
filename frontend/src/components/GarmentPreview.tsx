'use client';
import React from 'react';
import { CatalogItem } from '@/lib/catalog';

interface GarmentPreviewProps {
  item: CatalogItem;
  primaryColor?: string;
  accentColor?: string;
  size?: number;
}

export default function GarmentPreview({
  item,
  primaryColor,
  accentColor,
  size = 44,
}: GarmentPreviewProps) {
  const accent = accentColor ?? item.accent;
  const primary = primaryColor ?? item.frameColor ?? item.color ?? '#1e293b';

  if (item.category === 'eyewear') {
    const shape = item.shape ?? 'square';
    const isRound = shape === 'round';
    const isAviator = shape === 'aviator';
    const isCatEye = shape === 'cateye';
    const isShield = shape === 'shield';
    const isHex = shape === 'hex';
    const isRimless = shape === 'rimless';

    return (
      <svg width={size} height={size * 0.56} viewBox="0 0 80 44" fill="none" aria-hidden="true">
        {/* Bridge */}
        <path
          d="M34 19 Q40 14 46 19"
          stroke={isRimless ? '#cbd5e1' : primary}
          strokeWidth={isRimless ? 1.5 : 2.5}
          strokeLinecap="round"
        />
        {isShield ? (
          <path
            d="M8 12 H72 Q73 28 60 31 Q46 32 40 24 Q34 32 20 31 Q7 28 8 12 Z"
            fill={accent + '44'}
            stroke={primary}
            strokeWidth={2.5}
          />
        ) : (
          <>
            {/* Left Lens */}
            {isRound ? (
              <circle cx="22" cy="22" r="12" fill={accent + '38'} stroke={primary} strokeWidth={2.5} />
            ) : isHex ? (
              <polygon
                points="10,22 16,12 28,12 34,22 28,32 16,32"
                fill={accent + '38'}
                stroke={primary}
                strokeWidth={2.5}
              />
            ) : isCatEye ? (
              <path
                d="M8 14 Q22 16 34 20 Q33 32 21 32 Q10 31 8 14 Z"
                fill={accent + '40'}
                stroke={primary}
                strokeWidth={2.5}
              />
            ) : isAviator ? (
              <path
                d="M9 14 Q22 12 34 15 Q34 31 23 34 Q10 32 9 14 Z"
                fill={accent + '3c'}
                stroke={primary}
                strokeWidth={2.5}
              />
            ) : (
              <rect
                x="9"
                y="12"
                width="25"
                height="20"
                rx={isRimless ? 9 : 5}
                fill={accent + '35'}
                stroke={isRimless ? accent : primary}
                strokeWidth={isRimless ? 1.4 : 2.6}
              />
            )}

            {/* Right Lens */}
            {isRound ? (
              <circle cx="58" cy="22" r="12" fill={accent + '38'} stroke={primary} strokeWidth={2.5} />
            ) : isHex ? (
              <polygon
                points="46,22 52,12 64,12 70,22 64,32 52,32"
                fill={accent + '38'}
                stroke={primary}
                strokeWidth={2.5}
              />
            ) : isCatEye ? (
              <path
                d="M72 14 Q58 16 46 20 Q47 32 59 32 Q70 31 72 14 Z"
                fill={accent + '40'}
                stroke={primary}
                strokeWidth={2.5}
              />
            ) : isAviator ? (
              <path
                d="M71 14 Q58 12 46 15 Q46 31 57 34 Q70 32 71 14 Z"
                fill={accent + '3c'}
                stroke={primary}
                strokeWidth={2.5}
              />
            ) : (
              <rect
                x="46"
                y="12"
                width="25"
                height="20"
                rx={isRimless ? 9 : 5}
                fill={accent + '35'}
                stroke={isRimless ? accent : primary}
                strokeWidth={isRimless ? 1.4 : 2.6}
              />
            )}
          </>
        )}
        {/* Lens Glint */}
        <path d="M15 16 L19 20 M52 16 L56 20" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (item.category === 'tops') {
    const isHoodie = item.id === 't1';
    const isBlazer = item.id === 't2';
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={`top-${item.id}`} x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={primary} />
            <stop offset="55%" stopColor={accent} stopOpacity="0.82" />
            <stop offset="100%" stopColor={primary} />
          </linearGradient>
        </defs>
        <path
          d="M22 12 L10 18 L6 34 L15 36 L17 24 L17 53 H47 V24 L49 36 L58 34 L54 18 L42 12 Q32 19 22 12 Z"
          fill={`url(#top-${item.id})`}
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {isHoodie && (
          <path d="M24 12 Q32 6 40 12" stroke="rgba(255,255,255,0.45)" strokeWidth="2" fill="none" />
        )}
        {isBlazer && (
          <path d="M24 13 L32 34 L40 13" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" fill="none" />
        )}
        <path d="M25 13 Q32 20 39 13" stroke="rgba(0,0,0,0.45)" strokeWidth="1.8" fill="none" />
      </svg>
    );
  }

  if (item.category === 'bottoms') {
    const style = item.style ?? 'pants';
    if (style === 'skirt') {
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <path
            d="M20 14 H44 L53 50 Q32 54 11 50 Z"
            fill={primary}
            stroke={accent}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <rect x="20" y="12" width="24" height="5" rx="2" fill={accent} fillOpacity="0.75" />
          <path d="M26 19 L22 49 M38 19 L42 49" stroke="rgba(255,255,255,0.2)" strokeWidth="1.2" />
        </svg>
      );
    }
    const isShorts = style === 'shorts';
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path
          d={
            isShorts
              ? 'M18 14 H46 L50 38 H35 L32 28 L29 38 H14 Z'
              : 'M19 12 H45 L48 53 H35 L32 28 L29 53 H16 Z'
          }
          fill={primary}
          stroke={accent}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <rect x="19" y="10" width="26" height="5" rx="2" fill={accent} fillOpacity="0.75" />
      </svg>
    );
  }

  // Outfits
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path
        d="M23 9 L13 14 L10 26 L17 27 L19 20 L19 32 H45 V20 L47 27 L54 26 L51 14 L41 9 Q32 14 23 9 Z"
        fill={item.topColor ?? primary}
        stroke={accent}
        strokeWidth="1.4"
      />
      <path
        d="M19 33 H45 L47 55 H35 L32 41 L29 55 H17 Z"
        fill={item.bottomColor ?? primary}
        stroke="rgba(255,255,255,0.25)"
        strokeWidth="1.3"
      />
    </svg>
  );
}

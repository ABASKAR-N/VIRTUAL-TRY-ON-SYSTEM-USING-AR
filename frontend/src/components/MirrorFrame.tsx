'use client';
import React, { useEffect, useRef } from 'react';

interface MirrorFrameProps {
  accent: string;
  isLoaded: boolean;
  isTracking?: boolean;
}

export default function MirrorFrame({ accent, isLoaded, isTracking = false }: MirrorFrameProps) {
  const scanRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isLoaded) return;
    const el = scanRef.current;
    if (!el) return;
    let y = -120;
    let raf: number;
    const animate = () => {
      y += 1.1;
      const maxH = el.parentElement?.clientHeight ?? window.innerHeight;
      if (y > maxH + 120) y = -120;
      el.style.transform = `translateY(${y}px)`;
      raf = requestAnimationFrame(animate);
    };
    animate();
    return () => cancelAnimationFrame(raf);
  }, [isLoaded]);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Top mirror reflection label */}
      <div className="mirror-label">
        <span className="mirror-label-text">
          {isTracking ? 'LIVE TRACKING LOCKED' : 'AURA SMART MIRROR'}
        </span>
        <div
          className="mirror-label-line"
          style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }}
        />
      </div>

      {/* Corner brackets */}
      {(['tl', 'tr', 'bl', 'br'] as const).map((pos) => (
        <div
          key={pos}
          className={`mirror-bracket mirror-bracket--${pos}`}
          style={{ borderColor: accent + '99' }}
        />
      ))}

      {/* Subtle ambient edge glow */}
      <div
        className="mirror-glow-edge mirror-glow-edge--left"
        style={{ background: `linear-gradient(to right, ${accent}24, transparent)` }}
      />
      <div
        className="mirror-glow-edge mirror-glow-edge--right"
        style={{ background: `linear-gradient(to left, ${accent}24, transparent)` }}
      />
      <div
        className="mirror-glow-edge mirror-glow-edge--top"
        style={{ background: `linear-gradient(to bottom, ${accent}1c, transparent)` }}
      />

      {/* Scanline sweep */}
      {isLoaded && (
        <div
          ref={scanRef}
          className="mirror-scanline"
          style={{ background: `linear-gradient(to bottom, transparent, ${accent}14, transparent)` }}
        />
      )}

      {/* Subtle optical grid */}
      <div className="mirror-grid" />
    </div>
  );
}

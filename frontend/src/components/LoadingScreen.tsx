'use client';
import React from 'react';
import { Sparkles, CheckCircle2, AlertTriangle } from 'lucide-react';

interface LoadingScreenProps {
  phase: string;
  progress: number;
  status: string;
  onDismiss?: () => void;
}

const STEPS = [
  { key: 'runtime', label: 'Vision WASM Engine' },
  { key: 'pose', label: 'Full-Body Pose Mesh' },
  { key: 'face', label: 'Facial Landmark AI' },
];

export default function LoadingScreen({ phase, progress, status, onDismiss }: LoadingScreenProps) {
  const phaseOrder = ['idle', 'runtime', 'pose', 'face', 'ready'];
  const currentIdx = phaseOrder.indexOf(phase);

  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <div className="loading-mirror">
        <div className="scanlines" />

        <div className="loading-center">
          <div className="loading-logo">
            <div className="logo-glow" />
            <div className="logo-ring">
              <Sparkles size={28} className="logo-icon text-white" />
            </div>
          </div>

          <h1 className="loading-title">AURA</h1>
          <p className="loading-sub">Atelier Virtual Fitting Room</p>

          <div className="w-full max-w-[260px] space-y-2 my-3">
            {STEPS.map((step, i) => {
              const stepIdx = i + 1;
              const isDone = currentIdx > stepIdx || phase === 'ready';
              const isActive = currentIdx === stepIdx;
              return (
                <div
                  key={step.key}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs transition-all ${
                    isDone
                      ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300'
                      : isActive
                      ? 'bg-purple-500/15 border-purple-400/40 text-white'
                      : 'bg-white/[0.03] border-white/10 text-white/40'
                  }`}
                >
                  <span className="font-medium">{step.label}</span>
                  {isDone ? (
                    <CheckCircle2 size={14} className="text-emerald-400" />
                  ) : isActive ? (
                    <span className="w-2 h-2 rounded-full bg-purple-400 animate-ping" />
                  ) : (
                    <span className="w-1.5 h-1.5 rounded-full bg-white/20" />
                  )}
                </div>
              );
            })}
          </div>

          <p className="loading-status flex items-center gap-1.5">
            {phase === 'error' && <AlertTriangle size={14} className="text-amber-400" />}
            {status}
          </p>

          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
            <div className="progress-glow" style={{ left: `calc(${progress}% - 12px)` }} />
          </div>

          <p className="progress-pct">{progress}%</p>

          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className="mt-2 px-4 py-2 rounded-full text-xs font-semibold text-white/70 hover:text-white bg-white/5 hover:bg-white/10 border border-white/15 transition-all cursor-pointer"
            >
              {phase === 'error' ? 'Continue to Studio Anyway' : 'Enter Studio While Loading'}
            </button>
          )}
        </div>
      </div>

      {(['tl', 'tr', 'bl', 'br'] as const).map((c) => (
        <div key={c} className={`corner-deco corner-${c}`} />
      ))}
    </div>
  );
}

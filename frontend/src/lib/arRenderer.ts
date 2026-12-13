// ─────────────────────────────────────────────────────────────────────────────
// AR Renderer — Realistic Snapchat-style 3D Face & Articulated Cloth Renderer
// ─────────────────────────────────────────────────────────────────────────────

import type { Point2D } from './trackingFilter';

export type { Point2D };

export type FilterPreset = 'natural' | 'studio' | 'glam' | 'cyber';

export interface FitAdjustments {
  scale: number;   // 0.8 .. 1.25
  offsetY: number; // -30 .. 30 px
}

export interface TrackingDynamics {
  sway: Point2D;
  speed: number;
  trail: { x: number; y: number; alpha: number }[];
  preset?: FilterPreset;
}

const DEFAULT_DYNAMICS: TrackingDynamics = {
  sway: { x: 0, y: 0 },
  speed: 0,
  trail: [],
  preset: 'studio',
};

function seeded(i: number): number {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

// ── Motion Trail / Snapchat Lens Shimmer ───────────────────────────────────
export function drawMotionTrail(
  ctx: CanvasRenderingContext2D,
  trail: { x: number; y: number; alpha: number }[],
  accent: string,
  preset: FilterPreset
) {
  if (trail.length < 2 || (preset !== 'glam' && preset !== 'cyber')) return;

  ctx.save();
  if (preset === 'cyber') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < trail.length; i++) {
      const p0 = trail[i - 1];
      const p1 = trail[i];
      const a = Math.min(0.65, p1.alpha * 0.55);
      ctx.strokeStyle = accent;
      ctx.globalAlpha = a;
      ctx.lineWidth = 2 + p1.alpha * 6;
      ctx.shadowBlur = 14;
      ctx.shadowColor = accent;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
  } else {
    // Glam / editorial shimmer bokeh particles trailing along movement
    trail.forEach((pt, i) => {
      const r = 2 + seeded(i * 7) * 4.5;
      const jx = (seeded(i * 13 + 3) - 0.5) * 32;
      const jy = (seeded(i * 19 + 5) - 0.5) * 26;
      ctx.globalAlpha = pt.alpha * 0.55;
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : accent;
      ctx.shadowBlur = 10;
      ctx.shadowColor = accent;
      ctx.beginPath();
      ctx.arc(pt.x + jx, pt.y + jy, r * pt.alpha, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore();
}

// ── Snapchat-Style Subtle Facial Studio Glow ───────────────────────────────
export function drawFaceLensEffects(
  ctx: CanvasRenderingContext2D,
  lm: Point2D[],
  accent: string,
  preset: FilterPreset,
  trail: { x: number; y: number; alpha: number }[]
) {
  const noseTip = lm[1];
  const leftCheek = lm[234];
  const rightCheek = lm[454];
  const forehead = lm[10];
  const chin = lm[152];
  if (!noseTip || !leftCheek || !rightCheek || !forehead || !chin) return;

  const faceW = Math.hypot(rightCheek.x - leftCheek.x, rightCheek.y - leftCheek.y);
  const faceH = Math.hypot(chin.x - forehead.x, chin.y - forehead.y);

  if (preset === 'studio' || preset === 'glam') {
    ctx.save();
    // Subtle cheek/highlight softbox reflection like beauty/studio lens
    const drawHighlight = (cx: number, cy: number, radius: number, alpha: number, color: string) => {
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      g.addColorStop(0, color);
      g.addColorStop(1, 'transparent');
      ctx.globalAlpha = alpha;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
    };
    drawHighlight(noseTip.x, forehead.y + faceH * 0.25, faceW * 0.55, 0.08, '#ffffff');
    if (preset === 'glam') {
      drawHighlight(leftCheek.x + faceW * 0.22, noseTip.y, faceW * 0.22, 0.14, accent);
      drawHighlight(rightCheek.x - faceW * 0.22, noseTip.y, faceW * 0.22, 0.14, accent);
    }
    ctx.restore();
  }

  drawMotionTrail(ctx, trail, accent, preset);
}

// ── Glasses (3D Yaw/Pitch Perspective + Occlusion + Dynamic Glare) ─────────
export function drawGlasses(
  ctx: CanvasRenderingContext2D,
  lm: Point2D[],
  shape: string,
  frameColor: string,
  lensColor: string,
  accent: string,
  video?: HTMLVideoElement | HTMLImageElement,
  fit: FitAdjustments = { scale: 1, offsetY: 0 },
  mirrored = true,
  dynamics: TrackingDynamics = DEFAULT_DYNAMICS
) {
  const loOuter = lm[33];
  const loInner = lm[133];
  const roInner = lm[362];
  const roOuter = lm[263];
  const noseBridge = lm[168];
  const noseTip = lm[1];
  const lEar = lm[234];
  const rEar = lm[454];
  const lBrow = lm[70];
  const rBrow = lm[300];
  if (!loOuter || !loInner || !roInner || !roOuter || !noseBridge) return;

  const lCx = (loOuter.x + loInner.x) / 2;
  const lCy = (loOuter.y + loInner.y) / 2 + fit.offsetY;
  const rCx = (roInner.x + roOuter.x) / 2;
  const rCy = (roInner.y + roOuter.y) / 2 + fit.offsetY;
  const faceW = Math.max(40, Math.hypot(roOuter.x - loOuter.x, roOuter.y - loOuter.y));

  // Estimate 3D Head Yaw (-1 left turn .. +1 right turn) & Pitch
  let yaw = 0;
  if (lEar && rEar && noseTip) {
    const leftSpan = Math.max(1, noseTip.x - lEar.x);
    const rightSpan = Math.max(1, rEar.x - noseTip.x);
    yaw = Math.max(-0.85, Math.min(0.85, (rightSpan - leftSpan) / (rightSpan + leftSpan)));
  }
  const pitch = noseTip
    ? Math.max(-0.35, Math.min(0.35, ((noseTip.y - noseBridge.y) / faceW - 0.34) * 1.4))
    : 0;

  const angle = Math.atan2(rCy - lCy, rCx - lCx);
  const baseLensW = Math.hypot(loOuter.x - loInner.x, loOuter.y - loInner.y) * 1.78 * fit.scale;
  const baseLensH =
    baseLensW *
    (shape === 'shield' || shape === 'oversized'
      ? 0.56
      : shape === 'round'
      ? 0.72
      : 0.65);

  // Foreshortening per eye based on 3D yaw
  const leftYawScale = Math.max(0.55, 1 - Math.max(0, -yaw) * 0.45);
  const rightYawScale = Math.max(0.55, 1 - Math.max(0, yaw) * 0.45);
  const pitchScale = Math.max(0.78, 1 - Math.abs(pitch) * 0.28);

  const frameThick = Math.max(3.2, faceW * 0.028 * fit.scale);
  const swayShiftX = dynamics.sway.x * 0.14;
  const swayShiftY = dynamics.sway.y * 0.14;

  ctx.save();

  // 1. Contact Shadow on Face & Nose Bridge (shifts with head angle)
  for (let s = 0; s < 2; s++) {
    ctx.save();
    ctx.filter = s === 0 ? 'blur(16px)' : 'blur(6px)';
    ctx.globalAlpha = s === 0 ? 0.3 : 0.16;
    ctx.fillStyle = '#000';
    [
      { cx: lCx + swayShiftX, cy: lCy + swayShiftY, w: baseLensW * leftYawScale },
      { cx: rCx + swayShiftX, cy: rCy + swayShiftY, w: baseLensW * rightYawScale },
    ].forEach(({ cx, cy, w }) => {
      ctx.save();
      ctx.translate(cx - yaw * 6, cy + (s === 0 ? 11 : 4) + pitch * 8);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.ellipse(
        0,
        0,
        (w * pitchScale) / (s === 0 ? 1.65 : 1.95),
        (baseLensH * pitchScale) / (s === 0 ? 1.65 : 2.2),
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }

  const defineLensPath = (w: number, h: number) => {
    ctx.beginPath();
    switch (shape) {
      case 'round':
        ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
        break;
      case 'cateye':
        ctx.moveTo(-w / 2, h / 4);
        ctx.bezierCurveTo(-w / 2, -h / 1.8, -w * 0.1, -h / 2, w / 2, -h / 1.1);
        ctx.quadraticCurveTo(w / 2.2, h / 3, 0, h / 2.5);
        ctx.quadraticCurveTo(-w / 4, h / 2, -w / 2, h / 4);
        break;
      case 'aviator':
        ctx.moveTo(-w * 0.44, -h * 0.42);
        ctx.quadraticCurveTo(-w * 0.1, -h / 2, w * 0.44, -h * 0.42);
        ctx.quadraticCurveTo(w / 2, -h * 0.1, w * 0.38, h * 0.35);
        ctx.quadraticCurveTo(w * 0.15, h / 2, -w * 0.1, h * 0.42);
        ctx.quadraticCurveTo(-w * 0.35, h * 0.38, -w * 0.44, -h * 0.42);
        break;
      case 'shield':
        ctx.roundRect(-w / 2, -h / 2, w, h, [4, 4, h / 2.5, h / 2.5]);
        break;
      case 'hex':
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3 - Math.PI / 6;
          const px = (Math.cos(a) * w) / 2;
          const py = (Math.sin(a) * h) / 2;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        break;
      case 'rimless':
        ctx.ellipse(0, 0, w / 2, h / 2.2, 0, 0, Math.PI * 2);
        break;
      case 'oversized':
        ctx.roundRect(-w / 2, -h / 2, w, h, w * 0.12);
        break;
      default:
        ctx.roundRect(-w / 2, -h / 2, w, h, w * 0.08);
    }
    ctx.closePath();
  };

  // Temple Arms drawn behind lenses with yaw-aware occlusion
  const drawTemple = (from: Point2D, ear: Point2D | undefined, dir: number, visibility: number) => {
    if (visibility <= 0.12) return;
    const fy = from.y + fit.offsetY + swayShiftY;
    const fx = from.x + swayShiftX;
    const ex = ear ? ear.x : fx + dir * faceW * 0.55 * visibility;
    const ey = (ear ? ear.y : fy + faceW * 0.14) + fit.offsetY * 0.5;

    ctx.save();
    ctx.globalAlpha = Math.min(1, visibility);
    ctx.save();
    ctx.globalAlpha *= 0.3;
    ctx.filter = 'blur(3px)';
    ctx.beginPath();
    ctx.moveTo(fx, fy + 2);
    ctx.bezierCurveTo(fx + dir * 18, fy - 8, ex - dir * 14, ey - 10, ex, ey + 8);
    ctx.strokeStyle = '#000';
    ctx.lineWidth = frameThick + 1;
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.bezierCurveTo(fx + dir * 18, fy - 10, ex - dir * 14, ey - 12, ex, ey + 5);
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = frameThick;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.32)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(fx + dir * 5, fy - 2);
    ctx.bezierCurveTo(fx + dir * 22, fy - 12, ex - dir * 18, ey - 14, ex - dir * 5, ey + 2);
    ctx.stroke();
    ctx.restore();
  };

  const leftTempleVis = Math.max(0, 1 + yaw * 1.45);
  const rightTempleVis = Math.max(0, 1 - yaw * 1.45);
  drawTemple(loOuter, lEar, -1, leftTempleVis);
  drawTemple(roOuter, rEar, 1, rightTempleVis);

  const drawLens = (cx: number, cy: number, lw: number, lh: number) => {
    ctx.save();
    ctx.translate(cx + swayShiftX, cy + swayShiftY);
    ctx.rotate(angle);

    // Optical Refraction
    if (video) {
      const vw = video instanceof HTMLVideoElement ? video.videoWidth : video.naturalWidth;
      const vh = video instanceof HTMLVideoElement ? video.videoHeight : video.naturalHeight;
      if (vw > 0 && vh > 0) {
        ctx.save();
        defineLensPath(lw, lh);
        ctx.clip();
        const zoom = 1.06;
        const cw = ctx.canvas.width;
        const ch = ctx.canvas.height;
        const normCx = cx / cw;
        const normCy = cy / ch;
        const sw = ((lw / cw) * vw) / zoom;
        const sh = ((lh / ch) * vh) / zoom;
        const sx = (mirrored ? 1 - normCx : normCx) * vw - sw / 2;
        const sy = normCy * vh - sh / 2;
        ctx.save();
        if (mirrored) ctx.scale(-1, 1);
        ctx.drawImage(video, sx, sy, sw, sh, -lw / 2, -lh / 2, lw, lh);
        ctx.restore();

        ctx.globalAlpha = 0.08;
        const dg = ctx.createRadialGradient(0, 0, 0, 0, 0, lw / 2);
        dg.addColorStop(0, 'transparent');
        dg.addColorStop(0.7, 'transparent');
        dg.addColorStop(1, lensColor);
        ctx.fillStyle = dg;
        ctx.fill();
        ctx.restore();
      }
    }

    // Polarized Tint
    defineLensPath(lw, lh);
    const lg = ctx.createLinearGradient(0, -lh / 2, 0, lh / 2);
    lg.addColorStop(0, lensColor);
    lg.addColorStop(0.35, accent + '44');
    lg.addColorStop(0.65, lensColor);
    lg.addColorStop(1, accent + '66');
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = lg;
    ctx.fill();

    // Dynamic Specular Glare sweeping with head yaw/pitch
    ctx.save();
    defineLensPath(lw, lh);
    ctx.clip();
    const glareOffset = yaw * lw * 0.45;
    const rg = ctx.createLinearGradient(
      -lw * 0.65 + glareOffset,
      -lh * 0.65,
      lw * 0.65 + glareOffset,
      lh * 0.65
    );
    rg.addColorStop(0, 'rgba(255,255,255,0.48)');
    rg.addColorStop(0.14, 'rgba(255,255,255,0.08)');
    rg.addColorStop(0.45, 'transparent');
    rg.addColorStop(0.84, 'rgba(255,255,255,0.14)');
    rg.addColorStop(1, 'rgba(255,255,255,0.24)');
    ctx.fillStyle = rg;
    ctx.fill();

    ctx.globalAlpha = 0.46;
    ctx.beginPath();
    ctx.roundRect(-lw * 0.28 + glareOffset * 0.35, -lh * 0.36, lw * 0.14, lh * 0.28, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.fill();
    ctx.restore();

    // 3D Frame Bevel
    if (shape !== 'rimless') {
      ctx.lineWidth = frameThick + 2;
      ctx.strokeStyle = 'rgba(0,0,0,0.48)';
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      defineLensPath(lw, lh);
      ctx.stroke();

      ctx.lineWidth = frameThick;
      ctx.strokeStyle = frameColor;
      defineLensPath(lw, lh);
      ctx.stroke();

      ctx.save();
      defineLensPath(lw, lh);
      ctx.clip();
      ctx.lineWidth = frameThick * 2.2;
      ctx.strokeStyle = 'rgba(255,255,255,0.32)';
      ctx.beginPath();
      ctx.moveTo(-lw, -lh * 0.48);
      ctx.lineTo(lw, -lh * 0.48);
      ctx.stroke();
      ctx.restore();

      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      defineLensPath(Math.max(4, lw - frameThick), Math.max(4, lh - frameThick));
      ctx.stroke();
    } else {
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      defineLensPath(lw, lh);
      ctx.stroke();
    }

    ctx.restore();
  };

  // Draw further lens first for accurate 3D overlap on extreme turns
  if (yaw >= 0) {
    drawLens(rCx, rCy, baseLensW * rightYawScale, baseLensH * pitchScale);
    drawLens(lCx, lCy, baseLensW * leftYawScale, baseLensH * pitchScale);
  } else {
    drawLens(lCx, lCy, baseLensW * leftYawScale, baseLensH * pitchScale);
    drawLens(rCx, rCy, baseLensW * rightYawScale, baseLensH * pitchScale);
  }

  // Nose Pads & 3D Bridge
  const padW = Math.max(2.5, faceW * 0.017);
  const padH = padW * 1.8;
  const drawNosePad = (x: number, y: number, side: number) => {
    ctx.save();
    ctx.translate(x + swayShiftX, y + fit.offsetY + swayShiftY);
    ctx.rotate(angle + side * 0.35);
    ctx.beginPath();
    ctx.ellipse(0, 0, padW, padH, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(220,220,230,0.55)';
    ctx.fill();
    ctx.restore();
  };
  drawNosePad(noseBridge.x - faceW * 0.038, noseBridge.y + faceW * 0.04, -1);
  drawNosePad(noseBridge.x + faceW * 0.038, noseBridge.y + faceW * 0.04, 1);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(loInner.x + swayShiftX, loInner.y + fit.offsetY + swayShiftY);
  const bMidY =
    (lBrow && rBrow
      ? Math.min(noseBridge.y - 6, (lBrow.y + rBrow.y) / 2 + 8)
      : noseBridge.y - 8) +
    fit.offsetY +
    swayShiftY;
  ctx.quadraticCurveTo(
    noseBridge.x + swayShiftX - yaw * 6,
    bMidY,
    roInner.x + swayShiftX,
    roInner.y + fit.offsetY + swayShiftY
  );
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = frameThick + 1.5;
  ctx.stroke();
  ctx.strokeStyle = frameColor;
  ctx.lineWidth = Math.max(1.5, frameThick - 0.5);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

// ── Top Wear (Articulated Sleeves + Spring Cloth Trailing) ──────────────────
export function drawTopWear(
  ctx: CanvasRenderingContext2D,
  lsRaw: Point2D,
  rsRaw: Point2D,
  lhRaw: Point2D,
  rhRaw: Point2D,
  color: string,
  accent: string,
  fit: FitAdjustments = { scale: 1, offsetY: 0 },
  leRaw?: Point2D,
  reRaw?: Point2D,
  dynamics: TrackingDynamics = DEFAULT_DYNAMICS
) {
  const cxRaw = (lsRaw.x + rsRaw.x) / 2;
  const anchorY = (lsRaw.y + rsRaw.y) / 2;
  const scalePoint = (p: Point2D, swayFactor = 0): Point2D => ({
    x: cxRaw + (p.x - cxRaw) * fit.scale + dynamics.sway.x * swayFactor,
    y: anchorY + (p.y - anchorY) * fit.scale + fit.offsetY + dynamics.sway.y * swayFactor,
  });

  const ls = scalePoint(lsRaw, 0.12);
  const rs = scalePoint(rsRaw, 0.12);
  const lh = scalePoint(lhRaw, 0.72);
  const rh = scalePoint(rhRaw, 0.72);
  const le = leRaw ? scalePoint(leRaw, 0.55) : undefined;
  const re = reRaw ? scalePoint(reRaw, 0.55) : undefined;

  const cx = (ls.x + rs.x) / 2;
  const topY = (ls.y + rs.y) / 2;
  const sw = Math.max(40, Math.hypot(rs.x - ls.x, rs.y - ls.y));
  const arm = sw * 0.52;
  const hipY = (lh.y + rh.y) / 2;
  const bodyH = Math.max(44, hipY - topY);
  const nw = sw * 0.2;
  const nd = bodyH * 0.17;

  ctx.save();
  ctx.shadowBlur = 28;
  ctx.shadowColor = 'rgba(0,0,0,0.6)';

  const fabricGrad = ctx.createLinearGradient(ls.x - arm, 0, rs.x + arm, 0);
  fabricGrad.addColorStop(0, 'rgba(0,0,0,0.46)');
  fabricGrad.addColorStop(0.18, color);
  fabricGrad.addColorStop(0.5, accent + 'd8');
  fabricGrad.addColorStop(0.82, color);
  fabricGrad.addColorStop(1, 'rgba(0,0,0,0.46)');

  const drawSleeve = (shoulder: Point2D, elbow: Point2D | undefined, dir: number) => {
    const endX = elbow ? elbow.x : shoulder.x + dir * arm * 0.85;
    const endY = elbow ? elbow.y : shoulder.y + bodyH * 0.34;
    const sleeveW = sw * 0.17;
    const angle = Math.atan2(endY - shoulder.y, endX - shoulder.x);
    const nx = -Math.sin(angle) * sleeveW;
    const ny = Math.cos(angle) * sleeveW;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(shoulder.x + nx * 1.15, shoulder.y + ny * 1.15);
    ctx.lineTo(endX + nx * 0.82, endY + ny * 0.82);
    ctx.lineTo(endX - nx * 0.82, endY - ny * 0.82);
    ctx.lineTo(shoulder.x - nx * 1.15, shoulder.y - ny * 1.15);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.94;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  };

  // Articulated sleeves follow elbow landmarks
  drawSleeve(ls, le, -1);
  drawSleeve(rs, re, 1);

  const defineTorsoPath = () => {
    ctx.beginPath();
    ctx.moveTo(cx + nw, topY);
    ctx.lineTo(rs.x + sw * 0.08, topY - bodyH * 0.03);
    ctx.quadraticCurveTo(rs.x + sw * 0.14, topY + bodyH * 0.2, rs.x * 0.94 + cx * 0.06, topY + bodyH * 0.38);
    ctx.lineTo(rh.x + sw * 0.06, hipY);
    ctx.quadraticCurveTo(cx, hipY + 8, lh.x - sw * 0.06, hipY);
    ctx.lineTo(ls.x * 0.94 + cx * 0.06, topY + bodyH * 0.38);
    ctx.quadraticCurveTo(ls.x - sw * 0.14, topY + bodyH * 0.2, ls.x - sw * 0.08, topY - bodyH * 0.03);
    ctx.lineTo(cx - nw, topY);
    ctx.quadraticCurveTo(cx, topY + nd * 1.65, cx + nw, topY);
    ctx.closePath();
  };

  // AO Feather Shadow
  ctx.save();
  ctx.globalAlpha = 0.26;
  ctx.filter = 'blur(10px)';
  defineTorsoPath();
  ctx.fillStyle = '#000';
  ctx.fill();
  ctx.restore();

  // Main Fabric
  defineTorsoPath();
  ctx.fillStyle = fabricGrad;
  ctx.globalAlpha = 0.96;
  ctx.fill();

  // Deterministic Fabric Grain & Dynamic Drape Folds
  ctx.save();
  defineTorsoPath();
  ctx.clip();
  ctx.globalAlpha = 0.05;
  const minX = ls.x - arm;
  const spanW = sw + arm * 2;
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#fff' : '#000';
    ctx.fillRect(minX + seeded(i) * spanW, topY + seeded(i + 500) * bodyH, 1.3, 1.3);
  }
  ctx.restore();

  // Collar contour + trim
  ctx.beginPath();
  ctx.moveTo(cx - nw, topY);
  ctx.quadraticCurveTo(cx, topY + nd * 1.75, cx + nw, topY);
  ctx.strokeStyle = 'rgba(0,0,0,0.38)';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  defineTorsoPath();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();
}

// ── Bottom Wear (Spring Hem Trailing + Fabric Folds) ───────────────────────
export function drawBottomWear(
  ctx: CanvasRenderingContext2D,
  lhRaw: Point2D,
  rhRaw: Point2D,
  lkRaw: Point2D,
  rkRaw: Point2D,
  laRaw: Point2D,
  raRaw: Point2D,
  color: string,
  accent: string,
  style: string,
  fit: FitAdjustments = { scale: 1, offsetY: 0 },
  dynamics: TrackingDynamics = DEFAULT_DYNAMICS
) {
  const hipBaseX = (lhRaw.x + rhRaw.x) / 2;
  const hipBaseY = (lhRaw.y + rhRaw.y) / 2;
  const scaleP = (p: Point2D, swayFactor: number): Point2D => ({
    x: hipBaseX + (p.x - hipBaseX) * fit.scale + dynamics.sway.x * swayFactor,
    y: hipBaseY + (p.y - hipBaseY) * fit.scale + fit.offsetY + dynamics.sway.y * swayFactor,
  });

  const lh = scaleP(lhRaw, 0.15);
  const rh = scaleP(rhRaw, 0.15);
  const lk = scaleP(lkRaw, 0.55);
  const rk = scaleP(rkRaw, 0.55);
  const la = scaleP(laRaw, 0.9);
  const ra = scaleP(raRaw, 0.9);

  ctx.save();
  const hipMidX = (lh.x + rh.x) / 2;
  const hipMidY = (lh.y + rh.y) / 2;
  const hipW = Math.max(30, Math.hypot(rh.x - lh.x, rh.y - lh.y) * 1.35);
  const hipTilt = Math.atan2(rh.y - lh.y, rh.x - lh.x);

  const createFabricGradient = (x1: number, y1: number, x2: number, y2: number, isLeg = false) => {
    const grad = ctx.createLinearGradient(x1, y1, x2, y2);
    if (isLeg) {
      grad.addColorStop(0, 'rgba(0,0,0,0.62)');
      grad.addColorStop(0.15, color);
      grad.addColorStop(0.42, accent + 'd0');
      grad.addColorStop(0.7, color);
      grad.addColorStop(0.9, 'rgba(0,0,0,0.38)');
      grad.addColorStop(1, 'rgba(0,0,0,0.68)');
    } else {
      grad.addColorStop(0, 'rgba(0,0,0,0.48)');
      grad.addColorStop(0.25, color);
      grad.addColorStop(0.5, accent + 'd0');
      grad.addColorStop(0.75, color);
      grad.addColorStop(1, 'rgba(0,0,0,0.48)');
    }
    return grad;
  };

  const applyMaterial = (
    mainPath: () => void,
    bounds: { x: number; y: number; w: number; h: number },
    isLeg = false,
    legIdx = 0
  ) => {
    ctx.save();

    ctx.save();
    ctx.shadowBlur = 26;
    ctx.shadowColor = 'rgba(0,0,0,0.68)';
    ctx.globalAlpha = 0.36;
    mainPath();
    ctx.fillStyle = '#000';
    ctx.fill();
    ctx.restore();

    mainPath();
    ctx.fillStyle = createFabricGradient(bounds.x, bounds.y, bounds.x + Math.max(1, bounds.w), bounds.y, isLeg);
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.globalAlpha = 0.3;
    const foldCount = isLeg ? 5 : 8;
    for (let f = 0; f < foldCount; f++) {
      const sBase = f + legIdx * 31;
      const fx = bounds.x + bounds.w * (0.12 + seeded(sBase) * 0.76);
      const fy = bounds.y + bounds.h * (isLeg ? seeded(sBase + 7) * 0.7 : 0.1);
      const fh = bounds.h * (0.22 + seeded(sBase + 13) * 0.35);
      const fw = Math.max(3, bounds.w * (0.05 + seeded(sBase + 19) * 0.08));

      const foldGrad = ctx.createLinearGradient(fx - fw, 0, fx + fw, 0);
      foldGrad.addColorStop(0, 'transparent');
      foldGrad.addColorStop(0.3, 'rgba(255,255,255,0.14)');
      foldGrad.addColorStop(0.6, 'rgba(0,0,0,0.38)');
      foldGrad.addColorStop(1, 'transparent');

      ctx.beginPath();
      if (isLeg) {
        ctx.moveTo(fx, fy);
        ctx.quadraticCurveTo(
          fx + (legIdx === 1 ? fw : -fw) * 2.5,
          fy + fh / 2,
          fx + (legIdx === 1 ? fw : -fw),
          fy + fh
        );
      } else {
        ctx.moveTo(fx, bounds.y);
        ctx.quadraticCurveTo(
          fx + fw * (seeded(sBase + 23) - 0.5) * 2 + dynamics.sway.x * 0.4,
          fy + fh / 2,
          fx + dynamics.sway.x * 0.5,
          bounds.y + bounds.h
        );
      }
      ctx.lineWidth = fw * 2.6;
      ctx.lineCap = 'round';
      ctx.strokeStyle = foldGrad;
      ctx.stroke();
    }

    ctx.globalAlpha = 0.04;
    const grainCount = Math.min(200, Math.floor(Math.max(1, bounds.w * bounds.h) * 0.014));
    for (let i = 0; i < grainCount; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#fff' : '#000';
      ctx.fillRect(
        bounds.x + seeded(i + 100) * bounds.w,
        bounds.y + seeded(i + 400) * bounds.h,
        1.4,
        1.4
      );
    }
    ctx.restore();

    mainPath();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  };

  if (style === 'skirt') {
    const hemY = (lk.y + rk.y) / 2 + hipW * 0.2;
    const flare = hipW * 0.7;
    const ctlY = hipMidY + (hemY - hipMidY) * 0.5;
    const hemShift = dynamics.sway.x * 0.55;

    const skirtPath = () => {
      ctx.beginPath();
      ctx.moveTo(lh.x - hipW * 0.5, lh.y);
      ctx.lineTo(rh.x + hipW * 0.5, rh.y);
      ctx.quadraticCurveTo(
        rh.x + hipW * 0.5 + flare * 0.4 + hemShift * 0.4,
        ctlY,
        hipMidX + hipW * 0.5 + flare + hemShift,
        hemY
      );
      ctx.quadraticCurveTo(
        hipMidX + hemShift,
        hemY + hipW * 0.3,
        hipMidX - hipW * 0.5 - flare + hemShift,
        hemY
      );
      ctx.quadraticCurveTo(
        lh.x - hipW * 0.5 - flare * 0.4 + hemShift * 0.4,
        ctlY,
        lh.x - hipW * 0.5,
        lh.y
      );
      ctx.closePath();
    };

    const bounds = {
      x: hipMidX - hipW * 0.5 - flare + hemShift,
      y: hipMidY,
      w: hipW + flare * 2,
      h: Math.max(40, hemY - hipMidY + hipW * 0.3),
    };
    applyMaterial(skirtPath, bounds);
  } else {
    const isShorts = style === 'shorts';
    const bL = isShorts ? lk : la;
    const bR = isShorts ? rk : ra;
    const leW = hipW * (isShorts ? 0.45 : 0.35);
    const crotchY =
      Math.min(lk.y, rk.y) - (Math.min(lk.y, rk.y) - hipMidY) * (isShorts ? 0.3 : 0.6);

    const renderLeg = (hip: Point2D, knee: Point2D, ankle: Point2D, isRight: boolean) => {
      const dir = isRight ? 1 : -1;
      const hx = hip.x + dir * hipW * 0.45;
      const cx = hipMidX + dir * hipW * 0.1;
      const outKneeX = knee.x + dir * leW * 0.9;
      const inKneeX = knee.x - dir * leW * 0.7;
      const outAnkleX = ankle.x + dir * leW;
      const inAnkleX = ankle.x - dir * leW;

      const legPath = () => {
        ctx.beginPath();
        ctx.moveTo(cx, hipMidY);
        ctx.lineTo(hx, hip.y);
        ctx.quadraticCurveTo(hx + dir * leW * 0.2, (hip.y + knee.y) / 2, outKneeX, knee.y);
        ctx.lineTo(outAnkleX, ankle.y);
        ctx.quadraticCurveTo(ankle.x, ankle.y + leW * 0.3, inAnkleX, ankle.y);
        ctx.lineTo(inKneeX, knee.y);
        ctx.quadraticCurveTo(cx - dir * leW * 0.1, (crotchY + knee.y) / 2, cx, crotchY);
        ctx.closePath();
      };

      const boundsX = Math.min(hx, cx, outAnkleX, inAnkleX);
      const boundsW = Math.max(hx, cx, outAnkleX, inAnkleX) - boundsX;
      applyMaterial(
        legPath,
        { x: boundsX, y: hipMidY, w: boundsW, h: Math.max(30, ankle.y - hipMidY) },
        true,
        isRight ? 1 : 0
      );

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(hx, hip.y);
      ctx.quadraticCurveTo(hx + dir * leW * 0.2, (hip.y + knee.y) / 2, outKneeX, knee.y);
      ctx.lineTo(outAnkleX, ankle.y);
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    };

    if (bL.y < bR.y) {
      renderLeg(lh, lk, bL, false);
      renderLeg(rh, rk, bR, true);
    } else {
      renderLeg(rh, rk, bR, true);
      renderLeg(lh, lk, bL, false);
    }

    ctx.beginPath();
    ctx.moveTo(hipMidX - hipW * 0.08, hipMidY);
    ctx.quadraticCurveTo(hipMidX - hipW * 0.1, crotchY, hipMidX, crotchY + hipW * 0.05);
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Waistband
  ctx.save();
  ctx.translate(hipMidX, hipMidY);
  ctx.rotate(hipTilt);

  const wbH = 20;
  const wbW = hipW * 1.05;
  const wbY = -11;

  ctx.beginPath();
  ctx.roundRect(-wbW / 2, wbY, wbW, wbH, [4, 4, 6, 6]);
  const wbGrad = ctx.createLinearGradient(-wbW / 2, 0, wbW / 2, 0);
  wbGrad.addColorStop(0, 'rgba(0,0,0,0.8)');
  wbGrad.addColorStop(0.2, color);
  wbGrad.addColorStop(0.5, accent);
  wbGrad.addColorStop(0.8, color);
  wbGrad.addColorStop(1, 'rgba(0,0,0,0.8)');
  ctx.fillStyle = wbGrad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.38)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-wbW / 2, wbY + 1.5);
  ctx.lineTo(wbW / 2, wbY + 1.5);
  ctx.stroke();

  const drawLoop = (x: number) => {
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x - 4, wbY - 2, 8, wbH + 4, 2);
    ctx.fill();
    ctx.stroke();
  };
  drawLoop(-wbW * 0.35);
  drawLoop(wbW * 0.35);
  drawLoop(-wbW * 0.15);
  drawLoop(wbW * 0.15);

  ctx.beginPath();
  ctx.arc(0, wbY + wbH / 2, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = '#b87333';
  ctx.fill();
  ctx.strokeStyle = '#5c3a1a';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

// ── Outfit (combined top + bottom) ─────────────────────────────────────────
export function drawOutfit(
  ctx: CanvasRenderingContext2D,
  lm: Point2D[],
  topColor: string,
  topAccent: string,
  bottomColor: string,
  bottomAccent: string,
  bottomStyle: string,
  fit: FitAdjustments = { scale: 1, offsetY: 0 },
  dynamics: TrackingDynamics = DEFAULT_DYNAMICS
) {
  if (lm[23] && lm[24] && lm[25] && lm[26] && lm[27] && lm[28]) {
    drawBottomWear(
      ctx,
      lm[23],
      lm[24],
      lm[25],
      lm[26],
      lm[27],
      lm[28],
      bottomColor,
      bottomAccent,
      bottomStyle,
      fit,
      dynamics
    );
  }
  if (lm[11] && lm[12] && lm[23] && lm[24]) {
    drawTopWear(
      ctx,
      lm[11],
      lm[12],
      lm[23],
      lm[24],
      topColor,
      topAccent,
      fit,
      lm[13],
      lm[14],
      dynamics
    );
  }
}

// ── Skeleton & Face Mesh HUD Overlays ──────────────────────────────────────
export function drawPoseSkeleton(ctx: CanvasRenderingContext2D, lm: Point2D[], accent: string) {
  const edges: [number, number][] = [
    [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
    [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28],
  ];
  ctx.save();
  ctx.strokeStyle = accent + '88';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  edges.forEach(([a, b]) => {
    if (!lm[a] || !lm[b]) return;
    ctx.beginPath();
    ctx.moveTo(lm[a].x, lm[a].y);
    ctx.lineTo(lm[b].x, lm[b].y);
    ctx.stroke();
  });
  ctx.setLineDash([]);
  [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].forEach((i) => {
    if (!lm[i]) return;
    ctx.beginPath();
    ctx.arc(lm[i].x, lm[i].y, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(lm[i].x, lm[i].y, 7, 0, Math.PI * 2);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  });
  ctx.restore();
}

export function drawFaceMeshHud(ctx: CanvasRenderingContext2D, lm: Point2D[], accent: string) {
  const key = [33, 133, 362, 263, 168, 70, 300, 234, 454, 1, 61, 291, 152, 10];
  ctx.save();
  ctx.strokeStyle = accent + '55';
  ctx.lineWidth = 1;
  [33, 133, 168, 362, 263].forEach((idx, i, arr) => {
    if (i === 0 || !lm[idx] || !lm[arr[i - 1]]) return;
    ctx.beginPath();
    ctx.moveTo(lm[arr[i - 1]].x, lm[arr[i - 1]].y);
    ctx.lineTo(lm[idx].x, lm[idx].y);
    ctx.stroke();
  });
  key.forEach((idx) => {
    if (!lm[idx]) return;
    ctx.beginPath();
    ctx.arc(lm[idx].x, lm[idx].y, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
  });
  ctx.restore();
}

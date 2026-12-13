// ─────────────────────────────────────────────────────────────────────────────
// AR Renderer — Canvas drawing functions for the Virtual Try-On system
// ─────────────────────────────────────────────────────────────────────────────

export type Point2D = { x: number; y: number };

export interface FitAdjustments {
  scale: number;   // 0.8 .. 1.25 (default 1)
  offsetY: number; // -30 .. 30 px (default 0)
}

// Deterministic pseudo-random helper so fabric grain & creases don't flicker at 60fps
function seeded(i: number): number {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

// ── Glasses ────────────────────────────────────────────────────────────────
export function drawGlasses(
  ctx: CanvasRenderingContext2D,
  lm: Point2D[],
  shape: string,
  frameColor: string,
  lensColor: string,
  accent: string,
  video?: HTMLVideoElement | HTMLImageElement,
  fit: FitAdjustments = { scale: 1, offsetY: 0 },
  mirrored = true
) {
  const loOuter = lm[33];
  const loInner = lm[133];
  const roInner = lm[362];
  const roOuter = lm[263];
  const noseBridge = lm[168];
  const lEar = lm[234];
  const rEar = lm[454];
  const lBrow = lm[70];
  const rBrow = lm[300];
  if (!loOuter || !loInner || !roInner || !roOuter || !noseBridge) return;

  const lCx = (loOuter.x + loInner.x) / 2;
  const lCy = (loOuter.y + loInner.y) / 2 + fit.offsetY;
  const rCx = (roInner.x + roOuter.x) / 2;
  const rCy = (roInner.y + roOuter.y) / 2 + fit.offsetY;
  const faceW = Math.hypot(roOuter.x - loOuter.x, roOuter.y - loOuter.y);
  const lensW = Math.hypot(loOuter.x - loInner.x, loOuter.y - loInner.y) * 1.75 * fit.scale;
  const lensH =
    lensW *
    (shape === 'shield' || shape === 'oversized'
      ? 0.56
      : shape === 'round'
      ? 0.72
      : 0.65);
  const angle = Math.atan2(rCy - lCy, rCx - lCx);
  const frameThick = Math.max(3.5, faceW * 0.028 * fit.scale);

  ctx.save();

  // 1. Cast Shadow on Face (multi-layer AO)
  for (let s = 0; s < 2; s++) {
    ctx.save();
    ctx.filter = s === 0 ? 'blur(18px)' : 'blur(6px)';
    ctx.globalAlpha = s === 0 ? 0.28 : 0.14;
    ctx.fillStyle = '#000';
    [
      { cx: lCx, cy: lCy },
      { cx: rCx, cy: rCy },
    ].forEach(({ cx, cy }) => {
      ctx.save();
      ctx.translate(cx, cy + (s === 0 ? 12 : 5));
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.ellipse(
        0,
        0,
        lensW / (s === 0 ? 1.6 : 1.9),
        lensH / (s === 0 ? 1.6 : 2.2),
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

  const drawLens = (cx: number, cy: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    // A. Refraction (magnified source behind lens)
    if (video) {
      const vw = video instanceof HTMLVideoElement ? video.videoWidth : video.naturalWidth;
      const vh = video instanceof HTMLVideoElement ? video.videoHeight : video.naturalHeight;
      if (vw > 0 && vh > 0) {
        ctx.save();
        defineLensPath(lensW, lensH);
        ctx.clip();
        const zoom = 1.06;
        const cw = ctx.canvas.width;
        const ch = ctx.canvas.height;
        const normCx = cx / cw;
        const normCy = cy / ch;
        const sw = ((lensW / cw) * vw) / zoom;
        const sh = ((lensH / ch) * vh) / zoom;
        const sx = (mirrored ? 1 - normCx : normCx) * vw - sw / 2;
        const sy = normCy * vh - sh / 2;
        ctx.save();
        if (mirrored) ctx.scale(-1, 1);
        ctx.drawImage(video, sx, sy, sw, sh, -lensW / 2, -lensH / 2, lensW, lensH);
        ctx.restore();

        ctx.globalAlpha = 0.08;
        const dg = ctx.createRadialGradient(0, 0, 0, 0, 0, lensW / 2);
        dg.addColorStop(0, 'transparent');
        dg.addColorStop(0.7, 'transparent');
        dg.addColorStop(1, lensColor);
        ctx.fillStyle = dg;
        ctx.fill();
        ctx.restore();
      }
    }

    // B. Polarized lens gradient
    defineLensPath(lensW, lensH);
    const lg = ctx.createLinearGradient(0, -lensH / 2, 0, lensH / 2);
    lg.addColorStop(0, lensColor);
    lg.addColorStop(0.35, accent + '44');
    lg.addColorStop(0.65, lensColor);
    lg.addColorStop(1, accent + '66');
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = lg;
    ctx.fill();

    // C. Subtle chromatic edge
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#ff3b30';
    defineLensPath(lensW + 2, lensH + 1);
    ctx.stroke();
    ctx.translate(1.2, 0.5);
    ctx.strokeStyle = '#007aff';
    defineLensPath(lensW + 2, lensH + 1);
    ctx.stroke();
    ctx.restore();

    // D. Environment reflection sweep
    ctx.save();
    defineLensPath(lensW, lensH);
    ctx.clip();
    const rg = ctx.createLinearGradient(-lensW * 0.6, -lensH * 0.6, lensW * 0.6, lensH * 0.6);
    rg.addColorStop(0, 'rgba(255,255,255,0.48)');
    rg.addColorStop(0.12, 'rgba(255,255,255,0.08)');
    rg.addColorStop(0.45, 'transparent');
    rg.addColorStop(0.85, 'rgba(255,255,255,0.12)');
    rg.addColorStop(1, 'rgba(255,255,255,0.22)');
    ctx.fillStyle = rg;
    ctx.fill();

    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.roundRect(-lensW * 0.28, -lensH * 0.38, lensW * 0.14, lensH * 0.28, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.fill();
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.ellipse(lensW * 0.18, -lensH * 0.15, lensW * 0.04, lensH * 0.06, 0.3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fill();
    ctx.restore();

    // E. 3D Frame Bevel
    if (shape !== 'rimless') {
      ctx.lineWidth = frameThick + 2;
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      defineLensPath(lensW, lensH);
      ctx.stroke();

      ctx.lineWidth = frameThick;
      ctx.strokeStyle = frameColor;
      defineLensPath(lensW, lensH);
      ctx.stroke();

      ctx.save();
      defineLensPath(lensW, lensH);
      ctx.clip();
      ctx.lineWidth = frameThick * 2.4;
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.beginPath();
      ctx.moveTo(-lensW, -lensH * 0.48);
      ctx.lineTo(lensW, -lensH * 0.48);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.moveTo(-lensW, lensH * 0.42);
      ctx.lineTo(lensW, lensH * 0.42);
      ctx.stroke();
      ctx.restore();

      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      defineLensPath(lensW - frameThick, lensH - frameThick);
      ctx.stroke();
    } else {
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255,255,255,0.38)';
      defineLensPath(lensW, lensH);
      ctx.stroke();
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = frameColor;
      ctx.beginPath();
      ctx.moveTo(-lensW / 2.5, lensH / 3);
      ctx.lineTo(lensW / 2.5, lensH / 3);
      ctx.stroke();
    }

    ctx.restore();
  };

  drawLens(lCx, lCy);
  drawLens(rCx, rCy);

  // Nose Pads
  const padW = Math.max(2.5, faceW * 0.017);
  const padH = padW * 1.8;
  const drawNosePad = (x: number, y: number, side: number) => {
    ctx.save();
    ctx.translate(x, y + fit.offsetY);
    ctx.rotate(angle + side * 0.35);
    ctx.beginPath();
    ctx.moveTo(0, -padH * 1.5);
    ctx.lineTo(0, 0);
    ctx.strokeStyle = 'rgba(180,180,180,0.6)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 0, padW, padH, 0, 0, Math.PI * 2);
    const pg = ctx.createRadialGradient(-padW * 0.3, -padH * 0.3, 0, 0, 0, padH);
    pg.addColorStop(0, 'rgba(255,255,255,0.8)');
    pg.addColorStop(0.5, 'rgba(200,200,200,0.5)');
    pg.addColorStop(1, 'rgba(100,100,100,0.3)');
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.restore();
  };
  drawNosePad(noseBridge.x - faceW * 0.04, noseBridge.y + faceW * 0.04, -1);
  drawNosePad(noseBridge.x + faceW * 0.04, noseBridge.y + faceW * 0.04, 1);

  // Bridge
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(loInner.x, loInner.y + fit.offsetY);
  const bMidY =
    lBrow && rBrow
      ? Math.min(noseBridge.y - 6, (lBrow.y + rBrow.y) / 2 + 8) + fit.offsetY
      : noseBridge.y - 8 + fit.offsetY;
  ctx.quadraticCurveTo(noseBridge.x, bMidY, roInner.x, roInner.y + fit.offsetY);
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

  // Temple Arms
  ctx.save();
  const drawTemple = (from: Point2D, ear: Point2D | undefined, dir: number) => {
    const fy = from.y + fit.offsetY;
    const ex = ear ? ear.x : from.x + dir * faceW * 0.55;
    const ey = (ear ? ear.y : from.y + faceW * 0.15) + fit.offsetY;
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.filter = 'blur(3px)';
    ctx.beginPath();
    ctx.moveTo(from.x, fy + 2);
    ctx.bezierCurveTo(from.x + dir * 20, fy - 8, ex - dir * 15, ey - 10, ex, ey + 8);
    ctx.strokeStyle = '#000';
    ctx.lineWidth = frameThick + 1;
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(from.x, fy);
    ctx.bezierCurveTo(from.x + dir * 20, fy - 10, ex - dir * 15, ey - 12, ex, ey + 5);
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = frameThick;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(from.x + dir * 5, fy - 2);
    ctx.bezierCurveTo(from.x + dir * 25, fy - 12, ex - dir * 20, ey - 14, ex - dir * 5, ey + 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(ex, ey + 5);
    ctx.quadraticCurveTo(ex + dir * 3, ey + 18, ex - dir * 4, ey + 25);
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = frameThick * 0.7;
    ctx.stroke();
  };
  drawTemple(loOuter, lEar, -1);
  drawTemple(roOuter, rEar, 1);
  ctx.restore();

  ctx.restore();
}

// ── Top Wear ────────────────────────────────────────────────────────────────
export function drawTopWear(
  ctx: CanvasRenderingContext2D,
  lsRaw: Point2D,
  rsRaw: Point2D,
  lhRaw: Point2D,
  rhRaw: Point2D,
  color: string,
  accent: string,
  fit: FitAdjustments = { scale: 1, offsetY: 0 }
) {
  const cx = (lsRaw.x + rsRaw.x) / 2;
  const scalePoint = (p: Point2D, anchorY: number): Point2D => ({
    x: cx + (p.x - cx) * fit.scale,
    y: anchorY + (p.y - anchorY) * fit.scale + fit.offsetY,
  });

  const anchorY = (lsRaw.y + rsRaw.y) / 2;
  const ls = scalePoint(lsRaw, anchorY);
  const rs = scalePoint(rsRaw, anchorY);
  const lh = scalePoint(lhRaw, anchorY);
  const rh = scalePoint(rhRaw, anchorY);

  const topY = (ls.y + rs.y) / 2;
  const sw = Math.hypot(rs.x - ls.x, rs.y - ls.y);
  const arm = sw * 0.56;
  const hipY = (lh.y + rh.y) / 2;
  const bodyH = Math.max(40, hipY - topY);
  const nw = sw * 0.18;
  const nd = bodyH * 0.18;

  ctx.save();
  ctx.shadowBlur = 32;
  ctx.shadowColor = 'rgba(0,0,0,0.62)';

  const fabricGrad = ctx.createLinearGradient(ls.x - arm, 0, rs.x + arm, 0);
  fabricGrad.addColorStop(0, 'rgba(0,0,0,0.45)');
  fabricGrad.addColorStop(0.18, color);
  fabricGrad.addColorStop(0.5, accent + 'd8');
  fabricGrad.addColorStop(0.82, color);
  fabricGrad.addColorStop(1, 'rgba(0,0,0,0.45)');

  const definePath = () => {
    ctx.beginPath();
    ctx.moveTo(cx + nw, topY);
    ctx.lineTo(rs.x + arm * 0.13, topY - bodyH * 0.04);
    ctx.lineTo(rs.x + arm, topY + bodyH * 0.02);
    ctx.lineTo(rs.x + arm * 0.82, topY + bodyH * 0.33);
    ctx.lineTo(rs.x * 0.92 + cx * 0.08, topY + bodyH * 0.36);
    ctx.lineTo(rs.x * 0.55 + cx * 0.45, hipY);
    ctx.lineTo(ls.x * 0.55 + cx * 0.45, hipY);
    ctx.lineTo(ls.x * 0.92 + cx * 0.08, topY + bodyH * 0.36);
    ctx.lineTo(ls.x - arm * 0.82, topY + bodyH * 0.33);
    ctx.lineTo(ls.x - arm, topY + bodyH * 0.02);
    ctx.lineTo(ls.x - arm * 0.13, topY - bodyH * 0.04);
    ctx.lineTo(cx - nw, topY);
    ctx.quadraticCurveTo(cx, topY + nd * 1.6, cx + nw, topY);
    ctx.closePath();
  };

  // 1. Edge AO Shadow
  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.filter = 'blur(10px)';
  definePath();
  ctx.fillStyle = '#000';
  ctx.fill();
  ctx.restore();

  // 2. Main Fabric
  definePath();
  ctx.fillStyle = fabricGrad;
  ctx.globalAlpha = 0.95;
  ctx.fill();

  // 3. Deterministic Fabric Grain & Seam Detail
  ctx.save();
  definePath();
  ctx.clip();
  ctx.globalAlpha = 0.05;
  const minX = ls.x - arm;
  const spanW = sw + arm * 2;
  for (let i = 0; i < 280; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#fff' : '#000';
    ctx.fillRect(minX + seeded(i) * spanW, topY + seeded(i + 500) * bodyH, 1.3, 1.3);
  }
  ctx.restore();

  // Collar contour
  ctx.beginPath();
  ctx.moveTo(cx - nw, topY);
  ctx.quadraticCurveTo(cx, topY + nd * 1.75, cx + nw, topY);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Outer trim
  definePath();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();
}

// ── Bottom Wear ─────────────────────────────────────────────────────────────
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
  fit: FitAdjustments = { scale: 1, offsetY: 0 }
) {
  const hipBaseX = (lhRaw.x + rhRaw.x) / 2;
  const hipBaseY = (lhRaw.y + rhRaw.y) / 2;
  const scaleP = (p: Point2D): Point2D => ({
    x: hipBaseX + (p.x - hipBaseX) * fit.scale,
    y: hipBaseY + (p.y - hipBaseY) * fit.scale + fit.offsetY,
  });

  const lh = scaleP(lhRaw);
  const rh = scaleP(rhRaw);
  const lk = scaleP(lkRaw);
  const rk = scaleP(rkRaw);
  const la = scaleP(laRaw);
  const ra = scaleP(raRaw);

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
    ctx.shadowBlur = 28;
    ctx.shadowColor = 'rgba(0,0,0,0.68)';
    ctx.globalAlpha = 0.38;
    mainPath();
    ctx.fillStyle = '#000';
    ctx.fill();
    ctx.restore();

    mainPath();
    ctx.fillStyle = createFabricGradient(bounds.x, bounds.y, bounds.x + Math.max(1, bounds.w), bounds.y, isLeg);
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.globalAlpha = 0.32;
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
        ctx.quadraticCurveTo(fx + fw * (seeded(sBase + 23) - 0.5) * 2, fy + fh / 2, fx, bounds.y + bounds.h);
      }
      ctx.lineWidth = fw * 2.6;
      ctx.lineCap = 'round';
      ctx.strokeStyle = foldGrad;
      ctx.stroke();
    }

    // Deterministic fabric texture
    ctx.globalAlpha = 0.04;
    const grainCount = Math.min(220, Math.floor(Math.max(1, bounds.w * bounds.h) * 0.015));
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

    const skirtPath = () => {
      ctx.beginPath();
      ctx.moveTo(lh.x - hipW * 0.5, lh.y);
      ctx.lineTo(rh.x + hipW * 0.5, rh.y);
      ctx.quadraticCurveTo(rh.x + hipW * 0.5 + flare * 0.4, ctlY, hipMidX + hipW * 0.5 + flare, hemY);
      ctx.quadraticCurveTo(hipMidX, hemY + hipW * 0.3, hipMidX - hipW * 0.5 - flare, hemY);
      ctx.quadraticCurveTo(lh.x - hipW * 0.5 - flare * 0.4, ctlY, lh.x - hipW * 0.5, lh.y);
      ctx.closePath();
    };

    const bounds = {
      x: hipMidX - hipW * 0.5 - flare,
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

    // Fly stitch
    ctx.beginPath();
    ctx.moveTo(hipMidX - hipW * 0.08, hipMidY);
    ctx.quadraticCurveTo(hipMidX - hipW * 0.1, crotchY, hipMidX, crotchY + hipW * 0.05);
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Detailed 3D Waistband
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
  fit: FitAdjustments = { scale: 1, offsetY: 0 }
) {
  if (lm[23] && lm[24] && lm[25] && lm[26] && lm[27] && lm[28]) {
    drawBottomWear(ctx, lm[23], lm[24], lm[25], lm[26], lm[27], lm[28], bottomColor, bottomAccent, bottomStyle, fit);
  }
  if (lm[11] && lm[12] && lm[23] && lm[24]) {
    drawTopWear(ctx, lm[11], lm[12], lm[23], lm[24], topColor, topAccent, fit);
  }
}

// ── Skeleton HUD Overlay ───────────────────────────────────────────────────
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
  // Subtle contour around eyes & bridge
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

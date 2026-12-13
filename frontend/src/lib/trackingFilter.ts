// ─────────────────────────────────────────────────────────────────────────────
// Adaptive Tracking & Physics Trailing System (One-Euro + Cloth Spring)
// ─────────────────────────────────────────────────────────────────────────────

export type Point2D = { x: number; y: number; z?: number };

function smoothingFactor(dt: number, cutoff: number): number {
  const r = 2 * Math.PI * cutoff * dt;
  return r / (r + 1);
}

function exponentialSmoothing(alpha: number, curr: number, prev: number): number {
  return alpha * curr + (1 - alpha) * prev;
}

class OneEuroScalar {
  private prevRaw = 0;
  private prevFiltered = 0;
  private prevDeriv = 0;
  private initialized = false;

  reset() {
    this.initialized = false;
  }

  filter(value: number, dt: number, minCutoff: number, beta: number, dCutoff = 1.0): number {
    if (!this.initialized || dt <= 0) {
      this.prevRaw = value;
      this.prevFiltered = value;
      this.prevDeriv = 0;
      this.initialized = true;
      return value;
    }

    const safeDt = Math.max(1 / 240, Math.min(0.1, dt));
    const deriv = (value - this.prevRaw) / safeDt;
    const alphaD = smoothingFactor(safeDt, dCutoff);
    const filteredDeriv = exponentialSmoothing(alphaD, deriv, this.prevDeriv);

    const cutoff = minCutoff + beta * Math.abs(filteredDeriv);
    const alpha = smoothingFactor(safeDt, cutoff);
    const filtered = exponentialSmoothing(alpha, value, this.prevFiltered);

    this.prevRaw = value;
    this.prevFiltered = filtered;
    this.prevDeriv = filteredDeriv;
    return filtered;
  }
}

export class LandmarkTracker {
  private filtersX: OneEuroScalar[] = [];
  private filtersY: OneEuroScalar[] = [];
  private filtersZ: OneEuroScalar[] = [];
  private lastTimestamp = 0;
  private prevAnchor: Point2D | null = null;
  private sway = { x: 0, y: 0, vx: 0, vy: 0 };
  private trail: { x: number; y: number; age: number }[] = [];

  constructor(
    private minCutoff = 1.6,
    private beta = 0.045,
    private dCutoff = 1.0
  ) {}

  reset() {
    this.filtersX.forEach((f) => f.reset());
    this.filtersY.forEach((f) => f.reset());
    this.filtersZ.forEach((f) => f.reset());
    this.lastTimestamp = 0;
    this.prevAnchor = null;
    this.sway = { x: 0, y: 0, vx: 0, vy: 0 };
    this.trail = [];
  }

  update(
    rawPoints: Point2D[],
    nowMs: number,
    anchorIdx: number
  ): {
    points: Point2D[];
    velocity: Point2D;
    speed: number;
    sway: Point2D;
    trail: { x: number; y: number; alpha: number }[];
  } {
    const dt = this.lastTimestamp > 0 ? Math.max(1 / 240, Math.min(0.1, (nowMs - this.lastTimestamp) / 1000)) : 1 / 60;
    this.lastTimestamp = nowMs;

    if (this.filtersX.length !== rawPoints.length) {
      this.filtersX = rawPoints.map(() => new OneEuroScalar());
      this.filtersY = rawPoints.map(() => new OneEuroScalar());
      this.filtersZ = rawPoints.map(() => new OneEuroScalar());
    }

    const points: Point2D[] = rawPoints.map((p, i) => ({
      x: this.filtersX[i].filter(p.x, dt, this.minCutoff, this.beta, this.dCutoff),
      y: this.filtersY[i].filter(p.y, dt, this.minCutoff, this.beta, this.dCutoff),
      z:
        p.z !== undefined
          ? this.filtersZ[i].filter(p.z, dt, this.minCutoff, this.beta, this.dCutoff)
          : undefined,
    }));

    const anchor = points[anchorIdx] ?? points[0];
    let vx = 0;
    let vy = 0;
    if (anchor && this.prevAnchor) {
      vx = (anchor.x - this.prevAnchor.x) / dt;
      vy = (anchor.y - this.prevAnchor.y) / dt;
    }
    this.prevAnchor = anchor ? { ...anchor } : null;

    // Damped spring trailing for cloth hem inertia & lens motion follow-through
    const stiffness = 85;
    const damping = 12;
    const targetX = Math.max(-28, Math.min(28, -vx * 0.032));
    const targetY = Math.max(-18, Math.min(18, -vy * 0.024));

    const ax = (targetX - this.sway.x) * stiffness - this.sway.vx * damping;
    const ay = (targetY - this.sway.y) * stiffness - this.sway.vy * damping;
    this.sway.vx += ax * dt;
    this.sway.vy += ay * dt;
    this.sway.x += this.sway.vx * dt;
    this.sway.y += this.sway.vy * dt;

    const speed = Math.hypot(vx, vy);
    if (anchor) {
      this.trail = this.trail
        .map((t) => ({ ...t, age: t.age + dt }))
        .filter((t) => t.age < 0.24);
      if (speed > 40 || this.trail.length === 0) {
        this.trail.push({ x: anchor.x, y: anchor.y, age: 0 });
        if (this.trail.length > 14) this.trail.shift();
      }
    }

    return {
      points,
      velocity: { x: vx, y: vy },
      speed,
      sway: { x: this.sway.x, y: this.sway.y },
      trail: this.trail.map((t) => ({
        x: t.x,
        y: t.y,
        alpha: Math.max(0, 1 - t.age / 0.24),
      })),
    };
  }
}

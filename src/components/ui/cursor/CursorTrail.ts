import { CURSOR } from "@/config/cursor";
import { buildRamp } from "@/components/ui/cursor/gradient";

const T = CURSOR.trail;

/**
 * The flowing light streak behind the cursor, drawn on one full-screen 2D
 * canvas.
 *
 * It is a chain of links: the first sits on the pointer and each one eases
 * toward the one before it. Fast movement stretches the chain into a long
 * streak; when the pointer stops, the chain pulls itself back into the dot
 * and vanishes on its own. The chain is drawn as one tapered curve (quadratic
 * segments through the link midpoints), fading from green behind the dot to
 * red at the tail, with a faint wide glow pass underneath.
 *
 * Only the area drawn last frame is cleared, and the owner stops calling
 * `frame()` once `idle` is true, so a still cursor costs nothing.
 */
export class CursorTrail {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly xs: Float32Array;
  private readonly ys: Float32Array;
  private readonly ramp = buildRamp(CURSOR.green, CURSOR.red, 48);
  private dpr = 1;
  private width = 0;
  private height = 0;
  private dirty: [number, number, number, number] | null = null;
  private strength = 0;
  private seeded = false;
  /** True once the chain has collapsed into the head and nothing is drawn. */
  idle = true;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d", { alpha: true })!;
    this.xs = new Float32Array(T.links);
    this.ys = new Float32Array(T.links);
    this.resize();
  }

  resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.lineCap = "round";
    this.ctx.lineJoin = "round";
    this.dirty = null;
  }

  /** Puts the whole chain on one point (first sighting, or after re-entering). */
  reset(x: number, y: number): void {
    this.xs.fill(x);
    this.ys.fill(y);
    this.seeded = true;
    this.clear();
  }

  clear(): void {
    if (this.dirty) {
      const [x0, y0, x1, y1] = this.dirty;
      this.ctx.clearRect(x0, y0, x1 - x0, y1 - y0);
      this.dirty = null;
    }
    this.idle = true;
  }

  /**
   * Advances the chain toward the head and redraws it.
   * `speed` is the pointer's smoothed speed in px/s; `dim` thins the trail
   * (used while the hover ring is open, so the ring stays the focus).
   */
  frame(headX: number, headY: number, dt: number, speed: number, dim: boolean): void {
    if (!this.seeded) this.reset(headX, headY);
    const { xs, ys } = this;
    const n = xs.length;

    xs[0] = headX;
    ys[0] = headY;
    const k = 1 - Math.pow(1 - T.follow, dt * 60);
    let length = 0;
    for (let i = 1; i < n; i++) {
      xs[i] += (xs[i - 1] - xs[i]) * k;
      ys[i] += (ys[i - 1] - ys[i]) * k;
      length += Math.abs(xs[i] - xs[i - 1]) + Math.abs(ys[i] - ys[i - 1]);
    }

    // Strength follows speed, eased so it neither flickers nor snaps.
    const goal =
      Math.min(1, T.minStrength + (1 - T.minStrength) * (speed / T.fullSpeed)) * (dim ? 0.45 : 1);
    this.strength += (goal - this.strength) * (1 - Math.pow(0.86, dt * 60));

    this.clear();
    if (length < 1.5) {
      // Collapsed: snap the tail home so the next movement starts clean.
      for (let i = 1; i < n; i++) {
        xs[i] = headX;
        ys[i] = headY;
      }
      return;
    }
    this.idle = false;
    this.draw(length);
  }

  private draw(length: number): void {
    const { ctx, xs, ys, ramp } = this;
    const n = xs.length;
    // A short chain is drawn fainter, so a gentle nudge leaves only a wisp.
    const presence = Math.min(1, length / 60) * this.strength;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < n; i++) {
      if (xs[i] < minX) minX = xs[i];
      if (xs[i] > maxX) maxX = xs[i];
      if (ys[i] < minY) minY = ys[i];
      if (ys[i] > maxY) maxY = ys[i];
    }
    const pad = T.headWidth * T.glowWidth + 4;
    this.dirty = [
      Math.max(0, Math.floor(minX - pad)),
      Math.max(0, Math.floor(minY - pad)),
      Math.min(this.width, Math.ceil(maxX + pad)),
      Math.min(this.height, Math.ceil(maxY + pad)),
    ];

    for (let pass = 0; pass < 2; pass++) {
      const glow = pass === 0;
      for (let i = 1; i < n - 1; i++) {
        const t = i / (n - 1);
        const fade = Math.pow(1 - t, 1.35);
        const alpha = (glow ? T.glowAlpha : T.headAlpha) * fade * presence;
        if (alpha < 0.008) continue;
        const width =
          (T.tailWidth + (T.headWidth - T.tailWidth) * Math.pow(1 - t, 0.85)) *
          (0.55 + 0.45 * this.strength) *
          (glow ? T.glowWidth : 1);

        // Quadratic from the midpoint before this link to the midpoint after it.
        const x0 = (xs[i - 1] + xs[i]) / 2;
        const y0 = (ys[i - 1] + ys[i]) / 2;
        const x1 = (xs[i] + xs[i + 1]) / 2;
        const y1 = (ys[i] + ys[i + 1]) / 2;

        ctx.strokeStyle = `rgba(${ramp[Math.round(t * (ramp.length - 1))]},${alpha.toFixed(3)})`;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(i === 1 ? xs[0] : x0, i === 1 ? ys[0] : y0);
        ctx.quadraticCurveTo(xs[i], ys[i], x1, y1);
        ctx.stroke();
      }
    }
  }
}

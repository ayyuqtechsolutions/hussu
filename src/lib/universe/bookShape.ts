import { CONTACT_BOOK as B } from "@/config/contact";

/**
 * How the book's pages bend. Pure maths, no Three.js.
 *
 * The book lies in the x/z plane (y runs along the spine): the back cover is
 * at z = 0, the pages rise toward +z, and the spine is at x = 0. A sheet is
 * identified by `u`, its place in the stack (0 = against the back cover,
 * 1 = against the front cover).
 *
 * A sheet is a curve that starts at the spine and is described by the angle
 * of the paper at every point along it. Two resting shapes are known exactly
 * (lying on the right stack, lying on the left stack); a turning page blends
 * from one to the other with its free edge lagging behind, the way paper
 * drags through air. Because both ends of that blend are resting shapes, a
 * page leaves one stack and lands on the other without any jump.
 */
export const COLS = 26;
export const ROWS = 4;

const T = B.thickness;
const W = B.pageWidth;
/** Width of the curve where the paper dives into the gutter. */
const GUTTER = 0.32;
/** Gentle swell of an open page. */
const SWELL = 0.17;
const LAG_EDGE = 0.34;
const LAG_CORNER = 0.1;

export interface SheetPoint {
  x: number;
  z: number;
  /** Angle of the paper here (0 = pointing right, PI = pointing left). */
  a: number;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoother = (v: number) => v * v * v * (v * (v * 6 - 15) + 10);

/** Slope angle of a resting sheet that climbs by `rise` and swells by `swell`. */
function restAngle(s: number, rise: number, swell: number): number {
  const q = s / W;
  const dz = (rise / GUTTER) * Math.exp(-s / GUTTER) + (swell / W) * 6.75 * (1 - q) * (1 - 3 * q);
  return Math.asin(Math.max(-0.96, Math.min(0.96, dz)));
}

/**
 * Writes the curve of sheet `u` into `out` (COLS + 1 points).
 * `turn` 0..1 is how far it has turned, `open` 0..1 how flat the spine lies,
 * `v` 0..1 the height on the page (its lower corner moves slightly ahead).
 */
export function sheetCurve(u: number, turn: number, open: number, v: number, out: SheetPoint[]): void {
  const flat = (open * Math.PI) / 2;
  const cos = Math.cos(flat);
  let x = -T * u * Math.sin(flat);
  let z = T * u * cos;
  const riseR = u * T * (1 - cos);
  const riseL = (1 - u) * T * (1 + cos);
  const swellR = SWELL * open * Math.min(1, u * 2);
  const swellL = SWELL * open * Math.min(1, (1 - u) * 2);
  const ds = W / COLS;

  for (let i = 0; i <= COLS; i++) {
    // The angle is sampled mid-segment for the position, at the point for the normal.
    const at = (s: number) => {
      const k = clamp01(turn * (1 + LAG_EDGE + LAG_CORNER) - LAG_EDGE * (s / W) - LAG_CORNER * v);
      const right = restAngle(s, riseR, swellR);
      if (k <= 0) return right;
      const left = Math.PI - restAngle(s, riseL, swellL);
      return k >= 1 ? left : right + (left - right) * smoother(k);
    };
    if (i > 0) {
      const mid = at((i - 0.5) * ds);
      x += Math.cos(mid) * ds;
      z += Math.sin(mid) * ds;
    }
    const p = out[i];
    p.x = x;
    p.z = z;
    p.a = at(i * ds);
  }
}

export const makeCurve = (): SheetPoint[] =>
  Array.from({ length: COLS + 1 }, () => ({ x: 0, z: 0, a: 0 }));

/** Position of the front cover's hinge for a given spine flatness. */
export function frontHinge(open: number): { x: number; z: number } {
  const flat = (open * Math.PI) / 2;
  return { x: -T * Math.sin(flat), z: T * Math.cos(flat) };
}

/** 0..1 progress of `p` through a phase. */
export const phase = (p: number, [a, b]: readonly [number, number] | readonly number[]) =>
  clamp01((p - a) / (b - a));

export const easeInOut = (v: number) => v * v * (3 - 2 * v);
export const easeOut = (v: number) => 1 - Math.pow(1 - v, 3);

/** How far turning page `i` (0 = the first to turn, next to the cover) has turned. */
export function leafTurn(pages: number, i: number): number {
  const n = B.turningLeaves;
  const span = 0.36; // share of the phase each page takes; the rest is stagger
  return clamp01((pages - (i / (n - 1)) * (1 - span)) / span);
}

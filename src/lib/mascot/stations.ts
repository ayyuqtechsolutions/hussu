import { MathUtils, type Quaternion, type Vector3 } from "three";
import { MASCOT as M } from "@/config/mascot";
import { restingBook } from "@/lib/universe/bookFraming";

/** Vertical field of view he is seen with; the same as the bedroom's camera. */
export const MASCOT_FOV = 30;
const TAN = Math.tan(MathUtils.degToRad(MASCOT_FOV / 2));

/** A place on screen: pixels for the point between his feet, and his height. */
export interface Spot {
  x: number;
  y: number;
  height: number;
  yaw: number;
  /** How far we look down on him (radians). */
  pitch: number;
}
export interface Placement {
  position: Vector3;
  quaternion: Quaternion;
}

/** Puts him at a screen position, in camera space. His size comes from distance alone. */
export function placeOnScreen(s: Spot, w: number, h: number, out: Placement): void {
  const d = (M.height * h) / (2 * TAN * Math.max(s.height, 1));
  out.position.set(((s.x * 2) / w - 1) * (w / h) * TAN * d, (1 - (s.y * 2) / h) * TAN * d, -d);
  const cy = Math.cos(s.yaw / 2), sy = Math.sin(s.yaw / 2);
  const cx = Math.cos(s.pitch / 2), sx = Math.sin(s.pitch / 2);
  out.quaternion.set(sx * cy, cx * sy, sx * sy, cx * cy); // pitch, then yaw
}

export function landingSpot(w: number, h: number, stage: HTMLElement | null, out: Spot): void {
  const wide = w / h >= 1.25;
  out.height = h * (wide ? M.landing.wide : M.landing.tall);
  out.x = w / 2;
  out.y = h * 0.9;
  out.yaw = 0;
  out.pitch = 0.14;
  const box = stage?.getBoundingClientRect();
  if (!box || !stage || box.width === 0) return;
  const zoom = box.width / stage.offsetWidth; // the stage grows as the visitor walks in
  const floor = parseFloat(getComputedStyle(stage).bottom) || 0;
  out.x = box.left + box.width / 2;
  out.y = box.bottom + (floor / 2) * zoom; // the centre of the ring
  out.height = Math.min(out.height, (box.height / zoom + floor / 2) * 0.97) * zoom;
}

export function universeSpot(w: number, h: number, projectOpen: boolean, out: Spot): void {
  const U = M.universe;
  const p = projectOpen
    ? w >= 1024 ? U.besidePanel : U.abovePanel
    : h < 520 && w > h ? U.short : w < 600 ? U.phone : w / h < 1.15 ? U.tablet : U.wide;
  out.x = p.x * w;
  out.y = p.y * h;
  out.height = p.height * h;
  out.yaw = p.x > 0.5 ? -0.3 : 0.3;
  out.pitch = 0.05;
}

/** Beside the resting book where there is a margin, below it where there is not. */
export function contactSpot(w: number, h: number, out: Spot): void {
  const book = restingBook(w, h);
  // Where the margin is narrow he may stand in front of the book's outer edge,
  // which carries no writing.
  const margin = book.left < w * 0.1 ? book.left + (w - 2 * book.left) * 0.06 : book.left;
  const below = h - book.bottom;
  const WIDTH = 0.46; // his width with loose arms, as a share of his height
  const beside = Math.min(Math.max(h * 0.36, 210), h * 0.74, (margin - 14) / WIDTH);
  const under = Math.min(below - 18, h * 0.24);
  out.pitch = 0.05;
  if (beside >= under) {
    out.height = beside;
    out.x = margin * 0.47;
    out.y = Math.min(h * 0.9, book.bottom - (h < 520 ? 0 : h * 0.02));
    out.yaw = 0.5;
  } else {
    out.height = under;
    out.x = w * 0.5;
    out.y = h - 12;
    out.yaw = 0;
  }
}

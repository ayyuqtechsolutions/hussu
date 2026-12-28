import { MathUtils, Vector3 } from "three";
import { UNIVERSE_CAMERA as C } from "@/config/universe";

export interface LayoutPoint {
  x: number;
  y: number;
  depth?: number;
}

/**
 * Turns a -1..1 layout point into a world position, for the current screen
 * shape. Positions are relative to what is visible at the star's own distance,
 * so the composition holds on wide screens and on phones alike.
 */
export function toWorld(point: LayoutPoint, aspect: number, out = new Vector3()): Vector3 {
  const distance = C.refDistance + (point.depth ?? 0) * C.depthSpread;
  const halfHeight = Math.tan(MathUtils.degToRad(C.fov / 2)) * distance;
  const halfWidth = halfHeight * Math.max(aspect, 0.4);
  return out.set(point.x * halfWidth * C.fillX, point.y * halfHeight * C.fillY, -distance);
}

/** World units covered by one screen pixel at `distance`. */
export function worldPerPixel(distance: number, viewportHeight: number): number {
  return (2 * Math.tan(MathUtils.degToRad(C.fov / 2)) * distance) / Math.max(viewportHeight, 1);
}

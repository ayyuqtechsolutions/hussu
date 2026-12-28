import { Vector3 } from "three";
import { BEDROOM_FALLBACK_VIEW_DIRECTION, BEDROOM_SOURCE_CAMERA } from "@/config/bedroom";
import type { BedroomObjectRegistry } from "@/types/bedroom";

/**
 * Live values of the arrival sequence, written by its timeline and read by
 * the effect meshes every frame (a plain mutable object, so no React renders
 * happen while it plays).
 */
export interface EntranceFx {
  /** 0..1: energy gathering (dust drawn in, halo rising). */
  build: number;
  /** Strength of the glow behind the room (can exceed 1 at the blast). */
  halo: number;
  /** Floor ring: radius as a multiple of the room's radius, and opacity. */
  ringRadius: number;
  ringAlpha: number;
  /** Seconds since the blast; negative before it. Drives smoke and dust. */
  sinceBlast: number;
}

export const createFx = (): EntranceFx => ({
  build: 0,
  halo: 0,
  ringRadius: 2.2,
  ringAlpha: 0,
  sinceBlast: -1,
});

/** Where the room is, measured once from the registry at rest (world space). */
export interface RoomFrame {
  center: Vector3;
  /** Radius of a sphere around the whole room. */
  radius: number;
  /** Height of the bottom of the room. */
  floorY: number;
  /** Horizontal direction from the room towards the opening camera. */
  towardViewer: Vector3;
}

export function measureRoom(registry: BedroomObjectRegistry): RoomFrame {
  const center = registry.bounds.getCenter(new Vector3());
  const size = registry.bounds.getSize(new Vector3());
  const source = registry.get(BEDROOM_SOURCE_CAMERA);
  const view = source
    ? source.getWorldPosition(new Vector3()).sub(center)
    : new Vector3(...BEDROOM_FALLBACK_VIEW_DIRECTION);
  view.y = 0;
  if (view.lengthSq() < 1e-6) view.set(0, 0, 1);
  return {
    center,
    radius: size.length() / 2,
    floorY: registry.bounds.min.y,
    towardViewer: view.normalize(),
  };
}

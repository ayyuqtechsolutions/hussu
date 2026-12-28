import { Vector3 } from "three";

/** Camera basis for a camera looking at the target from `direction`. */
function basis(direction: Vector3) {
  const f = direction.clone().negate();
  const r = new Vector3().crossVectors(f, new Vector3(0, 1, 0)).normalize();
  const u = new Vector3().crossVectors(r, f).normalize();
  return { f, r, u };
}

/**
 * Smallest distance along `direction` (unit vector from target to camera)
 * at which every point stays inside `fillW` / `fillH` (0–1) of the viewport.
 */
export function distanceToFit(
  points: Float32Array,
  target: Vector3,
  direction: Vector3,
  fovDeg: number,
  aspect: number,
  fillH: number,
  fillW: number,
): number {
  const { f, r, u } = basis(direction);
  const tanV = Math.tan((fovDeg * Math.PI) / 360) * fillH;
  const tanH = Math.tan((fovDeg * Math.PI) / 360) * aspect * fillW;

  let distance = 0;
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i] - target.x;
    const y = points[i + 1] - target.y;
    const z = points[i + 2] - target.z;
    const depth = x * f.x + y * f.y + z * f.z;
    distance = Math.max(
      distance,
      Math.abs(x * r.x + y * r.y + z * r.z) / tanH - depth,
      Math.abs(x * u.x + y * u.y + z * u.z) / tanV - depth,
    );
  }
  return distance;
}

export interface Framing {
  distance: number;
  /** Look-at point that centres the room's outline on screen. */
  target: Vector3;
}

/**
 * Opening view: the distance that makes the room's outline fill `fillH` of
 * the height or `fillW` of the width (whichever is reached first), with the
 * look-at point shifted so the outline is centred in both directions.
 */
export function fitCamera(
  points: Float32Array,
  center: Vector3,
  direction: Vector3,
  fovDeg: number,
  aspect: number,
  fillH: number,
  fillW: number,
): Framing {
  const { f, r, u } = basis(direction);
  const tanV = Math.tan((fovDeg * Math.PI) / 360);
  const tanH = tanV * aspect;
  const target = center.clone();
  let distance = 0;

  for (let pass = 0; pass < 6; pass++) {
    distance = distanceToFit(points, target, direction, fovDeg, aspect, fillH, fillW);

    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < points.length; i += 3) {
      const x = points[i] - target.x;
      const y = points[i + 1] - target.y;
      const z = points[i + 2] - target.z;
      const depth = x * f.x + y * f.y + z * f.z + distance;
      const nx = (x * r.x + y * r.y + z * r.z) / (depth * tanH);
      const ny = (x * u.x + y * u.y + z * u.z) / (depth * tanV);
      if (nx < x0) x0 = nx;
      if (nx > x1) x1 = nx;
      if (ny < y0) y0 = ny;
      if (ny > y1) y1 = ny;
    }
    target
      .addScaledVector(r, ((x0 + x1) / 2) * tanH * distance)
      .addScaledVector(u, ((y0 + y1) / 2) * tanV * distance);
  }

  distance = distanceToFit(points, target, direction, fovDeg, aspect, fillH, fillW);
  return { distance, target };
}

/**
 * Distance at which the whole room is visible (within `fill`) from every
 * combination of the extreme camera angles the visitor is allowed to reach.
 */
export function distanceToSeeFromAllAngles(
  points: Float32Array,
  target: Vector3,
  azimuths: number[],
  polars: number[],
  fovDeg: number,
  aspect: number,
  fill: number,
): number {
  let distance = 0;
  const dir = new Vector3();
  for (const theta of azimuths) {
    for (const phi of polars) {
      dir.set(Math.sin(phi) * Math.sin(theta), Math.cos(phi), Math.sin(phi) * Math.cos(theta));
      distance = Math.max(
        distance,
        distanceToFit(points, target, dir, fovDeg, aspect, fill, fill),
      );
    }
  }
  return distance;
}

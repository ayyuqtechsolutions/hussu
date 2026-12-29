import { Box3, MathUtils, Vector3, type Object3D } from "three";
import type { BedroomObjectConfig } from "@/config/bedroomObjects";

/** Where the camera ends up when an object is selected. */
export interface FocusPose {
  target: Vector3;
  distance: number;
  /** Polar angle from straight up, radians. */
  phi: number;
  /** Azimuth, radians (0 = from the front, negative = from the left). */
  theta: number;
}

export interface FocusSubject {
  center: Vector3;
  /** Radius of a sphere around the whole object (chair and accessories included). */
  radius: number;
}

/** Measures an object in the room's closed, resting state. */
export function measureSubject(...parts: Object3D[]): FocusSubject {
  const box = new Box3();
  parts.forEach((part) => box.expandByObject(part));
  const size = box.getSize(new Vector3());
  return { center: box.getCenter(new Vector3()), radius: size.length() / 2 };
}

/**
 * Camera pose that frames `subject` inside the part of the screen the info
 * panel leaves free (`fraction` of the width or height is reserved).
 */
export function computeFocusPose(
  subject: FocusSubject,
  view: BedroomObjectConfig["view"],
  fovDeg: number,
  aspect: number,
  edge: "right" | "bottom",
  fraction: number,
): FocusPose {
  const tanV = Math.tan((fovDeg * Math.PI) / 360);
  const tanH = tanV * aspect;
  const freeH = edge === "right" ? 1 - fraction : 1;
  const freeV = edge === "bottom" ? 1 - fraction : 1;
  const t = Math.min(tanH * freeH, tanV * freeV) * view.fill;

  // Distance at which a sphere of the object's radius spans `t` of the half-view.
  const distance = subject.radius * Math.sqrt(1 + 1 / (t * t));

  const target = subject.center.clone();
  if (view.targetOffset) target.add(new Vector3(...view.targetOffset));

  return {
    target,
    distance,
    phi: MathUtils.degToRad(view.polar),
    theta: MathUtils.degToRad(view.azimuth),
  };
}

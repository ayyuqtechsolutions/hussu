import { MathUtils, Spherical, Vector3 } from "three";
import { BEDROOM_CAMERA as C } from "@/config/bedroom";
import { distanceToSeeFromAllAngles, fitCamera } from "@/lib/bedroom/fitCamera";

const smoothstep = (a: number, b: number, x: number) => {
  const t = MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export interface AuthoredView {
  center: Vector3;
  /** Polar and azimuth of the Blender camera as seen from the room's centre. */
  phi: number;
  theta: number;
}

export interface RoomFraming {
  phi: number;
  distance: number;
  target: Vector3;
  minDistance: number;
  maxDistance: number;
}

/**
 * The opening view for a given screen aspect ratio (width / height):
 * camera elevation, distance, look-at point and zoom limits.
 * Pure, so the camera rig and offline layout checks share one definition.
 */
export function computeRoomFraming(
  points: Float32Array,
  authored: AuthoredView,
  aspect: number,
): RoomFraming {
  const lower = smoothstep(C.landscapeAspectFrom, C.landscapeAspectTo, aspect);
  const phi = Math.max(authored.phi, MathUtils.lerp(authored.phi, C.landscapePolar, lower));
  const direction = new Vector3().setFromSpherical(new Spherical(1, phi, authored.theta));

  // Short phones (about 9:16) have little room above and below the room for
  // the stacked heading, screen and notepad, so the room is a touch narrower.
  const shortPhone = smoothstep(0.5, 0.54, aspect) * (1 - smoothstep(0.62, 0.68, aspect));
  const fillWidth =
    MathUtils.lerp(
      C.fillWidth,
      C.fillWidthLandscape,
      smoothstep(C.fillWidthFromAspect, C.fillWidthToAspect, aspect),
    ) -
    C.fillWidthShortPhoneCut * shortPhone;
  const { distance, target } = fitCamera(
    points,
    authored.center,
    direction,
    C.fov,
    aspect,
    C.fillHeight,
    fillWidth,
  );
  const seeAll = distanceToSeeFromAllAngles(
    points,
    target,
    [authored.theta - C.azimuthLeft, authored.theta, authored.theta + C.azimuthRight],
    [C.minPolar, phi, C.maxPolar],
    C.fov,
    aspect,
    C.safeFill,
  );

  return {
    phi,
    distance,
    target,
    minDistance: distance * C.minDistanceFactor,
    maxDistance: Math.max(distance * C.maxDistanceFactor, seeAll),
  };
}

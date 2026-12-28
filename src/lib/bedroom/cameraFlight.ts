import gsap from "gsap";
import { MathUtils, Spherical, Vector3, type PerspectiveCamera } from "three";
import { prefersReducedMotion } from "@/lib/motion";

export interface FlightEnd {
  target: Vector3;
  distance: number;
  phi: number;
  theta: number;
}

/** Converts a camera position + look-at point into the end description used by `flyCamera`. */
export function endFromPosition(position: Vector3, target: Vector3): FlightEnd {
  const s = new Spherical().setFromVector3(position.clone().sub(target));
  return { target: target.clone(), distance: s.radius, phi: s.phi, theta: s.theta };
}

/**
 * Moves the camera to a new pose in a smooth arc around the room (distance,
 * elevation and azimuth are interpolated, not the straight line between the
 * two positions), while the look-at point glides to its new place.
 *
 * `liveTarget` is the look-at point; it is updated every frame so other code
 * always knows where the camera is looking.
 */
export function flyCamera(
  camera: PerspectiveCamera,
  liveTarget: Vector3,
  end: FlightEnd,
  options: { seconds: number; onFrame: () => void; onComplete?: () => void },
): gsap.core.Tween {
  const startTarget = liveTarget.clone();
  const start = new Spherical().setFromVector3(camera.position.clone().sub(startTarget));
  const dTheta = MathUtils.euclideanModulo(end.theta - start.theta + Math.PI, Math.PI * 2) - Math.PI;

  const k = { t: 0 };
  const apply = () => {
    const t = k.t;
    liveTarget.lerpVectors(startTarget, end.target, t);
    camera.position
      .setFromSpherical(
        new Spherical(
          MathUtils.lerp(start.radius, end.distance, t),
          MathUtils.lerp(start.phi, end.phi, t),
          start.theta + dTheta * t,
        ),
      )
      .add(liveTarget);
    camera.lookAt(liveTarget);
    options.onFrame();
  };

  return gsap.to(k, {
    t: 1,
    duration: prefersReducedMotion() ? 0.01 : options.seconds,
    ease: "power3.inOut",
    onUpdate: apply,
    onComplete: () => {
      k.t = 1;
      apply();
      options.onComplete?.();
    },
  });
}

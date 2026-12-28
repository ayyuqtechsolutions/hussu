"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, Spherical, Vector3, type PerspectiveCamera } from "three";
import { BEDROOM_CAMERA } from "@/config/bedroom";
import { DEPART_SECONDS } from "@/config/journey";
import { UNIVERSE_TRANSITION as T } from "@/config/universe";
import type { CameraPose } from "@/components/bedroom/BedroomCameraRig";
import type { Journey } from "@/lib/journey/journey";
import { prefersReducedMotion } from "@/lib/motion";

/**
 * Pulls the camera straight back from the room, with a slight sideways drift,
 * so the room shrinks into the distance while the universe appears behind it
 * (the DOM around it dissolves in step, see BedroomScene).
 *
 * The move is a function of the scroll: the camera is placed relative to
 * `pose`, where it belongs in the room, so scrolling back returns it exactly
 * there, whatever the visitor had rotated or zoomed.
 */
export function BedroomDeparture({
  journey,
  pose,
}: {
  journey: Journey;
  pose: MutableRefObject<CameraPose>;
}) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const invalidate = useThree((s) => s.invalidate);
  const away = useRef(false);
  const start = useRef(new Spherical());
  const offset = useRef(new Vector3());

  // The room draws on demand: ask for a frame only while this move changes.
  useEffect(() => {
    let last = 0;
    return journey.subscribe(() => {
      const t = Math.min(journey.getState().departTime, DEPART_SECONDS.roomGone);
      if (t !== last) invalidate();
      last = t;
    });
  }, [journey, invalidate]);

  useFrame(() => {
    if (prefersReducedMotion()) return; // the room only fades
    const t = Math.min(1, journey.getState().departTime / T.departSeconds);
    if (t <= 0 && !away.current) return;
    const { position, target } = pose.current;
    away.current = t > 0;
    const k = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // the original ease, power2.inOut
    const s = start.current.setFromVector3(offset.current.copy(position).sub(target));
    // The room keeps being drawn while it is tiny and far away.
    camera.far = t > 0 ? Math.max(BEDROOM_CAMERA.far, s.radius * T.dollyFactor * 3) : BEDROOM_CAMERA.far;
    camera.updateProjectionMatrix();
    if (t <= 0) camera.position.copy(position);
    else {
      s.radius *= Math.pow(T.dollyFactor, k);
      s.phi -= MathUtils.degToRad(T.orbitDegrees * 0.35) * k;
      s.theta += MathUtils.degToRad(T.orbitDegrees) * k;
      camera.position.setFromSpherical(s).add(target);
    }
    camera.lookAt(target);
  });

  return null;
}

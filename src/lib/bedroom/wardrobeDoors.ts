import gsap from "gsap";
import { Quaternion, Vector3, type Object3D } from "three";
import { WARDROBE_DOORS as D } from "@/config/bedroomObjects";
import { prefersReducedMotion } from "@/lib/motion";
import type { BedroomObjectRegistry } from "@/types/bedroom";

/**
 * Opens and closes the wardrobe using its own door groups from the GLB.
 *
 * The doors' origins already sit on their hinges, so each door is simply
 * turned about the vertical axis; no geometry is touched and nothing is
 * re-parented. The original rotations are stored and restored exactly.
 * Returns null if the doors are not in the file (the wardrobe then just
 * gets the camera and panel).
 */
export interface WardrobeDoors {
  open(): void;
  close(): void;
  dispose(): void;
}

const UP = new Vector3(0, 1, 0);

export function createWardrobeDoors(
  registry: BedroomObjectRegistry,
  onFrame: () => void,
): WardrobeDoors | null {
  const left = registry.get(D.left);
  const right = registry.get(D.right);
  if (!left || !right) return null;

  const doors: { node: Object3D; original: Quaternion; sign: number }[] = [
    // Left door hinges on its left edge and swings toward the room (+Z): negative turn.
    { node: left, original: left.quaternion.clone(), sign: -1 },
    { node: right, original: right.quaternion.clone(), sign: 1 },
  ];
  const state = { progress: 0 };
  let tween: gsap.core.Tween | null = null;
  const turn = new Quaternion();

  const apply = () => {
    const angle = (D.openAngleDeg * Math.PI) / 180 * state.progress;
    for (const d of doors) {
      turn.setFromAxisAngle(UP, d.sign * angle);
      d.node.quaternion.copy(d.original).premultiply(turn);
    }
    onFrame();
  };

  const go = (to: number, seconds: number) => {
    tween?.kill();
    tween = gsap.to(state, {
      progress: to,
      duration: prefersReducedMotion() ? 0.01 : seconds * Math.abs(to - state.progress),
      ease: "power2.inOut",
      onUpdate: apply,
      onComplete: apply,
    });
  };

  return {
    open: () => go(1, D.openSeconds),
    close: () => go(0, D.closeSeconds),
    dispose() {
      tween?.kill();
      for (const d of doors) d.node.quaternion.copy(d.original);
      state.progress = 0;
      onFrame();
    },
  };
}

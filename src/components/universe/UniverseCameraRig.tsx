"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { MathUtils, type PerspectiveCamera, type Vector3 } from "three";
import { UNIVERSE_CAMERA as C } from "@/config/universe";
import type { PanelInset, UniverseMotion } from "@/types/universe";

interface Props {
  motion: MutableRefObject<UniverseMotion>;
  reduced: boolean;
  /** World position of the selected star, or null. */
  target: Vector3 | null;
  /** Space the open panel takes, so the star can sit in the free part. */
  inset: PanelInset | null;
}

/**
 * Moves the camera only by translation (it never rotates), which gives true
 * parallax between the star layers.
 *   - idle: a very slow drift plus a little pointer parallax
 *   - arrival: settles from slightly forward (moving backwards, as the room did)
 *   - selected: glides toward the star and slides the view sideways so the star
 *     is centred in the area the panel leaves free
 * Pointer and drift are skipped for reduced motion.
 */
export function UniverseCameraRig({ motion, reduced, target, inset }: Props) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const pointer = useRef({ x: 0, y: 0 });
  const applied = useRef({ ox: 0, oy: 0 });

  // The camera only ever translates; make sure it looks straight down -z.
  useEffect(() => {
    camera.quaternion.identity();
    camera.updateMatrixWorld();
  }, [camera]);

  // Fly to the selected star, or back to the free view.
  useEffect(() => {
    const m = motion.current;
    const duration = reduced ? 0.01 : C.focusSeconds;
    const tween = target
      ? gsap.to(m, {
          focus: 1,
          fx: target.x,
          fy: target.y,
          fz: target.z * (1 - C.focusZoom),
          duration,
          ease: "power3.inOut",
          onUpdate: invalidate,
        })
      : gsap.to(m, { focus: 0, duration, ease: "power3.inOut", onUpdate: invalidate });
    return () => void tween.kill();
  }, [target, reduced, motion, invalidate]);

  // Slide the view so the star clears the panel.
  useEffect(() => {
    const m = motion.current;
    const goal =
      target && inset
        ? inset.edge === "right"
          ? { ox: inset.size / 2, oy: 0 }
          : { ox: 0, oy: inset.size / 2 }
        : { ox: 0, oy: 0 };
    const tween = gsap.to(m, {
      ...goal,
      duration: reduced ? 0.01 : 1.1,
      ease: "power3.inOut",
      onUpdate: invalidate,
    });
    return () => void tween.kill();
  }, [target, inset, reduced, motion, invalidate]);

  // Clear any view offset when the scene goes away.
  useEffect(() => () => camera.clearViewOffset(), [camera]);

  useFrame((state, delta) => {
    const m = motion.current;
    const t = reduced ? 0 : state.clock.elapsedTime;
    const p = pointer.current;
    const k = 1 - Math.exp(-delta * 3);
    p.x += ((reduced ? 0 : state.pointer.x) - p.x) * k;
    p.y += ((reduced ? 0 : state.pointer.y) - p.y) * k;

    const free = 1 - m.focus;
    const w = (Math.PI * 2) / C.driftSeconds;
    const driftX = Math.sin(t * w) * C.driftAmplitude;
    const driftY = Math.sin(t * w * 0.73 + 1.3) * C.driftAmplitude * 0.6;
    const baseX = (driftX + p.x * C.pointerParallax) * free + p.x * C.pointerParallax * 0.2 * m.focus;
    const baseY = (driftY + p.y * C.pointerParallax * 0.7) * free + p.y * C.pointerParallax * 0.14 * m.focus;

    camera.position.set(
      MathUtils.lerp(baseX, m.fx, m.focus),
      MathUtils.lerp(baseY, m.fy, m.focus),
      MathUtils.lerp(m.back, m.fz, m.focus),
    );

    const a = applied.current;
    if (Math.abs(a.ox - m.ox) > 0.05 || Math.abs(a.oy - m.oy) > 0.05) {
      a.ox = m.ox;
      a.oy = m.oy;
      if (Math.abs(m.ox) < 0.5 && Math.abs(m.oy) < 0.5) camera.clearViewOffset();
      else camera.setViewOffset(size.width, size.height, m.ox, m.oy, size.width, size.height);
    }
  });

  return null;
}

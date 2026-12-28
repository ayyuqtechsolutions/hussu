"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useThree } from "@react-three/fiber";
import gsap from "gsap";
import { MathUtils, Vector3, type Group, type PerspectiveCamera } from "three";
import { BEDROOM_CAMERA, BEDROOM_LIGHTING } from "@/config/bedroom";
import { BEDROOM_ENTRANCE as E } from "@/config/bedroomEntrance";
import { markEntrancePlayed } from "@/lib/bedroom/entranceMemory";
import type { BedroomObjectRegistry } from "@/types/bedroom";
import type { EntranceMode, EntrancePhase } from "@/types/entrance";
import { createFx, measureRoom } from "@/components/bedroom/entrance/entranceFx";
import {
  EntranceDust,
  EntranceHalo,
  EntranceRing,
  EntranceSmoke,
} from "@/components/bedroom/entrance/EntranceEffects";

interface Props {
  registry: BedroomObjectRegistry;
  /** The single wrapper around the whole, untouched GLB (see WholeRoom). */
  pivot: RefObject<Group | null>;
  mode: EntranceMode;
  /** The visitor has arrived: start. */
  begun: boolean;
  /** The room is out of sight: finish instantly. */
  skip: boolean;
  onPhase: (phase: EntrancePhase) => void;
  /** The room is home and may be explored. */
  onDone: () => void;
}

const deg = MathUtils.degToRad;

/**
 * The cinematic arrival in the bedroom.
 *
 * THE WHOLE ROOM MOVES AS ONE OBJECT. The only thing this component ever
 * transforms is `pivot`: one group wrapping the complete GLB scene. Nothing
 * inside the model (no mesh, no furniture, no child node) is moved, rotated,
 * scaled, re-parented or edited, so every object keeps its exact place
 * relative to the others for the whole sequence.
 *
 *   1  calm     the room appears and rests
 *   2  build    energy gathers: warm light rises behind it, dust is drawn
 *               in, a ring of light closes in on the floor; the room winds
 *               up (draws in a touch, turns against the spin) and trembles
 *   3  blast    the whole room travels out towards the camera, grows, turns
 *               and lifts, with a flash, a shake, a widening of the lens and
 *               a shockwave along the floor
 *   4  smoke    soft smoke and dust billow out from it and clear
 *   5  settled  the room springs back to exactly where it started; the
 *               introduction box emerges (DOM, see SmokyIntroBox)
 *
 * When it ends the wrapper is back to its exact resting transform, so
 * raycasting, camera framing, focus flights and the wardrobe doors behave
 * as before. Interaction stays off until then.
 */
export function BedroomEntrance({ registry, pivot, mode, begun, skip, onPhase, onDone }: Props) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const room = useMemo(() => measureRoom(registry), [registry]);
  const fx = useRef(createFx());
  const [effects, setEffects] = useState(mode === "full");
  const timeline = useRef<gsap.core.Timeline | null>(null);

  const callbacks = useRef({ onPhase, onDone });
  useEffect(() => {
    callbacks.current = { onPhase, onDone };
  });

  useEffect(() => {
    const group = pivot.current;
    if (!group || !begun) return;
    const home = room.center.clone();
    const baseExposure = BEDROOM_LIGHTING.exposure;
    const baseFov = BEDROOM_CAMERA.fov;
    const phase = (p: EntrancePhase) => callbacks.current.onPhase(p);

    /** The exact resting transform: together with the inner offset, identity. */
    const rest = () => {
      group.position.copy(home);
      group.rotation.set(0, 0, 0);
      group.scale.setScalar(1);
      gl.toneMappingExposure = baseExposure;
      if (camera.fov !== baseFov) {
        camera.fov = baseFov;
        camera.updateProjectionMatrix();
      }
      gl.shadowMap.needsUpdate = true;
      invalidate();
    };

    if (mode === "quiet") {
      rest();
      phase("settled");
      callbacks.current.onDone();
      phase("clear");
      return;
    }

    const f = fx.current;
    Object.assign(f, createFx());
    const k = { wind: 0, burst: 0, tremor: 0, shake: 0, exposure: baseExposure, fov: 0 };
    const toward = new Vector3();
    const jitter = new Vector3();
    const W = E.windup;
    const B = E.burst;
    const R = room.radius;
    const blastAt = E.calmUntil + E.buildSeconds;
    const settleAt = blastAt + E.burstSeconds + E.peakHoldSeconds;
    let doneCalled = false;

    const apply = () => {
      const tl = timeline.current;
      const t = tl ? tl.time() : 0;
      const moving = k.wind !== 0 || k.burst !== 0 || k.tremor !== 0 || k.shake !== 0;

      if (moving) {
        // "Outward" is towards the viewer, mostly horizontal.
        toward.copy(camera.position).sub(home);
        toward.y *= 0.4;
        toward.normalize();
        const amp = (W.tremor * k.tremor + B.shake * k.shake) * R;
        jitter.set(
          Math.sin(t * 71.3) + Math.sin(t * 37.1) * 0.5,
          Math.sin(t * 59.7 + 1.3) * 0.7,
          Math.sin(t * 66.1 + 2.1) + Math.sin(t * 41.9) * 0.5,
        ).multiplyScalar(amp * 0.6);

        group.position
          .copy(home)
          .addScaledVector(toward, B.push * R * k.burst)
          .add(jitter);
        group.position.y += (B.lift * k.burst - W.sink * k.wind) * R;
        group.rotation.set(deg(B.tiltDeg) * k.burst, deg(W.spinDeg * k.wind + B.spinDeg * k.burst), 0);
        group.scale.setScalar(1 + (W.scale - 1) * k.wind + (B.scale - 1) * k.burst);
        // The sun is part of the model and moves with it; its shadow map is
        // normally rendered once, so refresh it while the room is in motion.
        gl.shadowMap.needsUpdate = true;
      } else if (!group.position.equals(home)) {
        rest();
      }

      gl.toneMappingExposure = k.exposure;
      const fov = baseFov + k.fov;
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      f.sinceBlast = t - blastAt;
      invalidate();
    };

    const settleDone = () => {
      if (doneCalled) return;
      doneCalled = true;
      k.wind = k.burst = k.tremor = k.shake = 0;
      rest();
      callbacks.current.onDone();
    };

    const tl = gsap.timeline({
      onUpdate: apply,
      onComplete: () => {
        settleDone();
        rest();
        f.sinceBlast = 99;
        phase("clear");
        setEffects(false);
      },
    });
    timeline.current = tl;

    const c = E.calmUntil;
    const build = E.buildSeconds;
    tl.call(() => phase("calm"), [], 0)
      // Phase 2: energy gathers.
      .call(() => phase("build"), [], c)
      .to(k, { wind: 1, duration: build, ease: "power2.in" }, c)
      .to(k, { tremor: 1, duration: build, ease: "power3.in" }, c)
      .to(k, { exposure: E.exposure.build, duration: build, ease: "sine.inOut" }, c)
      .to(f, { build: 1, duration: build, ease: "power1.in" }, c)
      .fromTo(f, { ringRadius: 2.2, ringAlpha: 0 }, { ringRadius: 0.95, ringAlpha: 0.75, duration: build, ease: "power2.in" }, c)
      .to(f, { halo: 0.85, duration: build, ease: "power2.in" }, c)
      // Phase 3: the blast. The whole room is thrown out...
      .call(
        () => {
          phase("blast");
          markEntrancePlayed();
        },
        [],
        blastAt,
      )
      .to(k, { wind: 0, duration: 0.4, ease: "power2.out" }, blastAt)
      .to(k, { tremor: 0, duration: 0.2 }, blastAt)
      .to(k, { burst: 1, duration: E.burstSeconds, ease: "power2.out" }, blastAt)
      // It hangs at the peak, still drifting a touch further out...
      .to(k, { burst: 1.04, duration: E.peakHoldSeconds, ease: "sine.inOut" }, blastAt + E.burstSeconds)
      // ...then glides home, with one soft overshoot before it rests.
      .to(k, { burst: 0, duration: E.settleSeconds, ease: "back.inOut(1.15)" }, settleAt)
      .fromTo(k, { shake: 1 }, { shake: 0, duration: 1.1, ease: "power2.out", immediateRender: false }, blastAt)
      .to(k, { exposure: E.exposure.flash, duration: 0.14, ease: "power2.out" }, blastAt)
      .to(k, { exposure: baseExposure, duration: E.afterglowSeconds, ease: "power2.inOut" }, blastAt + 0.14)
      .to(k, { fov: E.fovKick, duration: 0.45, ease: "power2.out" }, blastAt)
      .to(k, { fov: 0, duration: E.afterglowSeconds, ease: "power2.inOut" }, blastAt + 0.45)
      .to(f, { ringRadius: 4.4, duration: E.afterglowSeconds, ease: "expo.out" }, blastAt)
      .to(f, { ringAlpha: 0, duration: E.afterglowSeconds * 0.9, ease: "power2.in" }, blastAt + 0.1)
      .to(f, { halo: 1.7, duration: 0.14, ease: "power1.out" }, blastAt)
      .to(f, { halo: 0, duration: E.afterglowSeconds, ease: "power2.out" }, blastAt + 0.14)
      // Phase 5: the room is (nearly) home; the introduction box emerges.
      .call(() => phase("settled"), [], blastAt + E.introAfterBlast)
      .call(settleDone, [], settleAt + E.settleSeconds)
      // Phase 4 runs on until the smoke has cleared.
      .to({}, { duration: 0.01 }, blastAt + E.smokeSeconds);

    return () => {
      tl.kill();
      timeline.current = null;
      rest();
    };
  }, [begun, mode, pivot, room, camera, gl, invalidate]);

  // Scrolled past mid-sequence: once out of sight, jump to the end (every phase
  // fires, the room rests). Until then it plays on while the camera pulls away.
  useEffect(() => {
    if (skip && timeline.current?.isActive()) timeline.current.progress(1);
  }, [skip]);

  if (!effects) return null;
  return (
    <>
      <EntranceHalo room={room} fx={fx} />
      <EntranceRing room={room} fx={fx} />
      <EntranceDust room={room} fx={fx} />
      <EntranceSmoke room={room} fx={fx} />
    </>
  );
}

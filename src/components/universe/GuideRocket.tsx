"use client";

import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import {
  AdditiveBlending,
  Color,
  ExtrudeGeometry,
  MathUtils,
  Shape,
  type Group,
  type PerspectiveCamera,
  type Sprite,
} from "three";
import { UNIVERSE_CAMERA as C, UNIVERSE_COPY as COPY, UNIVERSE_ROCKET as R } from "@/config/universe";
import type { UniverseMotion } from "@/types/universe";
import type { StarTextures } from "@/components/universe/StarSprites";

interface Props {
  motion: MutableRefObject<UniverseMotion>;
  textures: StarTextures;
  reduced: boolean;
  /** A project panel is open: the rocket bows out so it never covers it. */
  hidden: boolean;
  /** Same fixed DOM layer as the star labels (see ProjectStar). */
  labelLayer: HTMLElement | null;
}

/** Nothing on the rocket can ever be hit, so stars always get the pointer. */
const noRaycast = () => null;

/**
 * A small 3D rocket carrying the instruction "Click on any star to see my
 * project". With a mouse it trails the pointer, a little below and to the
 * right so it never sits on top of what is being pointed at, with soft
 * easing, a slight float, and a lean into its direction of travel. On touch
 * screens (no pointer to follow), with reduced motion, or when the pointer
 * leaves the page, it rests in the lower-left corner and just floats.
 *
 * It is purely a guide: every mesh ignores raycasting and the caption ignores
 * the pointer, so star hover, clicks and the custom cursor are untouched.
 * A handful of tiny meshes with two lights; everything else is unlit sprites.
 */
export function GuideRocket({ motion, textures, reduced, hidden, labelLayer }: Props) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const anchor = useRef<Group>(null);
  const body = useRef<Group>(null);
  const flame = useRef<Sprite>(null);
  const caption = useRef<HTMLDivElement>(null);
  const shown = useRef(0);
  const captionOpacity = useRef(-1);

  // Mouse position over the canvas (touch is ignored: the rocket stays put there).
  const mouse = useRef({ x: 0, y: 0, active: false, last: 0 });
  // Current on-screen position (px) and velocity, eased toward the goal.
  const screen = useRef({ x: -1, y: -1, vx: 0 });

  useEffect(() => {
    const canvas = gl.domElement;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = canvas.getBoundingClientRect();
      const m = mouse.current;
      m.x = e.clientX - r.left;
      m.y = e.clientY - r.top;
      m.active = true;
      m.last = performance.now();
    };
    const onLeave = () => void (mouse.current.active = false);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);
    window.addEventListener("blur", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("blur", onLeave);
    };
  }, [gl]);

  const fin = useMemo(() => {
    const s = new Shape();
    s.moveTo(0, 0);
    s.lineTo(0.15, -0.13);
    s.lineTo(0.15, -0.24);
    s.lineTo(0, -0.14);
    s.closePath();
    const g = new ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: false });
    g.translate(0.1, 0, -0.011);
    return g;
  }, []);
  useEffect(() => () => fin.dispose(), [fin]);

  const flameTint = useMemo(() => new Color("#ff9a4d"), []);

  useFrame((state, delta) => {
    const g = anchor.current;
    const b = body.current;
    if (!g || !b) return;
    const w = size.width;
    const h = size.height;
    const t = reduced ? 0 : state.clock.elapsedTime;

    // Where it wants to be, in screen pixels.
    const m = mouse.current;
    const follow = !reduced && m.active;
    const restX = Math.min(w * 0.07 + 24, 110);
    const restY = h - Math.max(h * 0.14, 96);
    let gx = follow ? m.x + R.offsetPx.x : restX;
    let gy = follow ? m.y + R.offsetPx.y : restY;
    // Keep the rocket and its caption on screen.
    gx = MathUtils.clamp(gx, 36, Math.max(36, w - R.captionRoomPx));
    gy = MathUtils.clamp(gy, 70, h - 50);

    const sc = screen.current;
    if (sc.x < 0) {
      sc.x = restX;
      sc.y = restY;
    }
    const prevX = sc.x;
    sc.x = MathUtils.damp(sc.x, gx, R.ease, delta);
    sc.y = MathUtils.damp(sc.y, gy, R.ease, delta);
    sc.vx = MathUtils.damp(sc.vx, (sc.x - prevX) / Math.max(delta, 1 / 240), 6, delta);

    // Screen point -> world point at a fixed distance in front of the camera
    // (the camera only ever translates, so this is exact).
    const bob = Math.sin(t * 1.6) * 5;
    const ndcX = (sc.x / w) * 2 - 1;
    const ndcY = -(((sc.y + bob) / h) * 2 - 1);
    const halfH = Math.tan(MathUtils.degToRad(C.fov / 2)) * R.distance;
    const halfW = halfH * (w / Math.max(h, 1));
    g.position.set(
      camera.position.x + ndcX * halfW,
      camera.position.y + ndcY * halfH,
      camera.position.z - R.distance,
    );

    // A constant on-screen size, appearing with the project stars.
    const pxPerUnit = h / 2 / halfH;
    const want = hidden ? 0 : motion.current.project;
    shown.current = MathUtils.damp(shown.current, want, 5, delta);
    const heightPx = MathUtils.clamp(h * 0.09, R.minPx, R.maxPx);
    g.scale.setScalar(Math.max((heightPx / pxPerUnit) * shown.current, 0.0001));
    g.visible = shown.current > 0.01;

    // Lean into the direction of travel, plus a lazy sway.
    const lean = MathUtils.clamp(-sc.vx * 0.0011, -0.5, 0.5);
    b.rotation.z = MathUtils.damp(b.rotation.z, lean + Math.sin(t * 0.9) * 0.06, 6, delta);
    b.rotation.y = t * 0.6; // slow spin about its own axis shows it is 3D

    const f = flame.current;
    if (f) {
      const speed = Math.min(Math.abs(sc.vx) / 600, 1);
      f.scale.set(0.2 + speed * 0.08, (0.32 + speed * 0.22) * (0.9 + 0.1 * Math.sin(t * 31)), 1);
      f.material.opacity = 0.75;
    }

    const el = caption.current;
    if (el) {
      const o = Math.round(shown.current * 100) / 100;
      if (o !== captionOpacity.current) {
        captionOpacity.current = o;
        el.style.opacity = String(o);
      }
    }
  });

  const labelPortal = useMemo(() => (labelLayer ? { current: labelLayer } : null), [labelLayer]);

  return (
    <group ref={anchor} renderOrder={5}>
      <hemisphereLight args={["#eef2ff", "#4a3550", 2.6]} />
      <directionalLight position={[2, 3, 4]} intensity={3.2} />

      {/* The rocket model, about 1 unit tall, pointing up. */}
      <group ref={body}>
        <mesh raycast={noRaycast} position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.13, 0.15, 0.5, 24]} />
          <meshStandardMaterial color="#f4efe6" emissive="#3a3330" roughness={0.45} metalness={0.05} />
        </mesh>
        <mesh raycast={noRaycast} position={[0, 0.4, 0]}>
          <coneGeometry args={[0.13, 0.27, 24]} />
          <meshStandardMaterial color="#ff6b5a" roughness={0.4} metalness={0.1} />
        </mesh>
        <mesh raycast={noRaycast} position={[0, 0.12, 0.128]}>
          <sphereGeometry args={[0.058, 16, 12]} />
          <meshStandardMaterial color="#7fd4ff" emissive="#2f8fd0" emissiveIntensity={0.6} roughness={0.15} />
        </mesh>
        <mesh raycast={noRaycast} position={[0, 0.12, 0.118]}>
          <torusGeometry args={[0.066, 0.016, 8, 20]} />
          <meshStandardMaterial color="#ffcf7a" roughness={0.3} metalness={0.6} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} raycast={noRaycast} geometry={fin} position={[0, -0.12, 0]} rotation={[0, (i * Math.PI * 2) / 3, 0]}>
            <meshStandardMaterial color="#ff6b5a" roughness={0.45} />
          </mesh>
        ))}
        <mesh raycast={noRaycast} position={[0, -0.27, 0]}>
          <cylinderGeometry args={[0.09, 0.075, 0.06, 20]} />
          <meshStandardMaterial color="#3b3946" roughness={0.6} metalness={0.4} />
        </mesh>
        <sprite ref={flame} raycast={noRaycast} position={[0, -0.42, 0]}>
          <spriteMaterial map={textures.glow} color={flameTint} transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
        </sprite>
      </group>

      {labelPortal && (
        <Html portal={labelPortal} position={[0.34, 0.1, 0]} zIndexRange={[6, 0]} style={{ pointerEvents: "none" }}>
          <div ref={caption} className="uni-rocket-tip" style={{ opacity: 0 }}>
            {COPY.rocket}
          </div>
        </Html>
      )}
    </group>
  );
}

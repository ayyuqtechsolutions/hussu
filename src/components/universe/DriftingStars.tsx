"use client";

import { useEffect, useMemo, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending, BufferAttribute, BufferGeometry, MathUtils, ShaderMaterial } from "three";
import { UNIVERSE_CAMERA as C, UNIVERSE_DRIFT as D } from "@/config/universe";
import type { UniverseMotion } from "@/types/universe";

/*
 * Small, low-opacity stars spread through several depths that slowly twinkle
 * and drift sideways, so the sky feels alive and deep. Decoration only: no
 * hit area, never clickable. One draw call; all motion is computed in the
 * vertex shader from a single time uniform, so the CPU does nothing per star.
 */

const VERTEX = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  attribute float aAlpha;
  attribute float aSpan;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPx;
  uniform float uReveal;
  uniform float uDim;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    // Slow sideways drift, wrapping well outside the view so it never pops in sight.
    p.x = mod(p.x + aSpeed * uTime + aSpan, 2.0 * aSpan) - aSpan;
    // A gentle float on top.
    p.y += sin(uTime * 0.11 + aPhase) * 0.35;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    float tw = 0.55 + 0.45 * sin(uTime * (0.35 + fract(aPhase) * 0.6) + aPhase * 3.0);
    float own = fract(aPhase * 0.37);
    float reveal = clamp(uReveal * 1.5 - own * 0.5, 0.0, 1.0);
    gl_PointSize = max(aSize * uPx, 1.0);
    vColor = aColor;
    vAlpha = aAlpha * tw * reveal * uDim;
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = pow(clamp(1.0 - d, 0.0, 1.0), 1.6);
    gl_FragColor = vec4(vColor, a * vAlpha);
  }
`;

function mulberry32(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Props {
  motion: MutableRefObject<UniverseMotion>;
  reduced: boolean;
  /** Width / height the field has to cover. */
  extentAspect: number;
  small: boolean;
}

export function DriftingStars({ motion, reduced, extentAspect, small }: Props) {
  const gl = useThree((s) => s.gl);

  const { geometry, material } = useMemo(() => {
    const count = small ? D.countMobile : D.countDesktop;
    const rand = mulberry32(D.seed);
    const tanHalf = Math.tan(MathUtils.degToRad(C.fov / 2));
    const pos = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
    const speed = new Float32Array(count);
    const alpha = new Float32Array(count);
    const span = new Float32Array(count);
    const color = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const dist = D.near + Math.pow(rand(), 0.9) * (D.far - D.near);
      const halfW = tanHalf * dist * extentAspect * 1.25;
      pos[i * 3] = (rand() * 2 - 1) * halfW;
      pos[i * 3 + 1] = (rand() * 2 - 1) * tanHalf * dist * 1.2;
      pos[i * 3 + 2] = -dist;
      span[i] = halfW;
      // Nearer stars are a touch larger and drift a touch faster: depth.
      const near = 1 - (dist - D.near) / (D.far - D.near);
      size[i] = 1 + rand() * 1.2 + near * 0.9;
      speed[i] = (rand() < 0.5 ? -1 : 1) * (D.speed * (0.4 + rand() * 0.6) * (0.5 + near));
      alpha[i] = D.alpha[0] + rand() * (D.alpha[1] - D.alpha[0]);
      phase[i] = rand() * Math.PI * 2;
      const warm = rand() < 0.3;
      color[i * 3] = warm ? 1 : 0.82;
      color[i * 3 + 1] = warm ? 0.9 : 0.88;
      color[i * 3 + 2] = warm ? 0.8 : 1;
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(pos, 3));
    geometry.setAttribute("aSize", new BufferAttribute(size, 1));
    geometry.setAttribute("aPhase", new BufferAttribute(phase, 1));
    geometry.setAttribute("aSpeed", new BufferAttribute(speed, 1));
    geometry.setAttribute("aAlpha", new BufferAttribute(alpha, 1));
    geometry.setAttribute("aSpan", new BufferAttribute(span, 1));
    geometry.setAttribute("aColor", new BufferAttribute(color, 3));
    const material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPx: { value: 1 }, uReveal: { value: 0 }, uDim: { value: 1 } },
    });
    return { geometry, material };
  }, [small, extentAspect]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame((state, delta) => {
    const m = motion.current;
    const u = material.uniforms;
    u.uTime.value = reduced ? 0 : state.clock.elapsedTime;
    u.uPx.value = gl.getPixelRatio();
    u.uReveal.value = m.stars * (1 - 0.92 * m.clear);
    u.uDim.value = MathUtils.damp(u.uDim.value, m.dim, 3, delta);
  });

  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={0} raycast={() => null} />;
}

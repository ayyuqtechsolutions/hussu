"use client";

import { useEffect, useMemo, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending, BufferAttribute, BufferGeometry, MathUtils, ShaderMaterial } from "three";
import { UNIVERSE_STARFIELD } from "@/config/universe";
import { buildStarfieldData } from "@/lib/universe/starfieldData";
import type { UniverseMotion } from "@/types/universe";

const VERTEX = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aTwinkle;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPx;
  uniform float uReveal;
  uniform float uDim;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    float wave = 0.5 + 0.5 * sin(uTime * (0.6 + aTwinkle * 1.4) + aPhase);
    float tw = 1.0 - aTwinkle * wave;
    // Each star fades in at its own moment, so the sky arrives gradually.
    float own = fract(aPhase * 0.159);
    float reveal = clamp(uReveal * 1.6 - own * 0.6, 0.0, 1.0);
    gl_PointSize = max(aSize * uPx * (0.85 + 0.15 * tw), 1.0);
    vColor = aColor;
    vAlpha = tw * reveal * uDim;
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = pow(clamp(1.0 - d, 0.0, 1.0), 1.4);
    gl_FragColor = vec4(vColor, a * vAlpha);
  }
`;

interface Props {
  motion: MutableRefObject<UniverseMotion>;
  reduced: boolean;
  /** Width / height the sky has to cover. */
  extentAspect: number;
  small: boolean;
}

/**
 * The background sky: one draw call, a custom point shader, no textures.
 * Twinkle and the arrival reveal are computed on the GPU from two uniforms.
 */
export function Starfield({ motion, reduced, extentAspect, small }: Props) {
  const gl = useThree((s) => s.gl);

  const { geometry, material } = useMemo(() => {
    const count = small ? UNIVERSE_STARFIELD.countMobile : UNIVERSE_STARFIELD.countDesktop;
    const data = buildStarfieldData(count, extentAspect, UNIVERSE_STARFIELD.seed);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(data.positions, 3));
    geometry.setAttribute("aSize", new BufferAttribute(data.sizes, 1));
    geometry.setAttribute("aPhase", new BufferAttribute(data.phases, 1));
    geometry.setAttribute("aTwinkle", new BufferAttribute(data.twinkle, 1));
    geometry.setAttribute("aColor", new BufferAttribute(data.colors, 3));
    const material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPx: { value: 1 },
        uReveal: { value: 0 },
        uDim: { value: 1 },
      },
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
    u.uReveal.value = m.stars * (1 - 0.88 * m.clear);
    // Ease toward the goal so selecting a star dims the sky gently.
    u.uDim.value = MathUtils.damp(u.uDim.value, m.dim, 3, delta);
    if (Math.abs(u.uDim.value - m.dim) > 0.002) state.invalidate();
  });

  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={0} />;
}

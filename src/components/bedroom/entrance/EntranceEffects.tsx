"use client";

import { useEffect, useMemo, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  NormalBlending,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
} from "three";
import { BEDROOM_ENTRANCE as E } from "@/config/bedroomEntrance";
import { getSmokeTexture } from "@/lib/bedroom/smokeTexture";
import type { EntranceFx, RoomFrame } from "@/components/bedroom/entrance/entranceFx";

/**
 * The atmosphere of the arrival: everything here is decoration around the
 * room and never touches the model. Four small GPU-driven effects, each one
 * draw call, with all motion computed in their shaders from a couple of
 * numbers (see EntranceFx), so the CPU does almost nothing per frame:
 *
 *   EntranceHalo   warm glow rising behind the whole room
 *   EntranceRing   a ring of light on the floor: draws in, then blasts outward
 *   EntranceDust   ~150 motes: pulled in by the energy, thrown out by the blast
 *   EntranceSmoke  ~30 soft smoke puffs billowing out from the room and fading
 *
 * Unmounted (and disposed) as soon as the smoke has cleared.
 */

interface FxProps {
  room: RoomFrame;
  fx: RefObject<EntranceFx>;
}

const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

/** Linear-space colour for shaders (THREE.Color converts sRGB hex to linear). */
const lin = (hex: string) => new Color(hex);

// Shaders write linear colour; this include converts it for the sRGB canvas.
const OUTPUT = /* glsl */ `#include <colorspace_fragment>`;

/* ----------------------------------------------------------------------- */

const HALO_VERT = /* glsl */ `
  uniform float uSize;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    // Billboard: always faces the camera.
    vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    mv.xy += position.xy * uSize;
    gl_Position = projectionMatrix * mv;
  }
`;
const HALO_FRAG = /* glsl */ `
  uniform vec3 uCore;
  uniform vec3 uEdge;
  uniform float uStrength;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float glow = pow(max(1.0 - d, 0.0), 1.8);
    float a = glow * uStrength * 0.55;
    if (a < 0.003) discard;
    gl_FragColor = vec4(mix(uEdge, uCore, glow), min(a, 0.85));
    ${OUTPUT}
  }
`;

export function EntranceHalo({ room, fx }: FxProps) {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: HALO_VERT,
        fragmentShader: HALO_FRAG,
        uniforms: {
          uSize: { value: room.radius * 2.6 },
          uCore: { value: lin(E.colors.energy) },
          uEdge: { value: lin(E.colors.energyEdge) },
          uStrength: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        blending: NormalBlending,
      }),
    [room],
  );
  const geometry = useMemo(() => new PlaneGeometry(1, 1), []);
  // Sits behind the room as seen from the camera, so the room itself masks
  // it and only a rim of light shows around the silhouette.
  const position = useMemo(
    () => room.center.clone().addScaledVector(room.towardViewer, -room.radius * 1.15),
    [room],
  );

  useFrame(() => {
    material.uniforms.uStrength.value = fx.current.halo;
  });
  useEffect(
    () => () => {
      material.dispose();
      geometry.dispose();
    },
    [material, geometry],
  );

  return (
    <mesh position={position} geometry={geometry} material={material} frustumCulled={false} renderOrder={-1} />
  );
}

/* ----------------------------------------------------------------------- */

const RING_VERT = /* glsl */ `
  varying vec2 vPos;
  void main() {
    vPos = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const RING_FRAG = /* glsl */ `
  uniform float uRadius;
  uniform float uWidth;
  uniform float uAlpha;
  uniform vec3 uCore;
  uniform vec3 uEdge;
  varying vec2 vPos;
  void main() {
    float d = length(vPos);
    float x = (d - uRadius) / uWidth;
    float band = exp(-x * x);
    // A faint wash inside the ring, like light pooled on the floor.
    float wash = smoothstep(uRadius, 0.0, d) * 0.12;
    float a = (band + wash) * uAlpha;
    if (a < 0.003) discard;
    gl_FragColor = vec4(mix(uEdge, uCore, band), min(a, 0.9));
    ${OUTPUT}
  }
`;

export function EntranceRing({ room, fx }: FxProps) {
  const extent = room.radius * 4.2;
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: RING_VERT,
        fragmentShader: RING_FRAG,
        uniforms: {
          uRadius: { value: room.radius * 2 },
          uWidth: { value: room.radius * 0.05 },
          uAlpha: { value: 0 },
          uCore: { value: lin(E.colors.energy) },
          uEdge: { value: lin(E.colors.energyEdge) },
        },
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
      }),
    [room],
  );
  const geometry = useMemo(() => new PlaneGeometry(extent * 2, extent * 2), [extent]);
  const position = useMemo(
    () => new Vector3(room.center.x, room.floorY + room.radius * 0.01, room.center.z),
    [room],
  );

  useFrame(() => {
    const f = fx.current;
    const u = material.uniforms;
    u.uRadius.value = f.ringRadius * room.radius * 0.62;
    // Thin while gathering, wider and softer once it has been released.
    u.uWidth.value = room.radius * (f.sinceBlast > 0 ? 0.05 + f.sinceBlast * 0.08 : 0.035);
    u.uAlpha.value = f.ringAlpha;
  });
  useEffect(
    () => () => {
      material.dispose();
      geometry.dispose();
    },
    [material, geometry],
  );

  return (
    <mesh
      position={position}
      rotation-x={-Math.PI / 2}
      geometry={geometry}
      material={material}
      frustumCulled={false}
      renderOrder={1}
    />
  );
}

/* ----------------------------------------------------------------------- */

const DUST_VERT = /* glsl */ `
  attribute vec3 aDir;
  attribute float aSeed;
  attribute float aReach;
  uniform float uBuild;
  uniform float uBlast;
  uniform float uRadius;
  uniform float uPixel;
  varying float vAlpha;
  varying float vWarm;

  vec3 spinY(vec3 v, float a) {
    float c = cos(a), s = sin(a);
    return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z);
  }

  void main() {
    float build = uBuild * uBuild;
    float blasted = step(0.0, uBlast);
    float t = max(uBlast, 0.0);
    // Swirls inward while energy gathers, then flies outward.
    vec3 dir = spinY(aDir, build * (1.2 + aSeed) + t * 0.25);
    float r = mix(aReach, aReach * 0.38, build);
    r += blasted * uRadius * (0.8 + aSeed * 0.9) * (1.0 - exp(-t * 1.5));
    vec3 p = position + dir * r;
    p.y += blasted * (sin(aSeed * 40.0 + t * 1.3) * 0.04 - t * 0.03) * uRadius;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float flare = 1.0 + blasted * 1.4 * exp(-t * 2.0);
    gl_PointSize = (1.2 + aSeed * 2.4) * uPixel * flare;
    float before = (1.0 - blasted) * smoothstep(0.0, 0.5, uBuild) * (0.45 + 0.55 * build);
    float after = blasted * (1.0 - smoothstep(0.9, 5.0 + aSeed, t));
    vAlpha = (before + after) * (0.55 + 0.45 * fract(aSeed * 13.7));
    vWarm = fract(aSeed * 7.3);
  }
`;
const DUST_FRAG = /* glsl */ `
  uniform vec3 uLight;
  uniform vec3 uWarm;
  varying float vAlpha;
  varying float vWarm;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(mix(uLight, uWarm, step(0.55, vWarm)), a);
    ${OUTPUT}
  }
`;

export function EntranceDust({ room, fx }: FxProps) {
  const geometry = useMemo(() => {
    const n = E.dustMotes;
    const rand = rng(11);
    const pos = new Float32Array(n * 3);
    const dir = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    const reach = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = room.center.x;
      pos[i * 3 + 1] = room.center.y - room.radius * 0.1;
      pos[i * 3 + 2] = room.center.z;
      // Mostly around the room's sides, a little above and below.
      const a = rand() * Math.PI * 2;
      const y = (rand() * 2 - 1) * 0.55;
      const h = Math.sqrt(1 - y * y);
      dir[i * 3] = Math.cos(a) * h;
      dir[i * 3 + 1] = y;
      dir[i * 3 + 2] = Math.sin(a) * h;
      seed[i] = rand();
      reach[i] = room.radius * (0.85 + rand() * 0.6);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("aDir", new BufferAttribute(dir, 3));
    g.setAttribute("aSeed", new BufferAttribute(seed, 1));
    g.setAttribute("aReach", new BufferAttribute(reach, 1));
    return g;
  }, [room]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: DUST_VERT,
        fragmentShader: DUST_FRAG,
        uniforms: {
          uBuild: { value: 0 },
          uBlast: { value: -1 },
          uRadius: { value: room.radius },
          uPixel: { value: 1 },
          uLight: { value: lin(E.colors.dust) },
          uWarm: { value: lin(E.colors.energy) },
        },
        transparent: true,
        depthWrite: false,
        // Normal (not additive) blending: the canvas is transparent over the
        // cream backdrop, where additive light would turn milky.
        blending: NormalBlending,
      }),
    [room],
  );

  useFrame(({ gl }) => {
    const f = fx.current;
    const u = material.uniforms;
    u.uBuild.value = f.build;
    u.uBlast.value = f.sinceBlast;
    u.uPixel.value = gl.getPixelRatio();
  });
  useEffect(
    () => () => {
      material.dispose();
      geometry.dispose();
    },
    [material, geometry],
  );

  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={3} />;
}

/* ----------------------------------------------------------------------- */

const SMOKE_VERT = /* glsl */ `
  attribute vec3 aOrigin;
  attribute vec3 aDrift;
  attribute vec4 aData; // size, seed, delay, tint
  uniform float uTime;
  uniform float uRadius;
  varying vec2 vUv;
  varying float vAlpha;
  varying float vTint;

  void main() {
    float size = aData.x;
    float seed = aData.y;
    float t = uTime - aData.z;
    float alive = step(0.0, t);
    t = max(t, 0.0);
    float life = 4.6 + seed * 1.5;

    // Billows out, then drifts and rises slowly while it thins.
    vec3 p = aOrigin + aDrift * (1.0 - exp(-t * 1.35)) + vec3(0.0, uRadius * 0.04 * t, 0.0);
    float grow = 0.35 + 0.85 * (1.0 - exp(-t * 1.1)) + 0.045 * t;

    float spin = seed * 6.2831 + t * (seed - 0.5) * 0.5;
    float c = cos(spin), s = sin(spin);
    vec2 corner = mat2(c, -s, s, c) * position.xy;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    mv.xy += corner * size * grow;
    gl_Position = projectionMatrix * mv;

    vUv = uv;
    vTint = aData.w;
    vAlpha = alive * smoothstep(0.0, 0.3, t) * (1.0 - smoothstep(life * 0.35, life, t));
  }
`;
const SMOKE_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uDark;
  uniform vec3 uLight;
  uniform float uOpacity;
  varying vec2 vUv;
  varying float vAlpha;
  varying float vTint;
  void main() {
    vec4 tex = texture2D(uMap, vUv);
    float a = tex.a * vAlpha * uOpacity;
    if (a < 0.004) discard;
    float shade = clamp(vTint * 0.75 + (tex.r - 0.6) * 0.9, 0.0, 1.0);
    gl_FragColor = vec4(mix(uDark, uLight, shade), a);
    ${OUTPUT}
  }
`;

export function EntranceSmoke({ room, fx }: FxProps) {
  const geometry = useMemo(() => {
    const n = E.smokePuffs;
    const rand = rng(29);
    const base = new PlaneGeometry(1, 1);
    const g = new InstancedBufferGeometry();
    g.index = base.index;
    g.setAttribute("position", base.getAttribute("position"));
    g.setAttribute("uv", base.getAttribute("uv"));
    const origin = new Float32Array(n * 3);
    const drift = new Float32Array(n * 3);
    const data = new Float32Array(n * 4);

    // Puffs spread over the half of the room facing the camera (smoke on the
    // far side would be hidden by the walls anyway) and drift outward.
    const facing = Math.atan2(room.towardViewer.z, room.towardViewer.x);
    for (let i = 0; i < n; i++) {
      const a = facing + (i / n - 0.5) * Math.PI * 1.35 + (rand() - 0.5) * 0.35;
      const ring = room.radius * (0.42 + rand() * 0.22);
      origin[i * 3] = room.center.x + Math.cos(a) * ring;
      origin[i * 3 + 1] = room.floorY + room.radius * (0.08 + rand() * 0.55);
      origin[i * 3 + 2] = room.center.z + Math.sin(a) * ring;
      const out = room.radius * (0.45 + rand() * 0.75);
      drift[i * 3] = Math.cos(a) * out;
      drift[i * 3 + 1] = room.radius * (rand() * 0.28 - 0.04);
      drift[i * 3 + 2] = Math.sin(a) * out;
      data[i * 4] = room.radius * (0.34 + rand() * 0.44); // size
      data[i * 4 + 1] = rand(); // seed
      data[i * 4 + 2] = rand() * 0.4; // delay
      data[i * 4 + 3] = rand(); // tint
    }
    g.setAttribute("aOrigin", new InstancedBufferAttribute(origin, 3));
    g.setAttribute("aDrift", new InstancedBufferAttribute(drift, 3));
    g.setAttribute("aData", new InstancedBufferAttribute(data, 4));
    g.instanceCount = n;
    return g;
  }, [room]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: SMOKE_VERT,
        fragmentShader: SMOKE_FRAG,
        uniforms: {
          uTime: { value: -1 },
          uRadius: { value: room.radius },
          uMap: { value: getSmokeTexture() },
          uDark: { value: lin(E.colors.smokeDark) },
          uLight: { value: lin(E.colors.smokeLight) },
          uOpacity: { value: 0.58 },
        },
        transparent: true,
        depthWrite: false,
        // Drawn over the room: the puffs are all on the camera's side of it.
        depthTest: false,
      }),
    [room],
  );

  useFrame(() => {
    material.uniforms.uTime.value = fx.current.sinceBlast;
  });
  useEffect(
    () => () => {
      material.dispose();
      geometry.dispose();
    },
    [material, geometry],
  );

  return <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={30} />;
}

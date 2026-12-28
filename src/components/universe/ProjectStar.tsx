"use client";

import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { AdditiveBlending, Color, MathUtils, type Sprite, type Vector3 } from "three";
import { UNIVERSE_CAMERA } from "@/config/universe";
import { worldPerPixel } from "@/lib/universe/layout";
import type { Project } from "@/types/project";
import type { UniverseMotion } from "@/types/universe";
import type { StarTextures } from "@/components/universe/StarSprites";

export type StarState = "idle" | "hover" | "active" | "dim";

interface Props {
  project: Project;
  position: Vector3;
  state: StarState;
  textures: StarTextures;
  motion: MutableRefObject<UniverseMotion>;
  reduced: boolean;
  /** Touch screens have no hover, so labels stay visible there. */
  alwaysLabel: boolean;
  /**
   * The DOM element the label is attached to. It must be the same element for
   * the label's whole life: drei's <Html> re-mounts its own React root when its
   * target changes, and doing that mid-render emptied the label and made
   * leaving the universe throw (removeChild on the wrong parent).
   */
  labelLayer: HTMLElement | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}

/** Minimum comfortable touch/click radius around a star, in screen pixels. */
const HIT_RADIUS_PX = 36;

/**
 * One project star: a wide faint halo, a glow, a thin four-point flare and a
 * bright core, all additive sprites (cheap on integrated graphics), plus an
 * invisible sphere that makes it easy to hit. Its title is always shown
 * beneath it (brighter, with its category, on hover), so the eight project
 * stars read clearly apart from the small decorative stars of the sky.
 * Everything about it comes from `project`.
 */
export function ProjectStar({
  project,
  position,
  state,
  textures,
  motion,
  reduced,
  alwaysLabel,
  labelLayer,
  onHover,
  onSelect,
}: Props) {
  const { size: spec, brightness, color } = {
    size: project.star.size,
    brightness: project.star.brightness,
    color: project.star.color ?? "#ffe2a8",
  };
  const height = useThree((s) => s.size.height);
  const haloRef = useRef<Sprite>(null);
  const glowRef = useRef<Sprite>(null);
  const flareRef = useRef<Sprite>(null);
  const coreRef = useRef<Sprite>(null);
  const cur = useRef({ hover: 0, active: 0, dim: 1 });
  const tint = useMemo(() => new Color(color), [color]);
  const phase = useMemo(() => project.id.length * 1.7, [project.id]);
  const hitRadius = HIT_RADIUS_PX * worldPerPixel(-position.z, height);
  const labelPortal = useMemo(() => (labelLayer ? { current: labelLayer } : null), [labelLayer]);

  // Keep the cursor from sticking in the "interactive" state if the star vanishes.
  useEffect(() => () => onHover(null), [onHover]);

  useFrame((frame, delta) => {
    const c = cur.current;
    const wantHover = state === "hover" || state === "active" ? 1 : 0;
    const wantActive = state === "active" ? 1 : 0;
    const wantDim = state === "dim" ? 0.3 : 1;
    c.hover = MathUtils.damp(c.hover, wantHover, 6, delta);
    c.active = MathUtils.damp(c.active, wantActive, 3, delta);
    c.dim = MathUtils.damp(c.dim, wantDim, 4, delta);
    if (
      Math.abs(c.hover - wantHover) > 0.002 ||
      Math.abs(c.active - wantActive) > 0.002 ||
      Math.abs(c.dim - wantDim) > 0.002
    ) {
      frame.invalidate();
    }

    const t = reduced ? 0 : frame.clock.elapsedTime;
    const twinkle = 1 + 0.1 * Math.sin(t * 1.7 + phase) + 0.05 * Math.sin(t * 3.1 + phase * 2.3);
    const reveal = motion.current.project;
    const lift = c.hover + c.active * 0.6;

    const halo = haloRef.current;
    if (halo) {
      // A slow breathing atmosphere around the star.
      const breathe = 1 + 0.06 * Math.sin(t * 0.8 + phase * 1.3);
      halo.scale.setScalar(spec * (7.5 + 2 * c.hover) * breathe * (0.6 + 0.4 * reveal));
      halo.material.opacity = (0.1 + 0.07 * brightness + 0.08 * c.hover) * c.dim * reveal;
    }
    const glow = glowRef.current;
    if (glow) {
      glow.scale.setScalar(spec * (3.4 + 1.3 * c.hover + 0.7 * c.active) * twinkle * (0.55 + 0.45 * reveal));
      glow.material.opacity = (0.42 + 0.38 * brightness + 0.2 * c.hover) * c.dim * reveal;
    }
    const flare = flareRef.current;
    if (flare) {
      flare.scale.setScalar(spec * (6 + 2.6 * lift));
      flare.material.rotation = t * 0.02;
      flare.material.opacity = (0.2 + 0.4 * brightness + 0.3 * lift) * c.dim * reveal * (0.9 + 0.1 * twinkle);
    }
    const core = coreRef.current;
    if (core) {
      core.scale.setScalar(spec * (0.3 + 0.07 * c.hover));
      core.material.opacity = Math.min(1, 0.85 + 0.15 * brightness) * c.dim * reveal;
    }
  });

  // Titles are always shown (quietly); hover brightens and adds the category.
  // `alwaysLabel` (touch screens, no hover) shows the category too.
  const labelVisible = state !== "active" && state !== "dim";
  const labelFull = state === "hover" || alwaysLabel;
  const category = project.category.split("/")[0].trim();

  return (
    <group position={position}>
      <sprite ref={haloRef} raycast={() => null} renderOrder={1}>
        <spriteMaterial map={textures.glow} color={tint} transparent depthWrite={false} depthTest={false} blending={AdditiveBlending} toneMapped={false} opacity={0} />
      </sprite>
      <sprite ref={glowRef} raycast={() => null} renderOrder={1}>
        <spriteMaterial map={textures.glow} color={tint} transparent depthWrite={false} depthTest={false} blending={AdditiveBlending} toneMapped={false} opacity={0} />
      </sprite>
      <sprite ref={flareRef} raycast={() => null} renderOrder={1}>
        <spriteMaterial map={textures.flare} color={tint} transparent depthWrite={false} depthTest={false} blending={AdditiveBlending} toneMapped={false} opacity={0} />
      </sprite>
      <sprite ref={coreRef} raycast={() => null} renderOrder={2}>
        <spriteMaterial map={textures.core} color="#ffffff" transparent depthWrite={false} depthTest={false} blending={AdditiveBlending} toneMapped={false} opacity={0} />
      </sprite>

      <mesh
        scale={hitRadius}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(project.id);
        }}
        onPointerOut={() => onHover(null)}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(project.id);
        }}
      >
        <sphereGeometry args={[1, 12, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {labelPortal && (
      <Html center portal={labelPortal} zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
        <div
          className="uni-label"
          data-visible={labelVisible}
          data-full={labelFull}
          style={{ "--offset": `${Math.round(30 + UNIVERSE_CAMERA.fov * 0.2 * spec)}px`, "--accent": color } as React.CSSProperties}
        >
          <span className="uni-label__title">{project.title}</span>
          {category && <span className="uni-label__sub">{category}</span>}
        </div>
      </Html>
      )}
    </group>
  );
}

"use client";

import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending, Color, MathUtils, type Sprite } from "three";
import { DECORATIVE_STARS } from "@/config/universe";
import { toWorld } from "@/lib/universe/layout";
import type { UniverseMotion } from "@/types/universe";
import type { StarTextures } from "@/components/universe/StarSprites";

interface Props {
  textures: StarTextures;
  motion: MutableRefObject<UniverseMotion>;
  reduced: boolean;
}

/**
 * A few quiet decorative stars. They have no interaction and no label, and are
 * kept small and soft so they never read as one of the project stars.
 */
export function AmbientStars({ textures, motion, reduced }: Props) {
  const aspect = useThree((s) => Math.max(s.size.width / Math.max(s.size.height, 1), 0.4));
  const glows = useRef<(Sprite | null)[]>([]);
  const cores = useRef<(Sprite | null)[]>([]);
  const dim = useRef(1);

  const stars = useMemo(
    () =>
      DECORATIVE_STARS.map((s, i) => ({
        position: toWorld(s, aspect),
        size: s.size,
        brightness: s.brightness,
        color: new Color(s.color ?? "#e8ecff"),
        phase: i * 1.9,
      })),
    [aspect],
  );

  useEffect(() => () => void (glows.current = cores.current = []), []);

  useFrame((state, delta) => {
    const m = motion.current;
    dim.current = MathUtils.damp(dim.current, m.dim, 3, delta);
    const t = reduced ? 0 : state.clock.elapsedTime;
    stars.forEach((s, i) => {
      const tw = 1 + 0.12 * Math.sin(t * 0.9 + s.phase);
      const reveal = Math.min(1, Math.max(0, m.stars * 1.5 - 0.3));
      const glow = glows.current[i];
      const core = cores.current[i];
      if (glow) {
        glow.scale.setScalar(s.size * 1.15 * tw);
        glow.material.opacity = s.brightness * 0.3 * reveal * dim.current;
      }
      if (core) {
        core.scale.setScalar(s.size * 0.11);
        core.material.opacity = s.brightness * 0.7 * reveal * dim.current;
      }
    });
  });

  return (
    <>
      {stars.map((s, i) => (
        <group key={i} position={s.position}>
          <sprite ref={(el) => void (glows.current[i] = el)} raycast={() => null}>
            <spriteMaterial map={textures.glow} color={s.color} transparent depthWrite={false} depthTest={false} blending={AdditiveBlending} toneMapped={false} opacity={0} />
          </sprite>
          <sprite ref={(el) => void (cores.current[i] = el)} raycast={() => null}>
            <spriteMaterial map={textures.core} color={s.color} transparent depthWrite={false} depthTest={false} blending={AdditiveBlending} toneMapped={false} opacity={0} />
          </sprite>
        </group>
      ))}
    </>
  );
}

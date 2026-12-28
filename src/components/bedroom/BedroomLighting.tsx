"use client";

import { useMemo } from "react";
import { Vector3 } from "three";
import { BEDROOM_LIGHTING } from "@/config/bedroom";
import type { BedroomObjectRegistry } from "@/types/bedroom";

/**
 * Soft ambient + one fill light. The Blender file had two area lights, which
 * glTF cannot carry; the fill light sits where LIGHT_AREA_FRONT_FILL was.
 * The sun and lamp lights come from the GLB itself (see prepareBedroom).
 */
export function BedroomLighting({ registry }: { registry: BedroomObjectRegistry }) {
  const { ambient, fill } = BEDROOM_LIGHTING;

  const fillPosition = useMemo(
    () =>
      registry.get("LIGHT_AREA_FRONT_FILL")?.getWorldPosition(new Vector3()) ??
      new Vector3(-3, 3.4, 4.6),
    [registry],
  );

  return (
    <>
      <hemisphereLight args={[ambient.sky, ambient.ground, ambient.intensity]} />
      <directionalLight
        color={fill.color}
        intensity={fill.intensity}
        position={fillPosition}
      />
    </>
  );
}

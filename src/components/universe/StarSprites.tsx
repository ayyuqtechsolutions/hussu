"use client";

import { useEffect, useMemo } from "react";
import type { CanvasTexture } from "three";
import { createCoreTexture, createFlareTexture, createGlowTexture } from "@/lib/universe/starTextures";

export interface StarTextures {
  glow: CanvasTexture;
  core: CanvasTexture;
  flare: CanvasTexture;
}

/** The three small canvas textures every glowing star is made of. Disposed with the scene. */
export function useStarTextures(): StarTextures {
  const textures = useMemo<StarTextures>(
    () => ({ glow: createGlowTexture(), core: createCoreTexture(), flare: createFlareTexture() }),
    [],
  );
  useEffect(
    () => () => {
      textures.glow.dispose();
      textures.core.dispose();
      textures.flare.dispose();
    },
    [textures],
  );
  return textures;
}

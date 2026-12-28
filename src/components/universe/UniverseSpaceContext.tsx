"use client";

import { createContext, useContext } from "react";
import type { Vector3 } from "three";
import type { LayoutPoint } from "@/lib/universe/layout";

export interface UniverseSpace {
  /** Converts a -1..1 layout point into a world position for the current screen. */
  toWorld: (point: LayoutPoint) => Vector3;
}

export const UniverseSpaceContext = createContext<UniverseSpace | null>(null);

/**
 * For anything rendered through <UniverseScene>'s `children` slot (the future
 * mascot): place things in the same layout space the stars use.
 */
export function useUniverseSpace(): UniverseSpace {
  const space = useContext(UniverseSpaceContext);
  if (!space) throw new Error("useUniverseSpace must be used inside <UniverseScene>.");
  return space;
}

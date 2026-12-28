"use client";

import { createContext, useContext } from "react";
import type { BedroomObjectRegistry } from "@/types/bedroom";

const BedroomObjectsContext = createContext<BedroomObjectRegistry | null>(null);

export const BedroomObjectsProvider = BedroomObjectsContext.Provider;

/**
 * Name-based access to the loaded room, for components rendered inside the
 * bedroom canvas (Stage 4 object interactions, the mascot).
 *
 *   const room = useBedroomObjects();
 *   const pc = room.get(BEDROOM_INTERACTIVE_ROOTS.pc);
 */
export function useBedroomObjects(): BedroomObjectRegistry {
  const registry = useContext(BedroomObjectsContext);
  if (!registry) {
    throw new Error("useBedroomObjects must be used inside <BedroomScene>.");
  }
  return registry;
}

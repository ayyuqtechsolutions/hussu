"use client";

import { createContext, useContext } from "react";
import type { InteractionStore } from "@/lib/bedroom/interactionStore";

const BedroomInteractionContext = createContext<InteractionStore | null>(null);

export const BedroomInteractionProvider = BedroomInteractionContext.Provider;

/** The shared interaction store, for components rendered inside the bedroom canvas. */
export function useBedroomInteraction(): InteractionStore {
  const store = useContext(BedroomInteractionContext);
  if (!store) throw new Error("useBedroomInteraction must be used inside <BedroomScene>.");
  return store;
}
